# Workforce Alignment — AI School Workforce & Skills Alignment Platform

A full-stack workforce and curriculum alignment platform connecting school programs, employer skill demand, graduate outcomes, and human-in-the-loop AI governance. Built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Express**, with zero login walls, one-click demo accounts, server-side Gemini/Gemma model rotation, and deterministic offline fallback.

---

## Features

### Role-Based Governance (Enforced in Data Layer)
- **Zero login wall:** All routes open directly with persistent `localStorage` state.
- **One-click Demo Accounts:** Switch instantly between **Maya Patel** (`User` / Student & Faculty), **David Chen** (`Provider` / Industry Partner), and **Sarah Brooks** (`Admin` / Dean & Governance).
- **Strict Workflow:** `Draft` → `AI Suggested` → `User Confirmed` → `Provider Accepted` / `Provider Rejected` → `Completed` (plus `Cancelled` for drafts and `Revise & resubmit` for rejected requests, keeping prior rejections in the timeline).
- **Human-in-the-loop AI:** AI suggestions never auto-approve. Users can edit suggestions inline before confirming; Providers must provide a written rationale; Admins must supply a reason and confirm before overriding or resetting.
- **Immutable Audit Log (`/audit`):** Every mutation is recorded with timestamp, actor, role, action, entity, and summary — filterable by role, action, and date range.

### Workforce Analytics & Tools
- **Dashboard (`/`):** Live KPIs (average coverage %, open requests, placement rate, average months to hire), role-specific **Needs your action** queue, clickable top skill gaps, and recent activity.
- **Skills Matrix (`/skills`, `/skills/:id`):** 12 market skills scored by `gap = max(0, demand - coverage)` and `priority = Math.round(gap * yoyGrowth * employerCount / 100)`, with sorting, search, gap-level filter, interactive **what-if coverage sliders**, CSV export, and Admin add/archive/restore.
- **Programs (`/programs`, `/programs/:id`, `/programs/compare`):** 6 programs with covered/missing skills, related requests, graduate outcomes, side-by-side comparison, and Admin add/archive/restore.
- **Requests (`/requests`, `/requests/:id`):** Search, status/program filters, due dates, comments with display name/role/timestamp, draft edit/cancel, rejected revision, progress stepper, inline AI editing, and CSV export.
- **Outcomes (`/outcomes`):** Graduate placement tracking with program filter, Admin add/edit, CSV export, and **CSV import** with preview and per-row validation errors.
- **Global & Productivity Tools:** Global search (`/search`), 10-row pagination with remembered filters, in-app role notifications (`/notifications`), print-friendly PDF report (`/report`), settings (`/settings`), help guide (`/help`), JSON backup export/restore (`/admin`), `ErrorBoundary`, unsaved-changes warnings, and 10 testable claims (`F01–F10`) on `/features`.

### AI Endpoints & Model Rotation
All AI calls run server-side only (`server/ai.ts`, `GEMINI_API_KEY` never exposed to the client) with strict JSON schema validation, 8s per-model timeout, secret redaction, automatic free-tier model rotation, and deterministic **`Offline estimate`** fallback:

| Endpoint | Purpose |
| :--- | :--- |
| `GET /api/health` | Server health, active AI mode (`live` / `offline`), and model rotation list |
| `POST /api/ai/planner` | 12-week roadmap by program, target skill, and weekly hours (save + CSV export) |
| `POST /api/ai/assistant` | Policy & career Q&A citing exact titles from `DOC-01..DOC-06` (chat history + expandable docs) |
| `POST /api/ai/insights` | Cohort & skill-gap findings linked directly to source data and `Create request` |
| `POST /api/ai/suggest` | Reviewable curriculum change suggestions for a request (never auto-approves) |

Every AI response includes its execution mode (`live` or `Offline estimate`) and a visible **Execution Trace** table (`Step`, `Source`, `Result`, `Duration (ms)`).

### UI & Design System
- Borderless **Material You (M3)** tonal surfaces with **iOS-style** rounded geometry, desktop inset navigation rail, mobile bottom navigation bar, and bottom action sheets.
- Persisted **Light / Dark / Auto (System)** theme toggle applied before first paint.
- GPU-only (`transform` / `opacity`) spring motion respecting `prefers-reduced-motion`.

---

## Local Development

```bash
npm install
npm run build
npm start
```

Server starts at `http://localhost:3000` (configurable via `PORT`).

### Environment Variables (Optional)

Create a `.env` file at the project root (never commit `.env`):

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.1-flash-lite
GEMINI_MODELS=gemini-3.1-flash-lite,gemini-flash-lite-latest,gemini-3.5-flash-lite,gemini-3-flash-preview,gemma-4-26b-a4b-it,gemma-4-31b-it
PORT=3000
```

Without `GEMINI_API_KEY`, the app runs cleanly in **`Offline estimate`** mode with deterministic, seed-backed responses.

---

## Deploying to Vercel

1. Import `https://github.com/BornilMahmud/workforce-alignment` into **Vercel**.
2. Framework preset: **Vite** (Build command: `npm run build`, Output directory: `dist`).
3. `vercel.json` is included for SPA route rewrites (`/(.*)` excluding `/api/*` → `/index.html`).
4. For **live AI API endpoints** (`/api/*`):
   - Host the Express server (`server/index.ts`) on a Node host (e.g., Render, Railway, or Fly.io) with `GEMINI_API_KEY` set in its environment, **or** wrap each handler in `server/ai.ts` inside Vercel Serverless Functions under `api/`.
   - Even without a live key, the frontend handles fallback/error states cleanly.

---

## Project Structure

```text
server/
  index.ts            # Express server, JSON error middleware, static dist/ & SPA fallback
  ai.ts               # Server-side Gemini/Gemma rotation, schema validation & Offline fallback
src/
  App.tsx             # Shell, inset rail, mobile bottom nav, role & demo account sheets
  main.tsx            # Entry point wrapped in ErrorBoundary & BrowserRouter
  types.ts            # Shared TypeScript contracts
  index.css           # Material You Light/Dark tokens & iOS spring keyframes
  components/         # Shared UI primitives, ThemeContext, Toast, Pagination, ErrorBoundary
  hooks/              # usePersistedState, useUnsavedWarning
  utils/              # CSV export helper
  data/               # seed.ts, repo.ts (localStorage CRUD + governance), demoAccounts.ts
  pages/              # All 16+ routes (Dashboard, Skills, Programs, Requests, AI, Admin, etc.)
vercel.json           # SPA rewrite config
```

---

## Seeded Data

- **6 Programs:** Applied AI Engineering, Data Science & Analytics, Cybersecurity Operations, Cloud & MLOps Systems, Human-AI Product Design, Autonomous Systems & Robotics
- **12 Market Skills** with demand, coverage, YoY growth, employer count, gap, and priority score
- **8 Alignment Requests** spanning all statuses
- **8 Graduate Outcomes**
- **6 Policy Documents (`DOC-01` – `DOC-06`)** cited by exact title in `/assistant`

> All included records are **Demo data** stored locally in your browser (`localStorage`). Reset anytime via **Admin → Reset Demo Data**.
