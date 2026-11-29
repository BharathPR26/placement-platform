-- Sprint 1 / Migration 2: canonical tables (SDD 11.2)
-- Order matters: students exists before college_records (claimed_by_student_id FK).

create table public.students (
  id                  uuid primary key default gen_random_uuid(),
  auth_user_id        uuid not null unique references auth.users (id) on delete cascade,
  usn                 text not null unique,
  full_name           text not null,
  email               text not null unique check (email = lower(email)),
  phone               text not null,
  department          text not null,
  batch_year          int  not null,
  communication_level smallint check (communication_level between 1 and 5),
  career_interests    text[] not null default '{}',
  has_no_internship   boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table public.college_records (
  id                    uuid primary key default gen_random_uuid(),
  usn                   text not null unique,
  email                 text not null unique check (email = lower(email)),
  full_name             text not null,
  department            text not null,
  batch_year            int  not null,
  semester              int  not null check (semester between 1 and 12),
  cgpa                  numeric(4,2) not null check (cgpa between 0 and 10),
  tenth_marks           numeric(5,2) not null check (tenth_marks between 0 and 100),
  twelfth_marks         numeric(5,2) not null check (twelfth_marks between 0 and 100),
  backlog_count         int  not null default 0 check (backlog_count >= 0),
  claimed_by_student_id uuid unique references public.students (id) on delete set null,
  imported_at           timestamptz not null default now(),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create table public.student_academics (
  id                uuid primary key default gen_random_uuid(),
  student_id        uuid not null unique references public.students (id) on delete cascade,
  college_record_id uuid not null references public.college_records (id),
  semester          int  not null check (semester between 1 and 12),
  cgpa              numeric(4,2) not null check (cgpa between 0 and 10),
  tenth_marks       numeric(5,2) not null check (tenth_marks between 0 and 100),
  twelfth_marks     numeric(5,2) not null check (twelfth_marks between 0 and 100),
  backlog_count     int  not null default 0 check (backlog_count >= 0),
  synced_at         timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create table public.skills (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  category   public.skill_category not null,
  aliases    text[] not null default '{}',
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.student_skills (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  skill_id   uuid not null references public.skills (id) on delete restrict,
  level      public.skill_level not null default 'beginner',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, skill_id)
);

create table public.student_projects (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students (id) on delete cascade,
  title       text not null,
  description text,
  tech_stack  text[] not null default '{}',
  project_url text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.student_internships (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references public.students (id) on delete cascade,
  company_name    text not null,
  role_title      text not null,
  duration_months int  not null check (duration_months >= 1),
  description     text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.student_achievements (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references public.students (id) on delete cascade,
  achievement_type public.achievement_type not null,
  title            text not null,
  description      text,
  achieved_on      date,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.student_certificates (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references public.students (id) on delete cascade,
  title            text not null,
  certificate_type public.certificate_type not null,
  storage_path     text not null unique,  -- storage path only, never a URL (ADG 9)
  file_name        text not null,
  mime_type        text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes       int  not null check (size_bytes between 1 and 5242880),
  uploaded_at      timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.companies (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  role_title    text not null,
  company_track public.company_track not null default 'other',
  description   text,
  is_active     boolean not null default true,  -- companies are deactivated, never deleted
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.company_requirements (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null unique references public.companies (id) on delete cascade,
  min_cgpa           numeric(4,2) not null default 0 check (min_cgpa between 0 and 10),
  min_tenth_marks    numeric(5,2) not null default 0 check (min_tenth_marks between 0 and 100),
  min_twelfth_marks  numeric(5,2) not null default 0 check (min_twelfth_marks between 0 and 100),
  max_backlogs       int  not null default 0 check (max_backlogs >= 0),
  min_communication  smallint not null default 1 check (min_communication between 1 and 5),
  min_projects       int  not null default 0 check (min_projects >= 0),
  min_internships    int  not null default 0 check (min_internships >= 0),
  min_certificates   int  not null default 0 check (min_certificates >= 0),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table public.company_target_skills (
  id         uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  skill_id   uuid not null references public.skills (id) on delete restrict,
  importance public.importance_level not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, skill_id)
);

-- Immutable history: created_at only, no updated_at (SDD 11.2).
create table public.predictions (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references public.students (id) on delete cascade,
  company_id       uuid not null references public.companies (id) on delete restrict,
  score            numeric(5,2) not null check (score between 0 and 100),
  label            public.prediction_label not null,
  probability      numeric(6,5) not null check (probability between 0 and 1),
  model_version    text not null,
  feature_snapshot jsonb not null,
  input_hash       text not null,
  factors          jsonb not null,
  created_at       timestamptz not null default now()
);

create table public.prediction_gaps (
  id             uuid primary key default gen_random_uuid(),
  prediction_id  uuid not null references public.predictions (id) on delete cascade,
  gap_type       public.gap_type not null,
  skill_id       uuid references public.skills (id),
  label          text not null,
  importance     public.importance_level not null,
  required_value text,
  actual_value   text,
  created_at     timestamptz not null default now()
);

create table public.roadmaps (
  id                  uuid primary key default gen_random_uuid(),
  prediction_id       uuid not null unique references public.predictions (id) on delete cascade,
  student_id          uuid not null references public.students (id) on delete cascade,
  explanation         text  not null,
  roadmap             jsonb not null,
  interview_tips      jsonb not null,
  learning_priorities jsonb not null,
  source              public.roadmap_source not null,
  model_name          text,
  generated_at        timestamptz not null default now(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table public.tpo_users (
  id           uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  full_name    text not null,
  email        text not null unique check (email = lower(email)),
  role         public.user_role not null check (role in ('tpo'::public.user_role, 'admin'::public.user_role)),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
