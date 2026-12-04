-- Commit the enum addition before referencing it in the following migration.
alter type public.user_role add value if not exists 'department_admin';
