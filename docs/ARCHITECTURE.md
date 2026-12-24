# DevTrack architecture

## 1. System overview

```
Browser (React + Vite, :5173)
  |  fetch/XHR via Axios, withCredentials: true, /api proxied by Vite
  v
Express API (:5000)
  routes -> middleware (auth, validation, rate limit) -> controllers -> services -> Mongoose -> MongoDB
```

Two deployable units and one database:

- `frontend/` - single page application, no server rendering.
- `backend/` - stateless REST API; any instance can serve any request because the session lives in a signed cookie, not in server memory.
- MongoDB - the only stateful component.

## 2. Frontend architecture

- **Routing** (`src/routes`): `AppRoutes` declares the route table; `ProtectedRoute` guards the authenticated shell and redirects to `/login` with the attempted path in location state; `PublicOnlyRoute` keeps signed-in users off the auth pages.
- **State**: React Context only. `AuthContext` owns the current user and session lifecycle; `UIContext` owns the global create-project/create-task modals and a `dataVersion` counter that pages watch to refetch after a global mutation. No Redux or Zustand.
- **Data access** (`src/services`): one module per resource over a shared Axios instance. The instance sets `withCredentials`, a 20 s timeout, and a response interceptor that normalises errors (`message`, `fieldErrors`, `status`) and broadcasts a `devtrack:unauthorized` event on 401, which clears the auth context.
- **Components**: `common` holds the design-system primitives (Button, Input, Select, Textarea, Modal, ConfirmDialog, Badge, Skeleton, EmptyState, ErrorState, Pagination, PageHeading); `layout` holds Sidebar, Header, GlobalSearch, CreateMenu, UserMenu, AppLayout; the rest are grouped by feature.
- **Styling**: Tailwind with a small custom palette (`canvas`, `surface`, `sidebar`, `ink`, `muted`, `line`, `accent`, `success`, `warning`, `danger`) and two shadows. Reusable class compositions live in `src/styles/index.css` as `card`, `page-title`, `label`, `skeleton` and friends.
- **Forms**: controlled inputs with client-side validation that mirrors the Zod rules on the server, field-level error display, and server field errors merged back into the form on failure.

## 3. Backend architecture

```
src/app.js            express app: helmet, cors, json, cookies, morgan, /api routes, 404, error handler
src/server.js         env validation, database connection, listen, graceful shutdown
src/routes/*.routes   endpoint definitions and per-route validation
src/controllers/*     HTTP in/out only
src/services/*        business rules and database queries
src/models/*          Mongoose schemas, enums, indexes, hooks
src/middleware/*      requireAuth, validate, rate limiters, error handler, notFound
src/validators/*      Zod schemas
src/utils/*           ApiError, asyncHandler, token helpers, pagination, ObjectId guard
```

Responsibilities are kept apart deliberately: routes never touch models, controllers never build queries, services never touch `req`/`res`.

## 4. Authentication flow

1. `POST /api/auth/register` or `/login` validates input, hashes or compares the password with bcrypt, signs a JWT (`sub` = user id, `tv` = the user's current `tokenVersion`) and sets it as an HttpOnly cookie.
2. The browser stores the cookie automatically; JavaScript cannot read it.
3. On boot, `AuthContext` calls `GET /api/auth/me`. A 401 means "signed out" and is treated as a normal state, not an error.
4. `requireAuth` reads the cookie (or `Authorization: Bearer`), verifies the signature and expiry, loads the user, and attaches `req.user`.
5. `POST /api/auth/logout` clears the cookie. `POST /api/auth/change-password` re-signs the token after a successful change.
6. Expired or tampered tokens return 401 with a readable message; the frontend drops the session on any 401 from a non-probe request.

Cookie flags: `httpOnly: true`, `secure: true` in production, `sameSite` from `COOKIE_SAME_SITE` (`lax` by default; `none` only when the frontend is served from another site over HTTPS), `path: '/'`, 24 h max age. JWT lifetime is `JWT_EXPIRES_IN` (default `1d`). `TRUST_PROXY` is unset by default so a client cannot choose its own address through `X-Forwarded-For`; set it to the number of proxies in front of the API when there are any.

## 5. Request lifecycle (example: PATCH /api/tasks/:id/status)

1. `apiLimiter` allows the request.
2. `requireAuth` verifies the cookie and loads the user.
3. `validate({ params, body })` parses the id and the status against Zod, replacing `req.params`/`req.body` with the parsed values.
4. `task.controller.updateTaskStatus` calls `task.service.updateTaskStatus(userId, id, status)`.
5. The service loads the task with `{ _id, owner }`, so another user's task is simply not found, updates `status` and `completedAt`, saves, and writes an activity record.
6. The controller responds `{ success: true, message, data: { task } }`.
7. Any thrown `ApiError` or unexpected error reaches `errorHandler`, which maps Mongoose cast/validation/duplicate-key errors and returns the standard error envelope.

## 6. Database relationships

```
User 1---* Project 1---* Task
User 1---* Activity (entityId references a project or task)
```

- `Task.project` and `Task.owner` are ObjectIds with indexes.
- Ownership is duplicated on the task so that every task query can be scoped by `owner` without a join, which also protects against a stale project reference.
- `Activity.entityId` is a plain ObjectId plus `entityType`; the feed is historical, so it intentionally survives deletion of the entity it describes.

**Deletion policy.** Deleting a project removes its tasks first, then the project document. MongoDB multi-document transactions require a replica set; the default local MongoDB Community install is standalone, so the cascade is two ordered operations. If the process dies between them, the tasks are already gone (the safe direction) and the project can be deleted again. A replica-set deployment could wrap both in `session.withTransaction` - the service is the only place that would change.

## 7. Error handling

- Every async handler is wrapped by `asyncHandler`, so rejections reach the error middleware instead of hanging.
- `ApiError` carries a status code, a user-facing message and optional field errors.
- `errorHandler` maps: `CastError` -> 400, Mongoose `ValidationError` -> 400, duplicate key 11000 -> 409, malformed JSON -> 400, anything else -> 500 with a generic message in production. Stack traces are only returned outside production.
- Unknown routes return a JSON 404 from `notFound`.

## 8. Security architecture

| Concern | Implementation |
| --- | --- |
| Password storage | bcrypt, cost 12 (4 in tests), `select: false` on the field |
| Session | HttpOnly JWT cookie, signature and expiry verified on every request |
| Authorization | Owner scoping inside the query for every private read and write; foreign ids return 404 |
| Mass assignment | Zod strips unknown keys; `owner` always comes from `req.user` |
| Input validation | Zod on params, query and body; ObjectId format checked before hitting MongoDB |
| Transport/headers | Helmet, explicit CORS origin with credentials |
| Abuse | `express-rate-limit`: 20 requests / 15 min on auth routes, 300 / min on the API (disabled in tests) |
| Secrets | Only in `backend/.env`, validated at startup, never in frontend code |
| Data exposure | `toPublicJSON` on the user model; no password hashes or internals in responses |

## 9. Frontend/backend contract

- All responses are JSON with a `success` flag; list endpoints add `meta` with `page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`.
- Dates cross the wire as ISO strings and are formatted in the browser.
- The completion chart buckets by the server's local calendar day: `$dateToString` is given the host's current UTC offset so it agrees with the zero-filled day keys, and archived projects' tasks are left out of it.
- Filtering, searching, sorting and pagination are performed in MongoDB, never by downloading everything and filtering in React.
