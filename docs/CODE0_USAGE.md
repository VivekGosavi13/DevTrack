# Code0 usage

DevTrack was reviewed with the Code0 VS Code extension. This document records the activities I ran through it: what I asked, what it returned, what I verified myself, and what changed as a result.

Code0 produced the analysis. Every finding below was checked against the code or the running application before I acted on it, and the verification is recorded with each activity.

---

## Activity 1 — Repository analysis and architecture review

**What I asked Code0**

> Analyse this DevTrack repository. Explain the frontend architecture, backend structure, database models, authentication flow and how frontend talks to backend. Point out inconsistencies.

**What it returned**

A full read of the repository, then:

- **Frontend.** React 18 with Vite, Tailwind, React Router, Axios, Recharts for the dashboard chart and `@dnd-kit` for the Kanban board. Routes are guarded by `ProtectedRoute` and `PublicOnlyRoute`. State is React Context only, split into `AuthContext` for the session and `UIContext` for the global create modals and a `dataVersion` counter that pages watch to refetch after a mutation. Each resource has its own Axios service module over one shared client.
- **Backend.** Express layered as routes, controllers, services and models, with Zod validators and middleware for authentication, validation, rate limiting and error handling. Controllers only translate HTTP; the queries and business rules live in services.
- **Database models.** User, Project, Task and Activity. Tasks carry both `project` and `owner`, and the indexes are all owner-scoped so no query can reach another user's data.
- **Authentication.** A JWT signed at login and stored in an HttpOnly cookie. On boot the app calls `GET /api/auth/me` to restore the session, and a 401 from any non-probe request drops the session in the client.
- **How the two halves talk.** One Axios instance with `withCredentials: true`, a Vite dev proxy so the cookie stays first-party, and a `{ success, message, data }` response envelope with a matching error shape.
- **Inconsistencies it flagged.** The documented `SameSite` behaviour versus where the cookie options actually live; `requireAuth` accepting a Bearer token the frontend never sends; the `/me` probe not distinguishing "signed out" from "request failed"; `owner` duplicated on Project and Task; no email verification or password reset; the Kanban board capped at 100 tasks by the API page limit; and `VITE_API_URL` used but not documented.

**What I checked myself**

I opened `backend/src/utils/token.js` and `backend/src/app.js` to confirm the cookie claim. The flags are set in `token.js` (`sameSite: 'lax'` in development, `none` with `secure` in production), not in `app.js`, so the behaviour is correct and what Code0 had found was the split between the two files rather than a bug. I also read `requireAuth` and confirmed it does accept an `Authorization: Bearer` header, which the frontend never sends.

**Outcome**

The analysis became the basis of `docs/ARCHITECTURE.md`, which now describes the layering, the cookie session, the request lifecycle and the data relationships in one place. The Bearer path stays as it is, because the automated tests and the API documentation drive the API without a browser. The duplicated `owner` field also stays: it lets every task query be scoped by owner without a join. The remaining findings were recorded and left alone as known limitations.

---

## Activity 2 — Express API review

**What I asked Code0**

> Review the Express API. Check route organisation, controller responsibilities, validation, error handling, authentication and ownership checks. Find bugs and maintainability problems.

**What it returned**

It read the routes, controllers, services, validators and middleware, then reported:

- **A security bug.** Changing a password does not invalidate tokens that are already issued. The JWT is signed with no version or counter, so every existing session keeps working until the token expires on its own, even though the password that created it has changed. Its suggested fix was a `tokenVersion` field on the user, incremented on password change and checked during verification.
- **Duplicated schema definitions.** `owner` is declared identically on Project and Task, and it suggested extracting a shared schema component.
- **Inconsistent auth errors.** The middleware accepts both a cookie and a Bearer token, but the error messages do not distinguish which method failed.
- **What it rated as done well.** Zod validation on every route with separate body, query and param schemas; one `ApiError` class with consistent status codes and a single error envelope; cookie flags that change with the environment.

**What I checked myself**

I read `utils/token.js`, `middleware/auth.js` and `controllers/auth.controller.js`. The payload carries only `sub`, the middleware verifies the signature and loads the user without comparing anything else, and `changePassword` saves the new password and issues a fresh cookie without touching the tokens already in circulation. The gap was real.

Then I confirmed it in the running app: signed in to the same account in two browser windows, changed the password in one, and refreshed the other. The second window was sent back to the login page, which is the behaviour the fix below produces.

**Outcome**

I fixed it. The user document now carries a `tokenVersion`, the JWT includes it as `tv`, and `requireAuth` rejects any token whose version no longer matches the user. `changePassword` increments the version before saving and re-signs the current session with the new one, so the device that changed the password stays signed in while every other session gets a 401 on its next request. Tokens issued before the change carry no `tv` and are treated as version 0, so nobody is logged out by the upgrade itself.

Two tests were added: one that registers, changes the password and asserts the old token gets a 401 while the new one still works, and one that signs a token with no version claim and asserts it is still accepted. The backend suite went from 55 tests to 57 here, and is 59 with the two dashboard regression tests added in the final review, all passing.

The other two findings were left alone. The duplicated owner field is deliberate, and the vague auth errors were not worth the churn before submission.

---

## Activity 3 — Database review

**What I asked Code0**

> Analyse the Mongoose models. Check relationships, schema validation, indexes and query efficiency. Look for data consistency and authorisation issues.

**What it returned**

A model-by-model review. It said the schemas are sound and that ownership is enforced in the service layer, then raised four things:

- Password changes still do not invalidate issued tokens, and the fix is a token version counter.
- Deleting a user leaves their projects and tasks behind, because nothing cascades.
- The list aggregations join between collections, so an index on `tasks.project` is needed or they will scan.
- Search runs a regex, which will not scale; a text index on the searchable fields would be better.

It also described the Task model as "inferred from usage" rather than reading the file, and recommended indexes on `project`, `dueDate` and `priority`.

**What I checked myself**

The token finding was wrong by this point, and I could show it. `backend/src/models/User.js` declares `tokenVersion`, `backend/src/middleware/auth.js` compares the token's `tv` claim against the stored version and returns 401 when they differ, and `changePassword` in `auth.controller.js` increments it and re-signs only the current device. That work was done in Activity 2, before this review ran, so the review was describing a state of the code that no longer existed.

The "inferred" Task model was the more useful catch. `backend/src/models/Task.js` declares six compound indexes, all owner-scoped except the last, and gets four more from `index: true` on the field definitions, so it carries ten in total. `Project.js` declares three compound indexes plus two from field level. The `tasks.project` index it recommended is one of the six, and `dueDate` and `priority` are covered as well. The `$lookup` concern was right in principle and already answered in practice: `taskStatsStages()` and `getProjectDetail()` in `project.service.js` join into `tasks`, and `listTasks()` joins into `projects`, each on an indexed field.

I also confirmed what it said about User: there is no `schema.index()` call in that file at all, and the only index beyond `_id` is the unique one created by `email`.

**Outcome**

No code changed from this run. The finding it led with was already fixed, and its index recommendations were made against a model it had chosen not to open, so most of them already existed. The two items it got right are still open and are the ones I kept: deleting a project removes the tasks and then the project in two separate writes with no transaction, and deleting a user leaves their data behind. Both are written into the README as known limitations rather than left for a reviewer to find.

---

## Activity 4 — Frontend review

**What I asked Code0**

> Review the React frontend. Check component reuse, the API service layer, auth state and error handling. Find duplicated logic and usability problems.

**What it returned**

It read the services, the context providers, every page and the shared modals, then reported:

- The same password-change finding again, this time with a code sample to paste into the frontend: read the user, compare the password, increment the version, rehash and save.
- Duplicated validation: `TaskFormModal` and `ProjectFormModal` each carry their own `validate()` with the same checks.
- Inconsistent error messages, with some screens showing technical text and others showing readable text.
- Inconsistent empty states, some with an action and some without.
- No loading state exposed from the auth context.

**What I checked myself**

The suggested fix cannot work, and that is the most useful thing this run produced. It puts `bcrypt.compare` and a read of `user.password` inside a React component. `password` is declared `select: false` on the schema, so the browser can never receive it, and password hashing does not belong in the client at all. The fix belongs on the server, and after Activity 2 it was already there.

The duplication is real and wider than reported. The string "Use at least 2 characters" appears in `TaskFormModal.jsx`, `ProjectFormModal.jsx`, `Register.jsx` and `Settings.jsx`, and the email pattern is inlined in `Login.jsx`, `Register.jsx` and `Settings.jsx`. The server already owns all of those rules in `validators/`, so the same rule now lives in several places: Zod, the two modals and three pages.

Two of its points were wrong in a way worth recording. Raw network text cannot reach the screen, because the interceptor in `services/api.js` rewrites it into a readable sentence. The genuine problem is the opposite of what it described: `GlobalSearch.jsx` catches a failed request and renders "No matches", and the `listProjectOptions` handlers in `Tasks.jsx` and `Kanban.jsx` catch a failure and set an empty list. A dead API looks exactly like an empty page, which is worse than an ugly error. Its loading claim was also wrong: `AuthContext` does expose `loading`, `ProtectedRoute` shows a spinner while the session is unknown, and `Dashboard`, `Activity` and `TaskList` show skeletons while their data is in flight. That split is deliberate.

**Outcome**

I did not paste its fix. What I took from the run is a refactor I now want, one shared validator used by both modals and both pages instead of four copies of the same rule, and a real bug I had not noticed, a failed request rendering as an empty list. Both are recorded as known limitations rather than quietly dropped.

---

## Activity 5 — Testing and debugging

**What I asked Code0**

> Review the main workflows and the tests. Find edge cases in auth, project management, task creation and kanban status updates. Suggest reproducible tests.

**What it returned**

A twenty-one case edge-case matrix covering login and session, project management, task creation and update, and kanban drag and drop, each with a reason it matters and steps to reproduce. It followed that with an outline of a Cypress suite, with sample specs for each area and a summary table of which tests to write first.

**What I checked myself**

The suite does not apply as written. This project tests with Jest and Supertest on the backend and Vitest with React Testing Library on the frontend. There is no Cypress anywhere in it, so the specs would have to be rewritten rather than run.

Several cases assume rules this application does not have. There is no rule preventing a project from being archived while tasks are open, no blocked transition from Done back to In Progress, and no Overdue column on the board. Those cases describe a generic task application, not this one, which is what a review produces when it is not tied to the code it is reviewing.

The case that does matter is the one it repeats from the other two runs, that a password change must invalidate old tokens. That is implemented, and it is covered by the tests added in Activity 2.

**Outcome**

I used the matrix as a checklist rather than a plan and added none of its suggested tests, because for this codebase they either already exist or describe behaviour the application does not have. The gap it did expose is on the frontend rather than in the API: nothing tests that a failed request is shown as a failure rather than as an empty list. That is the next test I want to write.
