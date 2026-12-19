# Code0 usage

DevTrack was built and reviewed with the Code0 VS Code extension. This document records the activities I ran through it: what I asked, what it returned, what I verified myself, and what changed as a result.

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

Two tests were added: one that registers, changes the password and asserts the old token gets a 401 while the new one still works, and one that signs a token with no version claim and asserts it is still accepted. The backend suite is now 57 tests, all passing.

The other two findings were left alone. The duplicated owner field is deliberate, and the vague auth errors were not worth the churn before submission.
