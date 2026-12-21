import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createQuiz} from './backend/src/ai/questionBank.js';
import {assessments} from './backend/src/ai/assessment.js';
import {generator} from './backend/src/ai/freeGemini.js';
const config={GEMINI_MODEL:'gemini-3.1-flash-lite',GEMINI_API_KEY:'dummy'};
assert.equal(generator(config),null);
assert.equal(generator({...config,GEMINI_FREE_TIER_CONFIRMED:'true',GEMINI_MODEL:'other'}),null);
const build=({levels})=>levels.map((level,i)=>({
  prompt:'Question '+i,level,options:['A','B','C','D'],correct:0,why:'First answer'
}));
const input={skill:'Cloud Fundamentals',level:'intermediate'};
const answers=Array(10).fill(0);
let now=1,seq=0;
const service=assessments(build,()=>String(++seq),()=>now);
for(const [level,counts] of Object.entries({beginner:[6,3,1],intermediate:[3,5,2],advanced:[1,3,6]})){
  const {id,questions,source}=await service.start(level,{...input,level});
  assert.equal(source,'Gemini');
  assert.deepEqual(['Easy','Medium','Difficult'].map(l=>questions.filter(q=>q.level===l).length),counts);
  for(const q of questions)assert.deepEqual(Object.keys(q).sort(),['level','options','prompt']);
  assert.throws(()=>service.submit('other',{id,answers}));
  assert.throws(()=>service.submit(level,{id,answers:[0]}));
  assert.equal(service.submit(level,{id,answers}).score,10);
  assert.throws(()=>service.submit(level,{id,answers}));
  assert.equal((await service.start(level,input)).source,'Question bank');
}
const {id}=await service.start('new',input);
now+=1800001;
assert.throws(()=>service.submit('new',{id,answers}));
for(const bad of [{correct:4},{options:['A','a','C','D']},{prompt:'Question 1'},{level:'Medium'}]){
  const mock=assessments(data=>{const items=build(data);Object.assign(items[0],bad);return items;});
  assert.equal((await mock.start('owner',input)).source,'Question bank');
  await assert.rejects(mock.start('owner',{...input,skill:'Unknown skill'}),/No quiz available/);
}
const limited=assessments(null);
for(let i=0;i<15;i++)await limited.start('student',input);
await assert.rejects(limited.start('student',input),/limit reached/);
console.log('Passed provider gate, simulated generation, validation, fallback, privacy, expiry, replay and limit checks.');
const seed=readFileSync(new URL('./supabase/seed/01_skills.sql',import.meta.url),'utf8');
const catalog=Array.from(seed.matchAll(/\('([^']+)',\s*'(?:technical|soft)'/g),m=>m[1]);
assert.equal(catalog.length,40);
const offline=assessments(null);
for(const skill of catalog){
  const key=new Map(createQuiz(skill).map(q=>[q.prompt,q.answer]));
  for(const level of ['beginner','intermediate','advanced']){
    const attempt=await offline.start(skill,{skill,level});
    assert.equal(attempt.questions.length,10);
    const picks=attempt.questions.map(q=>{
      assert.equal(new Set(q.options).size,4);
      assert.equal('answer' in q,false);
      return q.options.indexOf(key.get(q.prompt));
    });
    assert.equal(offline.submit(skill,{id:attempt.id,answers:picks}).score,10);
  }
}
console.log('All 120 catalog skill/level starts and submissions passed with Gemini disabled.');
