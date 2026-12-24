-- Add position column to todo_items for Stretch Goal 5 (drag-and-drop reordering).
alter table public.todo_items
  add column if not exists position integer not null default 0;

with ranked as (
  select id, row_number() over (partition by list_id order by created_at asc) - 1 as pos
  from public.todo_items
)
update public.todo_items as items
set position = ranked.pos
from ranked
where items.id = ranked.id;
