import assert from "node:assert/strict";
import { GET } from "../../src/app/api/wind/route";
import { loadWind, type WindForecast } from "../../src/lib/map/wind-source";

const example = { lat: 39.82251, lng: -75.21071 };
const endpoint = "/api/wind?lat=39.8&lng=-75.2";
const route = (path = endpoint) => GET(new Request("http://localhost" + path));
const original = globalThis.fetch;
const now = Date.now;
const start = Date.UTC(2026, 0, 31, 19);
const time = (h: number) => new Date(start + 3_600_000 * h).toISOString();
const grid = {
  updateTime: time(-1),
  windDirection: {
    uom: "wmoUnit:degree_(angle)",
    values: [
      { validTime: time(-2) + "/PT3H", value: 360 },
      { validTime: time(1) + "/P1D", value: 270 },
    ],
  },
  windSpeed: {
    uom: "wmoUnit:km_h-1",
    values: [
      { validTime: time(-1) + "/PT3H", value: 16.09344 },
      { validTime: time(2) + "/PT1H", value: 0 },
      { validTime: time(3) + "/P1DT3H", value: 8.04672 },
    ],
  },
};

function stub(properties: unknown) {
  const requests: string[] = [];
  globalThis.fetch = async (url, init) => {
    const path = String(url);
    requests.push(path);
    if (path.startsWith("/api/wind")) {
      assert.equal(init?.credentials, "omit");
      assert.equal(init?.referrerPolicy, "no-referrer");
      return route(path);
    }
    if (path.includes("/points/")) {
      return Response.json({
        properties: { gridId: "PHI", gridX: 50, gridY: 72 },
      });
    }
    return Response.json({ properties });
  };
  return requests;
}

async function verify() {
  Date.now = () => start + 3_590_000;
  const calls = stub(grid);
  assert.equal((await route("/api/wind?lat=39.82&lng=-75.21")).status, 400);
  assert.equal((await route("/api/wind?lat=100&lng=0")).status, 400);
  assert.equal((await route("/api/wind?lat=39")).status, 400);
  const forecast = await loadWind(example);
  assert.deepEqual(calls, [
    endpoint,
    "https://api.weather.gov/points/39.8,-75.2",
    "https://api.weather.gov/gridpoints/PHI/50,72",
  ]);
  assert.equal(forecast.updatedAt, time(-1));
  assert.equal(forecast.hours.length, 24);
  for (const [i, hour] of forecast.hours.entries()) {
    assert.equal(hour.time, time(i));
    assert.equal(hour.from, i ? 270 : 0);
    assert(Math.abs(hour.mph - (i < 2 ? 10 : i === 2 ? 0 : 5)) < 0.0001);
  }
  assert.match(
    (await route()).headers.get("Cache-Control") ?? "",
    /max-age=10,/,
  );
  // A bare proxy error must stay local. Only an explicit retry hint permits
  // the browser to query NWS with the rounded location.
  const failedCalls: string[] = [];
  globalThis.fetch = async (url) => {
    failedCalls.push(String(url));
    return new Response(null, { status: 503 });
  };
  await assert.rejects(loadWind(example), /unavailable/);
  assert.deepEqual(failedCalls, [endpoint]);
  const failure = await route();
  assert.equal(failure.headers.get("X-Wind-Diagnostic"), "point-http-503");
  assert.equal(failure.headers.get("X-Wind-Fallback"), "nws");
  const direct = stub(grid);
  const retry = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (String(url) === endpoint) return failure;
    assert.equal(options?.credentials, "omit");
    assert.equal(options?.referrerPolicy, "no-referrer");
    assert.equal(options?.redirect, "error");
    assert.equal(new Headers(options?.headers).has("User-Agent"), false);
    assert(options?.signal);
    return retry(url, options);
  };
  assert.deepEqual(await loadWind(example), forecast);
  assert.deepEqual(direct, [
    "https://api.weather.gov/points/39.8,-75.2",
    "https://api.weather.gov/gridpoints/PHI/50,72",
  ]);
  const abort = new AbortController();
  globalThis.fetch = async (url, options) => {
    if (String(url) === endpoint) return failure;
    abort.abort();
    options?.signal?.throwIfAborted();
    return retry(url, options);
  };
  await assert.rejects(loadWind(example, abort.signal), { name: "AbortError" });
  for (const invalid of [
    { ...grid, updateTime: time(-25) },
    { ...grid, windSpeed: { ...grid.windSpeed, uom: "unexpected" } },
    {
      ...grid,
      windSpeed: { ...grid.windSpeed, values: grid.windSpeed.values.slice(1) },
    },
    {
      ...grid,
      windDirection: {
        ...grid.windDirection,
        values: [{ validTime: time(0) + "/P1D", value: null }],
      },
    },
  ]) {
    stub(invalid);
    assert.equal((await route()).status, 503);
    await assert.rejects(loadWind(example), /unavailable/);
  }
  globalThis.fetch = async () => new Response(null, { status: 404 });
  assert.equal((await route()).status, 404);
  await assert.rejects(loadWind(example), /No NWS forecast/);
  await assert.rejects(loadWind(example, AbortSignal.abort()), {
    name: "AbortError",
  });
}

try {
  await verify();
  console.log(
    "Wind rounding, intervals, units, orientation, caching, stale data, gaps, outage and cancellation passed",
  );
} finally {
  globalThis.fetch = original;
  Date.now = now;
}

if (process.argv.includes("--live")) {
  const response = await route();
  assert.equal(response.status, 200);
  const wind: WindForecast = await response.json();
  assert.equal(wind.hours.length, 24);
  console.log(
    "Live NWS grid",
    wind.lat,
    wind.lng,
    wind.updatedAt,
    wind.hours[0],
  );
  try {
    globalThis.fetch = async (url, init) => {
      if (String(url).startsWith("/api/wind")) {
        return new Response(null, {
          status: 503,
          headers: { "X-Wind-Fallback": "nws" },
        });
      }
      const headers = new Headers(init?.headers);
      headers.set("Origin", "https://www.toxinmap.com");
      const res = await original(url, { ...init, headers });
      assert.equal(res.headers.get("Access-Control-Allow-Origin"), "*");
      return res;
    };
    const retry = await loadWind({ lat: 40.401, lng: -80.001 });
    assert.equal(retry.hours.length, 24);
    console.log(
      "Direct NWS retry and CORS",
      retry.lat,
      retry.lng,
      retry.updatedAt,
      retry.hours[0],
    );
  } finally {
    globalThis.fetch = original;
  }
}
