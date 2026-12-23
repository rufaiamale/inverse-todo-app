# Daymark To-do List

A small responsive to-do list app built with React, TypeScript, and Vite. This repository is being developed phase by phase from the accompanying product roadmap. The current screen is a static foundation preview; authentication and saved list/item actions are not implemented yet.

## Local setup

1. Install Node.js (current LTS) and npm.
2. Copy `.env.example` to `.env` and fill in the Supabase URL and public anon/publishable key. Never use a service-role key in a `VITE_` variable.
3. Run `npm install`.
4. Run `npm run dev` and open the local URL Vite prints.
5. Run `npm run build` to create the production bundle in `dist/`.

## Deployment

The app is intended for static hosting such as Vercel. Connect the repository, use `npm run build` as the build command, and `dist` as the output directory. Add the public Supabase environment variables in the hosting provider when database integration is implemented. Configure Supabase Auth production URLs in the later authentication/deployment phases.

## Supabase database setup

The schema and row-level security policies are in `supabase/migrations/20261223000000_create_todo_tables.sql`. Install the Supabase CLI, link this project to the intended Supabase project, then run `supabase db push`; alternatively, review and apply the migration in the Supabase SQL editor. The migration creates `todo_lists` and `todo_items`, enables RLS, and restricts list/item access to the authenticated owner. Item ownership is checked through its parent list.

For local client setup, put the project URL and public anon/publishable key in `.env` using the names from `.env.example`. The service-role key must never be used by this frontend. The client module is `src/lib/supabase.ts`; authentication and data flows are implemented in later roadmap phases.

## Progress

See `IMPLEMENTATION_PROGRESS.md` for completed phases, checks, and the next assigned work.

## Current status

Phases 1 and 2 are implemented. The displayed list and tasks are visual placeholders, not persisted data or working controls. Follow `todo-list-app-prd-roadmap.md` for the remaining implementation phases. No live deployment has been configured.
