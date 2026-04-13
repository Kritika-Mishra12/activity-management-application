# Activity Management Application

Full-stack task manager with JWT authentication (access + refresh cookies), role-based access (admin / user), MongoDB persistence, per-task activity history, filtering/sorting/pagination, Socket.io real-time broadcasts, and rate limiting on auth and task APIs.

## Stack

| Layer    | Technology                                           |
| -------- | ---------------------------------------------------- |
| API      | Node.js, Express (ES modules), Mongoose, Socket.io   |
| Database | MongoDB (Atlas or local)                             |
| UI       | React 18, Vite, React Router, Axios, Context API     |

## Repository layout

- `backend/` — REST API + WebSocket server
- `frontend/` — React SPA

## Prerequisites

- Node.js 20+ recommended
- MongoDB URI (e.g. [MongoDB Atlas](https://www.mongodb.com/atlas))

## Local development

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env: set MONGODB_URI and long random JWT secrets (32+ chars each)
npm install
npm run seed
npm run dev
```

API defaults to `http://localhost:5000`. Health check: `GET /health`.

### 2. Frontend

```bash
cd frontend
cp .env.example .env
# Optional: set VITE_API_URL if the API is not on http://localhost:5000
npm install
npm run dev
```

Open `http://localhost:5173`. In development, if `VITE_API_URL` is unset, the app calls the API at `http://localhost:5000` directly (set `CLIENT_ORIGIN` on the backend to include your frontend origin). See `frontend/.env.example`.

### Seeded accounts (after `npm run seed`)

| Email             | Password    | Role  |
| ----------------- | ----------- | ----- |
| admin@example.com | password123 | admin |
| alice@example.com | password123 | user  |
| … plus bob, carol, dan, eve (all `password123`, role `user`) | | |

## API overview

- `POST /api/auth/signup` — register (role `user`)
- `POST /api/auth/login` — sets httpOnly refresh cookie + returns `accessToken`
- `POST /api/auth/refresh` — rotates refresh cookie, returns new `accessToken`
- `POST /api/auth/logout`
- `GET /api/auth/me` — Bearer access token
- `GET/POST/PATCH/DELETE /api/tasks` — CRUD; query: `status`, `priority`, `sort`, `order`, `page`, `limit`
- `GET /api/tasks/:id/activities` — paginated activity log

**RBAC:** Regular users see and manage only their tasks. Admins see and manage all tasks.

**Real-time:** With the long-running Node server (`npm run dev` / `npm start`), Socket.io emits `task:created`, `task:updated`, `task:deleted` to room `tasks` (JWT required on connect).

## Environment variables

**Backend** — see `backend/.env.example`.

**Frontend** — see `frontend/.env.example`. For a production build, set `VITE_API_URL` to your deployed API origin (no trailing slash), e.g. `VITE_API_URL=https://api.example.com npm run build`.

## Scripts

| Command         | Where    | Purpose              |
| --------------- | -------- | -------------------- |
| `npm run dev`   | backend  | API + Socket.io      |
| `npm start`     | backend  | Production listen    |
| `npm run seed`  | backend  | Seed users           |
| `npm run dev`   | frontend | Vite dev server      |
| `npm run build` | frontend | Production `dist/`   |
