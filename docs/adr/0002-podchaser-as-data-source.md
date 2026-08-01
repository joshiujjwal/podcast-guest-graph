# ADR-0002: Use Podchaser's Enterprise API as the guest-credit data source

Date: 2026-07-31
Status: Accepted

## Context
We need structured data linking people to podcast episodes with a role
(host/guest/co-host), tied to a specific show. This is the core data the
whole graph is built from.

## Decision
Model our data to match Podchaser's GraphQL API (`episodeCredits`: creator +
podcast + episode + role), and build a typed adapter
(`src/lib/podchaser/client.ts`) against it, behind the same shape our own
Prisma schema uses. Since we don't have Podchaser Enterprise credentials in
hand yet, ship hand-curated JSON fixtures (`data/seed-guests.json`) in the
identical shape for the MVP, so switching to live data later is a
config/credentials change, not a rewrite.

## Alternatives considered
- **ListenNotes API**: has episode-level metadata but no structured
  guest/host-credit relationship — would require scraping episode
  descriptions/titles with NLP to guess guest names, which is unreliable and
  out of scope.
- **Taddy API**: similar gap — podcast/episode metadata, no credited-person
  data model.
- **Manual/community-sourced data**: more control, but doesn't scale and
  duplicates what Podchaser already maintains.

## Consequences
- The adapter (`fetchEpisodeCreditsForPodcast`) and ingestion script
  (`scripts/ingest-podchaser.ts`) are written and unit-tested against a
  mocked `fetch`, but **have never been run against a real Podchaser
  account** — their live behavior is unverified. Anyone running this for
  real should treat the first run as a manual QA pass, not a trusted
  pipeline.
- Our Prisma schema deliberately mirrors Podchaser's shape
  (`podchaserCreatorId`, `podchaserPodcastId`, `podchaserCreditId` as unique
  external-id columns), which couples it a little more tightly to one
  vendor's model than a fully vendor-neutral schema would — accepted as a
  reasonable tradeoff since no other API offers this kind of data at all.
- If Podchaser access never materializes, the fixture-based seed data is
  still a fully working, honestly-labeled demo (see `_meta` in
  `data/seed-guests.json`).
