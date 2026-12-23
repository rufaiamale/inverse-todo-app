# To-Do List Web App — Product Requirements and Incremental Build Roadmap

**Project:** INVERSE Warm-Up Exercise  
**Document type:** Agent-facing PRD and implementation roadmap  
**Status:** Ready for implementation  
**Primary objective:** Deliver a small, secure, responsive to-do list app on a public HTTPS URL, with every required feature working on the deployed version.

---

## 1. Instructions for the Codex agent

Build this application incrementally. **Do not implement the entire product in one pass.** Work only on the phase or feature explicitly assigned by the team lead.

For every phase:

1. Inspect the existing repository and identify the relevant files, conventions, scripts, and current state before editing.
2. Summarise the implementation approach briefly and identify any assumptions or blockers.
3. Implement only the requested phase. Do not start later phases, add stretch features, or perform unrelated refactors.
4. Keep the implementation as small as possible while meeting the acceptance criteria.
5. Run focused tests, type checks, linting, or build commands relevant to the changes. Do not claim a check passed unless it was actually run.
6. Review the diff for accidental changes, exposed secrets, insecure data access, and unfinished code.
7. Report: files changed, behaviour added, checks run and results, manual verification still needed, and any known issues.
8. Stop and wait for the next instruction. Do not independently continue to the next phase.

If a requirement is ambiguous, choose the simplest safe interpretation and state the assumption. Ask the team lead only when a decision blocks implementation or could cause data loss or a security issue.

### Non-negotiable engineering rules

- User data must be stored in the database, not only in browser state or browser storage.
- Database access control is the security boundary. Hiding UI controls or protecting frontend routes is not sufficient.
- Every list and item query or mutation must be restricted to the authenticated owner.
- Never trust a `user_id` supplied by a form, URL, request body, or client-side state as proof of ownership.
- Never expose a Supabase service-role key, database password, or other privileged secret in browser code or the repository.
- The Supabase anon/publishable key may be used in the frontend only with Row Level Security (RLS) enabled and correctly configured on every user-data table.
- Do not store passwords yourself. Use Supabase Auth.
- Do not add stretch features until every required feature is implemented, tested, and working on the public deployment.
- Do not silently change the chosen stack or introduce a second backend framework.

---

## 2. Product summary

A simple personal to-do list web application. A visitor can create an account, sign in, create and manage multiple lists, and manage the items within each list. Each user can access only their own lists and items. Data remains available after refresh and when the user signs in on another browser or device.

### Primary user

A person who wants to organise tasks into separate lists, such as Work, Personal, Shopping, or Study.

### Core user journey

1. Visitor opens the public app.
2. Visitor signs up or logs in.
3. Authenticated user sees their lists, or a useful empty state if they have none.
4. User creates a list.
5. User opens the list and adds an item.
6. User edits, completes/reopens, or deletes items.
7. User can see how many items remain open.
8. User logs out. Their data is not accessible while signed out.
9. User logs in from another browser or device and sees the same server-stored data.

### Product principles

- Simple before clever.
- Clear feedback for every action.
- Fast, predictable interactions.
- Mobile and desktop usability.
- Secure data isolation enforced by the database.
- No feature should exist only as a non-working visual mock-up.

---

## 3. Recommended implementation stack

Use this stack unless the team lead explicitly chooses an alternative before Phase 1:

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React + TypeScript + Vite | Small, familiar component-based frontend with a straightforward build. |
| Styling | Plain CSS or the simplest styling approach already in the repo | Avoid spending warm-up time configuring a large design system. |
| Authentication | Supabase Auth | Managed email/password signup, login, logout, and persistent sessions. |
| Database | Supabase Postgres | Server-side persistent storage accessible across devices. |
| Data access | Supabase JavaScript client | Avoid building a separate API server for this small app. |
| Deployment | Vercel static hosting, or another platform the team already knows | Public HTTPS deployment for a Vite app. |
| Source control | GitHub | Shared source repository and review history. |

This is intentionally a small architecture. The browser communicates with Supabase using the public anon/publishable key. Supabase Auth identifies the user, and Postgres RLS policies enforce ownership. There is no custom application server in the initial version.

**Important:** The frontend route guard improves the user experience, but RLS is what prevents one user from accessing another user's data. Both are required.

### Environment variables

Use a local `.env` file and provide a committed `.env.example` containing placeholder values only.

Expected frontend variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (or the current Supabase publishable key name used by the project)

The actual values must be configured in the hosting provider's environment-variable settings. Never commit real credentials. Never put a service-role key in any `VITE_` variable.

---

## 4. Scope

### Required for submission

#### Authentication

- Sign up using email and password.
- Log in using email and password.
- Log out.
- Keep the session across refreshes until logout or session expiry.
- Redirect signed-out visitors to the login page when they try to reach protected app pages.
- Show understandable errors for empty fields, invalid credentials, duplicate account, and signup/login failures.

#### Lists

- Create a list with a name.
- Display all lists owned by the current user.
- Rename a list.
- Delete a list only after a confirmation step.
- Prevent users from reading or modifying lists owned by other users.

#### Items

- Add an item to a list.
- Edit item text.
- Mark an item done.
- Reopen a completed item.
- Make completed items visually distinct.
- Delete an item.
- Show the open-item count for each list.

#### Data and security

- Store lists and items in Supabase Postgres.
- Load data from the server after refresh and login on another device/browser.
- Enforce ownership for all reads and writes using RLS.
- Ensure item access is permitted only when its parent list belongs to the authenticated user.

#### Delivery

- Public HTTPS URL.
- Responsive layout.
- README with stack, setup, local run instructions, deployment notes, and known issues.
- Test account with one or more lists and a mix of open and completed items.
- Source repository accessible to judges.

### Explicitly out of scope for the first submission

- Due dates and reminders.
- Drag-and-drop ordering.
- Sharing or collaboration.
- Google/GitHub sign-in.
- Password reset by email, unless required to resolve a practical account issue.
- Dark mode.
- Notifications.
- File attachments.
- User profile management beyond what is needed for authentication.
- Complex analytics, dashboards, or gamification.

Do not build these unless all required functionality is complete and the team lead requests a stretch feature.

---

## 5. User interface requirements

Keep the interface clean and deliberately small. Do not spend time on elaborate branding or animations.

### Pages and major components

1. **Authentication page**
   - Signup and login forms. These may be separate routes or a simple tab/switch.
   - Email and password fields.
   - Submit button with loading state.
   - Clear inline error and success messages.
   - Link or control to switch between signup and login.

2. **Authenticated app shell**
   - App name or simple wordmark.
   - Current user email or a small account label.
   - Logout action.
   - Responsive content container.

3. **Lists view**
   - List of the user's lists.
   - Create-list form.
   - Each list shows its name and open-item count.
   - Rename and delete actions.
   - Empty state with a clear create-list action.

4. **List detail view**
   - Selected list name.
   - Add-item form.
   - Open and completed items, or a single list with completed items visually distinct.
   - Edit, complete/reopen, and delete controls for each item.
   - Clear empty state when a list has no items.

### Interaction states

Every data-driven component should account for:

- Loading.
- Empty data.
- Successful save/update/delete.
- Validation error.
- Network or server error.

Avoid controls that look interactive but do nothing. Disable or show loading feedback while a request is being processed to reduce accidental duplicate submissions.

### Responsive behaviour

- Usable at a narrow mobile width (approximately 360 px and above).
- No horizontal page overflow.
- Forms and buttons are comfortable to tap.
- Lists and item actions remain understandable on mobile.
- Desktop layout uses available space without making task text difficult to scan.

---

## 6. Data model

Use two user-data tables. Names can be adapted to the repository's conventions, but ownership and relationships must remain equivalent.

### `todo_lists`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | Primary key, generated by database. |
| `user_id` | uuid | Required, references `auth.users(id)`, cascade on user deletion. |
| `name` | text | Required, trimmed, 1–80 characters. |
| `created_at` | timestamptz | Required, default current timestamp. |
| `updated_at` | timestamptz | Required, default current timestamp; update when name changes if practical. |

### `todo_items`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | Primary key, generated by database. |
| `list_id` | uuid | Required, references `todo_lists(id)`, cascade on list deletion. |
| `text` | text | Required, trimmed, 1–240 characters. |
| `is_done` | boolean | Required, default false. |
| `created_at` | timestamptz | Required, default current timestamp. |
| `updated_at` | timestamptz | Required, default current timestamp; update when text/status changes if practical. |

Add indexes for `todo_lists.user_id` and `todo_items.list_id`.

Do not add a separate `user_id` to `todo_items` unless there is a clear reason. The owning user is determined through the parent list, which avoids duplicated ownership data.

### Database security requirements

Enable RLS on both tables.

For `todo_lists`:

- SELECT: only rows where `user_id = auth.uid()`.
- INSERT: only allow inserts where `user_id = auth.uid()`.
- UPDATE: both the existing row and resulting row must belong to `auth.uid()`.
- DELETE: only rows where `user_id = auth.uid()`.

For `todo_items`:

- SELECT: only when the referenced parent list belongs to `auth.uid()`.
- INSERT: only when the referenced parent list belongs to `auth.uid()`.
- UPDATE: both the old and new parent list must belong to `auth.uid()`.
- DELETE: only when the referenced parent list belongs to `auth.uid()`.

The exact SQL policy syntax must be valid for Supabase Postgres. Do not rely on frontend filtering to enforce these rules. Test the policies using two separate user accounts.

Deleting a list should cascade-delete its items through the foreign key. The UI must still ask for confirmation before deleting a list.

---

## 7. Incremental implementation roadmap

Each phase is a separate Codex task. Do not combine phases unless the team lead explicitly instructs it.

### Phase 0 — Repository inspection and build plan

**Goal:** Understand the starting point before changing files.

Tasks:
- Inspect repository files, package scripts, existing dependencies, git status, and any existing app code.
- Identify whether the repository is empty or already has a scaffold.
- Recommend the smallest set of changes needed for the agreed stack.
- Identify required external setup: Supabase project, GitHub repository, deployment account.
- Do not implement features in this phase.

**Acceptance criteria:**
- A concise repo assessment is provided.
- Proposed folder structure and implementation sequence are documented.
- Any existing work is preserved.
- No unrelated files are changed.

### Phase 1 — Frontend foundation and static app shell

**Goal:** Create the smallest runnable frontend foundation without authentication or database integration.

Tasks:
- Initialise or repair the React + TypeScript + Vite project.
- Add a basic app entry point and routing approach only if needed.
- Create the visual app shell and placeholder pages for authentication, lists, and list details.
- Add responsive base styling and reusable form/button styles only where useful.
- Add `.gitignore`, `.env.example`, and basic README setup notes.

**Acceptance criteria:**
- The app starts locally using documented commands.
- Production build succeeds.
- The placeholder screens render without console errors.
- Mobile and desktop layouts do not overflow.
- No fake authentication or fake persistent data is presented as implemented functionality.

### Phase 2 — Supabase connection and database foundation

**Goal:** Establish the real database schema and secure data-access foundation before building data features.

Tasks:
- Add the Supabase client using environment variables.
- Add SQL migration files for `todo_lists` and `todo_items`, foreign keys, constraints, and indexes.
- Enable RLS on both tables.
- Add the ownership policies described in Section 6.
- Add a short setup guide for applying migrations and configuring local environment variables.
- Do not yet build the full lists/items interface.

**Acceptance criteria:**
- The app can initialise the Supabase client using local environment variables.
- Migrations are stored in the repository and can be applied reproducibly.
- RLS is enabled on both tables.
- Policies cover SELECT, INSERT, UPDATE, and DELETE for both tables.
- No privileged key is present in frontend code or committed files.
- The team can explain how a user is linked to their lists and items.

### Phase 3 — Authentication

**Goal:** Implement signup, login, logout, and protected routes.

Tasks:
- Implement email/password signup.
- Implement email/password login.
- Implement logout.
- Subscribe to Supabase auth state changes and maintain the current session in app state.
- Ensure a refresh restores the valid session.
- Add route protection for authenticated pages and redirect signed-out visitors to login.
- Redirect an authenticated user away from the login/signup screen to the main app.
- Display clear validation and authentication errors.

**Acceptance criteria:**
- A new user can register successfully.
- A registered user can log in and log out.
- Refreshing while logged in preserves the session.
- A signed-out visitor cannot reach protected app screens or see list data.
- Empty fields and invalid credentials show understandable errors.
- Duplicate-account/signup failures show an understandable message.
- Logout clears access to protected screens.

**Security note:** Route protection is not a replacement for RLS. Keep the RLS policies active.

### Phase 4 — Lists: create, display, rename, delete

**Goal:** Complete list management using real server data.

Tasks:
- Fetch and display only the current user's lists.
- Create a list with a validated name.
- Rename a list.
- Delete a list only after confirmation.
- Add loading, empty, success, and error states.
- Refresh or update the UI after mutations without requiring a full page reload.
- Display an open-item count for each list. Initially, this may be calculated from the user's item records fetched in a controlled query; avoid adding unnecessary database complexity.

**Acceptance criteria:**
- User A can create, view, rename, and delete their own lists.
- A list name cannot be empty or exceed the defined limit.
- Deleting a list requires confirmation.
- List changes persist after refresh.
- User A cannot view or manipulate User B's lists, even when attempting direct database requests.
- The list view has a usable empty state.

### Phase 5 — Items: add, edit, complete, reopen, delete

**Goal:** Complete item management within a selected list.

Tasks:
- Fetch items for the selected list.
- Add an item with validated text.
- Edit item text.
- Toggle an item between open and done.
- Make done items visually distinct.
- Delete an item.
- Update the list's open-item count after each relevant action.
- Add loading, empty, success, and error states.

**Acceptance criteria:**
- A user can add, edit, complete, reopen, and delete items.
- Empty item text is rejected.
- Done items are visibly distinct from open items.
- The open-item count is accurate after add, edit, complete/reopen, and delete operations.
- Changes persist after refresh.
- Users cannot access or alter items belonging to another user's list.

### Phase 6 — Usability and responsive polish

**Goal:** Make the required functionality straightforward for a first-time user on mobile and desktop.

Tasks:
- Check the full signup-to-first-completed-item journey.
- Improve spacing, labels, button states, empty states, confirmations, and error messages.
- Confirm keyboard access for forms and main actions.
- Add accessible labels to inputs and buttons.
- Check narrow mobile and desktop screen sizes.
- Remove placeholder content and dead controls.

**Acceptance criteria:**
- A first-time user can sign up, create a list, add an item, and complete it without instructions.
- No horizontal overflow at mobile width.
- Main actions are usable with keyboard and touch.
- Every visible control works or is clearly non-interactive.
- No serious console errors or broken navigation.

### Phase 7 — Security, integration, and end-to-end verification

**Goal:** Verify the requirements across the integrated application, especially user isolation.

Tasks:
- Create two independent test accounts, User A and User B.
- Create different lists and items under each account.
- Verify signed-out access is denied.
- Verify User A cannot read, update, or delete User B's lists or items.
- Attempt access by changing record IDs in URLs or client requests. Confirm RLS denies access.
- Verify item inserts/updates cannot attach an item to a list owned by another user.
- Verify session persistence and logout behaviour.
- Verify data is still present after using another browser or private window.
- Test errors and loading states.
- Fix only issues found in this verification pass, then rerun the relevant checks.

**Acceptance criteria:**
- All required functional requirements pass.
- Both-user isolation tests pass at the database level.
- The app does not rely solely on client-side filtering or route guards for security.
- No service-role key or other privileged secret is exposed.
- No critical or high-severity defect remains in the required flows.

### Phase 8 — Deployment and submission readiness

**Goal:** Publish and verify the actual app that judges will use.

Tasks:
- Configure production environment variables on the hosting platform.
- Deploy the frontend to a public HTTPS URL.
- Configure Supabase Auth site URL and allowed redirect URLs for the production domain.
- Apply database migrations to the intended Supabase project.
- Test signup, login, logout, lists, items, refresh, and user isolation against the live URL.
- Create a dedicated judge test account with at least one list and a mix of open and done items.
- Ensure the test credentials work and do not reuse a personal account.
- Finish the README with stack, hosting, local setup, environment variables, migration instructions, test account instructions, and known issues.
- Confirm the repository is shared with judges if private.

**Acceptance criteria:**
- The public HTTPS URL opens successfully.
- All required features work on the live URL, not only locally.
- The judge test account works and has sample data.
- The README allows another developer to run the project locally.
- The source repository is accessible to the judges.
- The live deployment has been tested after the final code change.

---

## 8. Required test checklist

Use this as the final acceptance checklist. Mark each item only after it has been tested.

### Authentication

- [ ] Sign up with a new email and password.
- [ ] Attempt signup with an already registered email and confirm a clear error.
- [ ] Attempt signup/login with empty fields and confirm validation.
- [ ] Log in with correct credentials.
- [ ] Log in with incorrect credentials and confirm a clear error.
- [ ] Refresh while logged in and confirm the session persists.
- [ ] Log out and confirm protected pages are inaccessible.
- [ ] Open a protected URL in a signed-out browser and confirm redirection to login.

### Lists and items

- [ ] Create multiple lists.
- [ ] Rename a list.
- [ ] Cancel a list deletion and confirm it remains.
- [ ] Confirm list deletion and verify its items are also removed.
- [ ] Add multiple items to a list.
- [ ] Edit an item.
- [ ] Mark an item done.
- [ ] Reopen a completed item.
- [ ] Delete an item.
- [ ] Confirm done items look different from open items.
- [ ] Confirm each list's open count is correct after every relevant operation.
- [ ] Refresh and confirm all data remains.

### User isolation and security

- [ ] Create User A and User B.
- [ ] Confirm User A sees only User A lists.
- [ ] Confirm User B sees only User B lists.
- [ ] Attempt to read User B list data while authenticated as User A.
- [ ] Attempt to update and delete User B list data while authenticated as User A.
- [ ] Attempt to read, update, and delete User B items while authenticated as User A.
- [ ] Attempt to create an item under a list owned by User B while authenticated as User A.
- [ ] Confirm database policies deny unauthorised operations.
- [ ] Confirm no privileged secrets are present in the browser bundle or repository.

### Deployment and usability

- [ ] Public URL uses HTTPS.
- [ ] Live signup and login work.
- [ ] Live list and item operations work.
- [ ] Live refresh preserves session and data.
- [ ] App works on a phone-sized screen.
- [ ] No horizontal overflow or unusable controls.
- [ ] Judge account works and has mixed open/done items.
- [ ] README setup instructions have been followed successfully from a clean checkout, where practical.

---

## 9. Suggested five-day delivery sequence

The phases above are the implementation order. This is a practical five-day schedule, not permission to skip acceptance criteria.

| Day | Main outcome | Suggested work |
|---|---|---|
| Day 1 | Foundation and database ready | Phase 0, Phase 1, Phase 2. Create the Supabase project early and verify environment configuration. |
| Day 2 | Authentication working | Phase 3, including refresh persistence and protected routes. |
| Day 3 | Lists and items working | Phase 4 and Phase 5. Prioritise complete CRUD and accurate open counts. |
| Day 4 | Integrated app verified | Phase 6 and Phase 7. Focus on user isolation, mobile usability, and defects. |
| Day 5 | Live submission | Phase 8. Deploy early enough to test the actual public app, create the judge account, and finish documentation. |

**Risk control:** Aim to deploy a working skeleton by Day 2 or early Day 3. Do not leave hosting, environment variables, or auth redirect configuration until the final hours.

---

## 10. Team collaboration and review

Suggested ownership can be adjusted to each person's actual experience:

- **Team lead:** owns scope, architecture decisions, Codex task instructions, integration, review, and final acceptance.
- **Backend/database-capable developer:** owns Supabase schema, migrations, RLS, and data-access implementation.
- **Frontend-capable developer:** owns page components, forms, app states, responsive styling, and integration.
- **QA/product reviewer:** owns acceptance checklists, exploratory testing, user-isolation test scenarios, and bug reports.
- **Documentation/demo coordinator:** owns setup instructions, test-account preparation checklist, screenshots/demo outline, and delivery checklist.

One person may hold more than one responsibility. Every task should have one directly responsible owner, a clear acceptance condition, and a reviewer.

Use a simple task board:

`Backlog → Ready → In progress → Review → Done`

A task is not Done merely because code was written. It is Done when its acceptance criteria have been checked and the team lead has reviewed the result.

---

## 11. Reusable Codex task prompt

Copy this prompt for each phase and replace the bracketed sections. Attach or reference this PRD in the Codex workspace.

```text
You are working on the INVERSE warm-up To-Do List application.

Read the project PRD and roadmap first, especially the agent instructions, architecture, security rules, and the phase assigned below.

PHASE TO IMPLEMENT: [PHASE NUMBER AND NAME]

SCOPE:
[Paste only the tasks and acceptance criteria for this phase.]

Working rules:
1. Inspect the current repository and git status before editing.
2. Implement only this phase. Do not implement later phases or stretch features.
3. Preserve working code and avoid unrelated refactoring.
4. Follow the stack and security requirements in the PRD.
5. Never expose privileged credentials or weaken database RLS.
6. Run focused tests and the relevant build/type-check/lint commands.
7. Inspect your diff before finishing.
8. Do not claim tests passed unless you ran them.
9. Do not deploy, push, or make external account changes unless I explicitly ask.
10. Stop after this phase and wait for my review and next instruction.

At the end, report:
- What you implemented.
- Files created or changed.
- Commands/checks run and their actual results.
- Any manual setup or verification I must perform.
- Known issues or risks.
- Whether every acceptance criterion for this phase is met.

If you discover a blocker, explain it and stop rather than silently expanding scope.
```

---

## 12. First Codex task to start with

Do not ask Codex to build the app yet. Start with Phase 0 only.

```text
Read the To-Do List App PRD and roadmap in this repository (or the document I have provided).

Perform Phase 0: Repository inspection and build plan only.

Inspect the repository, current git status, existing source code, package scripts, dependencies, and any existing project conventions. Do not modify application code or install dependencies.

Return:
1. A concise summary of the current repository state.
2. What can be reused and what is missing.
3. The smallest proposed folder structure.
4. The exact implementation sequence for the next phases.
5. Any Supabase or hosting setup I need to do manually.
6. Risks or decisions that need my input.

Stop after the report. Do not scaffold or implement anything yet.
```

---

## 13. Definition of done

The project is complete only when:

1. Every required feature in the brief works on the deployed public URL.
2. Authentication and persistent sessions work.
3. Lists and items persist in the server-side database.
4. RLS prevents cross-user access to lists and items.
5. The app works on desktop and mobile.
6. The judge account is usable and contains sample data.
7. The source repository and README are ready for review.
8. The final live deployment has been tested after the last code change.

A polished interface, extra features, or a successful local build do not compensate for missing authentication, broken persistence, insecure user isolation, or a non-working live deployment.
