import { privateJson, privateQuery } from "@/lib/data/private-query";
import { parseNearbyQuery } from "@/lib/data/query-params";
import { getNearbyEntities } from "@/lib/data/repository";

export async function GET(request: Request) {
  return nearby(new URL(request.url).searchParams);
}

export async function POST(request: Request) {
  return privateQuery(request, nearby);
}

async function nearby(searchParams: URLSearchParams) {
  const query = parseNearbyQuery(searchParams);

  if (!query) {
    return privateJson({ error: "Invalid nearby query" }, 400);
  }

  return privateJson(
    await getNearbyEntities({
      ...query,
      label: searchParams.get("label")?.trim().slice(0, 300) || undefined,
    }),
  );
}
