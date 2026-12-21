import {jest} from '@jest/globals';
import request from 'supertest';
import {createFakeSupabase} from './helpers/fakeSupabase.js';
const fake=createFakeSupabase();
jest.unstable_mockModule('../src/config/supabase.js',()=>fake.module);
const cohort=jest.fn(async()=>({data:[],count:0,error:null}));
jest.unstable_mockModule('../src/models/dashboard.model.js',()=>({
  analytics:cohort,students:cohort,unregisteredCount:cohort,latestByCompany:cohort,
}));
const {createApp}=await import('../src/app.js');
const app=createApp();
test('student cannot read staff lists and staff cannot access student resources',async()=>{
  fake.addStaff({email:'test-tpo@example.edu',role:'tpo'});
  const login=await request(app).post('/api/auth/login').send({email:'test-tpo@example.edu',password:'StaffPass123'});
  const header='Bearer '+login.body.data.access_token;
  for(const path of ['/api/admin/users','/api/profile/me','/api/certificates','/api/predictions/history','/api/dashboard/student','/api/dashboard/readiness']){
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

test('department login scopes rows and totals and rejects cross-department access', async()=>{
  const ownerEmail='owner@example.edu';
  const email='cs-office@example.edu';
  fake.addStaff({email:ownerEmail,role:'admin'});
  fake.addCollegeRecord({department:'CSE'});
  fake.addCollegeRecord({department:'ECE'});
  async function login(email){
    const r=await request(app).post('/api/auth/login').send({email,password:'StaffPass123'});
    expect(r.status).toBe(200);
    return 'Bearer '+r.body.data.access_token;
  }
  const owner=await login(ownerEmail);
  const create=payload=>request(app).post('/api/admin/users').set('Authorization',owner).send(payload);
  const account={email,password:'StaffPass123',full_name:'Department Office',role:'department_admin',department:'CSE'};
  expect((await create({...account,role:'admin'})).status).toBe(400);
  expect((await create(account)).status).toBe(201);
  const auth=await login(email);
  const get=(path,token=auth)=>request(app).get('/api/'+path).set('Authorization',token);
  const list=await get('admin/college-records?page_size=1');
  expect(list.status).toBe(200);
  expect(list.body.meta.total).toBe(1);
  expect(list.body.data[0].department).toBe('CSE');
  expect((await get('admin/college-records',owner)).body.meta.total).toBe(2);
  expect((await get('admin/college-records?department=ECE')).status).toBe(400);
  const id='bf11d833-5017-4eca-8ee2-97807dac6a46';
  fake.db.students.push({id,department:'ECE'});
  expect((await get('admin/students/'+id)).status).toBe(404);
  for(const path of ['admin/users','admin/companies','tpo/students?department=ECE','tpo/analytics?department=ECE']){
    expect((await get(path)).status).toBe(403);
  }
  for(const path of ['tpo/students','tpo/analytics']){
    cohort.mockClear();
    expect((await get(path)).status).toBe(200);
    expect(cohort).toHaveBeenCalledWith(expect.objectContaining({department:'CSE'}));
  }
  for(const path of ['users','college-records/import','companies']){
    expect((await request(app).post('/api/admin/'+path).set('Authorization',auth)).status).toBe(403);
  }
});

test('owner corrects an unclaimed demo inbox before registration',async()=>{
  const email='registration-owner@example.edu';
  fake.addStaff({email,role:'admin'});
  const record=fake.addCollegeRecord({email:'test.demo@demo.college.edu'});
  const login=await request(app).post('/api/auth/login').send({email,password:'StaffPass123'});
  const header='Bearer '+login.body.data.access_token;
  const corrected='student.inbox@gmail.com';
  const update=(previous_email,email)=>request(app).put('/api/admin/college-records/'+record.id+'/email')
    .set('Authorization',header).send({previous_email,email});
  expect((await update(record.email,corrected)).status).toBe(200);
  const result=await request(app).post('/api/auth/register').send({usn:record.usn,email:corrected,phone:'9876543210',password:'TestStudentPass123'});
  expect(result.status).toBe(201);
  expect((await update(corrected,'different@gmail.com')).status).toBe(400);
});
