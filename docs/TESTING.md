# Testing

## Setup

| Layer | Runner | Libraries |
| --- | --- | --- |
| Backend | Jest 29 (`--runInBand`) | Supertest, mongodb-memory-server |
| Frontend | Vitest 2 | React Testing Library, jsdom, user-event |

The backend suite boots an in-memory MongoDB through `mongodb-memory-server` (first run downloads a binary, so give it a minute), connects Mongoose to it, and wipes every collection between tests. It never touches your development database. Set `TEST_MONGODB_URI` to point at a real server instead; the suite refuses any database whose name does not contain "test".

## Commands

```bat
npm run test              :: backend then frontend
cd backend && npm test    :: backend only
cd frontend && npm test   :: frontend only
cd backend && npm run test:watch
cd frontend && npm run test:watch
```

## Results from this build

Run on 21 December 2026 against this source, after the session-invalidation, dashboard timezone and archive fixes.

| Suite | Tests | Passed | Failed | Not executed |
| --- | --- | --- | --- | --- |
| `backend/tests/auth.test.js` | 12 | 12 | 0 | 0 |
| `backend/tests/projects.test.js` | 11 | 11 | 0 | 0 |
| `backend/tests/tasks.test.js` | 10 | 10 | 0 | 0 |
| `backend/tests/dashboard.test.js` | 9 | 9 | 0 | 0 |
| `backend/tests/security.test.js` | 17 | 17 | 0 | 0 |
| **Backend total** | **59** | **59** | **0** | **0** |
| `frontend/src/test/Login.test.jsx` | 5 | 5 | 0 | 0 |
| `frontend/src/test/Register.test.jsx` | 4 | 4 | 0 | 0 |
| `frontend/src/test/ProtectedRoute.test.jsx` | 4 | 4 | 0 | 0 |
| `frontend/src/test/Dashboard.test.jsx` | 4 | 4 | 0 | 0 |
| `frontend/src/test/TaskComponents.test.jsx` | 5 | 5 | 0 | 0 |
| `frontend/src/test/format.test.js` | 4 | 4 | 0 | 0 |
| **Frontend total** | **26** | **26** | **0** | **0** |
| **Overall** | **85** | **85** | **0** | **0** |

Backend wall time ~9 s, frontend ~9 s in this run.

## What the backend suite covers

- Registration, duplicate email, invalid email/short password, password mismatch.
- HttpOnly cookie on registration; Bearer token accepted as an alternative.
- Login success and failure, logout clearing the session, session probe.
- Password change: wrong current password rejected, old password invalidated, new password accepted.
- Profile update and duplicate-email conflict.
- Project create/list/detail/update/archive/restore/delete, cascade delete of tasks, task counts and progress.
- Project search, status filter, sorting by name and progress, pagination metadata, 404 and 400 paths.
- Task create/list/filter/search/tag/overdue/sort/update/move between projects/status transitions/delete.
- `completedAt` set when a task becomes Done and cleared when it is reopened.
- Dashboard statistics, zero-filled chart, project progress percentages, upcoming task ordering, activity feed, global search.
- Dashboard chart buckets completions by the local calendar day, asserted with a completion at 00:30 local, so the suite passes in any timezone.
- Archived projects and their tasks are excluded from the statistics, the chart, upcoming tasks and project progress, so the numbers cannot disagree with each other.
- Every protected route rejects unauthenticated access (9 parameterised cases).
- Cross-user isolation for project and task read/update/delete and for planting a task in another user's project.
- Mass-assignment protection (`owner` sent by a client is ignored), no password hashes in responses, malformed JSON, unknown route.

## What the frontend suite covers

- Login: rendering, required-field validation, email format, successful submit, API error display.
- Register: four fields, short password, password mismatch, successful submit payload.
- Route protection: redirect when signed out, render when signed in, loading state, signed-in users kept off `/login`.
- Dashboard: greeting, all ten statistics, project progress, upcoming deadlines, activity, empty state for a new account.
- Task components: priority/status badges, table rows, empty state, pagination controls, Kanban card body.
- Formatting helpers: initials, date input value, due-date labels, relative time.

## Manual testing checklist

Verified in a real browser (Chrome, 1440x900) against the running app:

- [x] Register a new account, land on the empty dashboard.
- [x] Reload: still signed in.
- [x] Create a project from the header Create menu; card appears in My Projects.
- [x] Create four tasks with different statuses and priorities.
- [x] Drag a card To Do -> In Progress -> In Review -> Done; toast each time; reload shows it in Done only.
- [x] Apply two filters at once (status + priority) and add a search term on top.
- [x] Reset filters.
- [x] Global search dropdown, click a project result, land on the project page.
- [x] Edit a project name; archive and restore it from the detail page.
- [x] Delete a task from the row menu with the confirmation dialog.
- [x] Change the password in Settings; sign out; sign in with the new password.
- [x] Second user (separate browser context) sees an empty dashboard and no projects or tasks.
- [x] Browser console and network: no unexpected errors on any page. The only 401 is the session probe before signing in.

## Known limitations of the test suite

- No end-to-end suite is committed. The browser walkthrough above was run manually with a Puppeteer script during delivery; that script is not part of the ZIP.
- Kanban drag and drop is verified in the browser, not in Vitest, because simulating @dnd-kit pointer gestures in jsdom is unreliable.
- No coverage thresholds are enforced; `collectCoverageFrom` is configured but coverage is not gated.
- Rate limiting is disabled in the test environment, so its behaviour is not asserted.
- Tests run against an in-memory standalone MongoDB, so transaction-based behaviour could not be tested (and is not used - see ARCHITECTURE.md).
