import { prisma } from "@/lib/prisma";
import { buildGraphData } from "@/lib/graph";
import type { GraphData } from "@/types/graph";

/**
 * Loads the full Person/Show/Appearance graph from the database and
 * transforms it into GraphData. Shared by the /api/graph route and the
 * homepage server component so both stay in sync with a single query path.
 */
export async function getGraphData(): Promise<GraphData> {
  const [people, shows, appearances] = await Promise.all([
    prisma.person.findMany({
      select: { id: true, name: true, slug: true, imageUrl: true },
    }),
    prisma.show.findMany({
      select: { id: true, name: true, slug: true, imageUrl: true },
    }),
    prisma.appearance.findMany({
      select: {
        id: true,
        personId: true,
        showId: true,
        role: true,
        episodeTitle: true,
        episodeUrl: true,
        airDate: true,
      },
    }),
  ]);

  return buildGraphData({ people, shows, appearances });
}
