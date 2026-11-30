import { jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { createFakeSupabase } from './helpers/fakeSupabase.js';

const fake = createFakeSupabase();
jest.unstable_mockModule('../src/config/supabase.js', () => fake.module);
const { authenticate } = await import('../src/middlewares/authenticate.js');
const { authorize } = await import('../src/middlewares/authorize.js');
const { notFoundHandler, errorHandler } = await import('../src/middlewares/errorHandler.js');
const { createApp } = await import('../src/app.js');

const PASSWORD = 'StrongPass1';

function buildApp() {
  const app = express();
  const ok = (req, res) => res.json({ role: req.user.role, student_id: req.user.student_id });
  app.get('/student-area', authenticate, authorize('student'), ok);
  app.get('/staff-area', authenticate, authorize('tpo', 'admin'), ok);
  app.get('/admin-area', authenticate, authorize('admin'), ok);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
const guarded = buildApp();
const realApp = createApp();

async function tokenFor(role) {
  if (role === 'student') {
    const record = fake.addCollegeRecord();
    await request(realApp).post('/api/auth/register').send({ usn: record.usn, email: record.email, phone: '9876543210', password: PASSWORD });
    fake.confirmEmail(record.email);
    const res = await request(realApp).post('/api/auth/login').send({ email: record.email, password: PASSWORD });
    return res.body.data.access_token;
  }
  fake.addStaff({ email: `${role}@college.edu`, role, password: PASSWORD });
  const res = await request(realApp).post('/api/auth/login').send({ email: `${role}@college.edu`, password: PASSWORD });
  return res.body.data.access_token;
}

const get = (path, token) => {
  const req = request(guarded).get(path);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};

beforeEach(() => fake.reset());

describe('role guards (authenticate + authorize)', () => {
  test.each([
    // role,     path,            expected status
    ['student', '/student-area', 200],
    ['student', '/staff-area', 403],
    ['student', '/admin-area', 403],
    ['tpo', '/student-area', 403],
    ['tpo', '/staff-area', 200],
    ['tpo', '/admin-area', 403],
    ['admin', '/student-area', 403],
    ['admin', '/staff-area', 200],
    ['admin', '/admin-area', 200],
  ])('%s calling %s -> %i', async (role, path, expected) => {
    const token = await tokenFor(role);
    const res = await get(path, token);
    expect(res.status).toBe(expected);
    if (expected === 403) {
      expect(res.body).toMatchObject({ success: false, error: { code: 'FORBIDDEN' } });
    }
  });

  test('req.user carries the student_id for students and null for staff', async () => {
    const student = await get('/student-area', await tokenFor('student'));
    expect(student.body.student_id).toEqual(expect.any(String));
    const tpo = await get('/staff-area', await tokenFor('tpo'));
    expect(tpo.body.student_id).toBeNull();
  });

  test.each(['/student-area', '/staff-area', '/admin-area'])('%s without a token -> 401', async (path) => {
    const res = await get(path);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
});

describe('authorize() misuse', () => {
  test('throws at startup when no roles are given', () => {
    expect(() => authorize()).toThrow(/needs one or more of/);
  });

  test('throws at startup for an unknown role (typo protection)', () => {
    expect(() => authorize('teacher')).toThrow(/needs one or more of/);
    expect(() => authorize('student', 'Admin')).toThrow(/needs one or more of/);
  });

  test('without authenticate in front, it answers 401 instead of crashing', () => {
    const next = jest.fn();
    authorize('student')({}, {}, next);
    expect(next.mock.calls[0][0]).toMatchObject({ code: 'UNAUTHENTICATED', status: 401 });
  });
});
