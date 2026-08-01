// Types for the subset of the Podchaser Enterprise GraphQL API used here.
// Reference: https://api-docs.podchaser.com/docs/reference/queries/episode-credits/
// NOT independently verified end-to-end against a live Podchaser account —
// this project doesn't yet have API credentials. Double-check field names
// against the current schema (e.g. via a GraphQL introspection query) before
// relying on this in production. See src/lib/podchaser/client.ts for details.

export interface PodchaserTokenResponse {
  access_token: string;
  token_type?: string;
  expires_in?: number;
}

export type PodchaserCreditRole = "guest" | "host" | "creator" | string;

export interface PodchaserCreator {
  id: string;
  name: string;
  imageUrl?: string | null;
}

export interface PodchaserPodcast {
  id: string;
  title: string;
  imageUrl?: string | null;
  rssUrl?: string | null;
}

export interface PodchaserEpisode {
  id: string;
  title: string;
  airDate?: string | null;
  url?: string | null;
}

export interface PodchaserEpisodeCredit {
  id: string;
  role: PodchaserCreditRole;
  creator: PodchaserCreator;
  episode: PodchaserEpisode & { podcast?: PodchaserPodcast };
}

export interface PodchaserEpisodeCreditList {
  items: PodchaserEpisodeCredit[];
  pageInfo: {
    hasNextPage: boolean;
    endCursor: string | null;
  };
}
