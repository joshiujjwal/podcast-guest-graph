"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ForceGraph2D, { type NodeObject, type LinkObject } from "react-force-graph-2d";
import type { GraphData, GraphLink, GraphNode } from "@/types/graph";

const NODE_COLOR: Record<GraphNode["type"], string> = {
  person: "#38bdf8", // sky-400
  show: "#f97316", // orange-500
};

const LINK_COLOR: Record<GraphLink["role"], string> = {
  HOST: "#f97316",
  GUEST: "#38bdf8",
  CO_HOST: "#a78bfa",
};

interface PodcastGraphProps {
  data: GraphData;
}

// force-graph mutates link.source/target from plain string ids (our input
// shape, see GraphLink) into resolved node object references once the
// simulation initializes. Our static types only model the input shape, so
// this helper explicitly widens to handle both at runtime.
function resolveEndpointId(
  endpoint: string | number | GraphNode | undefined
): string | number | undefined {
  if (endpoint && typeof endpoint === "object") return endpoint.id;
  return endpoint;
}

/**
 * Renders the Person/Show bipartite graph on a canvas via react-force-graph-2d.
 * Clicking a node highlights its direct connections (and dims everything else)
 * so it's easy to answer "who else has this guest/show connected to?".
 */
export default function PodcastGraph({ data }: PodcastGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setDimensions({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const neighborIds = useMemo(() => {
    if (!selectedId) return null;
    const ids = new Set<string>([selectedId]);
    for (const link of data.links) {
      if (link.source === selectedId) ids.add(link.target);
      if (link.target === selectedId) ids.add(link.source);
    }
    return ids;
  }, [selectedId, data.links]);

  const handleNodeClick = useCallback((node: NodeObject<GraphNode>) => {
    setSelectedId((current) => (current === node.id ? null : (node.id as string) ?? null));
  }, []);

  const handleBackgroundClick = useCallback(() => setSelectedId(null), []);

  const nodeCanvasObject = useCallback(
    (node: NodeObject<GraphNode>, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const isDimmed = neighborIds !== null && !neighborIds.has(node.id as string);
      const radius = node.type === "show" ? 7 : 5;
      const label = node.label ?? "";
      const fontSize = 12 / globalScale;

      ctx.globalAlpha = isDimmed ? 0.15 : 1;
      ctx.beginPath();
      ctx.arc(node.x ?? 0, node.y ?? 0, radius, 0, 2 * Math.PI);
      ctx.fillStyle = NODE_COLOR[node.type];
      ctx.fill();
      if (node.id === selectedId) {
        ctx.lineWidth = 2 / globalScale;
        ctx.strokeStyle = "#0f172a";
        ctx.stroke();
      }

      ctx.font = `${fontSize}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#0f172a";
      ctx.fillText(label, node.x ?? 0, (node.y ?? 0) + radius + 2);
      ctx.globalAlpha = 1;
    },
    [neighborIds, selectedId]
  );

  const linkColor = useCallback(
    (link: LinkObject<GraphNode, GraphLink>) => {
      if (neighborIds) {
        const sourceId = resolveEndpointId(link.source);
        const targetId = resolveEndpointId(link.target);
        const isConnectedToSelection = sourceId === selectedId || targetId === selectedId;
        if (!isConnectedToSelection) return "rgba(15, 23, 42, 0.06)";
      }
      return LINK_COLOR[link.role];
    },
    [neighborIds, selectedId]
  );

  return (
    <div ref={containerRef} className="relative h-full w-full min-h-[500px]">
      <ForceGraph2D
        graphData={data as unknown as { nodes: NodeObject<GraphNode>[]; links: LinkObject<GraphNode, GraphLink>[] }}
        width={dimensions.width}
        height={dimensions.height}
        nodeId="id"
        linkSource="source"
        linkTarget="target"
        nodeLabel={(node) => `${node.label} (${node.type})`}
        nodeCanvasObject={nodeCanvasObject}
        linkColor={linkColor}
        linkWidth={1.5}
        linkDirectionalArrowLength={4}
        linkDirectionalArrowRelPos={1}
        onNodeClick={handleNodeClick}
        onBackgroundClick={handleBackgroundClick}
        cooldownTicks={100}
      />
    </div>
  );
}
