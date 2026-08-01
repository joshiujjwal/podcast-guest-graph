import type { AppearanceRole, GraphData, GraphLink, GraphNode } from "@/types/graph";

// Minimal shape needed from Prisma's Person/Show/Appearance models — decoupled
// from @prisma/client so this stays a pure, easily-testable function.
export interface GraphSourceData {
  people: Array<{ id: string; name: string; slug: string; imageUrl: string | null }>;
  shows: Array<{ id: string; name: string; slug: string; imageUrl: string | null }>;
  appearances: Array<{
    id: string;
    personId: string;
    showId: string;
    role: AppearanceRole;
    episodeTitle: string | null;
    episodeUrl: string | null;
    airDate: Date | null;
  }>;
}

/**
 * Transforms relational Person/Show/Appearance rows into a bipartite graph:
 * Person and Show nodes, connected by one link per Appearance (edge).
 * Appearances referencing an unknown person/show are skipped rather than
 * throwing, so partial/incomplete seed or API data can't crash the page.
 */
export function buildGraphData(source: GraphSourceData): GraphData {
  const nodes: GraphNode[] = [
    ...source.people.map(
      (person): GraphNode => ({
        id: person.id,
        label: person.name,
        type: "person",
        slug: person.slug,
        imageUrl: person.imageUrl,
      })
    ),
    ...source.shows.map(
      (show): GraphNode => ({
        id: show.id,
        label: show.name,
        type: "show",
        slug: show.slug,
        imageUrl: show.imageUrl,
      })
    ),
  ];

  const knownNodeIds = new Set(nodes.map((node) => node.id));

  const links: GraphLink[] = source.appearances
    .filter((appearance) => knownNodeIds.has(appearance.personId) && knownNodeIds.has(appearance.showId))
    .map(
      (appearance): GraphLink => ({
        source: appearance.personId,
        target: appearance.showId,
        role: appearance.role,
        episodeTitle: appearance.episodeTitle,
        airDate: appearance.airDate ? appearance.airDate.toISOString() : null,
      })
    );

  return { nodes, links };
}
