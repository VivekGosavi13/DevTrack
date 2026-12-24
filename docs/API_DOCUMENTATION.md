# DevTrack API reference

Base URL: `http://localhost:5000/api`

## Conventions

- Authentication: HttpOnly cookie set by login/register, or `Authorization: Bearer <token>`.
- Success envelope: `{ "success": true, "message": "...", "data": { ... } }`
- List envelope adds `meta`: `{ "success": true, "message": "...", "data": { "items": [] }, "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false } }`
- Error envelope: `{ "success": false, "message": "...", "errors": [{ "field": "title", "message": "Task title is required" }] }`
- Status codes: 200 read/update, 201 create, 400 validation, 401 unauthenticated, 404 missing or not yours, 409 duplicate, 429 rate limited, 500 server error.

## Health

`GET /api/health` - public. `200` with `{ success: true, data: { uptime } }`.

## Authentication

### POST /api/auth/register
Public. Rate limited (20 / 15 min).

Body: `{ "name": "Vivek Gosavi", "email": "vivek@example.com", "password": "Password123", "confirmPassword": "Password123" }`

`201`:
```json
{ "success": true, "message": "Account created successfully",
  "data": { "user": { "id": "665f...", "name": "Vivek Gosavi", "email": "vivek@example.com", "createdAt": "...", "updatedAt": "..." } } }
```
Errors: `400` validation (email format, password < 8, passwords do not match), `409` email already registered.

### POST /api/auth/login
Public. Body: `{ "email": "...", "password": "..." }`. `200` with `data.user`, sets the cookie. `401` invalid credentials.

### POST /api/auth/logout
Public. Clears the cookie. `200`.

### GET /api/auth/me
Auth required. `200` with `data.user`. `401` when signed out or the token expired.

### POST /api/auth/change-password
Auth required. Body: `{ "currentPassword": "...", "newPassword": "...", "confirmNewPassword": "..." }`.
`200` on success and re-issues the cookie. `400` wrong current password, weak new password, or mismatch.

## Users

### GET /api/users/profile
Auth required. `200` with `data.user`.

### PUT /api/users/profile
Auth required. Body: `{ "name": "New Name", "email": "new@example.com" }` (at least one field).
`200` with the updated user. `409` if the email belongs to another account.

## Projects

All project endpoints require authentication and are scoped to the owner.

### POST /api/projects
Body: `{ "name": "Portfolio", "description": "...", "color": "#6366F1", "status": "Active", "startDate": "2026-01-05", "dueDate": "2026-02-20" }`
`201` with `data.project`, including `progress`, `taskCount`, `completedTaskCount`.

### GET /api/projects
Query: `search`, `status` (Planning | Active | On Hold | Completed | Archived), `sort` (`name`, `-name`, `createdAt`, `-createdAt`, `progress`, `-progress`, `dueDate`, `-dueDate`), `includeArchived` (`true`/`false`), `page`, `limit` (max 100).
Archived projects are excluded unless `status=Archived` or `includeArchived=true`.

### GET /api/projects/options
Lightweight list for selectors, archived excluded: `200` with `data.projects` as `[{ id, name, color, status }]`.

### GET /api/projects/:id
`200` with the project plus `counts: { pending, inProgress, inReview, overdue }`. `404` if missing or not yours, `400` invalid id.

### PUT /api/projects/:id
Any subset of the create fields. Changing the status to or from `Archived` is recorded as archive/restore.

### DELETE /api/projects/:id
Deletes the project and its tasks. `200` with `{ "id": "...", "deletedTaskCount": 4 }`.

### PATCH /api/projects/:id/archive  |  PATCH /api/projects/:id/restore
Sets status to `Archived` or back to `Active`.

## Tasks

### POST /api/tasks
Body: `{ "title": "Wire up checkout", "description": "...", "project": "<projectId>", "status": "To Do", "priority": "High", "dueDate": "2026-01-10", "tags": ["backend", "payments"] }`
`201` with `data.task`. `400` invalid input, `404` project not found or not yours.

### GET /api/tasks
Query: `search` (title, description, tags), `project`, `status`, `priority`, `overdue` (`true`), `dueFrom`, `dueTo` (`YYYY-MM-DD` or ISO), `tag`, `sort` (`dueDate`, `-dueDate`, `createdAt`, `-createdAt`, `title`, `-title`, `priority`, `-priority`), `page`, `limit`.
Each task includes `project: { id, name, color, status }` and `isOverdue`.

### GET /api/tasks/:id
`200` with `data.task`. `404` if missing or not yours.

### PUT /api/tasks/:id
Any subset of the create fields. Moving to `Done` sets `completedAt`; moving out of `Done` clears it.

### PATCH /api/tasks/:id/status
Body: `{ "status": "In Review" }`. Used by the Kanban board. Records `task.completed` or `task.reopened` activity when the status crosses `Done`.

### DELETE /api/tasks/:id
`200` with `{ "id": "..." }`.

## Dashboard

### GET /api/dashboard/stats
`200` with `data.stats`: `totalProjects`, `activeProjects`, `completedProjects`, `totalTasks`, `pendingTasks`, `inProgressTasks`, `reviewTasks`, `completedTasks`, `overdueTasks`, `upcomingDeadlines` (next 7 days). Archived projects and their tasks are excluded from every number, so the counts stay consistent with each other.

### GET /api/dashboard/chart
`200` with `data.chart`: seven entries `{ date, label, completed }`, zero-filled for days with no completions. Optional `days` (7-30). Days are the server's local calendar days, so a task completed just after midnight counts on that day.

### GET /api/dashboard/project-progress
`200` with `data.items` (`id`, `name`, `color`, `status`, `progress`, `taskCount`, `completedTaskCount`) and `data.total`.

### GET /api/dashboard/upcoming-tasks
`200` with `data.tasks`: the next five tasks by due date that are not done and not past due.

### GET /api/dashboard/activity
`200` with `data.activity`: the eight most recent activity records.

## Activity

### GET /api/activity
Query: `entityType` (`project` | `task`), `page`, `limit`. Newest first, paginated.

## Search

### GET /api/search?q=term
Auth required. Searches project names/descriptions and task titles/descriptions/tags in MongoDB.
`200` with `data.projects` and `data.tasks` (up to 5 each). `400` when `q` is empty.

## Common errors

| Status | When |
| --- | --- |
| 400 | Validation failed, invalid ObjectId, malformed JSON |
| 401 | No cookie, invalid or expired token, wrong credentials |
| 404 | Resource missing or owned by another user |
| 409 | Duplicate email |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error (generic message in production) |
