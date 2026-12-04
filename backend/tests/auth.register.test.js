import { jest } from '@jest/globals';
import request from 'supertest';
import { createFakeSupabase } from './helpers/fakeSupabase.js';

const fake = createFakeSupabase();
jest.unstable_mockModule('../src/config/supabase.js', () => fake.module);
const { createApp } = await import('../src/app.js');
const app = createApp();

const register = (body) => request(app).post('/api/auth/register').send(body);
const payload = (record, overrides = {}) => ({
  usn: record.usn,
  email: record.email,
  phone: '9876543210',
  password: 'StrongPass1',
  ...overrides,
});

describe('POST /api/auth/register', () => {
  let record;

  beforeEach(() => {
    fake.reset();
    record = fake.addCollegeRecord({
      usn: '1DM22CS001',
      email: 'aarav.sharma@demo.college.edu',
      full_name: 'Aarav Sharma',
      department: 'Computer Science',
      batch_year: 2027,
      semester: 7,
      cgpa: 8.72,
      tenth_marks: 91.4,
      twelfth_marks: 89.2,
      backlog_count: 0,
    });
  });

  const expectNothingLeftBehind = () => {
    expect(fake.db.students).toHaveLength(0);
    expect(fake.db.student_academics).toHaveLength(0);
    expect(fake.users.size).toBe(0);
    expect(fake.db.college_records[0].claimed_by_student_id).toBeNull();
  };

  describe('success', () => {
    test('accepts a Gmail address matching the college record', async () => {
      const gmailRecord = fake.addCollegeRecord({ email: 'student.test@gmail.com' });
      const res = await register(payload(gmailRecord, { email: ' Student.Test@Gmail.com ' }));
      expect(res.status).toBe(201);
      expect(res.body.data.email).toBe(gmailRecord.email);
    });

    test('creates the account, student row, academic snapshot and claim', async () => {
      const res = await register(payload(record));

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        success: true,
        data: {
          student_id: expect.any(String),
          usn: '1DM22CS001',
          full_name: 'Aarav Sharma',
          email: 'aarav.sharma@demo.college.edu',
          department: 'Computer Science',
          batch_year: 2027,
        },
      });

      const [student] = fake.db.students;
      expect(student).toMatchObject({ usn: '1DM22CS001', phone: '9876543210', full_name: 'Aarav Sharma' });
      expect(res.body.data.student_id).toBe(student.id);

      // Academics are copied from the college record.
      expect(fake.db.student_academics).toHaveLength(1);
      expect(fake.db.student_academics[0]).toMatchObject({
        student_id: student.id,
        college_record_id: record.id,
        semester: 7,
        cgpa: 8.72,
        tenth_marks: 91.4,
        twelfth_marks: 89.2,
        backlog_count: 0,
      });

      // The record is claimed by this student.
      expect(fake.db.college_records[0].claimed_by_student_id).toBe(student.id);

      // Supabase account: student role, email still unconfirmed.
      const authUser = fake.userByEmail('aarav.sharma@demo.college.edu');
      expect(authUser.app_metadata.role).toBe('student');
      expect(authUser.confirmed).toBe(false);
      expect(student.auth_user_id).toBe(authUser.id);
    });

    test('issues no tokens and never echoes the password', async () => {
      const res = await register(payload(record));
      expect(JSON.stringify(res.body)).not.toMatch(/token|password|StrongPass1/i);
    });

    test('matches the USN case-insensitively and stores the canonical USN', async () => {
      const res = await register(payload(record, { usn: '1dm22cs001' }));
      expect(res.status).toBe(201);
      expect(fake.db.students[0].usn).toBe('1DM22CS001');
    });

    test('normalizes email case and phone formatting', async () => {
      const res = await register(
        payload(record, { email: '  Aarav.Sharma@DEMO.college.edu ', phone: '+91 98765-43210' }),
      );
      expect(res.status).toBe(201);
      expect(fake.db.students[0].phone).toBe('+919876543210');
      expect(fake.db.students[0].email).toBe('aarav.sharma@demo.college.edu');
    });

    test('ignores a client-supplied role by rejecting unknown fields', async () => {
      const res = await register(payload(record, { role: 'admin' }));
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expectNothingLeftBehind();
    });
  });

  describe('rejections', () => {
    test('email domain not allowed -> 400 EMAIL_DOMAIN_NOT_ALLOWED', async () => {
      const res = await register(payload(record, { email: 'aarav@unlisted.example' }));
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EMAIL_DOMAIN_NOT_ALLOWED');
      expectNothingLeftBehind();
    });

    test('a look-alike subdomain is not an allowed domain', async () => {
      const res = await register(payload(record, { email: 'aarav@mail.demo.college.edu' }));
      expect(res.body.error.code).toBe('EMAIL_DOMAIN_NOT_ALLOWED');
    });

    test('USN exists but email differs -> 404 COLLEGE_RECORD_NOT_FOUND', async () => {
      const res = await register(payload(record, { email: 'someone.else@demo.college.edu' }));
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('COLLEGE_RECORD_NOT_FOUND');
      expectNothingLeftBehind();
    });

    test('unknown USN -> 404 COLLEGE_RECORD_NOT_FOUND', async () => {
      const res = await register(payload(record, { usn: '1DM22CS999' }));
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('COLLEGE_RECORD_NOT_FOUND');
    });

    test('record already claimed -> 409 RECORD_ALREADY_CLAIMED', async () => {
      expect((await register(payload(record))).status).toBe(201);

      const second = await register(payload(record, { password: 'AnotherPass1' }));
      expect(second.status).toBe(409);
      expect(second.body.error.code).toBe('RECORD_ALREADY_CLAIMED');
      expect(fake.db.students).toHaveLength(1);
      expect(fake.users.size).toBe(1);
    });

    test('email that already has an account -> 409 EMAIL_ALREADY_REGISTERED', async () => {
      fake.addStaff({ email: record.email, role: 'tpo' });
      const res = await register(payload(record));
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
      expect(fake.db.students).toHaveLength(0);
      expect(fake.db.college_records[0].claimed_by_student_id).toBeNull();
      expect(fake.users.size).toBe(1); // the existing staff account is untouched
    });

    test('Supabase email rate limit -> 429 RATE_LIMITED', async () => {
      fake.faults.add('signUpRateLimit');
      const res = await register(payload(record));
      expect(res.status).toBe(429);
      expect(res.body.error.code).toBe('RATE_LIMITED');
      expectNothingLeftBehind();
    });
  });

  describe('validation', () => {
    test.each([
      ['short password', { password: 'short' }, 'password'],
      ['password over 72 characters', { password: 'x'.repeat(73) }, 'password'],
      ['bad phone', { phone: '12345' }, 'phone'],
      ['bad USN', { usn: 'ab!' }, 'usn'],
      ['bad email', { email: 'not-an-email' }, 'email'],
    ])('%s -> 400 VALIDATION_ERROR naming the field', async (_name, override, field) => {
      const res = await register(payload(record, override));
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details.map((d) => d.field)).toContain(field);
      expectNothingLeftBehind();
    });

    test('missing fields are all reported', async () => {
      const res = await register({});
      expect(res.status).toBe(400);
      expect(res.body.error.details.map((d) => d.field).sort()).toEqual(['email', 'password', 'phone', 'usn']);
    });
  });

  describe('rollback: nothing is left half-created', () => {
    test('academic snapshot fails -> student, claim and auth user are all undone', async () => {
      fake.faults.add('insert:student_academics');
      const res = await register(payload(record));
      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_ERROR');
      expectNothingLeftBehind();
    });

    test('student insert fails -> auth user is deleted', async () => {
      fake.faults.add('insert:students');
      const res = await register(payload(record));
      expect(res.status).toBe(500);
      expectNothingLeftBehind();
    });

    test('setting the role fails -> auth user is deleted', async () => {
      fake.faults.add('setRole');
      const res = await register(payload(record));
      expect(res.status).toBe(500);
      expectNothingLeftBehind();
    });

    test('losing the claim race -> 409 and everything undone', async () => {
      fake.faults.add('lostClaim');
      const res = await register(payload(record));
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('RECORD_ALREADY_CLAIMED');
      expect(fake.db.students).toHaveLength(0);
      expect(fake.db.student_academics).toHaveLength(0);
      expect(fake.users.size).toBe(0);
    });

    test('a failing cleanup does not hide the original error', async () => {
      fake.faults.add('insert:student_academics');
      fake.faults.add('deleteUser');
      const res = await register(payload(record));
      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_ERROR');
    });
  });

  describe('concurrency', () => {
    test('two simultaneous registrations for one record: exactly one wins, the winner keeps a working account', async () => {
      // Hold both requests at the "is this record claimed?" check until both have arrived,
      // so both see it unclaimed and both go on to create an account.
      fake.addBarrier('select:college_records', 2);
      const [a, b] = await Promise.all([register(payload(record)), register(payload(record))]);

      expect([a.status, b.status].sort()).toEqual([201, 409]);
      const loser = a.status === 409 ? a : b;
      expect(loser.body.error.code).toBe('RECORD_ALREADY_CLAIMED');

      expect(fake.db.students).toHaveLength(1);
      expect(fake.db.student_academics).toHaveLength(1);
      expect(fake.users.size).toBe(1); // the winner's auth user must survive the loser's rollback
      expect(fake.db.students[0].auth_user_id).toBe([...fake.users.keys()][0]);
      expect(fake.db.college_records[0].claimed_by_student_id).toBe(fake.db.students[0].id);
    });
  });
});
