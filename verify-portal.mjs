import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {archive,snapshot} from './backend/src/services/archive.js';
import {authorize} from './backend/src/middlewares/authorize.js';
import {plan} from './frontend/src/services/plan.js';
globalThis.fetch=()=>{throw Error('Offline checks only');};
const rows=[];
const db={from(name){
  assert.equal(name,'student_archive');
  return {
    insert(r){if(rows.some(x=>x.id===r.id&&x.student_id===r.student_id))return {error:{code:'23505'}};
      rows.push(r);return {};},
    select(){return this;},
    eq(field,value){assert.equal(field,'student_id');this.owner=value;return this;},
    order(){return this;},
    range(a,b){return {data:rows.filter(r=>r.student_id===this.owner).slice(a,b+1)};}
  };
}};
const store=archive(db,true),off=archive(db,false);
const quiz={skill:'Java',score:0,source:'Question bank',level:'mixed',missed:['feedback']};
assert.equal(await off.grade('a','quiz',quiz),quiz);
assert.equal(rows.length,0);
assert.equal((await store.grade('a','quiz',quiz)).archived,true);
assert.equal(rows[0].payload.score,0);
assert.equal(rows[0].payload.missed,undefined);
assert.equal((await archive({},true).grade('a','quiz',quiz)).archived,false);
const row={id:crypto.randomUUID(),date:Date.now(),score:45,details:{practice:true,skills:[],areas:[],weeks:plan({skills:[],areas:[]}),model_version:'dnn'}};
assert.throws(()=>snapshot.parse({...row,student_id:'b'}));
assert.throws(()=>snapshot.parse({...row,score:123}));
await store.save('a',snapshot.parse(row));
await store.save('a',{...row,score:60});
assert.equal((await store.list('a',1))[1].payload.score,45);
assert.equal((await store.list('b',1)).length,0);
await assert.rejects(store.list('',1));
await assert.rejects(off.list('a',1));
console.log('Archive checks passed: disabled mode, zero marks, failed backup, validation, isolation and unchanged history.');
const fixtures={
  'services/dashboard.service.js':'export const analytics=q=>q,students=q=>({data:q});',
  'services/company.service.js':'export const companies=()=>{};',
  'services/admin.service.js':'export const list=()=>{};',
  'services/profile.service.js':'export const getProfile=(id,department)=>({id,department});'
};
registerHooks({load(url,ctx,next){
  for(const [path,source] of Object.entries(fixtures))if(url.endsWith('/backend/src/'+path))return {format:'module',source,shortCircuit:true};
  return next(url,ctx);
}});
const dashboard=await import('./backend/src/controllers/dashboard.controller.js');
const admin=await import('./backend/src/controllers/admin.controller.js');
const res={status(){return this;},json(body){return body.data;}};
const req=(role,department,query={})=>({user:{role,department},validated:{params:{id:'sample'},query}});
for(const role of ['student','tpo','admin','department_admin']){
  const allowed=authorize('tpo','admin','department_admin')(req(role),res,error=>!error);
  assert.equal(allowed,role!=='student');
  assert.equal(authorize('admin')(req(role),res,error=>!error),role==='admin');
}
for(const handler of [dashboard.analytics,dashboard.students]){
  for(const role of ['admin','tpo'])assert.deepEqual(await handler(req(role,null,{department:'ISE'}),res),{department:'ISE'});
  assert.deepEqual(await handler(req('department_admin','CSE'),res),{department:'CSE'});
  await assert.rejects(handler(req('department_admin','CSE',{department:'ISE'}),res),{code:'FORBIDDEN'});
  await assert.rejects(handler(req('department_admin',''),res),{code:'FORBIDDEN'});
}
await assert.rejects(admin.studentProfile(req('department_admin',null),res),{code:'FORBIDDEN'});
assert.equal((await admin.studentProfile(req('department_admin','CSE'),res)).department,'CSE');
console.log('Staff checks passed: role guards, department scoping, analytics, student lists and profile restrictions.');
