import {jest} from '@jest/globals';
import {randomUUID} from 'node:crypto';
const owner=randomUUID(),target=randomUUID(),db=[];
const profile={academics:{cgpa:8,tenth_marks:85,twelfth_marks:70,backlog_count:0},communication_level:3,has_no_internship:true,skills:[],
  projects:[],internships:[],achievements:[],certificate_count:0};
const employer={id:target,name:'Demo',role_title:'Engineer',target_skills:[{skill_id:randomUUID(),importance:'required',skill:{category:'technical',name:'Java'}}],requirements:{
 min_cgpa:7,min_tenth_marks:60,min_twelfth_marks:60,max_backlogs:1,min_communication:3,min_projects:1,min_internships:0,min_certificates:0}};
const ok=data=>({data,error:null});
const ml=jest.fn(async path=>path==='/model/info'?{model_version:'qa'}:{model_version:'qa',score:65,label:'near_ready',probability:.65,factors:{positive:[],negative:[]}});
jest.unstable_mockModule('../src/services/profile.service.js',()=>({getProfile:async()=>profile}));
jest.unstable_mockModule('../src/services/company.service.js',()=>({company:async()=>employer}));
jest.unstable_mockModule('../src/ml/client.js',()=>({mlRequest:ml}));
jest.unstable_mockModule('../src/models/prediction.model.js',()=>({
 latest:async(o,c)=>ok(db.findLast(r=>r.student_id===o && r.company_id===c)),
 detail:async(o,id)=>ok(db.find(r=>r.student_id===o && r.id===id)),
 save:async p=>{const id=randomUUID();db.push({...p,feature_snapshot:p.features,company:employer,id});return ok({id,reused:false});},
 history:async(o,q)=>{const rows=db.filter(r=>r.student_id===o && (!q.company_id||q.company_id===r.company_id)).reverse();return {...ok(rows),count:rows.length};},
 snapshot:async(o,id)=>ok({feature_snapshot:db.find(r=>r.student_id===o&&r.id===id).features}),
 replaceRoadmap:async(o,id,roadmap)=>{db.find(r=>r.student_id===o&&r.id===id).roadmap=roadmap;return ok(roadmap);},
}));
const service=await import('../src/services/prediction.service.js');
test('prediction orchestration reuses, forces, refreshes, orders history and scopes roadmap access',async()=>{
 const run=force=>service.predict(owner,{company_id:target,force});
 const first=await run(false);expect(first.roadmap.source).toBe('fallback');
 const reused=await run(false);expect(reused).toMatchObject({id:first.id,reused:true});
 expect(ml).not.toHaveBeenCalled();expect(first.model_version).toMatch(/^dnn-/);
 const forced=await run(true);expect(forced.id).not.toBe(first.id);
 employer.requirements.min_cgpa=9;
 const changed=await run(false);expect(changed.id).not.toBe(forced.id);expect(changed.score).toBe(forced.score);expect(changed.eligibility.status).toBe('Academically ineligible');
 const history=await service.history(owner,{page:1,page_size:20,company_id:target});expect(history.data.map(r=>r.id)).toEqual([changed.id,forced.id,first.id]);
 expect((await service.regenerate(owner,first.id)).source).toBe('fallback');
 await expect(service.regenerate(randomUUID(),first.id)).rejects.toMatchObject({code:'NOT_FOUND'});
});
