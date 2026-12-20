import { NextResponse } from "next/server";
import { getCaseStudies, getSearchEntityCandidates } from "@/lib/data/repository";
import { getExplorerSearchResults } from "@/lib/map/search";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return NextResponse.json([]);
  }

  if (query.length > 120) {
    return NextResponse.json(
      { error: "Search queries must be 120 characters or fewer." },
      { status: 400 },
    );
  }

  const [entities, caseStudies] = await Promise.all([
    getSearchEntityCandidates(query),
    getCaseStudies(),
  ]);
  return NextResponse.json(getExplorerSearchResults(query, entities, caseStudies), {
    headers: {
      "cache-control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
