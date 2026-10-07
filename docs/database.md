# Database

PostgreSQL via Prisma (`prisma/schema.prisma`).

## Setup

```bash
docker compose up -d               # or point DATABASE_URL at any Postgres
cp .env.example .env
npm run setup                      # generate client, push schema, seed
```

After setup, visit `/register` to create your own club admin account. The seed still adds the sample Liffey Rovers workspace for local demos and testing.

For migration-based workflows use `npm run db:migrate`. `npm run db:reset` wipes and reseeds a dev database.

## Seeding

`npm run db:seed` runs `prisma/seed.ts`. It deletes existing clubs and users first, then recreates the demo club (dates are relative to today). Demo accounts are listed in the README.

## Model overview

- **Club → Season, Team**; **User ↔ Club/Team** via **Membership** (role).
- **Player** (status, positions, foot, contacts, notes) with **Injury** history.
- **AvailabilityRequest** (session or match) with **AvailabilityResponse** per player.
- **TrainingSession** → **TrainingBlock** (ordered drills) and **SimulationScene** (JSON scene data); templates are sessions flagged as templates; **AttendanceRecord** per player.
- **Fixture** → **MatchdaySquadEntry** (starter/bench, captain, set pieces) and **TacticalBoard** (Plan A/B, scenes as JSON, shareable token).
- **ReportSnapshot** for stored report metadata.
