# Helper scripts

The commands you need are exposed through npm scripts so they behave the same in Windows CMD, PowerShell and a Unix shell. `npm --prefix <dir>` is used instead of `cd`, which is what keeps them portable.

| Command | Runs | Notes |
| --- | --- | --- |
| `npm run install:all` | `npm install`, then `npm --prefix backend install`, then `npm --prefix frontend install` | Run once after extracting the ZIP |
| `npm run dev` | `concurrently "npm --prefix backend run dev" "npm --prefix frontend run dev"` | API on 5000, web on 5173 |
| `npm run seed` | `npm --prefix backend run seed` | Demo data; refuses to run with `NODE_ENV=production` |
| `npm run test` | backend Jest suite, then frontend Vitest suite | Uses an in-memory MongoDB |
| `npm run build` | `npm --prefix frontend run build` | Output in `frontend/dist` |
| `npm start` | `npm --prefix backend start` | API only, no dev server |

## Creating the environment file in CMD

```bat
copy backend\.env.example backend\.env
```

Then edit `backend/.env` and set `MONGODB_URI` and a real `JWT_SECRET`:

```bat
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Seed data

`backend/src/scripts/seed.js` creates the demo account `demo@devtrack.dev` / `DevTrack@123` with 3 projects, 14 tasks and 8 activity records. Re-running it replaces that account's demo data instead of duplicating it.
