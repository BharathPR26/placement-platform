// Isolated HTTP checks. No production credentials, live messages or microphone.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {unlink,rmdir} from 'node:fs/promises';
import request from 'supertest';
const host=randomUUID()+'.invalid';
Object.assign(process.env,{
  DOTENV_CONFIG_PATH:join(tmpdir(),host),NODE_ENV:'test',SUPABASE_URL:'https://'+host,
  SUPABASE_ANON_KEY:'fixture',SUPABASE_SERVICE_ROLE_KEY:'fixture',STUDENT_ARCHIVE:'true'
});
await import('./tests/setupEnv.js');
Object.assign(process.env,{GEMINI_FREE_TIER_CONFIRMED:'true',GEMINI_MODEL:'gemini-3.1-flash-lite',GEMINI_API_KEY:'fixture'});
const ratings={fluency:4,grammar:4,vocabulary:4,clarity:4,relevance:4,sentenceFormation:4,organization:4};
let calls=0;
globalThis.fetch=async(url,options)=>{
  assert.equal(new URL(url).hostname,'generativelanguage.googleapis.com');
  assert.equal(options.headers['x-goog-api-key'],'fixture');
  calls++;
  await new Promise(resolve=>setTimeout(resolve,100));
  const answers=[1,2,3].map(question=>({question,speech:true,ratings,strength:'Clear example',improve:'Shorten introduction'}));
  return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({answers})}]}}]});
};
const {supabaseAdmin:db}=await import('./src/config/supabase.js');
const saved=new Map();
const roleFor=id=>id==='dept'?'department_admin':id.startsWith('officer')?'tpo':'student';
db.auth.getUser=async id=>({data:{user:{id,app_metadata:{role:roleFor(id)}}}});
db.rpc=(name,{filters})=>{
  assert.equal(filters.department,'CSE');
  if(name==='tpo_analytics')return {data:{summary:{total_students:1}}};
  assert.equal(name,'cohort_readiness');
  return {select(){return this;},order(){return this;},range(){return {data:[{department:'CSE'}],count:1};}};
};
db.from=table=>({
  criteria:{},select(){return this;},eq(k,v){this.criteria[k]=v;return this;},
  is(){assert.equal(table,'college_records');return this;},
  maybeSingle(){
    const {id,student_id,auth_user_id}=this.criteria;
    if(table==='student_archive')return {data:saved.get(student_id+id)??null};
    assert(['students','tpo_users'].includes(table));
    return {data:{id:auth_user_id,role:roleFor(auth_user_id),full_name:'Demo',department:'CSE'}};
  },
  insert(row){
    assert.equal(table,'student_archive');
    const k=row.student_id+row.id;
    assert(!saved.has(k));saved.set(k,row);return {};
  }
});
const {createApp}=await import('./src/app.js');
const api=request(createApp());
const as=(req,user)=>req.set('Authorization','Bearer '+user);
for(const path of ['/api/tpo/analytics','/api/tpo/students']){
  await as(api.get(path),'dept').expect(200);
  await as(api.get(path).query({department:'ECE'}),'dept').expect(403);
  await as(api.get(path),'student1').expect(403);
}
console.log('Department filters, cross-department denial and student denial passed.');
const drive={company:'Fixture',venue:'Test hall',when:new Date(Date.now()+3600000).toISOString(),message:'Test only'};
const dir=join(tmpdir(),'.placement-predictor',host);
try{
  await api.get('/api/drives').expect(401);
  await as(api.post('/api/drives'),'student1').send(drive).expect(403);
  await as(api.post('/api/drives'),'dept').send(drive).expect(403);
  await as(api.post('/api/drives'),'officer1').send(drive).expect(200);
  const read=async()=> (await as(api.get('/api/drives'),'student1').expect(200)).body.data;
  const [row]=await read();
  assert.equal(row.company,drive.company);
  assert.equal(row.canCancel,false);
  await as(api.delete('/api/drives/'+row.id),'officer2').expect(403);
  await as(api.delete('/api/drives/'+row.id),'officer1').expect(200);
  assert.equal((await read())[0].cancelled,true);
  console.log('Drive publication, visibility, access control and cancellation passed.');
}finally{
  await unlink(join(dir,'drives.json')).catch(e=>{if(e.code!=='ENOENT')throw e;});
  await rmdir(dir).catch(e=>{if(e.code!=='ENOENT')throw e;});
}
const id=randomUUID(),audio=Array(3).fill(Buffer.alloc(160000,12).toString('base64'));
const submit=(user,attempt=id)=>as(api.post('/api/assessments/review'),user)
  .set('Content-Type','application/vnd.placement.interview+json').send(JSON.stringify({id:attempt,audio}));
const responses=await Promise.all([submit('student1').expect(200),submit('student1').expect(200)]);
for(const r of responses)assert.equal(r.body.data.score,80);
await submit('student1').expect(200);
await submit('student1').expect(200);
assert.equal(calls,1);
assert.equal(saved.size,1);
await submit('student1').expect(429);
await submit('student2',randomUUID()).expect(200);
assert.equal(calls,2);
assert.equal(saved.size,2);
console.log('Interview upload, grading, concurrent and saved retries, per-student limits passed.');
