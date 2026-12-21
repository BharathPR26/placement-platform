import {jest} from '@jest/globals';
import request from 'supertest';
import {randomUUID} from 'node:crypto';
import {createFakeSupabase} from './helpers/fakeSupabase.js';

const fake=createFakeSupabase();
jest.unstable_mockModule('../src/config/supabase.js',()=>fake.module);
const skill_id=randomUUID();
const role={id:randomUUID(),is_active:true,name:'Test',role_title:'Developer',
  requirements:{min_cgpa:7,min_tenth_marks:60,min_twelfth_marks:60,max_backlogs:0,
    min_communication:3,min_projects:2,min_internships:0,min_certificates:0},
  target_skills:[{skill_id,importance:'required',skill:{name:'Java',category:'technical'}}]};
const ok=data=>({data,error:null});
jest.unstable_mockModule('../src/models/company.model.js',()=>({
  list:async()=>({...ok([role]),count:1}),one:async id=>ok(id===role.id?role:null)
}));
const profiles=new Map();
jest.unstable_mockModule('../src/models/profile.model.js',()=>({
  numericSupport:async()=>ok([]),
  replaceProfile:async(id,body)=>{profiles.set(id,body);return ok(null);},
  fetchProfile:async id=>ok({...profiles.get(id),academics:fake.db.student_academics.find(a=>a.student_id===id),
    skills:profiles.get(id).skills.map(s=>({...s,skill:{name:'Java',category:'technical'}})),certificates:[]}),
}));
let snapshot;
jest.unstable_mockModule('../src/models/prediction.model.js',()=>({
  latest:async()=>ok(snapshot),
  save:async p=>{snapshot={...p,id:randomUUID(),feature_snapshot:p.features};return ok({id:snapshot.id,reused:false});},
  detail:async(owner,id)=>ok(owner===snapshot.student_id&&snapshot.id===id?snapshot:null)
}));
const {createApp}=await import('../src/app.js');
const app=createApp();
test('a new student can update both scores and save the same company result despite a CGPA gap',async()=>{
  const {email,usn}=fake.addCollegeRecord({cgpa:6.9,backlog_count:0});
  const password='StudentPass123';
  const phone='9876543210';
  await request(app).post('/api/auth/register').send({email,usn,password,phone}).expect(201);
  fake.confirmEmail(email);
  const login=await request(app).post('/api/auth/login').send({email,password}).expect(200);
  const auth='Bearer '+login.body.data.access_token;
  const read=async()=> (await request(app).get('/api/dashboard/readiness').set('Authorization',auth).expect(200)).body.data;
  const update=manual_score=>request(app).put('/api/profile/me').set('Authorization',auth).send({
    skills:[{skill_id,manual_score,level:'advanced'}],phone,communication_level:3,career_interests:[],
    has_no_internship:true,internships:[],projects:[],achievements:[]
  });
  await update(101).expect(400);
  await update(0).expect(200);
  const before=await read();
  await update(90).expect(200);
  const after=await read();
  expect(after.overall_readiness.score).toBeGreaterThan(before.overall_readiness.score);
  expect(after.current_scores[0].score).toBeGreaterThan(before.current_scores[0].score);
  const preview=scores=>request(app).post('/api/dashboard/practice').set('Authorization',auth).send({scores});
  const low=(await preview([{skill:'Java',score:0}]).expect(200)).body.data;
  expect(low).toEqual(before);
  expect((await preview([{skill:'Java',score:90}]).expect(200)).body.data).toEqual(after);
  const voice=(await preview([{skill:'Communication',score:100}]).expect(200)).body.data;
  expect(voice.current_scores[0].score).toBeGreaterThan(after.current_scores[0].score);
  expect(voice.current_scores[0].eligibility).toEqual(after.current_scores[0].eligibility);
  await preview([{skill:'Java',score:101}]).expect(400);
  await preview([{skill:'Java',score:90},{skill:'Java',score:40}]).expect(400);
  await request(app).post('/api/dashboard/practice').send({scores:[]}).expect(401);
  expect(await read()).toEqual(after);
  expect(snapshot).toBeUndefined();
  const saved=await request(app).post('/api/predict').set('Authorization',auth).send({company_id:role.id}).expect(201);
  expect(saved.body.data.score).toBe(after.current_scores[0].score);
  expect(saved.body.data.eligibility.status).toBe('Academically ineligible');
});
