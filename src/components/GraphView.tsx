"use client";

import dynamic from "next/dynamic";
import type { GraphData } from "@/types/graph";

// react-force-graph-2d touches the canvas/window APIs at import time, so it
// must never run during SSR. `ssr: false` is only permitted inside a Client
// Component (this file) — see Next.js's lazy-loading guide.
const PodcastGraph = dynamic(() => import("./PodcastGraph"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[500px] w-full items-center justify-center text-sm text-zinc-500">
      Loading graph…
    </div>
  ),
});

export default function GraphView({ data }: { data: GraphData }) {
  return <PodcastGraph data={data} />;
}
