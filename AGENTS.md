<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md — podcast-guest-graph

Podcast Guest Graph: an interactive visualization of podcast guest/host
appearances across shows (bipartite Person <-> Show graph). Next.js 16 (App
Router, TS) + PostgreSQL via Prisma 7 (driver adapters) + react-force-graph-2d.

## Setup
```bash
npm install                # also runs `prisma generate` (postinstall)
cp .env.example .env       # set DATABASE_URL
npm run db:up              # local Postgres via docker-compose
npm run db:migrate         # apply schema + regenerate client
npm run db:seed            # load data/seed-guests.json
```

## Code style
- TypeScript strict mode (see `tsconfig.json`); avoid `any` without a comment
  explaining why.
- Functional/declarative over imperative; `const` over `let`; never `var`.
- `async`/`await`, not `.then()` chains.
- Named exports, not default exports — except React components and Next.js
  page/route files, which Next.js requires to be default exports.
- Early returns over nested conditionals.
- Only comment non-obvious logic (why, not what).

## Testing (red/green TDD)
1. Write a failing test in `tests/` (mirrors `src/`) before writing the implementation.
2. Confirm it fails for the right reason.
3. Implement until it passes. Run `npm test`.
4. Don't remove or weaken existing tests to make something pass.
- Prefer testing the route handler itself (see `tests/api/graph.test.ts`)
  over only testing the helpers it calls.
- `src/lib/podchaser/client.ts` is tested against a mocked `fetch` only — it
  has never been run against a live Podchaser account. If you add real
  credentials and run it, report back what you saw (success or failure) so
  this note can be updated with real evidence.

## Before opening a PR
- Run `npm run build && npm run lint && npm test` — all three must pass.
- Include evidence in the PR description: relevant command output, or a
  screenshot of the graph for UI changes. A description of intended behavior
  is not evidence.
- Re-read your own diff before asking for review — agents write convincing
  but sometimes wrong PR descriptions; review those too.
- Keep PRs scoped to one concern.

