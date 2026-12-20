import type { WindForecast, WindHour } from "@/lib/map/wind-source";

const hourMs = 3_600_000;
const nws = "https://api.weather.gov";

type Layer = {
  uom: string;
  values: { validTime: string; value: number | null }[];
};

type Grid = {
  updateTime: string;
  windDirection: Layer;
  windSpeed: Layer;
};

function failure(status: number, error: string) {
  return Response.json(
    { error },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

function coordinate(text: string | null, max: number) {
  if (!text || !/^-?\d{1,3}(?:\.\d)?$/.test(text)) return null;
  const n = Number(text);
  return Math.abs(n) <= max ? n : null;
}

// NWS compresses runs of equal values separately for each variable. Each
// validTime is half-open, e.g. 2026-01-01T00:00:00+00:00/P1DT3H spans 27 hours.
function intervals(layer: Layer, unit: string) {
  if (layer.uom !== unit) throw new Error("Unknown wind unit");
  return layer.values.map(({ validTime, value }) => {
    const [startText, period] = validTime.split("/");
    const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(
      period,
    );
    if (!match) throw new Error("Unrecognized NWS time interval");
    const start = Date.parse(startText);
    const [, days, hours, minutes, seconds] = match.map((part) =>
      Number(part ?? 0),
    );
    const end =
      start + ((days * 24 + hours) * 3600 + minutes * 60 + seconds) * 1000;
    return { start, end, value };
  });
}

function readHour(
  series: ReturnType<typeof intervals>,
  time: number,
  max: number,
) {
  const value = series.find(
    (row) => row.start <= time && time + hourMs <= row.end,
  )?.value;
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > max
  ) {
    throw new Error("Incomplete wind forecast");
  }
  return value;
}

function windHours(grid: Grid, start: number): WindHour[] {
  const direction = intervals(grid.windDirection, "wmoUnit:degree_(angle)");
  const speed = intervals(grid.windSpeed, "wmoUnit:km_h-1");
  return Array.from({ length: 24 }, (_, i) => {
    const time = start + i * hourMs;
    return {
      time: new Date(time).toISOString(),
      from: readHour(direction, time, 360) % 360,
      mph: readHour(speed, time, 500) / 1.609344,
    };
  });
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

  const options = {
    signal: AbortSignal.timeout(8_000),
    headers: {
      "User-Agent": "ToxinMap (https://toxinmap.com)",
      Accept: "application/geo+json",
    },
    redirect: "error",
  } as const;
  try {
    const point = await fetch(`${nws}/points/${lat},${lng}`, {
      ...options,
      next: { revalidate: 86_400 },
    });
    if (point.status === 404)
      return failure(404, "Outside the NWS forecast grid.");
    if (!point.ok) throw new Error("NWS grid lookup failed");
    const { properties } = await point.json();
    const { gridId, gridX, gridY } = properties;
    if (
      typeof gridId !== "string" ||
      !/^[A-Z]{3}$/.test(gridId) ||
      !Number.isSafeInteger(gridX) ||
      !Number.isSafeInteger(gridY)
    )
      throw new Error("Invalid NWS grid reference");

    // Read fresh forecast data even if a point has not been requested in days.
    const response = await fetch(
      `${nws}/gridpoints/${gridId}/${gridX},${gridY}`,
      {
        ...options,
        cache: "no-store",
      },
    );
    if (!response.ok) throw new Error("NWS grid forecast failed");
    const grid: Grid = (await response.json()).properties;
    const now = Date.now();
    const start = Math.floor(now / hourMs) * hourMs;
    const update = Date.parse(grid.updateTime);
    if (
      !Number.isFinite(update) ||
      update < now - 24 * hourMs ||
      update > now + 300_000
    ) {
      throw new Error("Invalid NWS forecast date");
    }
    const result: WindForecast = {
      lat,
      lng,
      source: "National Weather Service",
      url: `https://forecast.weather.gov/MapClick.php?lat=${lat}&lon=${lng}`,
      updatedAt: new Date(update).toISOString(),
      hours: windHours(grid, start),
    };
    const maxAge = Math.min(300, Math.floor((start + hourMs - now) / 1000));
    return Response.json(result, {
      headers: {
        "Cache-Control": `private, max-age=${maxAge}, must-revalidate`,
      },
    });
  } catch {
    return failure(503, "The NWS wind forecast is unavailable or incomplete.");
  }
}
