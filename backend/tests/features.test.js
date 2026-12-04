import {assess,inputHash} from '../src/services/features.js';
test('all numeric gaps disappear at their inclusive thresholds',()=>{
  const profile={academics:{cgpa:6,tenth_marks:59,twelfth_marks:59,backlog_count:2},projects:[],skills:[],internships:[],
    achievements:[],certificate_count:0,communication_level:2};
  const requirements={min_cgpa:7,min_tenth_marks:60,min_twelfth_marks:60,max_backlogs:1,min_communication:3,
    min_projects:1,min_internships:1,min_certificates:1};
  const company={requirements,target_skills:[]};
  expect(assess(profile,company).gaps.map(g=>g.gap_type)).toEqual(['communication','projects','internships','certificates','cgpa','tenth_marks','twelfth_marks','backlogs']);
  const qualified={...profile,academics:{cgpa:7,tenth_marks:60,twelfth_marks:60,backlog_count:1},
    projects:[{}],internships:[{}],certificate_count:1,communication_level:3};
  expect(assess(qualified,company).gaps).toEqual([]);
});
test('feature order, deterministic reuse and skill priority',()=>{
  const profile={academics:{cgpa:8,tenth_marks:80,twelfth_marks:80,backlog_count:0},projects:[],skills:[],internships:[],achievements:[],certificate_count:0,communication_level:3};
  const company={requirements:{min_cgpa:7,min_tenth_marks:60,min_twelfth_marks:60,max_backlogs:0,min_communication:3,min_projects:1,min_internships:0,min_certificates:0},
    target_skills:['preferred','required'].map((importance,i)=>({importance,skill_id:String(i),skill:{name:'Skill '+i,category:'technical'}}))};
  const {features,gaps}=assess(profile,company);
  expect(Object.keys(features)).toHaveLength(21);
  expect(gaps.map(g=>g.importance)).toEqual(['required','preferred','required']);
  expect(inputHash(features,'a')).not.toBe(inputHash(features,'b'));
  expect(inputHash(features,'a')).toBe(inputHash(assess(profile,company).features,'a'));
});
