-- Add optional due_date column to todo_items for Stretch Goal 4.
alter table public.todo_items
  add column if not exists due_date date;
