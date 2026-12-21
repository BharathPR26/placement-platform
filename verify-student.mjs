// Pure offline checks. No server, environment file, Supabase client or external service.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {quizzes,createQuiz,grade} from './backend/src/ai/questionBank.js';
import {difficulty} from './frontend/src/pages/questions.js';
import {problems} from './frontend/src/pages/problems.js';
import {studentScores,practiceProfile} from './backend/src/services/studentScores.js';
import {version} from './backend/src/services/overallReadiness.js';
const marks=[6,6,6,10,10,10,12,12,12,16];
const seed=readFileSync(new URL('./supabase/seed/01_skills.sql',import.meta.url),'utf8');
const catalog=Array.from(seed.matchAll(/\('([^']+)',\s*'(?:technical|soft)'/g),m=>m[1]);
assert.equal(catalog.length,40);
for(const skill of catalog)assert.ok(quizzes.includes(skill),skill);
assert.ok(createQuiz('Communication Skills'));
assert.equal(createQuiz('UnlistedExample'),null);
for(const skill of quizzes){
  const items=createQuiz(skill);
  assert.equal(new Set(items.map(q=>q.prompt)).size,10);
  assert.deepEqual(items.map(q=>q.marks),Array(10).fill(1));
  for(const q of items){
    assert.equal(new Set(q.options).size,4);
    assert.ok(q.options.includes(q.answer)&&q.why.length>10);
  }
  for(let bits=0;bits<1024;bits++){
    const correct=i=>(bits&(1<<i))!==0;
    const responses=items.map((q,i)=>correct(i)?q.answer:q.options.find(o=>o!==q.answer));
    const result=grade(items,responses);
    assert.equal(result.score,marks.reduce((v,m,i)=>v+(correct(i)?1:0),0));
    assert.equal(result.missed.length,items.filter((_,i)=>!correct(i)).length);
  }
}
console.log('Passed 410 question structure checks and 41984 grading patterns.');
function slices(a){
  return Array.from(a,(_,i)=>Array.from(a.slice(i),(_,n)=>a.slice(i,i+n+1))).flat();
}
const sum=a=>a.reduce((v,x)=>v+x,0);
const references=[
  a=>sum(a.filter(x=>x%2===0)),
  a=>a.find(x=>x<0)??null,
  a=>(a.match(/[aeiou]/gi)||[]).length,
  a=>[...new Set(a)].sort((x,y)=>y-x)[1]??null,
  a=>a.some((x,i)=>a.slice(i+1).includes(-x)),
  a=>[...a].find(x=>a.indexOf(x)===a.lastIndexOf(x))??null,
  a=>Math.max(...slices(a).map(sum)),
  a=>{while(/\(\)|\[\]|\{\}/.test(a))a=a.replace(/\(\)|\[\]|\{\}/g,'');return !a;},
  a=>Math.max(0,...slices(a).filter(x=>new Set(x).size===x.length).map(x=>x.length)),
  a=>slices(a).filter(x=>sum(x)===0).length
];
let checks=0;
assert.equal(problems.length,10);
problems.forEach(([,cases],i)=>{
  assert.equal(difficulty(i).marks,marks[i]);
  for(const [input,expected] of cases){assert.equal(references[i](input),expected);checks++;}
});
console.log('Passed '+checks+' coding examples across 10 exercises.');
const sql=readFileSync(new URL('./supabase/seed/02_companies.sql',import.meta.url),'utf8');
const names=['min_cgpa','min_tenth_marks','min_twelfth_marks','max_backlogs','min_communication','min_projects','min_internships','min_certificates'];
const roles=[...sql.matchAll(/\('([^']+)',\s+([\d.]+(?:,\s+\d+){7})\)/g)].map(([,name,values])=>({
  name,id:name,requirements:Object.fromEntries(names.map((key,j)=>[key,Number(values.split(',')[j])])),target_skills:[]
}));
for(const [,company,name,importance] of sql.matchAll(/\('([^']+)',\s*'([^']+)',\s*'(preferred|required)'\)/g)){
  roles.find(r=>r.name===company).target_skills.push({skill_id:name,skill:{name},importance});
}
assert.equal(roles.length,8);
const profile={academics:{cgpa:6.8,tenth_marks:80,twelfth_marks:75,backlog_count:0},communication_level:3,
  has_no_internship:true,projects:[],internships:[],certificates:[],achievements:[],skills:[{skill_id:'Java',level:'beginner'},{skill_id:'SQL',level:'advanced'}]};
function report(p,rows=[]){
  const data=studentScores(practiceProfile(p,roles,rows),roles);
  return {overall:data.overall_readiness.score,...Object.fromEntries(data.current_scores.map(r=>[r.company.name,r.score]))};
}
const base=report(profile);
for(const flag of [false,null,undefined]){
  const empty={...profile,has_no_internship:flag,internships:[]};
  assert.deepEqual(report(empty),base);
  assert.deepEqual(report({...empty,internships:null}),base);
  assert.equal(studentScores(empty,roles).current_scores.length,8);
  assert.deepEqual(studentScores(empty,roles).overall_readiness.missing,[]);
}
console.log('Optional internship status passed across overall and eight company scores.');
const advanced={...profile,skills:profile.skills.map(s=>({...s,level:'advanced'}))};
const changed=report(advanced);
assert.ok(changed.overall>base.overall&&changed.Wipro>base.Wipro);
assert.equal(changed.TCS,base.TCS);
assert.deepEqual(report({...advanced,academics:{cgpa:4,tenth_marks:30,twelfth_marks:35,backlog_count:3}}),changed);
const project={title:'Internship portal',tech_stack:['PostgreSQL']};
const built=report({...advanced,projects:[project]});
assert.ok(built.TCS>changed.TCS);
assert.deepEqual(built,report({...advanced,projects:[project,project]}));
assert.equal(report({...advanced,projects:[{title:'JavaScript game'}]}).Wipro,changed.Wipro);
const answers=createQuiz('Data Structures');
const attempt=n=>report(advanced,[{skill:'Data Structures',score:grade(answers,answers.slice(0,n).map(q=>q.answer)).score*10}]);
assert.ok(attempt(10).overall>attempt(6).overall);
assert.deepEqual(report(advanced),changed);
const missing=studentScores({...advanced,communication_level:null},roles);
assert.equal(missing.current_scores.length,8);
assert.deepEqual(missing.overall_readiness.missing,[]);
assert.ok(missing.overall_readiness.score<changed.overall);
assert.deepEqual(report({...advanced,has_no_internship:false}),changed);
assert.deepEqual(studentScores(advanced,[...roles,{...roles[0],is_active:false}]),studentScores(advanced,roles));
assert.deepEqual(report(advanced,[{skill:'Unlisted skill',score:100}]),changed);
assert.deepEqual(report({...advanced,internships:[{company_name:'Example',role_title:'Engineer',description:'Java'}]}),
  report({...advanced,internships:Array(2).fill({company_name:'Example',role_title:'Engineer',description:'Java'})}));
const checkedSkills=new Set([...catalog,...quizzes,'Problem Solving','Communication']);
for(const skill of checkedSkills){
  let prev;
  for(let score=0;score<=100;score++){
    const current=report(advanced,[{skill,score}]);
    for(const k of Object.keys(current)){
      assert.ok(current[k]>=0&&current[k]<=100&&(!prev||current[k]>=prev[k]),skill+' '+k+' '+score);
    }
    prev=current;
  }
}
console.log('Passed '+checkedSkills.size*101+' profile variations on '+version+' across eight roles and overall.');
for(const [action,r] of Object.entries({before:base,advanced:changed,perfectQuiz:attempt(10),sixCorrect:attempt(6),reset:report(advanced),project:built})){
  console.log(action,'overall',r.overall,'TCS',r.TCS,'Wipro',r.Wipro);
}

const coding=readFileSync(new URL('./frontend/src/pages/Coding.jsx',import.meta.url),'utf8');
const workerSource=JSON.parse(coding.match(/const source=(".+");/)[1]);
const {runInNewContext}=await import('node:vm');
// Only fixed reference answers from this file are used here, never student code.
for(const [i,reference] of references.entries()){
  const inputs=problems[i][1].map(([x])=>x);
  const data={code:'const sum='+sum.toString()+';const slices='+slices.toString()+';return ('+reference.toString()+')(input);',inputs};
  let answer;
  runInNewContext(workerSource+';onmessage({data})',{data,postMessage:value=>{answer=value;}},{timeout:1000});
  assert.deepEqual(Array.from(answer),problems[i][1].map(([,expected])=>expected));
}
console.log('Ten fixed JavaScript reference solutions passed the worker scoring logic.');
