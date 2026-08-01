# Copilot instructions — podcast-guest-graph

Visualizes podcast guest/host appearances as a graph. Next.js 16 (App
Router, TypeScript) + PostgreSQL via Prisma 7 (driver adapters) +
react-force-graph-2d.

## Conventions
- TypeScript strict mode; functional/declarative style; `const` over `let`;
  never `var`; `async`/`await` over `.then()`; named exports (except Next.js
  pages/route handlers and React components, which must be default exports).
- Prisma 7: `PrismaClient` always takes an explicit `{ adapter }`
  (`@prisma/adapter-pg`). Never assume the old implicit schema-url
  connection works — it doesn't in this version.
- Keep `src/lib/graph.ts`'s `buildGraphData` a pure function (Prisma rows
  in, `GraphData` out) so it stays unit-testable without a database.
- `'use client'` only where it's actually needed (`PodcastGraph.tsx`,
  `GraphView.tsx`); keep `src/app/page.tsx` a Server Component.

## Testing
- Red/green TDD: write a failing test first, then implement.
- Run `npm test` before and after changes.
- New pure logic → unit test in `tests/lib/`. New API behavior → test the
  route handler (see `tests/api/graph.test.ts`), not just the helpers it calls.

## Boundaries
- Don't refactor or reorganize files outside what's being asked.
- Don't remove or weaken existing tests.
- Don't invent specific episode titles/dates/quotes for real people in seed
  data — `data/seed-guests.json` deliberately only asserts well-documented,
  uncontroversial public facts (e.g. "X appeared on Y's show"); see its
  `_meta` field.
- Don't commit `.env` or `src/generated/` (both gitignored).
- Ask before large multi-file changes.
