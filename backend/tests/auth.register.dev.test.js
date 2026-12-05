import { jest } from '@jest/globals';
import request from 'supertest';
import { createFakeSupabase } from './helpers/fakeSupabase.js';

const fake = createFakeSupabase();
jest.unstable_mockModule('../src/config/supabase.js', () => fake.module);

const { env: baseEnv } = await import('../src/config/env.js');
jest.unstable_mockModule('../src/config/env.js', () => ({
  env: Object.freeze({ ...baseEnv, NODE_ENV: 'development', DEMO_STUDENT_LOGIN: true }),
}));

const { createApp } = await import('../src/app.js');
const app = createApp();

const register = (body) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);

describe('POST /api/auth/register (development mode)', () => {
  let record;

  beforeEach(() => {
    fake.reset();
    record = fake.addCollegeRecord({
      usn: '1DM22IS003',
      email: 'nikhil.rao@demo.college.edu',
      full_name: 'Nikhil Rao',
      department: 'Information Science',
      batch_year: 2027,
      semester: 7,
      cgpa: 6.55,
      tenth_marks: 70.4,
      twelfth_marks: 66.8,
      backlog_count: 2,
    });
  });

  test('creates a student and allows immediate password login in development', async () => {
    const res = await register({
      usn: record.usn,
      email: record.email,
      phone: '1234567890',
      password: 'StrongPass1',
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      usn: '1DM22IS003',
      full_name: 'Nikhil Rao',
      email: 'nikhil.rao@demo.college.edu',
      department: 'Information Science',
      batch_year: 2027,
    });

    const authUser = fake.userByEmail('nikhil.rao@demo.college.edu');
    expect(authUser.confirmed).toBe(true);
    expect(authUser.app_metadata.role).toBe('student');

    const loginRes = await login({ email: record.email, password: 'StrongPass1' });
    expect(loginRes.status).toBe(200);
  });

  test('demo service supports new and previously pending student accounts', async () => {
    const service = await import('../src/services/auth.service.js');
    const credentials = { email: record.email, password: 'DemoPassword1' };
    const result = await service.register({ ...credentials, phone: '1234567890', usn: record.usn });
    expect(result.email_confirmation_required).toBe(false);
    expect((await service.login(credentials)).user.student_id).toBe(result.student_id);
    const user = fake.userByEmail(record.email);
    user.confirmed = false;
    await expect(service.login({ ...credentials, password: 'wrong' })).rejects.toThrow();
    expect(user.confirmed).toBe(false);
    expect((await service.login(credentials)).user.student_id).toBe(result.student_id);
    expect(user.confirmed).toBe(true);
  });

  test('rejects an email already registered in Auth with 409 EMAIL_ALREADY_REGISTERED', async () => {
    fake.addStaff({ email: record.email, role: 'tpo' });
    const res = await register({
      usn: record.usn,
      email: record.email,
      phone: '1234567890',
      password: 'StrongPass1',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
    expect(fake.db.students).toHaveLength(0);
    expect(fake.db.college_records[0].claimed_by_student_id).toBeNull();
  });

  test('rolls back the auth user if student creation fails', async () => {
    fake.faults.add('insert:students');
    const res = await register({
      usn: record.usn,
      email: record.email,
      phone: '1234567890',
      password: 'StrongPass1',
    });

    expect(res.status).toBe(500);
    expect(fake.users.size).toBe(0);
    expect(fake.db.students).toHaveLength(0);
    expect(fake.db.college_records[0].claimed_by_student_id).toBeNull();
  });
});
