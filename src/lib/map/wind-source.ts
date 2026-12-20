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
    throw new Error(unavailable);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
