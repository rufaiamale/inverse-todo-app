# Inverse Tasks QA Test Guide

Use this checklist before a release and after changes to authentication, tasks, sharing, profile photos, navigation, or theme behavior. Record the browser/device, build or commit, tester, date, and any defects found.

## Test setup

- [ ] Start from a clean browser session and confirm the app loads without console errors.
- [ ] Use a supported desktop browser and at least one mobile browser. Include a tablet-width viewport if available.
- [ ] Confirm `.env` points to the intended Supabase project. Never copy environment secrets into screenshots, tickets, or this guide.
- [ ] Confirm the ordered migrations in `supabase/migrations/` are applied. Apply `20261224030000_add_private_profile_avatars.sql` before testing profile photos.
- [ ] Use two registered accounts for sharing and avatar access checks. Use an unrelated third account for isolation checks.
- [ ] Keep test data clearly named (for example, `QA Work`, `QA Personal`, `QA overdue`) and remove it after the run.
- [ ] Identify the build/commit under test and note whether checks target local development or production.

## Build and automated checks

- [ ] Run `npm test`; expected: Vitest completes and all tests pass.
- [ ] Run `npm run build`; expected: TypeScript and Vite production build complete successfully.
- [ ] Run `git diff --check`; expected: no whitespace errors.
- [ ] Open the built app (or deployment) and verify the browser console has no uncaught errors.

## Authentication and account

- [ ] Sign up with a name, valid email, and valid password; expected: validation is clear and signup follows the configured email-confirmation behavior.
- [ ] Try blank/invalid signup fields and a password mismatch; expected: inline errors identify the fields and no account is created.
- [ ] Sign in with a valid account; expected: the workspace opens on Today.
- [ ] Try an incorrect password; expected: a useful error appears without exposing account or system details.
- [ ] Sign out and sign back in; expected: authentication works and task data remains.
- [ ] Request a password reset; expected: the response does not reveal whether an email is registered.
- [ ] Follow a valid recovery link and set a new password; expected: the user returns to the signed-in dashboard.
- [ ] From the profile menu, change the password; expected: success feedback appears and the user remains signed in.
- [ ] Add and edit the profile name; expected: the account menu shows the saved name and the name persists after refresh.
- [ ] Click outside the profile menu and press Escape; expected: the menu closes.
- [ ] Click **Log out**; expected: an accessible confirmation dialog opens. Cancel, Escape, or the backdrop closes it without signing out; confirming signs out and a failure shows an error.

## Lists and task basics

- [ ] Create, rename, and delete an owned list; expected: each action updates the sidebar and persisted data. Confirm delete has a clear confirmation step if present.
- [ ] Create a task, edit its text, mark it complete, reopen it, and delete it; expected: each action updates counts and persists after refresh.
- [ ] Add a task with a due date, then edit or clear the date; expected: the displayed date reflects the saved value.
- [ ] Use All/Open/Done filters; expected: each filter shows only its matching tasks and empty states are understandable.
- [ ] Reorder tasks within a list using drag and keyboard controls; expected: order persists after refresh and does not affect other lists.
- [ ] Try invalid/overlong list and task text; expected: validation prevents invalid data and gives a useful message.
- [ ] Verify one account cannot read or modify another account’s private lists or tasks.

## Today and Upcoming

- [ ] Create open tasks with yesterday’s date, today’s date, tomorrow’s date, a later date, and no date.
- [ ] Open Today; expected: overdue and due-today open tasks appear, and future or undated tasks do not.
- [ ] Open Upcoming; expected: future open tasks appear grouped by local calendar date; overdue and today tasks do not.
- [ ] Verify the date group labels and overdue state use the tester’s local date, including near midnight if practical.
- [ ] Reveal completed tasks in each date view; expected: completed dated tasks appear in the correct view and can be reopened. Hide completed tasks again; expected: they disappear from the default view.
- [ ] Complete, reopen, edit, and delete tasks from both date views; expected: the correct source-list task changes and counts refresh.
- [ ] Change a task date from Today to a future date and from Upcoming to today/past; expected: it moves to the appropriate view after save/refresh.
- [ ] Use the Today composer; expected: an accessible destination list is required and the new task defaults to today.
- [ ] Use the Upcoming composer; expected: an accessible destination list is required and the new task defaults to tomorrow. Change the date before saving and confirm the selected date is stored.
- [ ] Create or share a list and confirm accessible shared-list tasks appear in aggregate views with the correct source list.

## Sharing and access control

- [ ] As account A, share a list with the registered email for account B; expected: B sees the list and its tasks.
- [ ] As B, create/edit/complete/delete a task in the shared list; expected: permitted task changes persist.
- [ ] As B, try owner-only list rename/delete and share management; expected: those controls are unavailable and database policies reject unauthorized requests.
- [ ] As A, remove B from the share; expected: B loses access to the list and its tasks.
- [ ] As unrelated account C, verify the shared list is not visible or accessible.
- [ ] Check loading, empty, duplicate invite, invalid email, and failed invite/removal messages in the Share panel.

## Profile photos

- [ ] Upload JPEG, PNG, and WebP images under 5 MB; expected: each is accepted and shown as a circular, cover-cropped avatar.
- [ ] Try a file over 5 MB and an unsupported type; expected: upload is rejected with clear feedback and the existing avatar remains.
- [ ] Replace an avatar; expected: the new image appears after refresh and the old image is no longer shown.
- [ ] Remove an avatar; expected: the name initial returns in the account control.
- [ ] As the list owner, confirm collaborator photos appear only in the Share panel for collaborators on that list.
- [ ] As a collaborator, confirm the owner photo appears on the shared list view.
- [ ] As unrelated account C, try to retrieve A or B’s avatar; expected: private storage/RLS prevents access.
- [ ] Simulate upload, removal, or signed-URL failure if practical; expected: an error is shown and the account menu remains usable with an initial fallback.

## Navigation, theme, accessibility, and responsive layout

- [ ] In a new browser profile, confirm dark theme is the default.
- [ ] Switch to light theme, refresh, and sign out/in; expected: the saved choice remains on that device.
- [ ] Check the theme control in both themes; expected: its visible label names the active theme and its accessible label/tooltip describe the action.
- [ ] Navigate Today, Upcoming, and owned/shared lists from the desktop sidebar; expected: active state and content match the selected destination.
- [ ] At mobile width, open the navigation drawer, select a destination, and reopen it; expected: navigation works and the drawer closes after selection.
- [ ] Close the mobile drawer with its close control, backdrop, and Escape; expected: focus returns to the menu button and background scrolling is restored.
- [ ] Use keyboard navigation through the top bar, sidebar/drawer, task controls, dialogs, and forms; expected: focus is visible and controls have accessible names.
- [ ] At desktop, tablet, and mobile widths, check for clipped controls, horizontal overflow, unreadable text, and overlapping dialogs.
- [ ] Check loading, empty-list, empty-date-view, error, and long list/task name states in both themes.

## Defect record and sign-off

For each failure, record: **ID**, build/commit, environment, browser/device, account role, setup, exact steps, expected result, actual result, screenshot/log (with secrets removed), severity, and reproducibility.

| Run details | Value |
| --- | --- |
| Tester / date |  |
| Build or commit |  |
| Environment / URL |  |
| Browser / device |  |
| Automated checks |  |
| Passed / failed / blocked |  |
| Defect IDs |  |
| Release recommendation |  |

Do not mark a security or access-control check as passed based on UI visibility alone; verify the account cannot retrieve or mutate the protected data.
