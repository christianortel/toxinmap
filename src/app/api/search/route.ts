import { privateJson, privateQuery } from "@/lib/data/private-query";
import {
  getCaseStudies,
  getSearchEntityCandidates,
} from "@/lib/data/repository";
import { getExplorerSearchResults } from "@/lib/map/search";

export async function GET(request: Request) {
  return search(new URL(request.url).searchParams);
}

export async function POST(request: Request) {
  return privateQuery(request, search);
}

async function search(searchParams: URLSearchParams) {
  const query = searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return privateJson([]);
  }

  if (query.length > 120) {
    return privateJson(
      { error: "Search queries must be 120 characters or fewer." },
      400,
    );
  }

  const [entities, caseStudies] = await Promise.all([
    getSearchEntityCandidates(query),
    getCaseStudies(),
  ]);
  return privateJson(getExplorerSearchResults(query, entities, caseStudies));
}
