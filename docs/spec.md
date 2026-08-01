# Spec: Podcast Guest Graph

## Overview
Podcast guests frequently cross-appear across shows (e.g. a guest on The Joe
Rogan Experience also hosts their own podcast and has had other podcasters
as guests). This project makes that web of appearances explorable as an
interactive graph, rather than something you have to reconstruct from memory
across scattered episode notes.

## Problem statement
There's no easy way to answer "who has this person appeared with, directly
or transitively, across podcasts?" Podcast directories (Apple Podcasts,
Spotify) show episodes per show, not a cross-show guest network.

## Functional requirements
- [x] Store people (hosts/guests), shows, and appearances (person × show ×
      role × episode metadata).
- [x] Expose the full graph as JSON via `GET /api/graph`.
- [x] Render the graph as an interactive force-directed layout in the browser.
- [x] Clicking a node highlights its direct neighbors and dims the rest.
- [x] Seed the graph from a hand-curated fixture for the MVP.
- [ ] Ingest real data from the Podchaser API (adapter built, untested live —
      see Phase 2 in `TODO.md`).
- [ ] Search/filter nodes by name.
- [ ] Per-node detail view (bio, list of episodes).

## Non-functional requirements
- [x] Type-safe end to end (Prisma-generated types → `GraphData` → React props).
- [x] Core transform logic (`buildGraphData`) has no DB/network dependency,
      so it's fast and reliable to unit test.
- [x] `npm run build` / `npm test` / `npm run lint` all succeed with no live
      database (both routes are dynamic; nothing touches Postgres at build
      time) — this keeps CI simple, with no DB service container needed.
- [ ] Handle graphs with hundreds of nodes without the canvas becoming
      unresponsive (untested at that scale yet — current seed is 10 nodes).

## Data model
Bipartite graph: `Person` and `Show` are nodes; `Appearance` is the edge,
carrying a `role` (`HOST` | `GUEST` | `CO_HOST`) plus optional episode
metadata (title, URL, air date).

```
Person --(Appearance: role, episode)--> Show
```

This shape deliberately mirrors Podchaser's `episodeCredits` (creator ×
podcast × episode × role) 1:1, so hand-seeded fixture data and live
Podchaser data are structurally interchangeable — swapping data sources is a
config/credentials change, not a rewrite. See `prisma/schema.prisma` and
`docs/adr/0002-podchaser-as-data-source.md`.

## API / interface design
- `GET /api/graph` → `{ nodes: GraphNode[], links: GraphLink[] }`
  - `GraphNode`: `{ id, label, type: "person" | "show", slug, imageUrl? }`
  - `GraphLink`: `{ source, target, role, episodeTitle?, airDate? }`
  - See `src/types/graph.ts` for the canonical shape.
- No auth or pagination yet — the dataset is small. Revisit if/when real
  Podchaser ingestion makes the graph large.

## Test plan
- **Unit** — `buildGraphData` (pure transform): empty graph, single
  appearance, multiple appearances per person, role handling
  (`tests/lib/graph.test.ts`).
- **Unit** — Podchaser client: missing-token error path, paginated credit
  fetching, against a mocked `fetch` (`tests/lib/podchaser-client.test.ts`).
- **Unit** — `GET /api/graph` route handler: success (200 + JSON) and
  failure (500 + error body) paths, with `getGraphData` mocked
  (`tests/api/graph.test.ts`).
- **Manual/evidence-gated** — full migrate → seed → build → dev → curl loop,
  confirming `/api/graph` and `/` both reflect real seeded DB rows (done —
  see `TODO.md` Phase 1).
- **Not yet covered** — component-level tests for `PodcastGraph`/`GraphView`
  (canvas rendering is awkward to unit test; consider Playwright if this
  becomes a priority); a real Podchaser API integration test (needs live
  credentials).

## Open questions
- Should co-guest edges (two people who appeared on the same episode) be a
  first-class edge type, or derived client-side from shared `Appearance`
  rows? Currently out of scope (see Parking Lot in `TODO.md`).
- What's an appropriate ingestion cadence/rate-limit strategy once real
  Podchaser credentials are available?
- Where will this be hosted, and does the chosen Postgres provider need the
  Prisma 7 SSL certificate adjustment (see `CLAUDE.md`)?
