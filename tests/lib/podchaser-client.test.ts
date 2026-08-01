import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const ORIGINAL_ENV = { ...process.env };

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("podchaser client", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    process.env = { ...ORIGINAL_ENV };
  });

  it("throws a clear error when credentials are missing", async () => {
    delete process.env.PODCHASER_CLIENT_ID;
    delete process.env.PODCHASER_CLIENT_SECRET;
    const { getPodchaserAccessToken } = await import("@/lib/podchaser/client");

    await expect(getPodchaserAccessToken()).rejects.toThrow(/PODCHASER_CLIENT_ID/);
  });

  it("fetches a token then paginates episode credits until hasNextPage is false", async () => {
    process.env.PODCHASER_CLIENT_ID = "test-client-id";
    process.env.PODCHASER_CLIENT_SECRET = "test-client-secret";

    const fetchMock = vi.fn();
    // 1st call: token mutation. 2nd/3rd calls: paginated episodeCredits query.
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({ data: { requestAccessToken: { access_token: "token-abc", expires_in: 3600 } } })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          data: {
            episodeCredits: {
              items: [
                {
                  id: "credit-1",
                  role: "guest",
                  creator: { id: "creator-1", name: "Andrew Huberman" },
                  episode: { id: "ep-1", title: "Episode 1", podcast: { id: "pod-1", title: "Show" } },
                },
              ],
              pageInfo: { hasNextPage: true, endCursor: "cursor-1" },
            },
          },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          data: {
            episodeCredits: {
              items: [
                {
                  id: "credit-2",
                  role: "guest",
                  creator: { id: "creator-2", name: "Lex Fridman" },
                  episode: { id: "ep-2", title: "Episode 2", podcast: { id: "pod-1", title: "Show" } },
                },
              ],
              pageInfo: { hasNextPage: false, endCursor: null },
            },
          },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    const { fetchEpisodeCreditsForPodcast } = await import("@/lib/podchaser/client");
    const credits = await fetchEpisodeCreditsForPodcast("pod-1");

    expect(credits).toHaveLength(2);
    expect(credits.map((c) => c.id)).toEqual(["credit-1", "credit-2"]);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    // Every request after the token exchange must carry the bearer token.
    const secondCallHeaders = fetchMock.mock.calls[1][1].headers;
    expect(secondCallHeaders.Authorization).toBe("Bearer token-abc");
  });
});
