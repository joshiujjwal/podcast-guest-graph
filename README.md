# Podcast Guest Graph

Visualize how podcast guests, hosts, and shows connect — e.g. Andrew Huberman
appears on The Joe Rogan Experience, Joe Rogan's show has hosted Lex Fridman,
and so on. This renders that web of appearances as an interactive
force-directed graph.

🚧 **Early development** — MVP running on hand-seeded data; a real Podchaser
API ingestion adapter is built and unit-tested but has not yet been run
against a live account. See [docs/spec.md](docs/spec.md), [docs/adr](docs/adr),
and [TODO.md](TODO.md) for full status.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript, Turbopack)
- PostgreSQL + [Prisma 7](https://www.prisma.io) (driver adapters via `@prisma/adapter-pg`)
- [react-force-graph-2d](https://github.com/vasturiano/react-force-graph) for the canvas visualization
- [Vitest](https://vitest.dev) for unit tests
- Data: hand-seeded JSON for the MVP; a typed Podchaser GraphQL API adapter
  (`scripts/ingest-podchaser.ts`) for real ingestion once credentials exist

## Getting started

### Prerequisites

- Node.js 22.13+ (Prisma 7 requires >= 20.19; 22.x recommended)
- Docker (for local Postgres via `docker-compose.yml`) — or any reachable Postgres 14+ instance

### Setup

```bash
git clone <repo-url>
cd podcast-guest-graph
cp .env.example .env      # edit DATABASE_URL if not using the docker-compose defaults
npm install                # also runs `prisma generate` via postinstall
npm run db:up               # starts local Postgres via docker-compose
npm run db:migrate          # applies the schema and regenerates the Prisma client
npm run db:seed             # loads data/seed-guests.json
npm run dev                 # http://localhost:3000
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (also typechecks) |
| `npm test` / `npm run test:watch` | Run the Vitest suite |
| `npm run lint` | ESLint |
| `npm run db:up` | Start local Postgres via docker-compose |
| `npm run db:migrate` | Apply Prisma migrations + regenerate the client |
| `npm run db:seed` | Seed from `data/seed-guests.json` (not automatic after migrate in Prisma 7) |
| `npm run db:studio` | Prisma Studio (browse the DB) |
| `npm run ingest:podchaser -- --podcast-id=<id>` | Pull real episode credits from Podchaser (needs API creds — see `.env.example`) |

## Project structure

```
prisma/            # schema, migrations, seed script; prisma.config.ts lives at the repo root
data/               # hand-seeded JSON fixtures (MVP data source)
src/app/            # Next.js App Router pages + the /api/graph route
src/components/     # PodcastGraph (canvas viz) + GraphView (client wrapper)
src/lib/            # graph transform, Prisma client, Podchaser API adapter
src/types/          # shared GraphNode / GraphLink / GraphData types
scripts/            # ingest-podchaser.ts CLI
tests/              # Vitest unit tests (mirrors src/)
docs/               # feature spec + architecture decision records
```

## Analytics (disabled by default)

The optional GA4 integration is inactive unless a verified public measurement
ID is configured. It is restricted to the canonical production host and the
reviewed homepage. See [activation prerequisites and limitations](docs/analytics.md)
before configuring Vercel; no GA4 stream or account settings have been verified.

## Contributing

- Practice red/green TDD: write a failing test first, then implement until it passes.
- Every PR should include evidence it was actually run (test output, a
  screenshot, or manual verification notes) — not just a description of what
  it's supposed to do.
- Keep PRs small and focused on one concern.
- See [CLAUDE.md](CLAUDE.md) / [AGENTS.md](AGENTS.md) for agent-specific workflow notes.
