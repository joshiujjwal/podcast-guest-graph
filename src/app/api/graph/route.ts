import { NextResponse } from "next/server";
import { getGraphData } from "@/lib/graph-data";

// GET /api/graph — full Person/Show graph as JSON. Not cached (default for
// Route Handlers): always reflects the current database contents.
export async function GET() {
  try {
    const data = await getGraphData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to load graph data", error);
    return NextResponse.json({ error: "Failed to load graph data" }, { status: 500 });
  }
}
