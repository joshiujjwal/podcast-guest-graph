import type {
  PodchaserEpisodeCredit,
  PodchaserEpisodeCreditList,
  PodchaserTokenResponse,
} from "./types";

// ---------------------------------------------------------------------------
// Podchaser Enterprise GraphQL API adapter.
//
// ⚠️ UNVERIFIED: this project does not have Podchaser API credentials, so
// this adapter has only been checked against public documentation/search
// results, not a live account. Before depending on it:
//   1. Request Enterprise API access at https://www.podchaser.com/api
//   2. Set PODCHASER_CLIENT_ID / PODCHASER_CLIENT_SECRET (see .env.example)
//   3. Run `npm run ingest:podchaser -- --podcast-id=<id>` and manually
//      review the result before trusting it.
// ---------------------------------------------------------------------------

const PODCHASER_GRAPHQL_ENDPOINT = "https://api.podchaser.com/graphql";

let cachedToken: { value: string; expiresAt: number } | null = null;

async function podchaserGraphQLRequest<T>(
  query: string,
  variables: Record<string, unknown>,
  accessToken?: string
): Promise<T> {
  const response = await fetch(PODCHASER_GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Podchaser API request failed: ${response.status} ${response.statusText}`);
  }

  const json = await response.json();
  if (json.errors?.length) {
    throw new Error(`Podchaser API returned errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data as T;
}

/**
 * Exchanges PODCHASER_CLIENT_ID/SECRET for a bearer access token using the
 * client-credentials grant, caching it in-memory until shortly before expiry.
 */
export async function getPodchaserAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value;
  }

  const clientId = process.env.PODCHASER_CLIENT_ID;
  const clientSecret = process.env.PODCHASER_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error(
      "Missing PODCHASER_CLIENT_ID / PODCHASER_CLIENT_SECRET environment variables. See .env.example."
    );
  }

  const mutation = `
    mutation RequestAccessToken($input: RequestAccessTokenInput!) {
      requestAccessToken(input: $input) {
        access_token
        expires_in
        token_type
      }
    }
  `;

  const data = await podchaserGraphQLRequest<{ requestAccessToken: PodchaserTokenResponse }>(
    mutation,
    {
      input: {
        grant_type: "CLIENT_CREDENTIALS",
        client_id: clientId,
        client_secret: clientSecret,
      },
    }
  );

  const token = data.requestAccessToken;
  const expiresInMs = (token.expires_in ?? 3600) * 1000;
  cachedToken = { value: token.access_token, expiresAt: Date.now() + expiresInMs - 60_000 };
  return token.access_token;
}

/**
 * Fetches all episode credits (host/guest/etc.) for a given Podchaser podcast
 * id, following pagination until exhausted.
 */
export async function fetchEpisodeCreditsForPodcast(
  podchaserPodcastId: string
): Promise<PodchaserEpisodeCredit[]> {
  const accessToken = await getPodchaserAccessToken();

  const query = `
    query EpisodeCredits($filters: CreditFilters, $cursor: String) {
      episodeCredits(filters: $filters, first: 100, paginationType: CURSOR, cursor: $cursor) {
        items {
          id
          role
          creator { id name imageUrl }
          episode {
            id
            title
            airDate
            url
            podcast { id title imageUrl rssUrl }
          }
        }
        pageInfo { hasNextPage endCursor }
      }
    }
  `;

  const allCredits: PodchaserEpisodeCredit[] = [];
  let cursor: string | null = null;

  do {
    const data: { episodeCredits: PodchaserEpisodeCreditList } = await podchaserGraphQLRequest(
      query,
      { filters: { podcastId: podchaserPodcastId }, cursor },
      accessToken
    );
    allCredits.push(...data.episodeCredits.items);
    cursor = data.episodeCredits.pageInfo.hasNextPage ? data.episodeCredits.pageInfo.endCursor : null;
  } while (cursor);

  return allCredits;
}
