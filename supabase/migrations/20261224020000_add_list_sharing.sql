-- Share a list with another registered account while keeping list ownership
-- and rename/delete controls exclusive to the owner.
create table if not exists public.list_shares (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.todo_lists (id) on delete cascade,
  shared_with_user_id uuid not null references auth.users (id) on delete cascade,
  shared_with_email text not null,
  created_at timestamptz not null default now(),
  unique (list_id, shared_with_user_id),
  check (char_length(btrim(shared_with_email)) between 3 and 320)
);

create index if not exists list_shares_shared_with_user_id_idx
  on public.list_shares (shared_with_user_id);
create index if not exists list_shares_list_id_idx
  on public.list_shares (list_id);

alter table public.list_shares enable row level security;

create or replace function public.is_todo_list_owner(target_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.todo_lists as lists
    where lists.id = target_list_id and lists.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_access_todo_list(target_list_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.todo_lists as lists
    where lists.id = target_list_id and lists.user_id = (select auth.uid())
  ) or exists (
    select 1 from public.list_shares as shares
    where shares.list_id = target_list_id and shares.shared_with_user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_todo_list_owner(uuid) from public, anon;
revoke all on function public.can_access_todo_list(uuid) from public, anon;
grant execute on function public.is_todo_list_owner(uuid) to authenticated;
grant execute on function public.can_access_todo_list(uuid) to authenticated;

drop policy if exists "Users can read their own lists" on public.todo_lists;
drop policy if exists "Users can read owned and shared lists" on public.todo_lists;
create policy "Users can read owned and shared lists"
  on public.todo_lists for select to authenticated
  using (user_id = (select auth.uid()) or public.can_access_todo_list(id));

drop policy if exists "Users can read items in their own lists" on public.todo_items;
drop policy if exists "Users can create items in their own lists" on public.todo_items;
drop policy if exists "Users can update items in their own lists" on public.todo_items;
drop policy if exists "Users can delete items in their own lists" on public.todo_items;
drop policy if exists "Users can read items in accessible lists" on public.todo_items;
drop policy if exists "Users can create items in accessible lists" on public.todo_items;
drop policy if exists "Users can update items in accessible lists" on public.todo_items;
drop policy if exists "Users can delete items in accessible lists" on public.todo_items;

create policy "Users can read items in accessible lists"
  on public.todo_items for select to authenticated
  using (public.can_access_todo_list(list_id));
create policy "Users can create items in accessible lists"
  on public.todo_items for insert to authenticated
  with check (public.can_access_todo_list(list_id));
create policy "Users can update items in accessible lists"
  on public.todo_items for update to authenticated
  using (public.can_access_todo_list(list_id))
  with check (public.can_access_todo_list(list_id));
create policy "Users can delete items in accessible lists"
  on public.todo_items for delete to authenticated
  using (public.can_access_todo_list(list_id));

create policy "Users can read their own shares and shares they own"
  on public.list_shares for select to authenticated
  using (
    shared_with_user_id = (select auth.uid())
    or public.is_todo_list_owner(list_id)
  );

grant select on public.list_shares to authenticated;

create or replace function public.share_todo_list_with_email(
  target_list_id uuid,
  invited_email text
)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  invited_user_id uuid;
  canonical_email text;
begin
  if (select auth.uid()) is null then
    raise exception 'You must be signed in to share a list';
  end if;
  if not public.is_todo_list_owner(target_list_id) then
    raise exception 'Only the list owner can invite collaborators';
  end if;

  select users.id, users.email
    into invited_user_id, canonical_email
  from auth.users as users
  where lower(users.email) = lower(btrim(invited_email))
  limit 1;

  if invited_user_id is null then
    raise exception 'No account was found for that email address';
  end if;
  if invited_user_id = (select auth.uid()) then
    raise exception 'You already own this list';
  end if;

  insert into public.list_shares (list_id, shared_with_user_id, shared_with_email)
  values (target_list_id, invited_user_id, canonical_email)
  on conflict (list_id, shared_with_user_id) do nothing;
end;
$$;

create or replace function public.remove_todo_list_share(
  target_list_id uuid,
  target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'You must be signed in to manage list shares';
  end if;
  if not public.is_todo_list_owner(target_list_id) then
    raise exception 'Only the list owner can remove collaborators';
  end if;

  delete from public.list_shares as shares
  where shares.list_id = target_list_id
    and shares.shared_with_user_id = target_user_id;
end;
$$;

revoke all on function public.share_todo_list_with_email(uuid, text) from public, anon;
revoke all on function public.remove_todo_list_share(uuid, uuid) from public, anon;
grant execute on function public.share_todo_list_with_email(uuid, text) to authenticated;
grant execute on function public.remove_todo_list_share(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
