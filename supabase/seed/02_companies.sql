-- Sprint 1 / Seed 2: 8 sample companies with requirements and target skills (SDD 11.8).
-- All requirement values are ILLUSTRATIVE DEMO DATA, not official company criteria.
-- Depends on 01_skills.sql. Safe to re-run.

insert into public.companies (name, role_title, company_track, description) values
  ('TCS',                      'Assistant System Engineer',      'service', 'Demo data: sample requirements, not official criteria.'),
  ('Infosys',                  'Systems Engineer',               'service', 'Demo data: sample requirements, not official criteria.'),
  ('Accenture',                'Associate Software Engineer',    'service', 'Demo data: sample requirements, not official criteria.'),
  ('Wipro',                    'Project Engineer',               'service', 'Demo data: sample requirements, not official criteria.'),
  ('Capgemini',                'Analyst',                        'service', 'Demo data: sample requirements, not official criteria.'),
  ('Cognizant',                'Programmer Analyst Trainee',     'service', 'Demo data: sample requirements, not official criteria.'),
  ('Zoho',                     'Software Developer',             'product', 'Demo data: sample requirements, not official criteria.'),
  ('L&T Technology Services',  'Engineer Trainee',               'core',    'Demo data: sample requirements, not official criteria.')
on conflict (name) do nothing;

insert into public.company_requirements
  (company_id, min_cgpa, min_tenth_marks, min_twelfth_marks, max_backlogs,
   min_communication, min_projects, min_internships, min_certificates)
select c.id, v.min_cgpa, v.min_tenth, v.min_twelfth, v.max_backlogs,
       v.min_comm, v.min_projects, v.min_internships, v.min_certs
from (values
  ('TCS',                     6.00, 60, 60, 1, 2, 1, 0, 1),
  ('Infosys',                 6.00, 60, 60, 0, 3, 1, 0, 1),
  ('Accenture',               6.50, 65, 65, 0, 3, 1, 0, 1),
  ('Wipro',                   6.00, 60, 60, 1, 2, 1, 0, 0),
  ('Capgemini',               6.00, 60, 60, 0, 3, 1, 0, 1),
  ('Cognizant',               6.00, 60, 60, 0, 3, 1, 0, 1),
  ('Zoho',                    7.00, 70, 70, 0, 3, 2, 0, 1),
  ('L&T Technology Services', 7.00, 65, 65, 0, 3, 2, 1, 1)
) as v(company, min_cgpa, min_tenth, min_twelfth, max_backlogs, min_comm, min_projects, min_internships, min_certs)
join public.companies c on c.name = v.company
on conflict (company_id) do nothing;

insert into public.company_target_skills (company_id, skill_id, importance)
select c.id, s.id, v.importance::public.importance_level
from (values
  ('TCS',        'Data Structures',              'required'),
  ('TCS',        'SQL',                          'required'),
  ('TCS',        'Problem Solving',              'required'),
  ('TCS',        'Python',                       'preferred'),
  ('TCS',        'Quantitative Aptitude',        'preferred'),

  ('Infosys',    'Data Structures',              'required'),
  ('Infosys',    'DBMS',                         'required'),
  ('Infosys',    'Logical Reasoning',            'required'),
  ('Infosys',    'Python',                       'preferred'),
  ('Infosys',    'Java',                         'preferred'),
  ('Infosys',    'Verbal Ability',               'preferred'),

  ('Accenture',  'Object-Oriented Programming',  'required'),
  ('Accenture',  'Cloud Fundamentals',           'required'),
  ('Accenture',  'Teamwork',                     'required'),
  ('Accenture',  'SQL',                          'preferred'),
  ('Accenture',  'Java',                         'preferred'),
  ('Accenture',  'Presentation Skills',          'preferred'),

  ('Wipro',      'Java',                         'required'),
  ('Wipro',      'SQL',                          'required'),
  ('Wipro',      'Problem Solving',              'required'),
  ('Wipro',      'Linux',                        'preferred'),
  ('Wipro',      'Adaptability',                 'preferred'),

  ('Capgemini',  'Data Structures',              'required'),
  ('Capgemini',  'SQL',                          'required'),
  ('Capgemini',  'Teamwork',                     'required'),
  ('Capgemini',  'Cloud Fundamentals',           'preferred'),
  ('Capgemini',  'Time Management',              'preferred'),

  ('Cognizant',  'Object-Oriented Programming',  'required'),
  ('Cognizant',  'SQL',                          'required'),
  ('Cognizant',  'Logical Reasoning',            'required'),
  ('Cognizant',  'Python',                       'preferred'),
  ('Cognizant',  'Quantitative Aptitude',        'preferred'),

  ('Zoho',       'Data Structures',              'required'),
  ('Zoho',       'Algorithms',                   'required'),
  ('Zoho',       'Problem Solving',              'required'),
  ('Zoho',       'Java',                         'preferred'),
  ('Zoho',       'Git',                          'preferred'),
  ('Zoho',       'Critical Thinking',            'preferred'),

  ('L&T Technology Services', 'C',               'required'),
  ('L&T Technology Services', 'Embedded Systems','required'),
  ('L&T Technology Services', 'Problem Solving', 'required'),
  ('L&T Technology Services', 'C++',             'preferred'),
  ('L&T Technology Services', 'Linux',           'preferred'),
  ('L&T Technology Services', 'Teamwork',        'preferred')
) as v(company, skill, importance)
join public.companies c on c.name = v.company
join public.skills    s on s.name = v.skill
on conflict (company_id, skill_id) do nothing;
