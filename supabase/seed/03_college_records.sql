-- Sprint 1 / Seed 3: 30 DEMO college records across 5 departments (SDD 11.8).
-- Entirely fictional. No real student data. Emails use the demo domain
-- demo.college.edu: set ALLOWED_EMAIL_DOMAINS=demo.college.edu to register with them.
-- Safe to re-run (upsert by USN; claimed_by_student_id is never touched).

insert into public.college_records
  (usn, email, full_name, department, batch_year, semester,
   cgpa, tenth_marks, twelfth_marks, backlog_count)
values
  -- Computer Science (8)
  ('1DM22CS001', 'aarav.sharma@demo.college.edu',   'Aarav Sharma',    'Computer Science', 2027, 7, 8.72, 91.40, 89.20, 0),
  ('1DM22CS002', 'diya.patel@demo.college.edu',     'Diya Patel',      'Computer Science', 2027, 7, 9.15, 95.00, 93.60, 0),
  ('1DM22CS003', 'rohan.nair@demo.college.edu',     'Rohan Nair',      'Computer Science', 2027, 7, 7.45, 82.00, 78.50, 0),
  ('1DM22CS004', 'ananya.iyer@demo.college.edu',    'Ananya Iyer',     'Computer Science', 2027, 7, 6.38, 71.20, 68.00, 1),
  ('1DM22CS005', 'kabir.singh@demo.college.edu',    'Kabir Singh',     'Computer Science', 2027, 7, 5.62, 64.80, 61.40, 3),
  ('1DM22CS006', 'meera.reddy@demo.college.edu',    'Meera Reddy',     'Computer Science', 2027, 7, 8.05, 88.60, 84.00, 0),
  ('1DM21CS007', 'vikram.joshi@demo.college.edu',   'Vikram Joshi',    'Computer Science', 2026, 8, 7.10, 79.00, 74.20, 0),
  ('1DM21CS008', 'sneha.kulkarni@demo.college.edu', 'Sneha Kulkarni',  'Computer Science', 2026, 8, 6.80, 75.40, 70.10, 1),
  -- Information Science (6)
  ('1DM22IS001', 'arjun.menon@demo.college.edu',    'Arjun Menon',     'Information Science', 2027, 7, 8.30, 90.20, 86.40, 0),
  ('1DM22IS002', 'pooja.bhat@demo.college.edu',     'Pooja Bhat',      'Information Science', 2027, 7, 7.78, 84.00, 80.60, 0),
  ('1DM22IS003', 'nikhil.rao@demo.college.edu',     'Nikhil Rao',      'Information Science', 2027, 7, 6.55, 70.40, 66.80, 2),
  ('1DM22IS004', 'isha.gupta@demo.college.edu',     'Isha Gupta',      'Information Science', 2027, 7, 9.02, 94.20, 91.00, 0),
  ('1DM22IS005', 'harsh.verma@demo.college.edu',    'Harsh Verma',     'Information Science', 2027, 7, 5.90, 66.00, 62.20, 2),
  ('1DM21IS006', 'tanvi.desai@demo.college.edu',    'Tanvi Desai',     'Information Science', 2026, 8, 7.25, 80.80, 76.40, 0),
  -- Electronics and Communication (6)
  ('1DM22EC001', 'siddharth.kumar@demo.college.edu','Siddharth Kumar', 'Electronics and Communication', 2027, 7, 7.62, 83.40, 79.80, 0),
  ('1DM22EC002', 'kavya.shetty@demo.college.edu',   'Kavya Shetty',    'Electronics and Communication', 2027, 7, 8.48, 89.00, 87.20, 0),
  ('1DM22EC003', 'manish.pandey@demo.college.edu',  'Manish Pandey',   'Electronics and Communication', 2027, 7, 6.12, 68.60, 64.40, 1),
  ('1DM22EC004', 'riya.mishra@demo.college.edu',    'Riya Mishra',     'Electronics and Communication', 2027, 7, 7.05, 77.20, 73.00, 0),
  ('1DM22EC005', 'aditya.hegde@demo.college.edu',   'Aditya Hegde',    'Electronics and Communication', 2027, 7, 5.48, 62.00, 60.20, 4),
  ('1DM21EC006', 'lakshmi.naidu@demo.college.edu',  'Lakshmi Naidu',   'Electronics and Communication', 2026, 8, 8.12, 87.40, 85.00, 0),
  -- AI and Machine Learning (5)
  ('1DM22AI001', 'yash.agarwal@demo.college.edu',   'Yash Agarwal',    'AI and Machine Learning', 2027, 7, 9.31, 96.20, 94.40, 0),
  ('1DM22AI002', 'nisha.thomas@demo.college.edu',   'Nisha Thomas',    'AI and Machine Learning', 2027, 7, 8.66, 92.00, 88.80, 0),
  ('1DM22AI003', 'pranav.kamath@demo.college.edu',  'Pranav Kamath',   'AI and Machine Learning', 2027, 7, 7.20, 80.00, 76.00, 1),
  ('1DM22AI004', 'sana.khan@demo.college.edu',      'Sana Khan',       'AI and Machine Learning', 2027, 7, 6.74, 73.60, 69.20, 0),
  ('1DM22AI005', 'dev.malhotra@demo.college.edu',   'Dev Malhotra',    'AI and Machine Learning', 2027, 7, 5.80, 65.40, 63.00, 2),
  -- Electrical and Electronics (5)
  ('1DM22EE001', 'karthik.pillai@demo.college.edu', 'Karthik Pillai',  'Electrical and Electronics', 2027, 7, 7.88, 85.60, 82.20, 0),
  ('1DM22EE002', 'shreya.jain@demo.college.edu',    'Shreya Jain',     'Electrical and Electronics', 2027, 7, 8.20, 88.00, 85.80, 0),
  ('1DM22EE003', 'abhishek.das@demo.college.edu',   'Abhishek Das',    'Electrical and Electronics', 2027, 7, 6.28, 69.40, 65.60, 1),
  ('1DM22EE004', 'tara.fernandes@demo.college.edu', 'Tara Fernandes',  'Electrical and Electronics', 2027, 7, 7.34, 81.20, 77.40, 0),
  ('1DM21EE005', 'rahul.chavan@demo.college.edu',   'Rahul Chavan',    'Electrical and Electronics', 2026, 8, 5.95, 66.80, 62.60, 2)
on conflict (usn) do update set
  email         = excluded.email,
  full_name     = excluded.full_name,
  department    = excluded.department,
  batch_year    = excluded.batch_year,
  semester      = excluded.semester,
  cgpa          = excluded.cgpa,
  tenth_marks   = excluded.tenth_marks,
  twelfth_marks = excluded.twelfth_marks,
  backlog_count = excluded.backlog_count;
