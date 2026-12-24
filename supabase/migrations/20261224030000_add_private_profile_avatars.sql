-- Store profile photos privately. Each authenticated user owns one stable object
-- at <user-id>/avatar; collaborators can read it only while a list is shared.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-avatars',
  'profile-avatars',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_view_profile_avatar(photo_user_id text)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select photo_user_id = (select auth.uid())::text
    or exists (
      -- The viewer owns a list shared with the photo owner.
      select 1
      from public.todo_lists as lists
      join public.list_shares as shares on shares.list_id = lists.id
      where lists.user_id = (select auth.uid())
        and shares.shared_with_user_id::text = photo_user_id
    )
    or exists (
      -- The photo owner owns a list shared with the viewer.
      select 1
      from public.list_shares as viewer_share
      join public.todo_lists as lists on lists.id = viewer_share.list_id
      where viewer_share.shared_with_user_id = (select auth.uid())
        and lists.user_id::text = photo_user_id
    );
$$;

revoke all on function public.can_view_profile_avatar(text) from public, anon;
grant execute on function public.can_view_profile_avatar(text) to authenticated;

drop policy if exists "Users can view connected profile avatars" on storage.objects;
create policy "Users can view connected profile avatars"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'profile-avatars'
    and public.can_view_profile_avatar((storage.foldername(name))[1])
  );

drop policy if exists "Users can upload their own profile avatar" on storage.objects;
create policy "Users can upload their own profile avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'profile-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name = (select auth.uid())::text || '/avatar'
  );

drop policy if exists "Users can replace their own profile avatar" on storage.objects;
create policy "Users can replace their own profile avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'profile-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name = (select auth.uid())::text || '/avatar'
  )
  with check (
    bucket_id = 'profile-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name = (select auth.uid())::text || '/avatar'
  );

drop policy if exists "Users can remove their own profile avatar" on storage.objects;
create policy "Users can remove their own profile avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'profile-avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name = (select auth.uid())::text || '/avatar'
  );

notify pgrst, 'reload schema';
