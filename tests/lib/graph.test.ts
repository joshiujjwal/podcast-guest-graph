import { describe, it, expect } from "vitest";
import { buildGraphData, type GraphSourceData } from "@/lib/graph";

const emptySource: GraphSourceData = { people: [], shows: [], appearances: [] };

describe("buildGraphData", () => {
  it("returns empty nodes and links for empty input", () => {
    expect(buildGraphData(emptySource)).toEqual({ nodes: [], links: [] });
  });

  it("maps a person and show into nodes plus one link", () => {
    const source: GraphSourceData = {
      people: [{ id: "p1", name: "Andrew Huberman", slug: "andrew-huberman", imageUrl: null }],
      shows: [{ id: "s1", name: "Huberman Lab", slug: "huberman-lab", imageUrl: null }],
      appearances: [
        {
          id: "a1",
          personId: "p1",
          showId: "s1",
          role: "HOST",
          episodeTitle: null,
          episodeUrl: null,
          airDate: null,
        },
      ],
    };

    const result = buildGraphData(source);

    expect(result.nodes).toEqual([
      { id: "p1", label: "Andrew Huberman", type: "person", slug: "andrew-huberman", imageUrl: null },
      { id: "s1", label: "Huberman Lab", type: "show", slug: "huberman-lab", imageUrl: null },
    ]);
    expect(result.links).toEqual([
      { source: "p1", target: "s1", role: "HOST", episodeTitle: null, airDate: null },
    ]);
  });

  it("produces one link per appearance, allowing a person to connect to multiple shows", () => {
    const source: GraphSourceData = {
      people: [
        { id: "p1", name: "Andrew Huberman", slug: "andrew-huberman", imageUrl: null },
      ],
      shows: [
        { id: "s1", name: "Huberman Lab", slug: "huberman-lab", imageUrl: null },
        { id: "s2", name: "The Joe Rogan Experience", slug: "joe-rogan-experience", imageUrl: null },
      ],
      appearances: [
        {
          id: "a1",
          personId: "p1",
          showId: "s1",
          role: "HOST",
          episodeTitle: null,
          episodeUrl: null,
          airDate: null,
        },
        {
          id: "a2",
          personId: "p1",
          showId: "s2",
          role: "GUEST",
          episodeTitle: null,
          episodeUrl: null,
          airDate: new Date("2023-05-01T00:00:00.000Z"),
        },
      ],
    };

    const result = buildGraphData(source);

    expect(result.nodes).toHaveLength(3);
    expect(result.links).toHaveLength(2);
    expect(result.links[1]).toEqual({
      source: "p1",
      target: "s2",
      role: "GUEST",
      episodeTitle: null,
      airDate: "2023-05-01T00:00:00.000Z",
    });
  });

  it("skips appearances that reference an unknown person or show instead of throwing", () => {
    const source: GraphSourceData = {
      people: [{ id: "p1", name: "Andrew Huberman", slug: "andrew-huberman", imageUrl: null }],
      shows: [{ id: "s1", name: "Huberman Lab", slug: "huberman-lab", imageUrl: null }],
      appearances: [
        {
          id: "a1",
          personId: "p1",
          showId: "unknown-show",
          role: "GUEST",
          episodeTitle: null,
          episodeUrl: null,
          airDate: null,
        },
      ],
    };

    const result = buildGraphData(source);

    expect(result.links).toEqual([]);
  });
});
