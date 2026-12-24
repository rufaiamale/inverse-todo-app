# Inverse Tasks (`inverse-todo-app`)

A clean, responsive to-do list web application built with **React**, **TypeScript**, **Vite**, and **Supabase** (Auth + Postgres with Row Level Security). Users can sign up, log in, manage multiple lists, and collaborate on lists shared with them, with access rules enforced at the database level.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, plain CSS, `lucide-react`
- **Authentication & Database:** Supabase Auth + Supabase Postgres (`@supabase/supabase-js`)
- **Security:** Postgres Row Level Security (RLS) on `todo_lists` and `todo_items`
- **Hosting:** Static hosting (Vercel, with SPA rewrites in `vercel.json`)

## Local Setup

1. Install **Node.js** (LTS) and **npm**.
2. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and set the public Supabase variables:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
   ```
   > Never place a `SUPABASE_SERVICE_ROLE_KEY` or database password in any `VITE_` variable or committed file.
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   ```
6. Run the automated unit and UI checks:
   ```bash
   npm test
   ```

For the full manual release checklist covering auth, task views, sharing, avatars, themes, and responsive behavior, see [QA_TEST_GUIDE.md](QA_TEST_GUIDE.md).

## Supabase Database Setup

The schema and RLS policies live in the ordered SQL files under `supabase/migrations/`.

To apply the migration to a Supabase project:
- **Via Supabase Dashboard:** Open **SQL Editor → New query**, run each migration file in timestamp order, and click **Run** for each file.
- **Via Supabase CLI:** Link your project (`supabase link --project-ref <ref>`) and run `supabase db push`.

The migration creates:
- `public.todo_lists` (`id`, `user_id`, `name` 1–80 chars trimmed, `created_at`, `updated_at`)
- `public.todo_items` (`id`, `list_id`, `text` 1–240 chars trimmed, `is_done`, `created_at`, `updated_at`)
- Indexes on `todo_lists(user_id)` and `todo_items(list_id)`
- Strict RLS policies for `SELECT`, `INSERT`, `UPDATE`, and `DELETE`, with item access validated through each parent list.
- Optional item due dates and positions, plus `public.list_shares` for owner-managed collaboration. A list owner can invite an existing account by email; collaborators can view and manage items but cannot rename or delete the list or manage its shares.
- A private `profile-avatars` Storage bucket with per-user upload, replace, and remove access. Avatar reads are limited to the account owner and users connected through a shared list. Photos use the stable path `<user-id>/avatar` and accept JPEG, PNG, or WebP up to 5 MB.

## Judge / Reviewer Test Account

A dedicated, non-personal test account is pre-seeded with sample lists (`Work`, `Personal`) and a mix of open and completed items:

- **Email:** `judge@daymark-demo.example`
- **Password:** `JudgeReview2026!`

You can also sign up with a name, email, and password directly from `/signup`. The account menu lets users add or update their profile name later.

While signed in, open the profile control in the top bar and choose **Change password**. A successful password reset or change returns to the dashboard without signing out.

The profile control also lets users add, replace, or remove a profile photo. Apply `supabase/migrations/20261224030000_add_private_profile_avatars.sql` after the list-sharing migration to create the private Storage bucket and its access policies. Signed photo links expire after one hour.

The workspace opens to **Today**, which shows open overdue and due-today tasks from owned and shared lists. **Upcoming** groups future tasks by local date. Both views let users reveal completed tasks and add a dated task to any accessible list; each task links back to its source list. The default theme is dark, and the theme toggle keeps the selected preference on the device.

## Deployment (Vercel)

1. Import this GitHub repository in **Vercel**.
2. Keep the framework preset as **Vite** (`npm run build`, output directory `dist`). `vercel.json` is included so client-side routes (`/login`, `/signup`) rewrite cleanly to `/index.html`.
3. Add environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy to get your public HTTPS URL, then add that URL to **Supabase Dashboard → Authentication → URL Configuration** (**Site URL** and **Redirect URLs**).

Password recovery redirects to `/reset-password`. Add both the local URL (for example `http://localhost:5173/reset-password`) and the production reset-password URL to Supabase Auth **Redirect URLs**. The production **Site URL** should be the deployed app origin.

For this deployment, set **Site URL** to `https://inverse-todo-app.vercel.app` and add these exact **Redirect URLs**:

- `http://localhost:5173/reset-password`
- `https://inverse-todo-app.vercel.app/reset-password`

## Known Notes

- If email confirmation is enabled in Supabase Auth settings, newly registered users must confirm their email before signing in (the app displays an inline confirmation notice after signup).
- The production bundle emits a Vite chunk-size notice (>500 kB) due to `@supabase/supabase-js` and `lucide-react` being bundled together; this does not affect functionality.
- GitHub Actions runs `npm ci`, `npm test`, and `npm run build` on every push and pull request.
