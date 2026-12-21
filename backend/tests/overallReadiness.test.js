import {overallReadiness,companyReadiness,eligibility} from '../src/services/overallReadiness.js';
import {readFileSync} from 'node:fs';

const profile = {
  academics: {cgpa:8,tenth_marks:80,twelfth_marks:80,backlog_count:0},communication_level:5,
  skills:[],projects:[],internships:[],has_no_internship:true,certificates:[],achievements:[],
};
const role={target_skills:[{skill_id:'sql',skill:{name:'SQL'},importance:'required'}],
  requirements:{min_communication:3,min_projects:2,min_internships:0,min_certificates:0,
    min_cgpa:7,min_tenth_marks:60,min_twelfth_marks:60,max_backlogs:0}};
const other={...role,target_skills:[{skill_id:'java',skill:{name:'Java'},importance:'preferred'}]};
const withScore=manual_score=>({...profile,skills:[{skill_id:'sql',manual_score,level:'advanced'}]});
test('distinguishes missing information and confirmed zero experience',()=>{
  expect(overallReadiness({...profile,has_no_internship:false},[role]).score).toBe(overallReadiness(profile,[role]).score);
  expect(overallReadiness({...profile,communication_level:null},[role]).missing).toEqual([]);
  expect(overallReadiness(profile,[]).score).toBeUndefined();
  expect(overallReadiness(profile,[role]).confirmEmpty).toEqual(['skills','projects']);
});
test('academics change only eligibility, including exact cutoffs',()=>{
  const low={...profile,academics:{cgpa:6.9,tenth_marks:30,twelfth_marks:25,backlog_count:1}};
  expect(eligibility(low.academics,role.requirements).reasons).toHaveLength(4);
  expect(eligibility({...profile.academics,cgpa:7},role.requirements).reasons).toEqual([]);
  expect(companyReadiness(low,role).score).toEqual(companyReadiness(profile,role).score);
  expect(overallReadiness(low,[role]).score).toEqual(overallReadiness(profile,[role]).score);
});
test('both sets of network weights are monotone and skill updates are role specific',()=>{
  const models=JSON.parse(readFileSync(new URL('../src/ml/readiness.json',import.meta.url)));
  for(const layers of Object.values(models)) for(const layer of layers)
    expect(layer.w.flat().every(n=>Number.isFinite(n)&&n>=0)).toBe(true);
  let prev=[0,0];
  for(let i=0;i<=100;i++){
    const p=withScore(i);
    const scores=[companyReadiness(p,role).score,overallReadiness(p,[role,other]).score];
    scores.forEach((score,k)=>expect(score).toBeGreaterThanOrEqual(prev[k]));
    expect(companyReadiness(p,other).score).toBe(companyReadiness(profile,other).score);
    prev=scores;
  }
  expect(companyReadiness(withScore(100),role).score).toBeGreaterThan(companyReadiness(withScore(0),role).score);
});
test('project relevance, duplicate protection and score caps',()=>{
  const p=withScore(100);
  const a={title:'One',tech_stack:['SQL']},b={title:'Two',tech_stack:['SQL']};
  const points=projects=>companyReadiness({...p,projects},role).score;
  expect(points([a])).toBeGreaterThan(points([]));
  expect(points([a,a])).toBe(points([a]));
  expect(points([{title:'Unrelated'}])).toBe(points([]));
  const full={...p,aptitude_score:100,projects:[a,b],internships:[{company_name:'SQL',role_title:'Dev'}],
    achievements:['SQL 1','SQL 2','SQL 3'].map(title=>({title})),certificates:['A','B','C'].map(title=>({title}))};
  expect(companyReadiness(full,role).score).toBe(100);
  expect(overallReadiness(full,[role]).score).toBe(100);
});

test('ranks skill gaps and distinguishes an unrated skill from a zero',()=>{
  const before=overallReadiness(profile,[role,other]);
  expect(before.skills[0]).toMatchObject({name:'SQL',score:null,roles:1});
  expect(overallReadiness(withScore(0),[role,other]).skills[0].score).toBe(0);
  const after=overallReadiness(withScore(100),[role,other]);
  expect(after.skills[0].name).toBe('Java');
  expect(after.skills.find(s=>s.name==='SQL').remaining).toBe(0);
  expect(after.skills.find(s=>s.name==='Communication')).toMatchObject({score:100,roles:2});
});
