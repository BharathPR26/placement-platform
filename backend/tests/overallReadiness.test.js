import {overallReadiness} from '../src/services/overallReadiness.js';

const profile = {
  academics: {cgpa: 8, backlog_count: 0}, communication_level: 5,
  skills: [], projects: [], internships: [], has_no_internship: true,
};

test('distinguishes missing data from explicitly reported zero experience', () => {
  expect(overallReadiness({...profile, has_no_internship: false}).score).toBeUndefined();
  expect(overallReadiness({...profile, communication_level: null}).missing).toContain('communication level');
  expect(overallReadiness({...profile, academics: null}).score).toBeUndefined();
  expect(overallReadiness(profile)).toMatchObject({score: 35, confirmEmpty: ['skills', 'projects']});
});

test('awards capped points independently of company assessments', () => {
  const names = ['Teamwork','Time Management','Logical Reasoning','Quantitative Aptitude','Problem Solving','Teamwork'];
  const result = overallReadiness({...profile, skills: names.map(name => ({name})), projects:[{},{},{}], internships:[{},{}]});
  expect(result.score).toBe(100);
  expect(result.areas.map(area => area.points)).toEqual([35,30,20,15]);
  expect(result.confirmEmpty).toEqual([]);
});
