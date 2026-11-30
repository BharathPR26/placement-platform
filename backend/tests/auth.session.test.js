import { jest } from '@jest/globals';
import request from 'supertest';
import { createFakeSupabase, makeJwt } from './helpers/fakeSupabase.js';

const fake = createFakeSupabase();
jest.unstable_mockModule('../src/config/supabase.js', () => fake.module);
const { createApp } = await import('../src/app.js');
const app = createApp();

const PASSWORD = 'StrongPass1';
const post = (path, body, token) => {
  const req = request(app).post(path).send(body);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};
const me = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

/** Registers a student through the real endpoint and optionally confirms the email. */
async function createStudent({ confirm = true } = {}) {
  const record = fake.addCollegeRecord({ full_name: 'Diya Patel' });
  const res = await post('/api/auth/register', { usn: record.usn, email: record.email, phone: '9876543210', password: PASSWORD });
  expect(res.status).toBe(201);
  if (confirm) fake.confirmEmail(record.email);
  return { record, studentId: res.body.data.student_id, email: record.email };
}

const login = (email, password = PASSWORD) => post('/api/auth/login', { email, password });

beforeEach(() => fake.reset());

describe('POST /api/auth/login', () => {
  test('unconfirmed email -> 403 EMAIL_NOT_CONFIRMED', async () => {
    const { email } = await createStudent({ confirm: false });
    const res = await login(email);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EMAIL_NOT_CONFIRMED');
    expect(res.body.data).toBeUndefined();
  });

  test('confirmed student gets tokens and a user object', async () => {
    const { email, studentId } = await createStudent();
    const res = await login(email);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: {
        access_token: expect.any(String),
        refresh_token: expect.any(String),
        expires_in: 3600,
        user: { role: 'student', full_name: 'Diya Patel', student_id: studentId },
      },
    });
  });

  test('wrong password and unknown email give the same 401 INVALID_CREDENTIALS', async () => {
    const { email } = await createStudent();
    const wrongPassword = await login(email, 'WrongPass123');
    const unknownEmail = await login('nobody@demo.college.edu');

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body); // does not reveal which emails exist
  });

  test('a tpo logs in with student_id null; an admin gets role admin', async () => {
    fake.addStaff({ email: 'tpo@college.edu', role: 'tpo', full_name: 'Priya TPO', password: PASSWORD });
    fake.addStaff({ email: 'admin@college.edu', role: 'admin', full_name: 'Root Admin', password: PASSWORD });

    const tpo = await login('tpo@college.edu');
    expect(tpo.body.data.user).toEqual({ role: 'tpo', full_name: 'Priya TPO', student_id: null });
    const admin = await login('admin@college.edu');
    expect(admin.body.data.user.role).toBe('admin');
  });

  test('an account without a role is refused with 403', async () => {
    fake.addUserWithoutRole({ email: 'norole@college.edu', password: PASSWORD });
    const res = await login('norole@college.edu');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('a student account without a student profile is refused with 403', async () => {
    const { email } = await createStudent();
    fake.db.students.length = 0; // profile row lost
    const res = await login(email);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test.each([
    ['missing password', { email: 'a@demo.college.edu' }],
    ['bad email', { email: 'nope', password: 'x' }],
    ['unknown field', { email: 'a@demo.college.edu', password: 'x', role: 'admin' }],
  ])('%s -> 400 VALIDATION_ERROR', async (_name, body) => {
    const res = await post('/api/auth/login', body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/auth/refresh', () => {
  test('exchanges a refresh token for new working tokens', async () => {
    const { email } = await createStudent();
    const first = (await login(email)).body.data;

    const res = await post('/api/auth/refresh', { refresh_token: first.refresh_token });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      access_token: expect.any(String),
      refresh_token: expect.any(String),
      expires_in: 3600,
    });
    expect(res.body.data.refresh_token).not.toBe(first.refresh_token);
    expect((await me(res.body.data.access_token)).status).toBe(200);
  });

  test('a refresh token works only once (rotation)', async () => {
    const { email } = await createStudent();
    const { refresh_token: token } = (await login(email)).body.data;

    expect((await post('/api/auth/refresh', { refresh_token: token })).status).toBe(200);
    const reused = await post('/api/auth/refresh', { refresh_token: token });
    expect(reused.status).toBe(401);
    expect(reused.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('an unknown refresh token -> 401 UNAUTHENTICATED', async () => {
    const res = await post('/api/auth/refresh', { refresh_token: 'does-not-exist' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('a missing refresh token -> 400 VALIDATION_ERROR', async () => {
    const res = await post('/api/auth/refresh', {});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/auth/logout', () => {
  test('requires a signed-in user', async () => {
    const res = await post('/api/auth/logout', {});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('revokes the access token and the refresh token on the server', async () => {
    const { email } = await createStudent();
    const tokens = (await login(email)).body.data;
    expect((await me(tokens.access_token)).status).toBe(200);

    const res = await post('/api/auth/logout', {}, tokens.access_token);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { logged_out: true } });

    const afterLogout = await me(tokens.access_token);
    expect(afterLogout.status).toBe(401);
    expect(afterLogout.body.error.code).toBe('UNAUTHENTICATED');

    const refreshed = await post('/api/auth/refresh', { refresh_token: tokens.refresh_token });
    expect(refreshed.status).toBe(401);
  });

  test('signs the user out of every session (SDD 6.3: revokes the user\'s sessions)', async () => {
    const { email } = await createStudent();
    const phone = (await login(email)).body.data;
    const laptop = (await login(email)).body.data;

    await post('/api/auth/logout', {}, laptop.access_token);
    expect((await me(phone.access_token)).status).toBe(401);
  });
});

describe('GET /api/auth/me and token handling', () => {
  test('returns role, name, email and student_id for a student', async () => {
    const { email, studentId } = await createStudent();
    const { access_token: token } = (await login(email)).body.data;

    const res = await me(token);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { role: 'student', full_name: 'Diya Patel', email, student_id: studentId },
    });
  });

  test('returns student_id null for staff', async () => {
    fake.addStaff({ email: 'tpo@college.edu', role: 'tpo', full_name: 'Priya TPO', password: PASSWORD });
    const { access_token: token } = (await login('tpo@college.edu')).body.data;
    const res = await me(token);
    expect(res.body.data).toEqual({ role: 'tpo', full_name: 'Priya TPO', email: 'tpo@college.edu', student_id: null });
  });

  test('no Authorization header -> 401 UNAUTHENTICATED', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test.each([
    ['a non-Bearer scheme', 'Basic abc123'],
    ['a Bearer header with no token', 'Bearer'],
    ['extra parts', 'Bearer a b'],
  ])('%s -> 401 UNAUTHENTICATED', async (_name, header) => {
    const res = await request(app).get('/api/auth/me').set('Authorization', header);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('a garbage token -> 401 UNAUTHENTICATED', async () => {
    const res = await me('not-a-jwt');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('a well-formed token Supabase has never issued -> 401 UNAUTHENTICATED', async () => {
    const forged = makeJwt({ exp: Math.floor(Date.now() / 1000) + 3600 });
    const res = await me(forged);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('an expired token -> 401 TOKEN_EXPIRED', async () => {
    const expired = makeJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
    const res = await me(expired);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  test('a real token that expires is reported as TOKEN_EXPIRED', async () => {
    const { email } = await createStudent();
    const { access_token: token } = (await login(email)).body.data;
    fake.sessions.get(token).exp = Math.floor(Date.now() / 1000) - 1; // Supabase now considers it expired

    // The JWT payload still looks valid locally, so Supabase's verdict decides.
    const res = await me(token);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });

  test('the role comes from Supabase, not from anything the client sends', async () => {
    const { email } = await createStudent();
    const { access_token: token } = (await login(email)).body.data;
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .set('X-Role', 'admin')
      .query({ role: 'admin' });
    expect(res.body.data.role).toBe('student');
  });
});
