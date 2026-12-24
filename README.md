# DevTrack

**Plan better. Build smarter. Ship faster.**

DevTrack is a personal developer workspace: one place to plan projects, break them into tasks, move work across a Kanban board and see how much you actually finished. It is a full MERN application with JWT authentication, server-side ownership checks and automated tests on both sides.

---

## What DevTrack is

Developers usually track their work in three or four places at once - a notes app for ideas, a spreadsheet for deadlines, a half-used issue tracker for one project and nothing at all for the rest. DevTrack pulls that into a single workspace built around the questions that matter day to day:

- What am I working on right now?
- What should I pick up next?
- Which tasks are overdue?
- How much did I get done this week?
- Which projects are close to finished?

Every number on the dashboard is computed from the user's own MongoDB records. Nothing is hardcoded, nothing is simulated, and a new account starts with an honest empty state instead of sample charts.

## Features

**Dashboard**
- Ten live statistics: total, active and completed projects; total, pending, in-progress, in-review, completed and overdue tasks; deadlines in the next seven days.
- Seven-day task completion chart built from real `completedAt` timestamps.
- Per-project progress with task counts, upcoming deadlines, recent activity and quick actions.
- A guided empty state for new accounts.

**Projects**
- Create, edit, delete, archive and restore.
- Five statuses: Planning, Active, On Hold, Completed, Archived.
- Colour, description, start date and target completion date.
- Search, filter by status, sort by name, creation date, progress or due date.
- A detail page with its own statistics, progress bar and task list.

**Tasks**
- Four statuses (To Do, In Progress, In Review, Done) and four priorities (Low, Medium, High, Urgent).
- Due dates, tags, descriptions, per-task detail view.
- Search across titles, descriptions and tags; filter by project, status and priority; overdue-only filter; sorting; pagination.
- Changing a task to Done records a completion date; reopening it clears it.

**Kanban board**
- Four columns, drag and drop with `@dnd-kit`.
- The status is saved to MongoDB on drop, with an optimistic update and rollback if the request fails.
- Project and priority filters, and task creation from any column.

**Activity and search**
- Every project and task change is recorded with a description and timestamp, filterable by entity type.
- Global search in the header across projects and tasks, with a keyboard shortcut (Ctrl/Cmd + K).

**Account**
- Register, sign in, sign out, edit name and email, change password.
- Session survives a refresh through an HttpOnly cookie.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, JavaScript (ES2020+), Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts, React Hot Toast, @dnd-kit (core, sortable, utilities) |
| Backend | Node.js, Express, Mongoose, JSON Web Tokens, bcryptjs, Zod, Helmet, CORS, express-rate-limit, cookie-parser, Morgan |
| Database | MongoDB (Community Server or Atlas) with indexes on owner, project, status, priority and dueDate |
| Testing | Jest + Supertest + mongodb-memory-server (backend), Vitest + React Testing Library (frontend) |
| Tooling | Git, GitHub, VS Code, Code0 VS Code extension |

No alternative backend frameworks, databases or frontend frameworks are used.

## Architecture

### Folder structure

```
DevTrack/
├── frontend/                  React application (Vite dev server on port 5173)
│   ├── public/                favicon
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/        Button, Input, Select, Textarea, Modal, ConfirmDialog,
│   │   │   │                  Badge, Skeleton, EmptyState, ErrorState, Pagination, PageHeading
│   │   │   ├── layout/        Sidebar, Header, GlobalSearch, CreateMenu, UserMenu, Brand,
│   │   │   │                  AppLayout, AuthLayout
│   │   │   ├── dashboard/     StatCard, CompletionChart, ProjectProgressList, UpcomingDeadlines, RecentActivity
│   │   │   ├── projects/      ProjectCard, ProjectFormModal
│   │   │   ├── tasks/         TaskList, TaskFormModal, TaskDetailModal
│   │   │   └── kanban/        KanbanColumn, KanbanCard
│   │   ├── context/           AuthContext (session), UIContext (global create modals, dataVersion)
│   │   ├── hooks/             useDebounce, useClickOutside, useDocumentEvent, useAsync
│   │   ├── pages/             Dashboard, Projects, ProjectDetail, Tasks, Kanban, Activity,
│   │   │                      Settings, Login, Register, NotFound
│   │   ├── routes/            AppRoutes, ProtectedRoute, PublicOnlyRoute
│   │   ├── services/          api.js (Axios instance) plus auth, project, task, dashboard, activity, search
│   │   ├── styles/            Tailwind entry point
│   │   ├── test/              Vitest setup and component tests
│   │   ├── utils/             cn, constants, formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
├── backend/                   Express API (port 5000)
│   ├── src/
│   │   ├── config/            env loading and validation, MongoDB connection
│   │   ├── controllers/       HTTP layer only
│   │   ├── middleware/        requireAuth, validate (Zod), rate limiters, error handler, notFound
│   │   ├── models/            User, Project, Task, Activity
│   │   ├── routes/            auth, users, projects, tasks, dashboard, activity, search
│   │   ├── services/          business logic and every database query
│   │   ├── validators/        Zod schemas for bodies, queries and params
│   │   ├── utils/             ApiError, asyncHandler, token helpers, pagination
│   │   ├── scripts/           seed.js
│   │   ├── app.js             express app: helmet, cors, cookies, JSON, routes, error handling
│   │   └── server.js          env validation, database connection, listen, graceful shutdown
│   ├── tests/                 Jest + Supertest suites and helpers
│   ├── .env.example
│   └── package.json
├── docs/                      ARCHITECTURE, API_DOCUMENTATION, TESTING, CODE0_USAGE
├── screenshots/               captured from the running application
├── scripts/                   notes on the npm commands
├── package.json               root scripts: install:all, dev, test, seed, build, start
├── .gitignore
├── LICENSE
└── README.md
```

### How the frontend talks to the backend

```
Browser (React, :5173)
   │  Axios instance with withCredentials: true
   ▼
Vite dev server  ──/api proxy──►  Express API (:5000)
                                      │ routes → middleware → controllers → services → Mongoose
                                      ▼
                                   MongoDB
```

- **One API client.** `frontend/src/services/api.js` creates a single Axios instance with `baseURL: '/api'` and `withCredentials: true`. A response interceptor normalises every failure into `{ message, fieldErrors, status }` and broadcasts a `devtrack:unauthorized` event on a 401, which `AuthContext` uses to drop the session.
- **Proxying, not CORS, in development.** Vite proxies `/api` to `http://localhost:5000`, so the auth cookie is first-party and no CORS preflight is involved. In production the same client can point at a different origin with `VITE_API_URL`; the API already allows the `CLIENT_URL` origin with credentials.
- **Resource modules.** Each resource has a small service module (`project.service.js`, `task.service.js`, and so on) that wraps the endpoints and returns `data` or `{ items, meta }`. Components never call Axios directly.
- **Session flow.** On boot `AuthContext` calls `GET /api/auth/me`. The JWT lives in an HttpOnly cookie, so JavaScript never sees the token. `ProtectedRoute` renders the app shell only when a user is present and otherwise redirects to `/login` with the attempted path, and `PublicOnlyRoute` keeps signed-in users off the auth pages.
- **Shared state.** React Context only - `AuthContext` for the session, `UIContext` for the global create-project/create-task modals and a `dataVersion` counter that pages watch to refetch after a mutation. No Redux or Zustand.
- **Server-side filtering.** Search, filters, sorting and pagination are query parameters handled in MongoDB. The browser never downloads a full collection to filter it locally.
- **Backend layering.** Routes declare endpoints and attach validation; controllers only translate HTTP in and out; services hold the business rules and every Mongoose query; models define schemas, enums, indexes and hooks. Every private query includes the owner id, so a resource that belongs to someone else returns 404 rather than leaking its existence.
- **Response shape.** All responses use `{ success, message, data }`, with `meta` added for paginated lists. Errors use `{ success: false, message, errors: [{ field, message }] }`, which the frontend maps back onto form fields.

## Setup

Requirements: Node.js 18 or newer, npm, and MongoDB (local Community Server or an Atlas cluster).

```bash
git clone https://github.com/VivekGosavi13/DevTrack.git DevTrack
cd DevTrack
```

### 1. Environment variables

Copy the example file and fill it in:

```bash
# macOS / Linux
cp backend/.env.example backend/.env

# Windows CMD
copy backend\.env.example backend\.env
```

| Key | Purpose |
| --- | --- |
| `PORT` | Port the Express API listens on (default `5000`). |
| `NODE_ENV` | `development`, `production` or `test`. |
| `MONGODB_URI` | MongoDB connection string, local or Atlas. |
| `JWT_SECRET` | Secret used to sign session tokens, at least 32 characters. |
| `JWT_EXPIRES_IN` | Token lifetime, for example `1d`. |
| `CLIENT_URL` | Frontend origin allowed by CORS, for example `http://localhost:5173`. |
| `COOKIE_NAME` | Name of the HttpOnly auth cookie. |
| `COOKIE_SAME_SITE` | `lax` (default), `strict` or `none`. Keep `lax` unless the frontend is served from another site; `none` needs `NODE_ENV=production`. |
| `TRUST_PROXY` | Leave unset when the API is reached directly, or set the number of proxies in front of it (for example `1`). |

Generate a strong secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Local MongoDB: `mongodb://127.0.0.1:27017/devtrack` (the database and collections are created on first write).
Atlas: `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/devtrack?retryWrites=true&w=majority`.

The API refuses to start if `MONGODB_URI` or `JWT_SECRET` is missing, if `JWT_SECRET` is still the example placeholder or shorter than 32 characters, or if `COOKIE_SAME_SITE` or `TRUST_PROXY` holds a value it cannot use.

### 2. Install dependencies

```bash
npm run install:all
```

This installs the root, `backend/` and `frontend/` dependencies in one step.

### 3. Optional demo data

```bash
npm run seed
```

Creates a demo account (`demo@devtrack.dev` / `DevTrack@123`) with 3 projects, 14 tasks across all statuses and priorities, deadlines and 8 activity records. It is safe to re-run: it replaces only that account's data and refuses to run when `NODE_ENV=production`.

### 4. Run it

```bash
npm run dev
```

Starts the API and the web app together. Then open **http://localhost:5173**.

## How to run it

| Command | What it does |
| --- | --- |
| `npm run install:all` | Install root, backend and frontend dependencies. |
| `npm run dev` | Start the API and the Vite dev server together with `concurrently`. |
| `npm run seed` | Create or refresh the demo account and its data. |
| `npm run test` | Run the backend suite, then the frontend suite. |
| `npm run build` | Build the production frontend bundle into `frontend/dist`. |
| `npm start` | Start the API only, without the dev server. |

| Service | URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| API | http://localhost:5000 |
| API health check | http://localhost:5000/api/health |
| MongoDB (local) | mongodb://127.0.0.1:27017/devtrack |

Individual suites:

```bash
cd backend && npm test     # Jest + Supertest, runs against an in-memory MongoDB
cd frontend && npm test    # Vitest + React Testing Library
```

The backend suite never touches your development database: it boots its own in-memory MongoDB and wipes it between tests. Set `TEST_MONGODB_URI` to use a real test server instead - the suite refuses any database whose name does not contain "test".

Common problems:

| Symptom | Fix |
| --- | --- |
| `MongooseServerSelectionError` | MongoDB is not running, or `MONGODB_URI` is wrong. Start the service or fix the connection string. |
| Atlas authentication failed | Check the user, URL-encode special characters in the password, and allow your IP in Network Access. |
| `EADDRINUSE` on 5000 or 5173 | Another process is using the port. Stop it or change `PORT`. |
| API refuses to start | `JWT_SECRET` is missing, still the placeholder, or shorter than 32 characters. |
| `Cannot reach the API` in the browser | The backend is not running, or the Vite proxy target is not `http://localhost:5000`. |
| Signed in but every request is 401 | The cookie is blocked. In development use `http://localhost:5173` (not a different host), and check `CLIENT_URL`. If the frontend really is on another site over HTTPS, set `COOKIE_SAME_SITE=none`. |

## Demo video

[![Watch the DevTrack demo](https://img.youtube.com/vi/MzfEOXOOaiI/hqdefault.jpg)](https://youtu.be/MzfEOXOOaiI)

Two minutes, from sign-in through to the Kanban board and the dashboard updating behind it.

## Screenshots

Captured from the running application with the seeded demo data at 1440x900.

**Overview** - live statistics, seven-day completion chart, project progress, deadlines and activity.

![Overview](screenshots/01-overview.png)

**My Projects** - project cards with status, progress and task counts.

![My Projects](screenshots/02-projects.png)

**My Tasks** - every task across projects with combined filters, sorting and pagination.

![My Tasks](screenshots/03-tasks.png)

**Kanban Board** - four columns with drag and drop that persists to MongoDB.

![Kanban Board](screenshots/04-kanban.png)

**Activity** - a record of every project and task change.

![Activity](screenshots/05-activity.png)

**Settings** - profile, password change and account details.

![Settings](screenshots/06-settings.png)

**Project detail** - one project with its own statistics and task list.

![Project detail](screenshots/07-project-detail.png)

## AI development experience

I used the Code0 VS Code extension to review DevTrack's architecture, database models, frontend structure and test coverage, and to check my own fixes against the code. It was useful in two different ways: understanding a codebase I had stopped holding in my head, and reviewing that codebase as an outsider would.

The rule I kept to was simple. Code0 produced analysis; I decided what was true. Every finding it reported was checked against the source or reproduced in the running app before I accepted it, and one of those checks led to a code change. That checking is the part I would defend in a conversation, because the model is confident whether or not it is right.

### Specific tasks where I used Code0

1. **Repository analysis and architecture review.** I asked it to explain the frontend architecture, the backend structure, the database models, the authentication flow and how the two halves communicate, and to point out inconsistencies. It produced the map of the system that I then rewrote into [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). I checked its claim about the cookie settings myself by reading `utils/token.js` and `app.js`, and confirmed the `SameSite` flags live in `token.js` rather than `app.js`.

2. **Express API review.** I asked it to review route organisation, controller responsibilities, validation, error handling, authentication and ownership checks. It found a real security bug: changing a password did not invalidate tokens that had already been issued, so an old session kept working for the rest of its lifetime. I confirmed the gap by reading `middleware/auth.js` and the password controller, reproduced it in the browser, then fixed it with a `tokenVersion` on the user that is embedded in the JWT and compared on every request. I added two regression tests for it. The backend suite went from 55 tests to 57 at that point, and stands at 59 with the two dashboard tests added in the final review, all passing.

3. **Database review.** I asked it to check relationships, schema validation, indexes and query efficiency across the Mongoose models. It led with the password-token issue again, which I had already fixed in the previous activity, and it described the Task model as "inferred from usage" instead of reading the file. I opened `models/Task.js` and counted the indexes myself: six compound indexes, all owner-scoped except the last, plus four from `index: true` on the fields, so ten in total. Project carries five the same way. Almost everything it recommended already existed, and its `$lookup` concern was already answered by the indexes behind `taskStatsStages()` and `listTasks()`. The two findings that did hold, a project delete that runs as two writes without a transaction and a user delete that leaves data behind, are in Known limitations.

4. **Frontend review.** I asked it to check component reuse, the API service layer, auth state and error handling. Its headline suggestion was a code sample I could not use: it put `bcrypt.compare` and a read of `user.password` inside a React component, and `password` is `select: false` on the schema, so the browser can never receive it. The duplication it found was real and wider than it said: the string "Use at least 2 characters" appears in four files (`TaskFormModal`, `ProjectFormModal`, `Register.jsx` and `Settings.jsx`), and the same email rule is inlined in three (`Login.jsx`, `Register.jsx` and `Settings.jsx`), so one rule lives in several places at once. Two of its claims were wrong in the other direction. Raw network text cannot reach the screen, because `services/api.js` rewrites it, and the real problem is the opposite: a failed request in global search and in the project filter renders as an empty result. Both are in Known limitations.

5. **Testing and debugging.** I asked it for edge cases across auth, projects, tasks and kanban updates, with reproducible tests. It returned a twenty-one case matrix and an outline of a Cypress suite. This project tests with Jest and Supertest on the backend and Vitest with React Testing Library on the frontend, so there is no Cypress to run them in, and several cases assume rules the application does not have, such as blocking an archive while tasks are open or a Done to In Progress transition. The one case that mattered, invalidating old tokens on a password change, was already implemented and covered by the two tests from activity 2.

The full record, including what each activity returned, what I verified myself and what the outcome was, is in [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md).

## Known limitations

- No email verification and no password reset flow. Accounts are usable immediately after registration.
- The Kanban board loads up to 100 tasks per board, which is the API page limit. Larger boards would need pagination or virtualisation.
- Activity records are append-only and kept indefinitely. There is no retention policy or cleanup job.
- There is no committed end-to-end test suite. The drag-and-drop Kanban interaction was verified manually in the browser rather than in jsdom.
- Everything runs against a single MongoDB instance. The project-delete path removes tasks first and then the project, because standalone MongoDB has no multi-document transactions.
- Deleting a user does not cascade to their projects and tasks. The app has no account-deletion path yet, so nothing has hit it, but the data would be orphaned.
- The same validation rule lives in several places: the Zod validators on the server, the create and edit modals, and the login, register and settings pages - four copies of the "Use at least 2 characters" rule and three of the email pattern. A single shared validator would remove the duplication.
- A failed request in global search and in the project filter renders as an empty result rather than an error, so an unreachable API looks like an empty page. No test covers this.

## License

MIT - see [LICENSE](LICENSE).
