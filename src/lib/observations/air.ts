import { Buffer } from "node:buffer";
import { getDistanceMiles } from "../data/geo";
import type { Feed, Query, Reading, Station } from "./types";

const root = "https://files.airnowtech.org/airnow/";
const directory = root + "today/monitoring_site_locations.dat";
const hour = 3600000;
const unit = { PPB: "ppb", PPM: "ppm", "UG/M3": "µg/m³" };
type Parameter = [name: string, units: keyof typeof unit, method?: string];
// AirNow HourlyData, raw station concentrations. Never substitute AQI or infer
// one pollutant's concentration from the presence of another.
const parameters = new Map<string, Parameter>([
  ["PM2.5", ["Fine particles (PM2.5)", "UG/M3"]],
  ["PM10", ["Particles (PM10)", "UG/M3"]],
  ["PMC", ["Coarse particles", "UG/M3"]],
  ["OZONE", ["Ozone", "PPB"]],
  ["SO2", ["Sulfur dioxide", "PPB"]],
  ["SO2T", ["Sulfur dioxide (trace)", "PPB"]],
  ["CO", ["Carbon monoxide", "PPM"]],
  ["COT", ["Carbon monoxide (trace)", "PPB"]],
  ["NO", ["Nitric oxide", "PPB"]],
  ["NO2", ["Nitrogen dioxide", "PPB", "Computed from NOₓ − NO"]],
  ["NO2T", ["Nitrogen dioxide (direct)", "PPB"]],
  ["NO2Y", ["Nitrogen dioxide (NOy method)", "PPB", "Computed from NOᵧ − NO"]],
  ["NOX", ["Nitrogen oxides", "PPB"]],
  ["NOY", ["Total reactive nitrogen", "PPB"]],
  ["H2S", ["Hydrogen sulfide", "PPB"]],
  ["NH3", ["Ammonia", "PPB"]],
  ["SO4", ["Sulfate", "UG/M3"]],
  ["NO3", ["Nitrate", "UG/M3"]],
  ["OC", ["Organic carbon", "UG/M3"]],
  ["EC", ["Elemental carbon", "UG/M3"]],
  ["BC", ["Black carbon", "UG/M3", "880 nm"]],
  ["BC_LC", ["Black carbon (BC_LC)", "UG/M3"]],
  [
    "UV-AETH",
    ["UV absorption (UV-AETH)", "UG/M3", "370 nm instrument channel"],
  ],
]);

type Location = Pick<Station, "id" | "lat" | "lng" | "name" | "agency">;
type WindCode = "WD" | "WS" | "RWD" | "RWS";
type Measurements = {
  readings: Reading[];
  agency: string;
  wind: Partial<Record<WindCode, number>>;
};
type Observations = Map<string, Measurements>;
type Cached<T> = { data: T; expires: number };

// Only completed public data cross requests, never users' points, fetch promises
// or streams. Keep one monitoring directory and at most three hourly batches.
let sites: Cached<Map<string, Location>> | undefined;
const hours = new Map<string, Cached<Observations>>();

async function file(url: string, signal: AbortSignal, maxBytes: number) {
  const response = await fetch(url, { signal, redirect: "manual" });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    if (response.status === 404) return null;
    throw Error("AirNow file unavailable");
  }
  // Most data is ASCII. A few reporting agency and site names use Latin-1.
  const reader = response.body.getReader();
  let body = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (body.length + chunk.value.length > maxBytes) {
        await reader.cancel();
        throw Error("Oversized AirNow file");
      }
      body += Buffer.from(chunk.value).toString("latin1");
    }
  } finally {
    reader.releaseLock();
  }
  return body;
}

function numeric(text: string | undefined) {
  if (!text || !/^-?(?:\d+\.?\d*|\.\d+)$/.test(text.trim())) return NaN;
  return Number(text);
}

async function getLocations({ signal, now }: Query) {
  if (sites && sites.expires > now.getTime()) return sites.data;
  const body = await file(directory, signal, 6_000_000);
  if (!body) throw Error("Missing AirNow directory");
  const data = new Map<string, Location>();
  for (const line of body.split("\n")) {
    const f = line.split("|", 13);
    const id = f[0].trim();
    if (f[12]?.trim() !== "US" || f[4] !== "Active" || !id || data.has(id))
      continue;
    const lat = numeric(f[8]),
      lng = numeric(f[9]);
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || (!lat && !lng))
      continue;
    data.set(id, {
      id,
      name: f[3]?.trim() || id,
      lat,
      lng,
      agency: f[6]?.trim(),
    });
  }
  if (!data.size) throw Error("Invalid AirNow directory");
  sites = { data, expires: now.getTime() + 15 * 60_000 };
  return data;
}

async function getHour(date: Date, { now, signal }: Query) {
  const time = date.toISOString();
  const key = time.slice(0, 13).replace(/\D/g, "");
  const url =
    root +
    key.slice(0, 4) +
    "/" +
    key.slice(0, 8) +
    "/HourlyData_" +
    key +
    ".dat";
  const hit = hours.get(url);
  if (hit && hit.expires > now.getTime()) return hit.data;
  const body = await file(url, signal, 2_000_000);
  // The newest file may not have been published yet.
  if (body === null) return null;
  const data: Observations = new Map();
  const datePattern = new RegExp(
    "^0?" +
      (date.getUTCMonth() + 1) +
      "/0?" +
      date.getUTCDate() +
      "/(?:20)?" +
      key.slice(2, 4) +
      "$",
  );
  const clock = key.slice(8, 10) + ":00";
  let valid = 0;
  for (const line of body.split("\n")) {
    const f = line.split("|");
    if (f.length < 9 || f[1] !== clock || !datePattern.test(f[0])) continue;
    const id = f[2].trim(),
      param = f[5].trim(),
      rawUnit = f[6].trim(),
      value = numeric(f[7]);
    if (!id || !Number.isFinite(value)) continue;
    const direction = param === "WD" || param === "RWD";
    const speed = param === "WS" || param === "RWS";
    const spec = parameters.get(param);
    if (!direction && !speed && !spec) continue;
    const row: Measurements = data.get(id) ?? {
      readings: [],
      agency: f[8].trim(),
      wind: {},
    };
    if (direction && rawUnit === "DEGREES" && value >= 0 && value <= 360)
      row.wind[param] = value % 360;
    if (speed && value >= 0 && (rawUnit === "KNOTS" || rawUnit === "M/S")) {
      row.wind[param] =
        (value * (rawUnit === "KNOTS" ? 1852 : 3600)) / 1609.344;
    }
    if (spec && spec[1] === rawUnit && value > -999) {
      const [name, units, method] = spec;
      row.readings.push({
        code: param === "PM2.5" ? "PM25" : param,
        name,
        unit: unit[units],
        time,
        value,
        url,
        kind: param === "UV-AETH" ? "indicator" : "pollutant",
        period: method ? "One hour · " + method : "One hour",
        ...(value < 0
          ? { qualifier: "Negative instrument reading, no confirmed detection" }
          : {}),
      });
      valid++;
    }
    data.set(id, row);
  }
  if (!valid) throw Error("Invalid AirNow observations");
  hours.set(url, { data, expires: now.getTime() + 5 * 60_000 });
  while (hours.size > 3) hours.delete(hours.keys().next().value!);
  return data;
}

export async function fetchAir(query: Query): Promise<Feed> {
  const { now, signal, lat, lng, radius } = query;
  if (signal.aborted) throw signal.reason;
  const start = Math.floor(now.getTime() / hour) * hour;
  const [locations, batches] = await Promise.all([
    getLocations(query),
    Promise.allSettled(
      [1, 2, 3].map((offset) =>
        getHour(new Date(start - offset * hour), query),
      ),
    ),
  ]);
  if (signal.aborted) throw signal.reason;
  const reports = batches.flatMap((b) =>
    b.status === "fulfilled" && b.value ? [b.value] : [],
  );
  const partial = batches.some(
    (b, i) => b.status === "rejected" || (i !== 0 && b.value === null),
  );
  const hasCoverage = reports.some((snapshot) => {
    for (const [id, row] of snapshot) {
      if (row.readings.length && locations.has(id)) return true;
    }
    return false;
  });
  if (!hasCoverage) throw Error("No usable domestic AirNow reports");
  const stations: Station[] = [];
  for (const point of locations.values()) {
    if (getDistanceMiles([lng, lat], [point.lng, point.lat]) > radius) continue;
    const seen = new Set<string>();
    const readings: Reading[] = [];
    const agencies = new Set<string>();
    let wind: Station["wind"];
    for (const snapshot of reports) {
      const row = snapshot.get(point.id);
      if (!row) continue;
      for (const reading of row.readings) {
        if (seen.has(reading.code)) continue;
        readings.push(reading);
        seen.add(reading.code);
        if (row.agency) agencies.add(row.agency);
        if (wind) continue;
        // Never pair speeds/directions across sites, methods, or sample hours.
        const { RWD, RWS, WD, WS } = row.wind;
        if (RWD !== undefined && RWS !== undefined)
          wind = { time: reading.time, from: RWD, mph: RWS };
        else if (WD !== undefined && WS !== undefined)
          wind = { time: reading.time, from: WD, mph: WS };
      }
    }
    if (readings.length)
      stations.push({
        ...point,
        agency: [...agencies].join(" / ") || point.agency,
        readings,
        url: readings[0].url ?? root,
        ...(wind ? { wind } : {}),
      });
  }
  return {
    stations,
    partial,
    note:
      (partial ? "Some hourly files were unavailable. " : "") +
      "Preliminary AirNow data. Times mark the start of each sample hour. Reports can arrive late or change.",
  };
}
