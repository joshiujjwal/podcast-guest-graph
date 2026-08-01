// CLI script: pulls episode credits for one podcast from the Podchaser API
// and upserts People/Show/Appearances into the database.
//
// Usage:
//   npm run ingest:podchaser -- --podcast-id=<podchaser-podcast-id> --show-slug=<slug>
//
// ⚠️ Requires PODCHASER_CLIENT_ID / PODCHASER_CLIENT_SECRET (see .env.example).
// This has not been run against a live Podchaser account in this environment —
// review its output carefully the first time you run it against real credentials.
import "dotenv/config";
import { PrismaClient, AppearanceRole } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { fetchEpisodeCreditsForPodcast } from "../src/lib/podchaser/client";
import type { PodchaserCreditRole } from "../src/lib/podchaser/types";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (const arg of argv) {
    const match = arg.match(/^--([^=]+)=(.*)$/);
    if (match) args[match[1]] = match[2];
  }
  return args;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function mapRole(role: PodchaserCreditRole): AppearanceRole {
  const normalized = role.toLowerCase();
  if (normalized === "host") return AppearanceRole.HOST;
  if (normalized === "co-host" || normalized === "cohost") return AppearanceRole.CO_HOST;
  return AppearanceRole.GUEST;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const podchaserPodcastId = args["podcast-id"];
  if (!podchaserPodcastId) {
    throw new Error("Usage: npm run ingest:podchaser -- --podcast-id=<id> [--show-slug=<slug>]");
  }

  const credits = await fetchEpisodeCreditsForPodcast(podchaserPodcastId);
  if (credits.length === 0) {
    console.warn(`No episode credits returned for podcast ${podchaserPodcastId}.`);
    return;
  }

  const podcastInfo = credits[0].episode.podcast;
  const showSlug = args["show-slug"] ?? slugify(podcastInfo?.title ?? podchaserPodcastId);

  const show = await prisma.show.upsert({
    where: { podchaserPodcastId },
    update: {
      name: podcastInfo?.title ?? showSlug,
      imageUrl: podcastInfo?.imageUrl ?? undefined,
      rssUrl: podcastInfo?.rssUrl ?? undefined,
    },
    create: {
      slug: showSlug,
      name: podcastInfo?.title ?? showSlug,
      imageUrl: podcastInfo?.imageUrl ?? undefined,
      rssUrl: podcastInfo?.rssUrl ?? undefined,
      podchaserPodcastId,
    },
  });

  let created = 0;
  let skipped = 0;

  for (const credit of credits) {
    const person = await prisma.person.upsert({
      where: { podchaserCreatorId: credit.creator.id },
      update: { name: credit.creator.name, imageUrl: credit.creator.imageUrl ?? undefined },
      create: {
        slug: slugify(credit.creator.name),
        name: credit.creator.name,
        imageUrl: credit.creator.imageUrl ?? undefined,
        podchaserCreatorId: credit.creator.id,
      },
    });

    try {
      await prisma.appearance.upsert({
        where: { podchaserCreditId: credit.id },
        update: {
          role: mapRole(credit.role),
          episodeTitle: credit.episode.title,
          episodeUrl: credit.episode.url ?? undefined,
          airDate: credit.episode.airDate ? new Date(credit.episode.airDate) : undefined,
        },
        create: {
          personId: person.id,
          showId: show.id,
          role: mapRole(credit.role),
          episodeTitle: credit.episode.title,
          episodeUrl: credit.episode.url ?? undefined,
          airDate: credit.episode.airDate ? new Date(credit.episode.airDate) : undefined,
          podchaserCreditId: credit.id,
        },
      });
      created += 1;
    } catch (error) {
      skipped += 1;
      console.warn(`Skipped credit ${credit.id}:`, error);
    }
  }

  console.log(`Ingested "${show.name}": ${created} appearances upserted, ${skipped} skipped.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
