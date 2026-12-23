-- User-owned to-do lists and items. This migration is safe to apply once to a
-- new Supabase project using `supabase db push` or the SQL editor.
create table if not exists public.todo_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists todo_lists_user_id_idx on public.todo_lists (user_id);

create table if not exists public.todo_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.todo_lists (id) on delete cascade,
  text text not null check (char_length(btrim(text)) between 1 and 240),
  is_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists todo_items_list_id_idx on public.todo_items (list_id);

alter table public.todo_lists enable row level security;
alter table public.todo_items enable row level security;

drop policy if exists "Users can read their own lists" on public.todo_lists;
create policy "Users can read their own lists"
  on public.todo_lists for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own lists" on public.todo_lists;
create policy "Users can create their own lists"
  on public.todo_lists for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own lists" on public.todo_lists;
create policy "Users can update their own lists"
  on public.todo_lists for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own lists" on public.todo_lists;
create policy "Users can delete their own lists"
  on public.todo_lists for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can read items in their own lists" on public.todo_items;
create policy "Users can read items in their own lists"
  on public.todo_items for select to authenticated
  using (exists (
    select 1 from public.todo_lists as lists
    where lists.id = todo_items.list_id and lists.user_id = (select auth.uid())
  ));

drop policy if exists "Users can create items in their own lists" on public.todo_items;
create policy "Users can create items in their own lists"
  on public.todo_items for insert to authenticated
  with check (exists (
    select 1 from public.todo_lists as lists
    where lists.id = todo_items.list_id and lists.user_id = (select auth.uid())
  ));

drop policy if exists "Users can update items in their own lists" on public.todo_items;
create policy "Users can update items in their own lists"
  on public.todo_items for update to authenticated
  using (exists (
    select 1 from public.todo_lists as lists
    where lists.id = todo_items.list_id and lists.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.todo_lists as lists
    where lists.id = todo_items.list_id and lists.user_id = (select auth.uid())
  ));

drop policy if exists "Users can delete items in their own lists" on public.todo_items;
create policy "Users can delete items in their own lists"
  on public.todo_items for delete to authenticated
  using (exists (
    select 1 from public.todo_lists as lists
    where lists.id = todo_items.list_id and lists.user_id = (select auth.uid())
  ));

grant select, insert, update, delete on public.todo_lists to authenticated;
grant select, insert, update, delete on public.todo_items to authenticated;
