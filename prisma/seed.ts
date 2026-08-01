// Seeds the database from data/seed-guests.json.
// Run via `npm run db:seed` (wraps `prisma db seed`).
import "dotenv/config";
import { PrismaClient, AppearanceRole } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import seedData from "../data/seed-guests.json";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const showBySlug = new Map<string, string>();
  for (const show of seedData.shows) {
    const record = await prisma.show.upsert({
      where: { slug: show.slug },
      update: { name: show.name, rssUrl: show.rssUrl ?? undefined },
      create: { slug: show.slug, name: show.name, rssUrl: show.rssUrl ?? undefined },
    });
    showBySlug.set(show.slug, record.id);
  }

  const personBySlug = new Map<string, string>();
  for (const person of seedData.people) {
    const record = await prisma.person.upsert({
      where: { slug: person.slug },
      update: { name: person.name, bio: person.bio ?? undefined },
      create: { slug: person.slug, name: person.name, bio: person.bio ?? undefined },
    });
    personBySlug.set(person.slug, record.id);
  }

  for (const appearance of seedData.appearances) {
    const personId = personBySlug.get(appearance.personSlug);
    const showId = showBySlug.get(appearance.showSlug);
    if (!personId || !showId) {
      throw new Error(
        `Seed data error: unknown person/show slug in appearance ${JSON.stringify(appearance)}`
      );
    }
    await prisma.appearance.create({
      data: {
        personId,
        showId,
        role: appearance.role as AppearanceRole,
      },
    });
  }

  console.log(
    `Seeded ${seedData.shows.length} shows, ${seedData.people.length} people, ${seedData.appearances.length} appearances.`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
