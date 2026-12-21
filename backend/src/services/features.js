import { createHash } from 'node:crypto';

export function assess(profile, company) {
  const a = profile.academics, r = company.requirements;
  const held = new Set(profile.skills.filter(s=>(s.assessed_score ?? s.manual_score)!==0).map(s => s.skill_id));
  const gaps = [];
  function coverage(importance) {
    const targets = company.target_skills.filter(t => t.importance === importance && t.skill.name.toLowerCase()!=='communication').sort((a,b)=>a.skill_id.localeCompare(b.skill_id));
    const missing = targets.filter(t => !held.has(t.skill_id));
    for (const t of missing) gaps.push({gap_type:t.skill.category+'_skill', skill_id:t.skill_id,
      label:t.skill.name, importance, required_value:'present', actual_value:'missing'});
    return targets.length ? 1-missing.length/targets.length : 1;
  }
  const features = {
    cgpa:a.cgpa, tenth_marks:a.tenth_marks, twelfth_marks:a.twelfth_marks, backlog_count:a.backlog_count,
    project_count:profile.projects.length, internship_count:profile.internships.length,
    certificate_count:profile.certificate_count, achievement_count:profile.achievements.length,
    communication_level:profile.communication_level??0, required_skill_match_ratio:coverage('required'),
    preferred_skill_match_ratio:coverage('preferred'), company_min_cgpa:r.min_cgpa,
    company_min_tenth:r.min_tenth_marks, company_min_twelfth:r.min_twelfth_marks,
    company_max_backlogs:r.max_backlogs, company_min_communication:r.min_communication,
    company_min_projects:r.min_projects, company_min_internships:r.min_internships,
    company_min_certificates:r.min_certificates, cgpa_margin:a.cgpa-r.min_cgpa,
    communication_margin:(profile.communication_level??0)-r.min_communication,
  };
  for (const [kind, actual, required] of [
    ['communication',features.communication_level,r.min_communication],['projects',features.project_count,r.min_projects],
    ['internships',features.internship_count,r.min_internships],['certificates',features.certificate_count,r.min_certificates],
    ['cgpa',a.cgpa,r.min_cgpa],['tenth_marks',a.tenth_marks,r.min_tenth_marks],['twelfth_marks',a.twelfth_marks,r.min_twelfth_marks],
    ['backlogs',a.backlog_count,r.max_backlogs],
  ]) {
    if (kind==='backlogs' ? actual>required : actual<required) gaps.push({gap_type:kind,skill_id:null,
      label:kind.replaceAll('_',' '),importance:'required',actual_value:String(actual),required_value:String(required)});
  }
  return {features,gaps};
}

export function inputHash(features, version) {
  return createHash('sha256').update(JSON.stringify([version,Object.values(features)])).digest('hex');
}
