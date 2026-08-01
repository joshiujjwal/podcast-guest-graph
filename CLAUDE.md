@AGENTS.md

# CLAUDE.md

Podcast Guest Graph: visualizes podcast guest/host appearances across shows
as an interactive graph (bipartite Person <-> Show, edges = Appearance).

## Workflow
1. Read `TODO.md` to see what's done vs. pending.
2. Run the existing tests first (`npm test`) before changing anything — this
   orients you to current coverage and health.
3. Red/green TDD: write a failing test, then implement until it passes.
4. Run `npm run build && npm run lint && npm test` before considering a change done.
5. Update this file (and `TODO.md`'s Lessons Learned) if you hit something
   surprising — small improvements compound.

## Commands
| Command | Purpose |
| --- | --- |
| `npm install` | Installs deps; `postinstall` also runs `prisma generate` |
| `npm run dev` | Dev server at localhost:3000 |
| `npm run build` | Production build + typecheck. Needs **no live DB** — both `/` and `/api/graph` are force-dynamic; nothing touches Postgres at build time. |
| `npm test` / `npm run test:watch` | Vitest — all current tests are pure-function or mocked-fetch, no DB needed |
| `npm run lint` | ESLint |
| `npm run db:up` | Local Postgres via docker-compose |
| `npm run db:migrate` | `prisma migrate dev` + regenerate the client |
| `npm run db:seed` | Seeds from `data/seed-guests.json` (NOT automatic after migrate in Prisma 7) |
| `npm run db:studio` | Prisma Studio |
| `npm run ingest:podchaser -- --podcast-id=<id>` | Real Podchaser ingestion (needs API creds) |

## Directory map
- `prisma/schema.prisma` — Person/Show/Appearance model. `prisma.config.ts`
  (repo root) holds the DB URL/migration config — Prisma 7 moved this out of
  `schema.prisma`.
- `src/generated/prisma/` — **generated, gitignored.** Run
  `npx prisma generate` if missing; never hand-edit.
- `src/lib/graph.ts` — pure `buildGraphData()` transform (Prisma rows →
  `GraphData`). Fully unit tested; change this, not the DB queries, when
  tweaking the graph's shape.
- `src/lib/graph-data.ts` — the only place that combines Prisma queries with
  `buildGraphData`; shared by the homepage and the API route.
- `src/lib/prisma.ts` — Prisma client singleton, constructed with the
  `@prisma/adapter-pg` driver adapter (mandatory in Prisma 7).
- `src/lib/podchaser/` — typed Podchaser GraphQL client. **Never run against
  a live account in this repo's history** — unit-tested against mocked
  `fetch` only. Treat its live behavior as unverified.
- `src/components/PodcastGraph.tsx` — the canvas renderer (`'use client'`).
  `src/components/GraphView.tsx` — thin wrapper doing the
  `next/dynamic(..., { ssr: false })` import, because that option is only
  legal inside a Client Component (`src/app/page.tsx` is a Server Component).
- `data/seed-guests.json` — hand-curated, deliberately conservative seed data
  (only widely-documented public facts about real media figures; no invented
  episode titles/dates). See its own `_meta` field.
- `scripts/ingest-podchaser.ts` — CLI to pull real data once credentials exist.
- `docs/spec.md`, `docs/adr/` — feature spec + architecture decisions.

## Non-obvious gotchas
- **Prisma 7 driver adapters are mandatory.** `PrismaClient` must be
  constructed with `{ adapter: new PrismaPg({ connectionString }) }` — no
  more implicit connection from `schema.prisma`. Every direct
  `new PrismaClient(...)` call (the singleton, `prisma/seed.ts`,
  `scripts/ingest-podchaser.ts`) needs this.
- **Prisma CLI doesn't auto-load `.env`.** `prisma.config.ts` and the
  standalone scripts (seed, ingest) each do `import "dotenv/config"`
  explicitly. Next.js's own app runtime still auto-loads `.env` — that part
  is unchanged.
- **`prisma migrate dev` no longer auto-seeds or auto-generates.** Run
  `npm run db:seed` explicitly after migrating; `db:migrate` is chained to
  also run `prisma generate`.
- **`ssr: false` in `next/dynamic` only works inside Client Components** in
  this Next.js version — that's why the graph import is one level removed
  from `page.tsx`. Check `node_modules/next/dist/docs/` for other breaking
  changes before assuming App Router APIs match your training data.
- **`force-graph` mutates `link.source`/`.target`** from string IDs (our
  `GraphLink` type) into live node objects once the simulation runs. Don't
  trust the static type here — see `resolveEndpointId` in `PodcastGraph.tsx`.
- Local dev in this repo's history used Homebrew Postgres, not Docker,
  because Docker wasn't available in that sandbox. `docker-compose.yml` is
  the real, supported path for contributors with Docker.

