import {assessments} from '../../backend/src/ai/assessment.js';
let sequence=0;
const quiz=assessments(null,()=>String(++sequence));
import {completion} from '../../backend/src/services/profileCompletion.js';
import {practiceProfile,studentScores} from '../../backend/src/services/studentScores.js';
import {companyReadiness,eligibility} from './scorer.js';
const roles=DEMO_ROLES;
const user={offlineDemo:true,email:'demo@example.org',role:'student',student_id:'offline-demo',full_name:'Demo Student',usn:'DEMO01',department:'CSE',batch_year:2028};
export const useStudentId=()=>user.student_id;
export const useAuth=()=>({user,logout:()=>{window.location.hash='/dashboard';window.location.reload();}});
const skills=DEMO_SKILLS.slice().sort().map(name=>({id:name,name}));
const reports=[];
let profile={...user,academics:{cgpa:6.8,tenth_marks:80,twelfth_marks:75,backlog_count:0},phone:'9999999999',
  communication_level:3,has_no_internship:true,certificates:[],career_interests:['Software engineering'],projects:[],achievements:[],internships:[],
  skills:[{skill_id:'Java',level:'beginner'},{skill_id:'SQL',level:'advanced'}]};
function current(){
  return {...profile,numeric_scores:true,profile_completion:completion(profile)};
}
const scores=(rows=[])=>studentScores(practiceProfile(profile,roles,rows),roles);
const ok=data=>({data,meta:{total:data?.length||0}});
function report(id){
  const target=roles.find(r=>r.id===id);
  if(!target||scores().overall_readiness.missing.length)throw Error('Complete your profile before saving a report.');
  const {score,areas}=companyReadiness(profile,target);
  const factors={positive:[],negative:[]};
  for(const {name,points,max} of areas){
    if(points)factors.positive.push({feature:name,label:name,impact:points/100});
    if(points<max)factors.negative.push({feature:name,label:name,impact:(points-max)/100});
  }
  const gaps=target.target_skills.filter(s=>!profile.skills.some(v=>v.skill_id===s.skill_id)).map(s=>({
    skill_id:s.skill_id,label:s.skill.name,actual_value:'Unrated',required_value:s.importance}));
  const topics=gaps.map(g=>g.label).concat(factors.negative.map(f=>f.label),'Interview practice').slice(0,3);
  const roadmap={source:'fallback',explanation:'Sample plan for '+target.role_title,learning_priorities:topics,
    interview_tips:['Explain a design decision.','Use a specific example.','Describe what you learned.'],
    roadmap:['Review fundamentals','Apply the skill','Build a project example','Rehearse an interview'].map((action,i)=>({
      week:i+1,focus:topics[i%topics.length],actions:[action],practice:['Complete a timed exercise and explain the solution.'],milestone:'Record one improvement.'}))};
  const row={company:target,id:String(reports.length+1),score,model_version:DEMO_MODEL,created_at:new Date().toISOString(),
    label:score>=75?'ready':score>=50?'near_ready':'needs_training',eligibility:eligibility(profile.academics,target.requirements),factors,gaps,roadmap};
  reports.unshift(row);return ok(row);
}
export default {
  async get(path,options){
    switch(path){
      case '/profile/me':return ok(current());
      case '/skills':return ok(skills);
      case '/certificates':return ok(profile.certificates);
      case '/companies':return ok(roles);
      case '/dashboard/readiness':return ok(scores());
      case '/dashboard/student':return ok({...scores(),profile:user,academics:profile.academics,profile_completion:current().profile_completion,
        certificate_count:profile.certificates.length,latest_predictions:reports.filter((r,i)=>reports.findIndex(x=>x.company.id===r.company.id)===i),
        most_recent_prediction:reports[0],history_count:reports.length});
      case '/predictions/history':{
        const start=((options?.params?.page||1)-1)*20;
        return {data:reports.slice(start,start+20),meta:{total:reports.length}};
      }
      default:{
        const row=reports.find(r=>path==='/predictions/'+r.id);
        if(row)return ok(row);
        throw Error('This record is unavailable in the offline demo.');
      }
    }
  },
  async put(path,body){
    if(!['/profile/contact','/profile/portfolio','/profile/me'].includes(path))throw Error('Unavailable offline.');
    if(body.skills&&new Set(body.skills.map(s=>s.skill_id)).size!==body.skills.length)throw Error('Each skill can appear only once.');
    profile={...profile,...body};return ok(current());
  },
  async post(path,body){
    if(path==='/assessments/start')return ok(await quiz.start(user.student_id,body));
    if(path==='/assessments/submit')return ok(quiz.submit(user.student_id,body));
    if(path==='/dashboard/student')return ok({... (await this.get(path)).data,...scores(body.scores)});
    if(path==='/dashboard/practice')return ok(scores(body.scores));
    if(path==='/predict')return report(body.company_id);
    throw Error('Document uploads require a live account. No file was sent.');
  }
};