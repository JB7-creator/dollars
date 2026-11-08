-- ============================================================================
-- BOSS patch 0003 — PROFILE PICTURE (Supabase Storage)
-- Project: https://cxhprqxeagyohooiilfc.supabase.co
-- Run in the SQL editor AFTER 0001 and 0002. Safe to re-run.
-- ============================================================================

-- The bucket: public read (pictures are meant to be shown), private write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

-- Only the owner may write into their own folder: avatars/<their auth.uid>/...
drop policy if exists "avatars_own_write" on storage.objects;
create policy "avatars_own_write"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "avatars_own_update" on storage.objects;
create policy "avatars_own_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "avatars_own_delete" on storage.objects;
create policy "avatars_own_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Anyone may read an avatar (they are public, like a GitHub profile photo).
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
  on storage.objects for select
  using (bucket_id = 'avatars');

-- Where the app stores the resulting public URL.
alter table public.profiles add column if not exists avatar_url text not null default '';

-- VERIFY: you should see one row, public = true.
select id, public, file_size_limit from storage.buckets where id = 'avatars';
