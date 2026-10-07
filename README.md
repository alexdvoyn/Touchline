# Touchline

Football-native training and matchday operations for ambitious amateur, semi-pro and academy clubs.
One system instead of WhatsApp chaos, scattered notes and disconnected tools.

## What's in v1

| Area | What it does |
| --- | --- |
| **Auth & RBAC** | Credentials login (signed JWT cookie). Roles: platform admin, club admin, head coach, assistant coach, analyst, physio, player. Permissions in `src/modules/auth/rbac.ts`, enforced in middleware, pages and server actions. |
| **Squad** | Players, positions, numbers, dominant foot, contacts, status (available / unavailable / injured / suspended / doubtful), injury notes, return dates, fitness and internal coach notes. |
| **Availability** | Request availability for a session or match, see responses and who is missing, weekly readiness cards on the dashboard. |
| **Session planner** | Phased sessions with objective, duration, intensity, pitch area, equipment, player count, coaching points, tactical tags, player/staff notes, templates, duplicate and edit. |
| **Simulation studio** | 2D SVG animated drill simulator: drag players/cones/poles/goals/zones, movement paths, ball movement, arrows, multiple scenes, play/pause/restart/step, shareable player view. |
| **AI drafts** | Describe the session in plain English; get blocks, objectives, equipment, timings and a simulation storyboard. Provider-agnostic, OpenAI-compatible, mock fallback. |
| **Matchday** | Fixtures, squad, starting XI, bench, captain, set-piece roles, notes, formation board with Plan A / Plan B, shareable player view. |
| **Reports** | Attendance, availability trend, injuries, squad reliability, selection history, session completion. |
| **Player portal** | Mobile-friendly `/player`: schedule, session previews, availability confirmation, call-ups, instructions. |

## Stack

Next.js 15 (App Router, server actions) · TypeScript · Tailwind CSS · PostgreSQL · Prisma · Zod · Recharts · Framer Motion · Vitest · Playwright.
A modular monolith organised by domain under `src/modules`.

## Quick start

Requirements: Node 20+, PostgreSQL 15+ (or Docker).

```bash
cp .env.example .env          # adjust DATABASE_URL / AUTH_SECRET if needed
docker compose up -d          # optional: local Postgres matching .env.example
npm install
npm run setup                 # prisma generate + db push + seed demo club
npm run dev                   # http://localhost:3000
```

Open `http://localhost:3000/register` to create your own club admin account, or use the seeded demo workspace below.

### Demo logins for the seeded sample club (password `touchline123`)

| Role | Email |
| --- | --- |
| Head coach | coach@liffeyrovers.test |
| Assistant coach | assistant@liffeyrovers.test |
| Club admin | admin@liffeyrovers.test |
| Analyst | analyst@liffeyrovers.test |
| Physio | physio@liffeyrovers.test |
| Platform admin | platform@touchline.test |
| Player | player@liffeyrovers.test |

The seed (`prisma/seed.ts`) creates Liffey Rovers FC with 23 players (mixed statuses and injuries), staff, past sessions with attendance, a fully planned upcoming session with simulation scenes, an upcoming fixture with squad and a shared tactical board. It is re-runnable (`npm run db:seed`).

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Run the app |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Happy-path e2e (Playwright; builds and serves on port 3210; run `npx playwright install chromium` once) |
| `npm run db:push` / `db:seed` / `db:reset` | Database helpers |

## Documentation

- [Architecture](docs/architecture.md)
- [Database & seeding](docs/database.md)
- [AI integration](docs/ai.md)
- [Simulation engine](docs/simulation.md)
- [Roadmap](docs/roadmap.md)
