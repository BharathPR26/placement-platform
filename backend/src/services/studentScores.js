import {overallReadiness,companyReadiness,eligibility} from './overallReadiness.js';
export function studentScores(profile,targets){
  const overall=overallReadiness(profile,targets);
  overall.entries=Object.fromEntries(['projects','internships','certificates','achievements'].map(k=>[k,profile[k]?.length||0]));
  const live=overall.missing.length?[]:targets.filter(t=>t.is_active!==false&&t.requirements&&t.target_skills.length).map(t=>{
    const {score,areas,evidence,model_version}=companyReadiness(profile,t);
    const required=new Set(t.target_skills.map(row=>row.skill.name));
    required.add('Communication');
    required.add('Quantitative Aptitude');
    const skills=overall.skills.filter(s=>required.has(s.name)).map(({name,score})=>({name,score,importance:['Communication','Quantitative Aptitude'].includes(name)?'required':t.target_skills.find(s=>s.skill.name===name)?.importance}))
      .sort((a,b)=>Number(b.importance==='required')-Number(a.importance==='required')||(a.score??-1)-(b.score??-1));
    return {company:{id:t.id,name:t.name,role:t.role_title},score,areas,evidence,model_version,skills,
      eligibility:eligibility(profile.academics,t.requirements)};
  });
  return {current_scores:live,overall_readiness:overall};
}

// Browser scores are unverified. Never forward this merged profile to persistence.
export function practiceProfile(profile,targets,scores){
  const key=name=>name.trim().toLowerCase().replace(/\s+/g,' ').replace(/^communication skills$/,'communication');
  const values=new Map(scores.map(({skill,score})=>[key(skill),score]));
  const skills=new Map(profile.skills.map(s=>[s.skill_id,s]));
  for(const role of targets){
    for(const {skill_id,skill} of role.target_skills){
      if(values.has(key(skill.name))){
        skills.set(skill_id,{...skills.get(skill_id),skill_id,name:skill.name,assessed_score:values.get(key(skill.name))});
      }
    }
  }
  return {...profile,skills:[...skills.values()],
    aptitude_score:profile.aptitude_score??values.get('quantitative aptitude')??values.get('aptitude'),
    communication_level:values.has('communication')?values.get('communication')/20:profile.communication_level};
}

