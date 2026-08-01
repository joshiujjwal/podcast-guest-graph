// Shared graph types for the frontend visualization and the /api/graph route.
export type GraphNodeType = "person" | "show";

export interface GraphNode {
  id: string;
  label: string;
  type: GraphNodeType;
  slug: string;
  imageUrl?: string | null;
}

export type AppearanceRole = "HOST" | "GUEST" | "CO_HOST";

export interface GraphLink {
  source: string; // Person node id
  target: string; // Show node id
  role: AppearanceRole;
  episodeTitle?: string | null;
  airDate?: string | null;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}
