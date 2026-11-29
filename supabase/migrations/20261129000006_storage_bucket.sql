-- Sprint 1 / Migration 6: private storage bucket for certificates (SDD 11.5)
-- Object path convention: {auth_user_id}/{uuid}.{ext}
-- No policies are created on storage.objects: anonymous and signed-in users get no
-- direct access. The backend (service role) uploads, deletes and issues signed URLs.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'certificates',
  'certificates',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public             = false,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
