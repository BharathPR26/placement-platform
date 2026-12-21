import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import * as authUsers from '../models/authUsers.model.js';
import * as collegeRecords from '../models/collegeRecords.model.js';
import * as students from '../models/students.model.js';
import * as tpoUsers from '../models/tpoUsers.model.js';

/**
 * Authentication business rules (SDD 6). Supabase Auth owns passwords and tokens;
 * this service only decides what its results mean for the client.
 */

const demoStudents = env.NODE_ENV === 'development' && env.DEMO_STUDENT_LOGIN;

const ROLES = ['student', 'tpo', 'admin', 'department_admin'];

// ---------- Supabase error helpers ----------

const isRateLimited = (error) =>
  error?.status === 429 || (typeof error?.code === 'string' && error.code.startsWith('over_'));

function mapSignUpError(error) {
  if (error?.code === 'user_already_exists' || error?.code === 'email_exists') {
    return new AppError('EMAIL_ALREADY_REGISTERED', 'This email is already registered');
  }
  if (isRateLimited(error)) {
    return new AppError('RATE_LIMITED', 'Too many attempts. Please try again later.');
  }
  if (error?.code === 'weak_password') {
    return new AppError('VALIDATION_ERROR', 'Request validation failed', [
      { field: 'password', location: 'body', message: error.message },
    ]);
  }
  if (error?.code === 'email_address_not_authorized') {
    return new AppError('VALIDATION_ERROR', 'Request validation failed', [
      { field: 'email', location: 'body', message: 'The mail provider only allows certain recipients. Ask the project admin to configure Supabase SMTP for student email delivery before trying again.' },
    ]);
  }
  if (error?.code === 'email_address_invalid') {
    return new AppError('VALIDATION_ERROR', 'Request validation failed', [
      { field: 'email', location: 'body', message: 'The mail provider rejected this address. Ask your college admin to save an inbox you can open on your college record, then register with that email.' },
    ]);
  }
  return error;
}

function mapSignInError(error) {
  if (error?.code === 'email_not_confirmed') {
    return new AppError('EMAIL_NOT_CONFIRMED', 'Confirm your email address before logging in');
  }
  if (
    error?.code === 'invalid_credentials' ||
    (error?.status === 400 && /invalid login credentials/i.test(error.message ?? ''))
  ) {
    return new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  if (isRateLimited(error)) {
    return new AppError('RATE_LIMITED', 'Too many attempts. Please try again later.');
  }
  return error;
}

function mapRefreshError(error) {
  if (isRateLimited(error)) {
    return new AppError('RATE_LIMITED', 'Too many attempts. Please try again later.');
  }
  if (error?.code === 'session_expired') {
    return new AppError('TOKEN_EXPIRED', 'Session has expired. Please log in again.');
  }
  // Unknown, reused or revoked refresh tokens arrive as 4xx errors.
  if (error?.status >= 400 && error.status < 500) {
    return new AppError('UNAUTHENTICATED', 'Refresh token is invalid. Please log in again.');
  }
  return error; // network or server failure: surface as INTERNAL_ERROR
}

function mapTokenError(error) {
  if (/expired/i.test(error?.message ?? '')) {
    return new AppError('TOKEN_EXPIRED', 'Access token has expired');
  }
  if (error?.status >= 400 && error.status < 500) {
    return new AppError('UNAUTHENTICATED', 'Access token is invalid');
  }
  return error;
}

// ---------- Identity ----------

/** Reads `exp` from a JWT without verifying it. Used ONLY to choose TOKEN_EXPIRED over UNAUTHENTICATED. */
function isTokenPastExpiry(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return false; // not decodable: let Supabase reject it
  }
}

/**
 * Builds the identity used by the API from a Supabase auth user:
 * { auth_user_id, role, email, full_name, student_id }.
 * The role comes from app_metadata, which only the backend can write.
 */
export async function resolveIdentity(authUser) {
  const role = authUser.app_metadata?.role;
  if (!ROLES.includes(role)) {
    throw new AppError('FORBIDDEN', 'This account has no access to the platform');
  }

  if (role === 'student') {
    const student = await students.findByAuthUserId(authUser.id);
    if (!student) {
      throw new AppError('FORBIDDEN', 'Student profile not found for this account');
    }
    return {
      auth_user_id: authUser.id,
      role,
      email: authUser.email,
      full_name: student.full_name,
      student_id: student.id,
    };
  }

  const staff = await tpoUsers.findByAuthUserId(authUser.id, role);
  if (!staff || staff.role !== role || (role === 'department_admin' && !staff.department?.trim())) {
    throw new AppError('FORBIDDEN', 'Staff profile not found for this account');
  }
  return {
    auth_user_id: authUser.id,
    role,
    email: authUser.email,
    full_name: staff.full_name,
    ...(role === 'department_admin' && { department: staff.department }),
    student_id: null,
  };
}

/** Validates a bearer token end to end and returns the identity (used by `authenticate`). */
export async function authenticateToken(token) {
  if (isTokenPastExpiry(token)) {
    throw new AppError('TOKEN_EXPIRED', 'Access token has expired');
  }
  let authUser;
  try {
    authUser = await authUsers.getUserByToken(token);
  } catch (error) {
    throw mapTokenError(error);
  }
  return resolveIdentity(authUser);
}

// ---------- Registration (SDD 6.2) ----------

function assertAllowedEmailDomain(email) {
  const domain = email.split('@')[1];
  if (!env.ALLOWED_EMAIL_DOMAINS.includes(domain)) {
    throw new AppError('EMAIL_DOMAIN_NOT_ALLOWED', 'This email domain is not enabled for student registration');
  }
}

/**
 * Step 4: create the Supabase account and give it the student role.
 * Local demo students can sign in without receiving an email.
 */
async function createStudentAccount({ email, password }) {

  let data;
  try {
    if (demoStudents) {
      return await authUsers.createConfirmedUser({ email, password, role: 'student' });
    }
    data = await authUsers.signUp({ email, password });
  } catch (error) {
    throw mapSignUpError(error);
  }

  // For an email that already has an account, Supabase answers with a user that has no
  // identities (it hides which emails exist). Treat that as "already registered".
  const user = data.user;
  if (!user || !Array.isArray(user.identities) || user.identities.length === 0) {
    throw new AppError('EMAIL_ALREADY_REGISTERED', 'This email is already registered');
  }

  try {
    await authUsers.setUserRole(user.id, 'student');
  } catch (error) {
    await bestEffort('delete auth user after role failure', () => authUsers.deleteUser(user.id));
    throw error;
  }
  return user;
}

async function bestEffort(description, action) {
  try {
    await action();
  } catch (error) {
    // A failed cleanup must be visible: it can leave an orphan that needs manual removal.
    logger.error({ err: error }, `Registration cleanup failed: ${description}`);
  }
}

/**
 * Undo everything a failed registration may have created, newest first.
 *
 * The auth user is deleted only if no OTHER student row uses it. If two people register
 * the same record at the same moment, Supabase hands both the same unconfirmed account;
 * the loser must not delete the account the winner is using.
 */
async function rollbackRegistration({ authUserId, studentId }) {
  if (studentId) {
    // Cascades to student_academics and releases the college record.
    await bestEffort('delete student', () => students.deleteById(studentId));
  }
  await bestEffort('delete auth user', async () => {
    const winner = await students.findByAuthUserId(authUserId);
    if (!winner) {
      await authUsers.deleteUser(authUserId);
    }
  });
}

function mapRegistrationDbError(error) {
  if (error?.code === '23505') {
    const text = `${error.message ?? ''} ${error.details ?? ''}`;
    return /students_email_key/.test(text)
      ? new AppError('EMAIL_ALREADY_REGISTERED', 'This email is already registered')
      : new AppError('RECORD_ALREADY_CLAIMED', 'This college record is already registered');
  }
  return error;
}

export async function register({ usn, email, phone, password }) {
  // 1. Email domain
  assertAllowedEmailDomain(email);

  // 2-3. Matching college record that nobody has claimed
  const record = await collegeRecords.findByUsnAndEmail(usn, email);
  if (!record) {
    throw new AppError('COLLEGE_RECORD_NOT_FOUND', 'No college record matches this USN and email');
  }
  if (record.claimed_by_student_id) {
    throw new AppError('RECORD_ALREADY_CLAIMED', 'This college record is already registered');
  }

  // 4. Supabase account
  const authUser = await createStudentAccount({ email, password });

  // 5. Student row, claim, academic snapshot. Any failure undoes all of it.
  let student;
  try {
    student = await students.insert({
      auth_user_id: authUser.id,
      usn: record.usn,
      full_name: record.full_name,
      email: record.email,
      phone,
      department: record.department,
      batch_year: record.batch_year,
    });

    const claimed = await collegeRecords.claim(record.id, student.id, email);
    if (!claimed) {
      throw new AppError('RECORD_ALREADY_CLAIMED', 'This college record is already registered');
    }

    await students.insertAcademics({
      student_id: student.id,
      college_record_id: record.id,
      semester: record.semester,
      cgpa: record.cgpa,
      tenth_marks: record.tenth_marks,
      twelfth_marks: record.twelfth_marks,
      backlog_count: record.backlog_count,
    });
  } catch (error) {
    await rollbackRegistration({ authUserId: authUser.id, studentId: student?.id });
    throw mapRegistrationDbError(error);
  }

  // 6. Student summary. No tokens are issued at registration.
  return {
    ...(demoStudents && { email_confirmation_required: false }),
    student_id: student.id,
    usn: student.usn,
    full_name: student.full_name,
    email: student.email,
    department: student.department,
    batch_year: student.batch_year,
  };
}

// ---------- Session (SDD 6.3) ----------

export async function resendConfirmation({ email }) {
  try {
    await authUsers.resendConfirmation(email);
  } catch (error) {
    throw mapSignUpError(error);
  }
}

async function signInStudentDemoAware(credentials) {
  try {
    return await authUsers.signInWithPassword(credentials);
  } catch (error) {
    if (!demoStudents || error.code !== 'email_not_confirmed') throw error;
    const student = await students.findByEmail(credentials.email);
    if (!student || !await authUsers.confirmDemoStudent(student.auth_user_id, credentials.email)) throw error;
    return authUsers.signInWithPassword(credentials);
  }
}

export async function login({ email, password }) {
  let data;
  let identity;
  try {
    data = await signInStudentDemoAware({ email, password });
    identity = await resolveIdentity(data.user);
  } catch (error) {
    if (error?.name === 'AuthRetryableFetchError' || /fetch failed|failed to fetch/i.test(error?.message ?? '')) {
      throw new AppError('AUTH_UNAVAILABLE', 'Placement Predictor could not reach Supabase. Check the backend internet connection and try again.');
    }
    if (data) throw error;
    throw mapSignInError(error);
  }

  return {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_in: data.session.expires_in,
    user: {
      role: identity.role,
    ...(identity.department && { department: identity.department }),
      full_name: identity.full_name,
      student_id: identity.student_id,
    },
  };
}

export async function refresh({ refresh_token: refreshToken }) {
  let data;
  try {
    data = await authUsers.refreshSession(refreshToken);
  } catch (error) {
    throw mapRefreshError(error);
  }
  return {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_in: data.session.expires_in,
  };
}

export async function logout(accessToken) {
  try {
    await authUsers.signOutAllSessions(accessToken);
  } catch (error) {
    // Already signed out (or token just expired): the goal is met, so logout stays idempotent.
    if (!(error?.status >= 400 && error.status < 500)) {
      throw error;
    }
  }
  return { logged_out: true };
}

/** GET /api/auth/me */
export function getMe(identity) {
  return {
    role: identity.role,
    ...(identity.department && { department: identity.department }),
    full_name: identity.full_name,
    email: identity.email,
    student_id: identity.student_id,
  };
}
