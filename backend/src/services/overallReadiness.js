const foundations = ['Problem Solving', 'Quantitative Aptitude', 'Logical Reasoning', 'Teamwork', 'Time Management'];

export function overallReadiness(profile) {
  const { academics, communication_level: communication, skills, projects, internships } = profile;
  const missing = [];
  if (academics?.cgpa == null || academics.backlog_count == null) missing.push('college CGPA and backlog count');
  if (communication == null) missing.push('communication level');
  if (!internships.length && !profile.has_no_internship) missing.push('internship experience or the “I have no internship” option');
  if (missing.length) return { missing };

  const recorded = new Set(skills.map(skill => skill.name));
  const absent = foundations.filter(name => !recorded.has(name));
  const areas = [
    {
      name: 'Foundation skills', max: 35, points: 7 * (foundations.length - absent.length),
      detail: '7 points per recorded skill: ' + foundations.join(', ') + '.',
      action: 'Practise ' + absent[0] + ' and add it to your profile when you can demonstrate it.',
    },
    {
      name: 'Practical experience', max: 30, points: Math.min(projects.length, 2) * 10 + Math.min(internships.length, 1) * 10,
      detail: projects.length + ' projects and ' + internships.length + ' internships recorded. Each of your first two projects and first internship earns 10 points.',
      action: projects.length < 2 ? 'Complete a project and record what you built in your profile.' : 'Apply for an internship where you can use your project skills.',
    },
    {
      name: 'Academics', max: 20, points: Math.round(15 * Math.min(academics.cgpa / 8, 1)) + (academics.backlog_count === 0 ? 5 : 0),
      detail: 'CGPA ' + academics.cgpa + ' earns up to 15 points, reaching full credit at 8. Zero active backlogs earns another 5.',
      action: academics.backlog_count ? 'Plan your next backlog exam with your academic adviser.' : 'Identify one subject where improving your marks could raise your CGPA.',
    },
    {
      name: 'Communication', max: 15, points: communication * 3,
      detail: 'Your self-rating is ' + communication + '/5. Each level earns 3 points.',
      action: 'Practise a two-minute project explanation and ask your trainer for feedback.',
    },
  ];
  const priority = areas.reduce((best, area) => area.max - area.points > best.max - best.points ? area : best);
  const score = areas.reduce((sum, area) => sum + area.points, 0);
  return {
    score, missing, confirmEmpty: [!skills.length && 'skills', !projects.length && 'projects'].filter(Boolean),
    areas: areas.map(({action, ...area}) => area),
    nextStep: score === 100 ? 'Choose a target company to see its specific requirements.' : priority.action,
  };
}
