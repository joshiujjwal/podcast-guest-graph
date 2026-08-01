# podcast-guest-graph — Task Breakdown

## How to Use This File

Workflow per task:
1. Write tests FIRST (red phase)
2. Implement until tests pass (green phase)
3. Review the diff manually
4. Commit with a descriptive message
5. Update CLAUDE.md/AGENTS.md if you learned something new (compound loop)

## Phase 0: Foundation ✅
- [x] Next.js 16 (App Router, TS, Tailwind) via create-next-app
- [x] ESLint configured
- [x] Vitest test framework + first smoke tests
- [x] Prisma 7 + Postgres wired up (schema, migrations, driver adapter, `prisma.config.ts`)
- [x] CI (GitHub Actions): lint, test, build on every push/PR
- [x] Review AI config files (CLAUDE.md, AGENTS.md, `.github/copilot-instructions.md`)

## Phase 1: Core Graph (MVP) ✅
- [x] Spec written (`docs/spec.md`)
- [x] Bipartite Person/Show/Appearance data model
- [x] Hand-seeded fixture data (5 people, 5 shows, 11 appearances — `data/seed-guests.json`)
- [x] `buildGraphData` pure transform, red→green tested
- [x] `GET /api/graph` route (+ route handler test)
- [x] Interactive force-directed graph (react-force-graph-2d), click-to-highlight neighbors
- [x] Verified end-to-end with real evidence: migrate → seed → build → dev →
      curl, confirming both `/` and `/api/graph` render actual DB rows (not
      mocked data)

## Phase 2: Real Data Ingestion 🚧
- [ ] Obtain Podchaser Enterprise API credentials
- [ ] Run `scripts/ingest-podchaser.ts` against a real podcast and manually
      verify its output (the adapter is written and unit-tested against a
      mocked `fetch`, but has never been called against a live account —
      treat the first run as a QA pass, not a trusted pipeline)
- [ ] Decide on a refresh cadence (cron ingestion job vs. manual runs)
- [ ] Handle Podchaser rate limits / pagination at real scale

## Phase 3: UX Polish
- [ ] Search/filter by person or show name
- [ ] Node detail panel (bio, episode list) on click, instead of just a highlight
- [ ] Mobile-responsive graph controls (pinch zoom, touch)
- [ ] Loading/empty/error states for `/api/graph` failures in the UI

## Phase 4: Ship
- [ ] Deploy (Vercel + hosted Postgres, e.g. Neon/Supabase) — mind Prisma 7's
      changed SSL certificate defaults, see CLAUDE.md
- [ ] Point `DATABASE_URL` at the production DB, run `prisma migrate deploy`
- [ ] Basic uptime/error monitoring

## Parking Lot 🅿️
- Directed vs. undirected edges — currently directed Person→Show only; could
  add a derived "co-guest" edge between people who appeared on the same episode
- Public read-only API docs for `/api/graph`
- Cache `/api/graph` if traffic grows (currently intentionally uncached/force-dynamic)

## Lessons Learned 📝
- **Prisma 7 is a major breaking change from v6**: driver adapters
  (`@prisma/adapter-pg`) are mandatory for `PrismaClient`, connection config
  moves out of `schema.prisma` into `prisma.config.ts`, the generated client
  is no longer written to `node_modules` (needs an explicit `output` path +
  a `.gitignore` entry), the CLI no longer auto-loads `.env`, and
  `migrate dev` no longer auto-seeds or auto-generates. Budget real time for
  this if bootstrapping a new Prisma project.
- Prisma's `env()` config helper throws if the variable is completely unset
  — this breaks even schema-only commands like `prisma generate` when no
  `.env` exists yet (e.g. a fresh CI checkout). Use a plain
  `process.env.X ?? fallback` in `prisma.config.ts` instead so schema-only
  commands still work before any real DB is configured.
- `force-graph` mutates `link.source`/`link.target` from string IDs into
  live node object references once the simulation initializes, but its
  types (and anything you compose with them) only describe the
  pre-simulation shape. Narrow defensively at the access site — don't trust
  a `typeof` check to line up with the static type.
- Next.js will happily static-prerender a Server Component that reads the
  DB directly (no `fetch`/cache API involved) unless it's explicitly marked
  `export const dynamic = "force-dynamic"`. Check the build's route table
  (`ƒ` vs `○`) after every build, not just that the build succeeded — a
  page can build fine and still be silently frozen at build-time data.
