import { fetchNwsWind, WindFailure } from "@/lib/map/wind-source";

function failure(status: number, error: string, diagnostic?: string) {
  return Response.json(
    { error },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...(diagnostic
          ? { "X-Wind-Diagnostic": diagnostic, "X-Wind-Fallback": "nws" }
          : {}),
      },
    },
  );
}

function coordinate(text: string | null, max: number) {
  if (!text || !/^-?\d{1,3}(?:\.\d)?$/.test(text)) return null;
  const n = Number(text);
  return Math.abs(n) <= max ? n : null;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = coordinate(params.get("lat"), 90);
  const lng = coordinate(params.get("lng"), 180);
  if (lat === null || lng === null) {
    return failure(
      400,
      "Provide latitude and longitude rounded to one decimal place.",
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const result = await fetchNwsWind(lat, lng, controller.signal, "server");
    const end = Date.parse(result.hours[1].time);
    const maxAge = Math.max(
      0,
      Math.min(300, Math.floor((end - Date.now()) / 1000)),
    );
    return Response.json(result, {
      headers: {
        "Cache-Control": "private, max-age=" + maxAge + ", must-revalidate",
      },
    });
  } catch (err) {
    const diagnostic = err instanceof WindFailure ? err.code : "proxy";
    if (diagnostic === "point-http-404")
      return failure(404, "Outside the NWS forecast grid.");
    return failure(
      503,
      "The NWS wind forecast is unavailable or incomplete.",
      diagnostic,
    );
  } finally {
    clearTimeout(timeout);
  }
}
