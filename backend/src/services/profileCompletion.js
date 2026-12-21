export function completion(profile) {
  const a=profile.academics??{};
  const present=value=>value!=null&&String(value).trim()!=='';
  const checks=[
    ['name and USN',15,present(profile.full_name)&&present(profile.usn)],
    ['email',10,present(profile.email)],
    ['contact number',15,present(profile.phone)],
    ['department and batch',10,present(profile.department)&&present(profile.batch_year)],
    ['CGPA',15,present(a.cgpa)],
    ['10th marks',10,present(a.tenth_marks)],
    ['12th marks',10,present(a.twelfth_marks)],
    ['backlog information',15,present(a.backlog_count)]
  ];
  return {
    score:checks.reduce((sum,[,weight,ok])=>sum+(ok?weight:0),0),
    missing:checks.filter(([, ,ok])=>!ok).map(([name])=>name)
  };
}
