# Architecture

A modular monolith: one Next.js app, one PostgreSQL database, domain code grouped under `src/modules`.

```
src/
  app/            routes (App Router): (app)/ staff area, player/, share/, login/, api/health
  components/     shared UI primitives and layout
  lib/            db client, env, utilities
  middleware.ts   JWT cookie guard (public: /login, /share, /api/health; players -> /player)
  modules/
    auth/         rbac, token (jose JWT), session helpers, login/logout actions
    teams/        current club/team/season context
    players/      status and injury actions
    availability/ requests, responses, queries
    sessions/     schemas, actions, SessionEditor
    simulation/   scene schema, engine, templates, Pitch/Player/Studio components
    ai/           provider abstraction, mock + OpenAI providers, storyboard
    matchday/     formations, lineup logic, actions, MatchdayManager, BoardPitch
    reports/      queries and charts
prisma/           schema.prisma and seed.ts
tests/            unit (Vitest) and e2e (Playwright)
```

## Conventions

- **Server actions** for mutations; rich client editors send Zod-validated JSON payloads and receive `{ ok, error }`.
- **RBAC**: permissions are mapped per role in `modules/auth/rbac.ts`. Pages call `requirePermission`, actions call `assertPermission`.
- **Pure domain logic** (simulation engine, lineup assignment, brief parsing) is framework-free and unit-tested.
- **Everything is scoped by club/team** so multi-team clubs, academies and women's/youth teams are additive.

## Extending

New modules (video analysis, clip tagging, payments, GPS/wearables, messaging, notifications, opposition analysis, academy workflows) get their own `src/modules/<name>` folder, Prisma models linked to `Team`/`Player`/`Fixture`/`TrainingSession`, and permissions added to `rbac.ts`. No cross-module rewrites are needed.
