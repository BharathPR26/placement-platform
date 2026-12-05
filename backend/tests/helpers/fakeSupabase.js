/**
 * In-memory stand-in for the parts of Supabase the backend uses, so auth tests run
 * without a real project. It reproduces the behaviours the code depends on:
 *   - unique constraints and foreign keys (with ON DELETE CASCADE / SET NULL)
 *   - atomic conditional updates (the college-record claim)
 *   - Supabase Auth: unconfirmed accounts, sessions, refresh-token rotation, revocation
 * Failures can be injected with fake.faults.add('<name>') to test rollback paths.
 */
import { randomUUID, randomBytes } from 'node:crypto';

const UNIQUE = {
  students: [['usn', 'students_usn_key'], ['email', 'students_email_key'], ['auth_user_id', 'students_auth_user_id_key']],
  college_records: [['usn', 'college_records_usn_key'], ['email', 'college_records_email_key']],
  tpo_users: [['auth_user_id', 'tpo_users_auth_user_id_key'], ['email', 'tpo_users_email_key']],
  student_academics: [['student_id', 'student_academics_student_id_key']],
};

const b64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

export function makeJwt({ sub = randomUUID(), exp, extra = {} }) {
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub, exp, ...extra })}.fake-signature`;
}

class FakeDbError extends Error {
  constructor(message, { code, details }) {
    super(message);
    this.name = 'PostgrestError';
    this.code = code;
    this.details = details;
  }
}

class FakeAuthError extends Error {
  constructor(message, { code, status }) {
    super(message);
    this.name = 'AuthApiError';
    this.code = code;
    this.status = status;
  }
}

export function createFakeSupabase() {
  const db = { students: [], college_records: [], student_academics: [], tpo_users: [] };
  const users = new Map(); // id -> auth user
  const sessions = new Map(); // access token -> { userId, exp }
  const refreshTokens = new Map(); // refresh token -> { userId, used }
  const settings = { confirmEmail: true };
  const faults = new Set();

  const takeFault = (name) => faults.delete(name);

  // Barriers hold the first N callers of an operation until all N have arrived, so a test
  // can force two requests to be in flight at the same moment (a deterministic race).
  const barriers = new Map();
  function addBarrier(name, parties) {
    let arrived = 0;
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    barriers.set(name, () => {
      arrived += 1;
      if (arrived >= parties) { barriers.delete(name); release(); }
      return gate;
    });
  }
  const nowSeconds = () => Math.floor(Date.now() / 1000);

  // ---------- cascades ----------
  function removeStudentRows(predicate) {
    for (const student of db.students.filter(predicate)) {
      db.student_academics = db.student_academics.filter((a) => a.student_id !== student.id);
      for (const record of db.college_records) {
        if (record.claimed_by_student_id === student.id) record.claimed_by_student_id = null;
      }
      db.students = db.students.filter((s) => s.id !== student.id);
    }
  }

  function removeAuthUser(userId) {
    users.delete(userId);
    for (const [token, session] of sessions) if (session.userId === userId) sessions.delete(token);
    for (const [token, entry] of refreshTokens) if (entry.userId === userId) refreshTokens.delete(token);
    removeStudentRows((s) => s.auth_user_id === userId);
    db.tpo_users = db.tpo_users.filter((t) => t.auth_user_id !== userId);
  }

  // ---------- database query builder ----------
  class Query {
    constructor(table) {
      this.table = table;
      this.op = 'select';
      this.filters = [];
      this.payload = null;
      this.returning = false;
      this.mode = 'many';
      this.limitCount = null;
    }

    select() { this.returning = true; return this; }
    insert(payload) { this.op = 'insert'; this.payload = payload; return this; }
    update(payload) { this.op = 'update'; this.payload = payload; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(column, value) { this.filters.push((row) => row[column] === value); return this; }
    is(column, value) { this.filters.push((row) => (row[column] ?? null) === value); return this; }
    ilike(column, pattern) {
      const regex = new RegExp(`^${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*')}$`, 'i');
      this.filters.push((row) => typeof row[column] === 'string' && regex.test(row[column]));
      return this;
    }
    order(column) { this.orderColumn = column; return this; }
    range(start,end) { this.pageRange = [start,end]; return this; }
    limit(count) { this.limitCount = count; return this; }
    maybeSingle() { this.mode = 'maybeSingle'; return this; }
    single() { this.mode = 'single'; return this; }
    then(resolve, reject) {
      const barrier = barriers.get(`${this.op}:${this.table}`);
      const gate = barrier ? barrier() : undefined;
      return Promise.resolve(gate).then(() => this.execute()).then(resolve, reject);
    }

    matching() {
      let rows = db[this.table].filter((row) => this.filters.every((fn) => fn(row)));
      if (this.limitCount !== null) rows = rows.slice(0, this.limitCount);
      return rows;
    }

    shape(rows) {
      const copies = structuredClone(rows);
      if (this.mode === 'many') return { data: copies, error: null };
      if (this.mode === 'maybeSingle') {
        if (copies.length > 1) return { data: null, error: new FakeDbError('multiple rows returned', { code: 'PGRST116' }) };
        return { data: copies[0] ?? null, error: null };
      }
      if (copies.length !== 1) {
        return { data: null, error: new FakeDbError('JSON object requested, multiple (or no) rows returned', { code: 'PGRST116' }) };
      }
      return { data: copies[0], error: null };
    }

    execute() {
      const fault = `${this.op}:${this.table}`;
      if (takeFault(fault)) return { data: null, error: new FakeDbError(`injected failure: ${fault}`, { code: 'XX000' }) };

      if (this.op === 'select') {
        let rows = this.matching();
        const count = rows.length;
        if (this.orderColumn) rows.sort((a,b)=>String(a[this.orderColumn]).localeCompare(String(b[this.orderColumn])));
        if (this.pageRange) rows=rows.slice(this.pageRange[0],this.pageRange[1]+1);
        return {...this.shape(rows),count};
      }

      if (this.op === 'insert') {
        const inserted = [];
        for (const row of [].concat(this.payload)) {
          for (const [column, constraint] of UNIQUE[this.table] ?? []) {
            if (db[this.table].some((existing) => existing[column] === row[column])) {
              return {
                data: null,
                error: new FakeDbError(`duplicate key value violates unique constraint "${constraint}"`, {
                  code: '23505',
                  details: `Key (${column})=(${row[column]}) already exists.`,
                }),
              };
            }
          }
          if ((this.table === 'students' || this.table === 'tpo_users') && !users.has(row.auth_user_id)) {
            return { data: null, error: new FakeDbError('violates foreign key constraint on auth_user_id', { code: '23503' }) };
          }
          const stored = { id: randomUUID(), created_at: new Date().toISOString(), ...row };
          if (this.table === 'students') stored.communication_level ??= null;
          if (this.table === 'college_records') stored.claimed_by_student_id ??= null;
          db[this.table].push(stored);
          inserted.push(stored);
        }
        return this.returning ? this.shape(inserted) : { data: null, error: null };
      }

      if (this.op === 'update') {
        if (this.table === 'college_records' && takeFault('lostClaim')) {
          // Someone else claims the record between our check and our update.
          for (const record of db.college_records) record.claimed_by_student_id ??= randomUUID();
        }
        const rows = this.matching();
        for (const row of rows) Object.assign(row, this.payload);
        return this.returning ? this.shape(rows) : { data: null, error: null };
      }

      // delete
      const rows = this.matching();
      if (this.table === 'students') {
        const ids = new Set(rows.map((r) => r.id));
        removeStudentRows((s) => ids.has(s.id));
      } else {
        db[this.table] = db[this.table].filter((row) => !rows.includes(row));
      }
      return { data: null, error: null };
    }
  }

  // ---------- Supabase Auth ----------
  const publicUser = (user) => ({
    id: user.id,
    email: user.email,
    app_metadata: { provider: 'email', ...user.app_metadata },
    identities: user.identities,
    email_confirmed_at: user.confirmed ? new Date().toISOString() : null,
  });

  function mintSession(user, expiresInSeconds = 3600) {
    const exp = nowSeconds() + expiresInSeconds;
    const accessToken = makeJwt({ sub: user.id, exp, extra: { session_id: randomUUID() } });
    const refreshToken = randomBytes(12).toString('hex');
    sessions.set(accessToken, { userId: user.id, exp });
    refreshTokens.set(refreshToken, { userId: user.id, used: false });
    return { access_token: accessToken, refresh_token: refreshToken, expires_in: expiresInSeconds, token_type: 'bearer' };
  }

  const userByEmail = (email) => [...users.values()].find((u) => u.email === email);

  function createUserRecord({ email, password, confirmed, app_metadata = {} }) {
    const user = { id: randomUUID(), email, password, confirmed, app_metadata, identities: [{ provider: 'email' }] };
    users.set(user.id, user);
    return user;
  }

  const ok = (data) => ({ data, error: null });
  const fail = (message, code, status) => ({ data: { user: null, session: null }, error: new FakeAuthError(message, { code, status }) });

  const anonAuth = {
    async signUp({ email, password }) {
      if (takeFault('signUpRateLimit')) return fail('email rate limit exceeded', 'over_email_send_rate_limit', 429);
      const existing = userByEmail(email);
      if (existing && existing.confirmed) {
        if (!settings.confirmEmail) return fail('User already registered', 'user_already_exists', 422);
        // Supabase hides which emails exist: a fake user with no identities.
        return ok({ user: { id: randomUUID(), email, identities: [], app_metadata: {} }, session: null });
      }
      if (existing) return ok({ user: publicUser(existing), session: null });
      const user = createUserRecord({ email, password, confirmed: !settings.confirmEmail });
      return ok({ user: publicUser(user), session: user.confirmed ? mintSession(user) : null });
    },

    async signInWithPassword({ email, password }) {
      const user = userByEmail(email);
      if (!user || user.password !== password) return fail('Invalid login credentials', 'invalid_credentials', 400);
      if (!user.confirmed) return fail('Email not confirmed', 'email_not_confirmed', 400);
      return ok({ user: publicUser(user), session: { ...mintSession(user), user: publicUser(user) } });
    },

    async refreshSession({ refresh_token: token }) {
      const entry = refreshTokens.get(token);
      if (!entry || entry.used || !users.has(entry.userId)) {
        return fail('Invalid Refresh Token: Refresh Token Not Found', 'refresh_token_not_found', 400);
      }
      entry.used = true; // refresh tokens rotate: each works once
      const user = users.get(entry.userId);
      return ok({ user: publicUser(user), session: mintSession(user) });
    },
  };

  const adminAuth = {
    async getUser(jwt) {
      let exp;
      try {
        exp = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()).exp;
      } catch {
        return fail('invalid JWT: unable to parse or verify signature', 'bad_jwt', 401);
      }
      const session = sessions.get(jwt);
      if ((session ? session.exp : exp) <= nowSeconds()) return fail('invalid JWT: token is expired', 'bad_jwt', 401);
      const user = session && users.get(session.userId);
      if (!user) return fail('Session from session_id claim in JWT does not exist', 'session_not_found', 403);
      return ok({ user: publicUser(user) });
    },

    admin: {
      async getUserById(id) {
        const user = users.get(id);
        return user ? ok({ user: publicUser(user) }) : fail('User not found', 'user_not_found', 404);
      },

      async updateUserById(id, attributes) {
        if (takeFault('setRole')) return fail('injected failure: updateUserById', 'unexpected_failure', 500);
        const user = users.get(id);
        if (!user) return fail('User not found', 'user_not_found', 404);
        if (attributes.email_confirm) user.confirmed = true;
        user.app_metadata = { ...user.app_metadata, ...attributes.app_metadata };
        return ok({ user: publicUser(user) });
      },

      async deleteUser(id) {
        if (takeFault('deleteUser')) return fail('injected failure: deleteUser', 'unexpected_failure', 500);
        removeAuthUser(id);
        return ok({ user: null });
      },

      async createUser({ email, password, email_confirm: confirmed, app_metadata }) {
        if (userByEmail(email)) return fail('A user with this email address has already been registered', 'email_exists', 422);
        return ok({ user: publicUser(createUserRecord({ email, password, confirmed: Boolean(confirmed), app_metadata })) });
      },

      async signOut(jwt) {
        const session = sessions.get(jwt);
        if (!session) return fail('Session not found', 'session_not_found', 401);
        for (const [token, entry] of sessions) if (entry.userId === session.userId) sessions.delete(token);
        for (const [token, entry] of refreshTokens) if (entry.userId === session.userId) refreshTokens.delete(token);
        return ok(null);
      },
    },
  };

  const supabaseAdmin = { from: (table) => new Query(table), auth: { getUser: adminAuth.getUser, admin: adminAuth.admin } };
  const createAnonClient = () => ({ auth: anonAuth });

  // ---------- fixtures and test helpers ----------
  let recordCounter = 0;
  function addCollegeRecord(overrides = {}) {
    recordCounter += 1;
    const record = {
      id: randomUUID(),
      usn: `1DM22CS${String(900 + recordCounter)}`,
      email: `student${recordCounter}@demo.college.edu`,
      full_name: `Student ${recordCounter}`,
      department: 'Computer Science',
      batch_year: 2027,
      semester: 7,
      cgpa: 8.1,
      tenth_marks: 90,
      twelfth_marks: 88,
      backlog_count: 0,
      claimed_by_student_id: null,
      ...overrides,
    };
    db.college_records.push(record);
    return record;
  }

  function addStaff({ email, password = 'StaffPass123', role = 'tpo', full_name = 'Staff Member' }) {
    const user = createUserRecord({ email, password, confirmed: true, app_metadata: { role } });
    db.tpo_users.push({ id: randomUUID(), auth_user_id: user.id, full_name, email, role });
    return { user, password };
  }

  function addUserWithoutRole({ email, password = 'NoRolePass123' }) {
    return { user: createUserRecord({ email, password, confirmed: true }), password };
  }

  const confirmEmail = (email) => { userByEmail(email).confirmed = true; };

  function reset() {
    for (const table of Object.keys(db)) db[table] = [];
    users.clear();
    sessions.clear();
    refreshTokens.clear();
    faults.clear();
    barriers.clear();
    settings.confirmEmail = true;
    recordCounter = 0;
  }

  return {
    module: { supabaseAdmin, createAnonClient },
    db, users, sessions, refreshTokens, settings, faults, addBarrier,
    addCollegeRecord, addStaff, addUserWithoutRole, confirmEmail,
    userByEmail, reset,
  };
}
