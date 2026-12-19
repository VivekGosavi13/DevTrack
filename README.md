# DevTrack

**Plan better. Build smarter. Ship faster.**

DevTrack is a personal developer workspace: projects, tasks, a Kanban board, deadlines and progress analytics in one place. It is a full MERN application - MongoDB, Express, React and Node - with JWT authentication, server-side ownership checks and automated tests on both sides.

![Overview](screenshots/01-overview.png)

---

## 1. What it is

Developers juggle feature work, bug fixes, learning tasks and personal projects across notes, spreadsheets and half-finished issue trackers. DevTrack keeps that in one workspace and answers the questions that actually matter:

- What am I working on right now?
- What should I pick up next?
- Which tasks are overdue?
- How much have I completed recently?
- Which projects are close to done?

Every number on the dashboard is computed from your own MongoDB records. Nothing is hardcoded and nothing is faked.

## 2. Main features

| Area | What works |
| --- | --- |
| Authentication | Register, sign in, sign out, change password, session that survives refresh, protected routes, HttpOnly cookie |
| Dashboard | 10 live statistics, 7-day completion chart, project progress, upcoming deadlines, recent activity, quick actions, empty state for new accounts |
| Projects | Create, edit, delete, archive, restore, search, filter by status, sort by name/date/progress, detail page with task list |
| Tasks | Create, edit, delete, status and priority changes, due dates, tags, search, combined filters, overdue filter, sorting, pagination |
| Kanban | Four columns, drag and drop with @dnd-kit, optimistic update, rollback if the API call fails, per-column task creation, project and priority filters |
| Activity | Every project and task change is recorded and shown newest first, filterable by entity type |
| Settings | Edit name and email, change password, account details, sign out |
| Search | Global search across projects and tasks from the header, plus backend filtering on every list |

## 3. Technology

**Frontend** - React 18, Vite, JavaScript (ES2020+), Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts, React Hot Toast, @dnd-kit (core, sortable, utilities).

**Backend** - Node.js, Express, Mongoose, JSON Web Tokens, bcryptjs, Zod, Helmet, CORS, express-rate-limit, cookie-parser, Morgan.

**Database** - MongoDB Community Server or MongoDB Atlas, with indexes on owner, project, status, priority and dueDate.

**Testing** - Jest and Supertest with mongodb-memory-server on the backend; Vitest and React Testing Library on the frontend.

**Development** - Git, GitHub, VS Code, Code0 VS Code extension (see `docs/CODE0_USAGE.md`).

No alternative frameworks or databases are used. The app is a genuine MERN project.

## 4. Screenshots

| Page | Screenshot |
| --- | --- |
| Overview | `screenshots/01-overview.png` |
| My Projects | `screenshots/02-projects.png` |
| My Tasks | `screenshots/03-tasks.png` |
| Kanban Board | `screenshots/04-kanban.png` |
| Activity | `screenshots/05-activity.png` |
| Settings | `screenshots/06-settings.png` |
| Project detail | `screenshots/07-project-detail.png` |

All screenshots were captured from the running application with seeded demo data at 1440x900.

## 5. Architecture overview

```
React (Vite, port 5173)
   |  Axios, credentials: 'include'
   v
Express API (port 5000)  ->  routes -> controllers -> services -> Mongoose models -> MongoDB
```

- The Vite dev server proxies `/api` to `http://localhost:5000`, so the auth cookie is first-party in development.
- Authentication uses a signed JWT stored in an HttpOnly cookie. `Authorization: Bearer <token>` also works for tools such as Postman.
- Controllers stay thin; business logic lives in `backend/src/services`.
- Every private query is scoped by `owner` (projects, tasks) or `user` (activity) inside the database query, not just in the UI.

Full detail: `docs/ARCHITECTURE.md`.

## 6. Database design

| Collection | Key fields | Notes |
| --- | --- | --- |
| `users` | name, email (unique), password | bcrypt hash, `password` excluded from queries by default |
| `projects` | name, description, color, status, startDate, dueDate, owner | status: Planning / Active / On Hold / Completed / Archived |
| `tasks` | title, description, project, owner, status, priority, dueDate, tags, completedAt | status: To Do / In Progress / In Review / Done; priority: Low / Medium / High / Urgent |
| `activities` | user, action, entityType, entityId, description, createdAt | append-only audit trail |

Indexes: `{owner,status}`, `{owner,project}`, `{owner,priority}`, `{owner,dueDate}`, `{owner,createdAt}`, `{project,status}`, `{user,createdAt}` on activity, plus the unique index on `users.email`.

**Deletion policy:** deleting a project deletes its tasks first, then the project. MongoDB transactions need a replica set and the default local install is a standalone server, so the cascade is two ordered operations rather than one atomic transaction. This is documented rather than hidden - see `docs/ARCHITECTURE.md`.

## 7. Project structure

```
DevTrack/
├── frontend/                 React app (Vite)
│   ├── public/
│   ├── src/
│   │   ├── components/       common, layout, dashboard, projects, tasks, kanban
│   │   ├── context/          AuthContext, UIContext
│   │   ├── hooks/            useDebounce, useClickOutside, useAsync
│   │   ├── pages/            Overview, Projects, ProjectDetail, Tasks, Kanban, Activity, Settings, Login, Register, NotFound
│   │   ├── routes/           AppRoutes, ProtectedRoute
│   │   ├── services/         axios client + one module per resource
│   │   ├── styles/           Tailwind entry
│   │   ├── test/             Vitest setup and tests
│   │   ├── utils/            constants, formatting
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/           env, database connection
│   │   ├── controllers/      HTTP layer
│   │   ├── middleware/       auth, validation, errors, rate limiting
│   │   ├── models/           User, Project, Task, Activity
│   │   ├── routes/           one router per resource
│   │   ├── services/         business logic and queries
│   │   ├── validators/       Zod schemas
│   │   ├── utils/            ApiError, asyncHandler, token, pagination
│   │   ├── scripts/          seed.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                Jest + Supertest suites
│   ├── .env.example
│   └── package.json
├── docs/                     ARCHITECTURE, API_DOCUMENTATION, TESTING, CODE0_USAGE
├── scripts/                  helper notes for the npm commands
├── screenshots/              captured from the running app
├── package.json              root scripts: install:all, dev, test, seed, build
├── .gitignore
├── LICENSE
└── README.md
```

## 8. Installation (Windows CMD)

Requirements: Node.js 18 or newer, npm, and MongoDB (local or Atlas).

```bat
:: 1. Extract the ZIP, then open the DevTrack folder
cd DevTrack

:: 2. Create your environment file
copy backend\.env.example backend\.env
:: then edit backend\.env and set MONGODB_URI and JWT_SECRET

:: 3. Install all dependencies (root, backend, frontend)
npm run install:all

:: 4. Optional: add demo data (demo@devtrack.dev / DevTrack@123)
npm run seed

:: 5. Start the API and the web app together
npm run dev
```

Open http://localhost:5173.

Generate a strong JWT secret with:

```bat
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 9. Environment configuration

`backend/.env` (copy of `backend/.env.example`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/devtrack
JWT_SECRET=<48+ random characters>
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
COOKIE_NAME=devtrack_token
```

The API refuses to start if `MONGODB_URI` or `JWT_SECRET` is missing, still the example placeholder, or shorter than 32 characters.

The frontend needs no `.env` file in development because Vite proxies `/api`. For a different API origin, create `frontend/.env` with `VITE_API_URL=http://localhost:5000/api`.

## 10. Database setup

**Local MongoDB Community Server**

1. Install MongoDB Community Server and keep the default service running.
2. Connection string: `mongodb://127.0.0.1:27017/devtrack`.
3. The database and collections are created automatically on first write.

**MongoDB Atlas**

1. Create a free cluster and a database user.
2. Allow your IP under Network Access.
3. Copy the connection string into `MONGODB_URI`, for example:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/devtrack?retryWrites=true&w=majority`
4. URL-encode special characters in the password.

## 11. Running the application

| Command (from the root) | What it does |
| --- | --- |
| `npm run install:all` | Installs root, backend and frontend dependencies |
| `npm run dev` | Starts the API (5000) and the Vite dev server (5173) together with concurrently |
| `npm run seed` | Creates or refreshes the demo account and its data |
| `npm run test` | Runs the backend suite, then the frontend suite |
| `npm run build` | Builds the production frontend bundle |
| `npm start` | Starts the API only (`node src/server.js` inside `backend/`) |

URLs: frontend `http://localhost:5173`, API `http://localhost:5000`, health check `http://localhost:5000/api/health`.

## 12. Demo data

`npm run seed` is optional and safe to re-run. It:

- refuses to run when `NODE_ENV=production`;
- touches only the dedicated `demo@devtrack.dev` account;
- replaces that account's projects, tasks and activity, so it never duplicates records;
- never overwrites other users' data.

It creates 3 projects (Personal Portfolio Website, E-commerce Web Application, Weather Dashboard), 14 tasks across all statuses and priorities, deadlines in the past and near future, completed tasks spread over the last few days, and 8 activity records.

Sign in with `demo@devtrack.dev` / `DevTrack@123`.

## 13. Testing

```bat
npm run test              :: everything
cd backend && npm test    :: API only
cd frontend && npm test   :: UI only
```

Results from the delivered build: **55 backend tests and 26 frontend tests, 81 total, all passing**. Details, including what is not covered, are in `docs/TESTING.md`.

The backend suite runs against an in-memory MongoDB (`mongodb-memory-server`), so it never touches your real database. Set `TEST_MONGODB_URI` to use a real test database instead; the suite refuses any database whose name does not contain "test".

## 14. API

All endpoints are under `/api`. Every response uses the same envelope:

```json
{ "success": true, "message": "Task created successfully", "data": {} }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "title", "message": "Task title is required" }] }
```

Resources: `/auth`, `/users`, `/projects`, `/tasks`, `/dashboard`, `/activity`, `/search`. Full reference with request and response examples: `docs/API_DOCUMENTATION.md`.

## 15. Security

- Passwords hashed with bcrypt (cost 12; cost 4 in tests for speed) and never returned by any endpoint.
- JWT in an HttpOnly cookie (`SameSite=Lax` in development, `Secure` + `SameSite=None` in production), 1-day expiry, configurable.
- Ownership is enforced in the database query for every project, task and activity read and write; a foreign id returns 404 rather than leaking existence.
- Zod validation on every body, query and route parameter; unknown fields are stripped, so a client cannot mass-assign `owner`.
- Helmet security headers, explicit CORS origin with credentials, rate limiting on `/api/auth` (20 requests / 15 min) and across the API.
- Central error handler: no stack traces in production, safe messages, consistent status codes.
- `.env` files and `node_modules` are excluded from the ZIP and from git.

## 16. Development tools and Code0

The project is structured for the Code0 VS Code extension (`frigga.code0`): service-based backend, small frontend modules, and a documented request lifecycle. `docs/CODE0_USAGE.md` contains five activity templates - codebase understanding, backend API review, database review, frontend review, and testing and debugging - with clearly marked fields for the observations you record after running each prompt. Those fields are intentionally empty: no Code0 session has been run for this build, and the file says so instead of inventing results.

## 17. Known limitations

- The project cascade delete is two ordered operations, not a single transaction (standalone MongoDB has no transactions). Tasks are removed before the project.
- No email verification, password reset or OAuth. Password change requires the current password.
- No real-time updates between tabs or devices; refresh to see changes made elsewhere.
- The Kanban board loads up to 100 tasks at a time (the API maximum per page). Larger boards need pagination or virtualisation.
- Activity records are kept forever; there is no retention policy or cleanup job.
- There is no rate limit specific to search, only the global API limiter.
- The production frontend bundle is a single ~810 kB chunk (238 kB gzipped). Code splitting has not been set up.
- Accessibility has been implemented carefully (labels, focus rings, keyboard drag support) but has not been audited with a screen reader.
- Deployment is not included: no Dockerfile, CI pipeline or hosting configuration.
- The frontend logs one expected `401` in the browser console when a signed-out visitor loads the app, because the session probe (`GET /api/auth/me`) correctly returns 401. It is not an error state.

## 18. Future improvements

- Email verification and password reset.
- Per-user notification preferences and reminders for overdue tasks.
- Task comments, attachments and sub-tasks.
- Board pagination or virtualisation for very large boards.
- Code splitting and route-level lazy loading.
- Replica-set deployment so the project delete can become a single transaction.
- GitHub integration to link commits and pull requests to tasks.

## 19. Git and GitHub

```bat
git init
git add .
git commit -m "feat: initial DevTrack MERN workspace"
git branch -M main
git remote add origin https://github.com/<your-username>/devtrack.git
git push -u origin main
```

Suggested follow-up commits: `feat(api): project and task services`, `feat(web): dashboard analytics`, `feat(web): kanban drag and drop`, `test: backend and frontend suites`, `docs: architecture and API reference`.

This repository has not been published anywhere; the commands above are for you to run.

## 20. License

MIT - see `LICENSE`.
