import GraphView from "@/components/GraphView";
import { getGraphData } from "@/lib/graph-data";

// This page reads live data straight from Postgres via Prisma. Force
// dynamic rendering so every request reflects the current database instead
// of a build-time snapshot (data changes whenever the seed/ingest scripts run).
export const dynamic = "force-dynamic";

export default async function Home() {
  const data = await getGraphData();

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white px-6 py-4">
        <h1 className="text-xl font-semibold text-zinc-900">Podcast Guest Graph</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Explore how podcast guests and hosts connect across shows. Click a node to highlight its
          connections.
        </p>
        <div className="mt-3 flex flex-wrap gap-4 text-xs text-zinc-600">
          <Legend swatchClassName="bg-sky-400" label="Person" />
          <Legend swatchClassName="bg-orange-500" label="Show" />
          <span className="text-zinc-400">
            {data.nodes.length} nodes · {data.links.length} appearances
          </span>
        </div>
      </header>
      <main className="flex-1">
        <GraphView data={data} />
      </main>
    </div>
  );
}

function Legend({ swatchClassName, label }: { swatchClassName: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-full ${swatchClassName}`} />
      {label}
    </span>
  );
}
