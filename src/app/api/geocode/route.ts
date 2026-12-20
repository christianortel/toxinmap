import { privateJson, privateQuery } from "@/lib/data/private-query";

const CENSUS_GEOCODER_URL =
  "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress";

export async function GET(request: Request) {
  return geocode(new URL(request.url).searchParams);
}

export async function POST(request: Request) {
  return privateQuery(request, geocode);
}

async function geocode(searchParams: URLSearchParams) {
  const query = searchParams.get("q")?.trim();

  if (!query || query.length > 300) {
    return privateJson({ error: "Enter a valid U.S. address" }, 400);
  }

  const geocoderParams = new URLSearchParams({
    address: query,
    benchmark: "Public_AR_Current",
    format: "json",
  });

  const response = await fetch(
    `${CENSUS_GEOCODER_URL}?${geocoderParams.toString()}`,
    {
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    },
  ).catch(() => null);

  if (!response?.ok) {
    return privateJson({ error: "Geocoder unavailable" }, 502);
  }

  const payload = (await response.json().catch(() => null)) as {
    result?: {
      addressMatches?: Array<{
        matchedAddress: string;
        coordinates: {
          x: number;
          y: number;
        };
        tigerLine?: {
          side?: string;
        };
      }>;
    };
  };

  const match = payload?.result?.addressMatches?.[0];

  if (
    !match ||
    !match.matchedAddress ||
    !Number.isFinite(match.coordinates?.x) ||
    !Number.isFinite(match.coordinates?.y)
  ) {
    return privateJson({ error: "No U.S. location match found" }, 404);
  }

  return privateJson({
    label: match.matchedAddress,
    coordinates: [match.coordinates.x, match.coordinates.y],
    confidence: match.tigerLine?.side ? "high" : "moderate",
    source: "U.S. Census Geocoder",
  });
}
