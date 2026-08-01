import { describe, it, expect, vi, beforeEach } from "vitest";
import type { GraphData } from "@/types/graph";

const mockGetGraphData = vi.fn<() => Promise<GraphData>>();

vi.mock("@/lib/graph-data", () => ({
  getGraphData: () => mockGetGraphData(),
}));

describe("GET /api/graph", () => {
  beforeEach(() => {
    mockGetGraphData.mockReset();
  });

  it("returns the graph data as JSON with a 200 status", async () => {
    const data: GraphData = {
      nodes: [{ id: "1", label: "Andrew Huberman", type: "person", slug: "andrew-huberman" }],
      links: [],
    };
    mockGetGraphData.mockResolvedValueOnce(data);

    const { GET } = await import("@/app/api/graph/route");
    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(data);
  });

  it("returns a 500 with an error message when the data layer throws", async () => {
    mockGetGraphData.mockRejectedValueOnce(new Error("db down"));

    const { GET } = await import("@/app/api/graph/route");
    const response = await GET();

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: "Failed to load graph data" });
  });
});
