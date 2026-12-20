export type WindHour = {
  /** UTC start of this forecast interval. */
  time: string;
  /** Meteorological direction FROM, clockwise from true north. */
  from: number;
  mph: number;
};

export type WindForecast = {
  /** Requested location rounded to one decimal place in the browser. */
  lat: number;
  lng: number;
  source: string;
  url: string;
  updatedAt: string;
  hours: WindHour[];
};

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

export class WindFailure extends Error {
  code: string;
  constructor(code: string) {
    super("NWS forecast request failed");
    this.code = code;
  }
}

// Both the proxy and an explicitly requested browser retry go through this
// decoder. Only the server supplies its own User-Agent. Keep the NWS host fixed.
export async function fetchNwsWind(
  lat: number,
  lng: number,
  signal: AbortSignal,
  via: "server" | "browser",
): Promise<WindForecast> {
  const options: RequestInit = {
    signal,
    headers: {
      Accept: "application/geo+json",
      ...(via === "server"
        ? { "User-Agent": "ToxinMap (https://www.toxinmap.com)" }
        : {}),
    },
    // Workers only support manual and follow. A manual 3xx is rejected by
    // the same !ok check as any other failed response, without forwarding.
    redirect: via === "server" ? "manual" : "error",
    ...(via === "browser"
      ? { credentials: "omit", referrerPolicy: "no-referrer" }
      : {}),
  };
  let stage = "point";
  try {
    const point = await fetch(nws + "/points/" + lat + "," + lng, options);
    if (!point.ok) throw new WindFailure("point-http-" + point.status);
    stage = "point-data";
    const { properties } = await point.json();
    const { gridId, gridX, gridY } = properties;
    if (
      typeof gridId !== "string" ||
      !/^[A-Z]{3}$/.test(gridId) ||
      !Number.isSafeInteger(gridX) ||
      !Number.isSafeInteger(gridY)
    )
      throw new Error("Invalid NWS grid reference");

    stage = "grid";
    const res = await fetch(
      nws + "/gridpoints/" + gridId + "/" + gridX + "," + gridY,
      options,
    );
    if (!res.ok) throw new WindFailure("grid-http-" + res.status);
    stage = "grid-data";
    const grid: Grid = (await res.json()).properties;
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
    return {
      lat,
      lng,
      source: "National Weather Service",
      url: `https://forecast.weather.gov/MapClick.php?lat=${lat}&lon=${lng}`,
      updatedAt: new Date(update).toISOString(),
      hours: windHours(grid, start),
    };
  } catch (err) {
    if (err instanceof WindFailure) throw err;
    throw new WindFailure(signal.aborted ? "timeout" : stage);
  }
}

const unavailable =
  "Wind forecast unavailable. Try again or set the wind manually.";

export async function loadWind(
  point: { lat: number; lng: number },
  signal?: AbortSignal,
): Promise<WindForecast> {
  const params = new URLSearchParams({
    lat: point.lat.toFixed(1),
    lng: point.lng.toFixed(1),
  });
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.throwIfAborted();
  signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 10_000);
  try {
    const response = await fetch(`/api/wind?${params}`, {
      signal: controller.signal,
      referrerPolicy: "no-referrer",
      credentials: "omit",
    });
    if (response.status === 404) {
      throw new RangeError(
        "No NWS forecast for this area. Set the wind manually.",
      );
    }

    if (
      response.status === 503 &&
      response.headers.get("X-Wind-Fallback") === "nws"
    ) {
      return await fetchNwsWind(
        Number(params.get("lat")),
        Number(params.get("lng")),
        controller.signal,
        "browser",
      );
    }
    if (!response.ok) throw new Error(unavailable);
    const forecast: WindForecast = await response.json();
    if (
      !Array.isArray(forecast.hours) ||
      forecast.hours.length !== 24 ||
      forecast.lat !== Number(params.get("lat")) ||
      forecast.lng !== Number(params.get("lng"))
    )
      throw new Error(unavailable);
    return forecast;
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof RangeError) throw error;
    if (error instanceof WindFailure && error.code === "point-http-404") {
      throw new RangeError(
        "No NWS forecast for this area. Set the wind manually.",
      );
    }
    throw new Error(unavailable);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
