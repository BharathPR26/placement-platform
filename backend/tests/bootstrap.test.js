import { jest } from '@jest/globals';
import request from 'supertest';
import { createFakeSupabase } from './helpers/fakeSupabase.js';

const fake = createFakeSupabase();
jest.unstable_mockModule('../src/config/supabase.js', () => fake.module);
const { createFirstAdmin, BootstrapError } = await import('../src/services/bootstrap.service.js');
const { createApp } = await import('../src/app.js');
const app = createApp();

const input = { email: 'owner@gmail.com', full_name: 'Owner Admin', password: 'OwnerPass123' };

beforeEach(() => fake.reset());

describe('createFirstAdmin (admin bootstrap script)', () => {
  test('creates a confirmed admin who can log in straight away', async () => {
    const admin = await createFirstAdmin(input);
    expect(admin).toMatchObject({ email: 'owner@gmail.com', full_name: 'Owner Admin', role: 'admin' });

    expect(fake.users.size).toBe(1);
    expect(fake.userByEmail('owner@gmail.com')).toMatchObject({ confirmed: true, app_metadata: { role: 'admin' } });
    expect(fake.db.tpo_users).toHaveLength(1);

    const login = await request(app).post('/api/auth/login').send({ email: input.email, password: input.password });
    expect(login.status).toBe(200);
    expect(login.body.data.user).toEqual({ role: 'admin', full_name: 'Owner Admin', student_id: null });
  });

  test('is allowed only once: refuses when an admin already exists', async () => {
    await createFirstAdmin(input);
    await expect(createFirstAdmin({ ...input, email: 'second@gmail.com' })).rejects.toThrow(BootstrapError);
    await expect(createFirstAdmin({ ...input, email: 'second@gmail.com' })).rejects.toThrow(/only be run once/);
    expect(fake.users.size).toBe(1);
  });

  test('a tpo account does not count as an admin', async () => {
    fake.addStaff({ email: 'tpo@college.edu', role: 'tpo' });
    await expect(createFirstAdmin(input)).resolves.toMatchObject({ role: 'admin' });
  });

  test('explains clearly when the email already has an account', async () => {
    fake.addUserWithoutRole({ email: 'owner@gmail.com' });
    await expect(createFirstAdmin(input)).rejects.toThrow(/already exists in Supabase Auth/);
  });

  test('leaves nothing half-created when saving the staff profile fails', async () => {
    fake.faults.add('insert:tpo_users');
    await expect(createFirstAdmin(input)).rejects.toThrow();
    expect(fake.users.size).toBe(0);
    expect(fake.db.tpo_users).toHaveLength(0);
  });
});
