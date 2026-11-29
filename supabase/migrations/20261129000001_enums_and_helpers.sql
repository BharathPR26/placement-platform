-- Sprint 1 / Migration 1: enum types and shared helper functions (SDD 11.1)

create type public.user_role        as enum ('student', 'tpo', 'admin');
create type public.skill_category   as enum ('technical', 'soft');
create type public.skill_level      as enum ('beginner', 'intermediate', 'advanced');
create type public.importance_level as enum ('required', 'preferred');
create type public.achievement_type as enum ('hackathon', 'competition', 'award', 'other');
create type public.certificate_type as enum ('course', 'internship', 'workshop', 'hackathon', 'other');
create type public.company_track    as enum ('service', 'product', 'core', 'other');
create type public.prediction_label as enum ('ready', 'near_ready', 'needs_training');
create type public.gap_type         as enum (
  'technical_skill', 'soft_skill', 'communication', 'projects', 'internships',
  'certificates', 'cgpa', 'tenth_marks', 'twelfth_marks', 'backlogs'
);
create type public.roadmap_source   as enum ('gemini', 'fallback');

-- Maintains updated_at on every mutable table (trigger attached in migration 3).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
