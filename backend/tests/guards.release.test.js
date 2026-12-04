import {jest} from '@jest/globals';
import request from 'supertest';
import {createFakeSupabase} from './helpers/fakeSupabase.js';
const fake=createFakeSupabase();
jest.unstable_mockModule('../src/config/supabase.js',()=>fake.module);
const {createApp}=await import('../src/app.js');
const app=createApp();
test('student cannot read staff lists and staff cannot access student resources',async()=>{
  fake.addStaff({email:'test-tpo@example.edu',role:'tpo'});
  const login=await request(app).post('/api/auth/login').send({email:'test-tpo@example.edu',password:'StaffPass123'});
  const header='Bearer '+login.body.data.access_token;
  for(const path of ['/api/admin/users','/api/profile/me','/api/certificates','/api/predictions/history','/api/dashboard/student']){
    const reply=await request(app).get(path).set('Authorization',header);
    expect(reply.status).toBe(403);
    expect(reply.headers['x-content-type-options']).toBe('nosniff');
  }
});
test('new resources require authentication',async()=>{
 for(const path of ['/api/companies','/api/skills','/api/tpo/students','/api/admin/companies']){
  expect((await request(app).get(path)).status).toBe(401);
 }
});
