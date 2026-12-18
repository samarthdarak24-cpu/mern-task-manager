# MERN Task Manager

A complete MERN stack application: manage tasks with create, read, update, toggle, filter and delete, persisted in MongoDB.

| Layer | Technology |
| ----- | ---------- |
| **M**ongoDB | MongoDB 8.0 (local `mongod`, data in `./data/db`) |
| **E**xpress | Express 5 REST API on port `5000` |
| **R**eact | React 19 + Vite 8 on port `5173` |
| **N**ode.js | Node.js 26 LTS, ESM modules |

## Features

- Add tasks with title, description and priority (low / medium / high)
- Toggle completion with a custom checkbox
- Change priority inline
- Delete tasks
- Filter by All / Active / Completed
- Live stats (total, active, completed)
- Server-side validation with readable error messages
- Health endpoint at `GET /api/health`

## Project structure

```
.
├── client/                  # React + Vite frontend
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── App.jsx          # Main UI
│   │   ├── api.js           # Fetch wrapper
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   └── vite.config.js       # Dev proxy /api -> http://127.0.0.1:5000
├── server/                  # Express + Mongoose API
│   ├── src/
│   │   ├── app.js           # Express app (routes, middleware)
│   │   ├── server.js        # Entry point (DB connect + listen)
│   │   ├── seed.js          # Sample data seeder
│   │   ├── config/db.js
│   │   ├── models/Task.js
│   │   ├── routes/tasks.js
│   │   └── middleware/errorHandler.js
│   ├── .env                 # Local config (not committed)
│   └── .env.example
├── scripts/
│   ├── start-db.mjs         # `npm run db` helper
│   └── api-test.mjs         # API smoke tests (21 checks)
├── data/                    # Local MongoDB data + logs (not committed)
└── package.json             # Root scripts
```

## Running the app

You need three processes: **MongoDB**, the **API server**, and the **Vite dev server**.
Open three terminals in the project folder:

```powershell
# Terminal 1 - database
npm run db

# Terminal 2 - seed sample tasks (first time only, optional) and start API
npm run seed
npm run dev:server

# Terminal 3 - React frontend
npm run dev:client
```

Then open <http://localhost:5173>.

Or run API + frontend together (with MongoDB already running) in one terminal:

```powershell
npm run dev
```

Other scripts:

| Command | What it does |
| ------- | ------------ |
| `npm run install:all` | Install root, server and client dependencies |
| `npm run build` | Production build of the React client into `client/dist` |
| `npm start` | Run the API server (`server/src/server.js`) |
| `npm run test:api` | Run the API smoke test against a running server |
| `npm run seed` | Replace tasks in MongoDB with 3 sample tasks |

## API reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| GET | `/health` | Service health check |
| GET | `/tasks` | List tasks (newest first). Optional `?completed=true\|false`, `?priority=low\|medium\|high` |
| GET | `/tasks/:id` | Get a single task |
| POST | `/tasks` | Create a task. Body: `{ title, description?, priority? }` |
| PUT | `/tasks/:id` | Update fields: `title`, `description`, `completed`, `priority` |
| PATCH | `/tasks/:id/toggle` | Flip `completed` |
| DELETE | `/tasks/:id` | Delete a task (returns `204`) |

Task shape:

```json
{
  "id": "64b7f0c2a1b2c3d4e5f60718",
  "title": "Try adding a new task",
  "description": "Optional text",
  "completed": false,
  "priority": "medium",
  "createdAt": "2026-12-18T06:13:00.000Z",
  "updatedAt": "2026-12-18T06:13:00.000Z"
}
```

Validation: `title` is required (1–120 chars), `description` max 500 chars, `priority` must be `low`, `medium` or `high`. Errors return `400` with `{ message, errors? }`; missing tasks return `404`.

## Configuration

`server/.env` (see `server/.env.example`):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/mern_tasks
```

The Vite dev server proxies `/api/*` to `http://127.0.0.1:5000` (see `client/vite.config.js`), so the frontend needs no hard-coded API URL during development.

## Deploy to Render (from GitHub)

The app deploys as **one free Render web service**: Express serves the API under `/api/*` and the built React app from `client/dist` (see `server/src/app.js`). Production data lives in a free **MongoDB Atlas** cluster, because Render does not host MongoDB.

```
GitHub repo ──► Render web service (Node, free)  ──►  MongoDB Atlas (free M0)
                 ├── GET /            React app (client/dist)
                 └── /api/*           Express + Mongoose
```

### 1. Push the code to GitHub

```powershell
git init -b main          # already initialised in this folder
git add .
git commit -m "Initial commit: MERN task manager"
gh repo create mern-task-manager --public --source=. --remote=origin --push
```

(Or create an empty repo on github.com and run `git remote add origin <url>` + `git push -u origin main`.)

### 2. Create a free MongoDB Atlas cluster

1. Sign in at <https://cloud.mongodb.com> and create a **free M0** cluster (choose the region closest to your Render region, e.g. Mumbai/Singapore).
2. **Database Access → Add New Database User**: password authentication, e.g. user `mern_app` with a strong password (avoid `@ : / ? # [ ] %`, or URL-encode them).
3. **Network Access → Add IP Address → Allow Access from Anywhere** (`0.0.0.0/0`). Render's outbound IPs are not fixed, so Atlas must accept connections from anywhere; the password protects the data.
4. **Database → Connect → Drivers**: copy the connection string and add the database name `mern_tasks` before the `?`:

```
mongodb+srv://mern_app:<password>@cluster0.xxxxx.mongodb.net/mern_tasks?retryWrites=true&w=majority
```

### 3. Deploy with the Render Blueprint

1. Sign in at <https://dashboard.render.com> with GitHub.
2. **New + → Blueprint** → connect GitHub → select the repository. Render reads `render.yaml`.
3. When prompted for the secret **`MONGO_URI`**, paste the Atlas connection string from step 2.
4. Click **Apply** and wait for the build (`npm run render:build`) to finish.
5. Your app is live at `https://<service-name>.onrender.com` (default in `render.yaml`: `https://mern-task-manager-darak.onrender.com`). If that name is already taken, change `name:` in `render.yaml` and push.

Optional: seed the production database with sample tasks:

```powershell
$env:MONGO_URI = "mongodb+srv://mern_app:<password>@cluster0.xxxxx.mongodb.net/mern_tasks?retryWrites=true&w=majority"
npm run seed
Remove-Item Env:\MONGO_URI
```

Or run `npm --prefix server run seed` from the Render **Shell** tab.

### What `render.yaml` sets up

| Setting | Value |
| ------- | ----- |
| Type / runtime | `web` / `node`, plan `free`, region `singapore` |
| Build command | `npm run render:build` (installs root + server + client with dev deps, builds the React app) |
| Start command | `npm start` → `node src/server.js` (uses Render's `PORT`) |
| Health check | `/api/health` |
| Auto deploy | On every push to `main` |
| Env vars | `NODE_ENV=production`, `MONGO_URI` (prompted, never stored in git) |
| Node version | Pinned to `24.24.0` via `.node-version` |

### Free-tier notes

- Free web services **spin down after 15 minutes of inactivity**; the next request takes ~30–60 s to wake up.
- Every push to `main` triggers an automatic redeploy; pull requests can get preview environments if enabled.
- Logs are in the Render dashboard (**Logs** tab); validate the blueprint locally with `render blueprints validate render.yaml`.

## Environment installed on this machine

Tools were installed as portable builds (no admin required) and added to the **user PATH**:

| Tool | Version | Location |
| ---- | ------- | -------- |
| Node.js / npm | v26.15.1 / 11.21.3 | `%LOCALAPPDATA%\Programs\nodejs` |
| Git (MinGit) | 2.56.1 | `%LOCALAPPDATA%\Programs\git\cmd` |
| MongoDB | 8.0.40 | `%LOCALAPPDATA%\Programs\mongodb\bin` |

The PowerShell execution policy for the current user was set to `RemoteSigned` so `npm` / `npx` work in PowerShell. Open a new terminal after installation so the updated PATH is picked up.

## Troubleshooting

- **`ECONNREFUSED 127.0.0.1:27017`** – MongoDB isn't running. Start it with `npm run db` (or `mongod --dbpath data/db`).
- **`EADDRINUSE` on port 5000 / 5173 / 27017** – another process (possibly an earlier run of this app) is using the port. Stop it or change `PORT` in `server/.env` (and the proxy target in `client/vite.config.js`).
- **"Could not load tasks" in the UI** – the API server isn't running. Start it with `npm run dev:server`.
- **`mongod` not recognized** – open a new terminal (PATH is set for new sessions) or check `%LOCALAPPDATA%\Programs\mongodb\bin` is in your user PATH.
