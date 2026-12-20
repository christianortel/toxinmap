import { getDistanceMiles } from "@/lib/data/geo";
import type { Feed, Query, Reading, Station } from "./types";

const collections = "https://api.waterdata.usgs.gov/ogcapi/v1/collections/";
const week = 7 * 86_400_000;
const maxStations = 100;
const maxRows = 2000;

// USGS parameter definitions, including the chemical basis omitted by the
// generic unit field on several nutrient series. No regression-based loads or
// concentrations. Neither algae fluorescence nor conductivity identifies a toxin.
const chemicals: Record<string, [string, string?]> = {
  "99133": ["Nitrate + nitrite", "as N"],
  "99137": ["Nitrate", "as N"],
  "51289": ["Orthophosphate", "as P"],
  "99220": ["Chloride"],
  "00608": ["Ammonia + ammonium, filtered", "as N"],
  "00610": ["Ammonia + ammonium", "as N"],
  "00618": ["Nitrate, filtered", "as N"],
  "00630": ["Nitrate + nitrite, unfiltered", "as N"],
  "00650": ["Phosphate", "as PO₄"],
  "00665": ["Phosphorus, unfiltered", "as P"],
  "00666": ["Phosphorus, filtered", "as P"],
  "00671": ["Orthophosphate, filtered", "as P"],
  "00940": ["Chloride, filtered"],
  "01025": ["Cadmium, filtered"],
  "01042": ["Copper, recoverable"],
  "01046": ["Iron, filtered"],
  "01049": ["Lead, filtered"],
  "01055": ["Manganese, recoverable"],
  "01056": ["Manganese, filtered"],
  "01065": ["Nickel, filtered"],
  "01090": ["Zinc, filtered"],
};
const indicators: Record<string, string> = {
  "00010": "Water temperature",
  "00011": "Water temperature",
  "00090": "Redox potential",
  "00095": "Specific conductance at 25°C",
  "00300": "Dissolved oxygen",
  "00301": "Oxygen saturation",
  "00400": "pH",
  "00480": "Salinity",
  "90860": "Salinity at 25°C",
  "63680": "Turbidity",
  "72213": "Turbidity",
  "32295": "Organic matter fluorescence",
  "32315": "Chlorophyll fluorescence, relative",
  "32316": "Chlorophyll fluorescence, estimated",
  "32319": "Phycocyanin fluorescence, estimated",
  "32321": "Phycocyanin fluorescence, relative",
  "80154": "Suspended sediment",
  "91604": "Dissolved carbon dioxide",
};
const units: Record<string, string> = {
  "mg/l": "mg/L",
  "ug/l": "µg/L",
  degC: "°C",
  degF: "°F",
  "uS/cm": "µS/cm",
  _FNU: "FNU",
  _FBRU: "FBRU",
  QSE: "µg/L QSE",
  "pH Units": "pH units",
};
const properties =
  "monitoring_location_id,parameter_code,time,value,unit_of_measure,approval_status,qualifier,statistic_id";
type Feature = {
  id?: string;
  properties?: Record<string, unknown>;
  geometry?: { type?: string; coordinates?: unknown };
};
type Collection = {
  type?: string;
  features?: Feature[];
  links?: { rel?: string }[];
};

async function request(
  endpoint: string,
  params: Record<string, string>,
  signal: AbortSignal,
) {
  const url = new URL(collections + endpoint + "/items");
  url.search = new URLSearchParams({ f: "json", ...params }).toString();
  const response = await fetch(url, {
    signal,
    redirect: "manual",
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error("USGS unavailable (" + response.status + ")");
  const data = (await response.json()) as Collection;
  if (
    data?.type !== "FeatureCollection" ||
    !Array.isArray(data.features) ||
    data.features.length > Number(params.limit) ||
    data.features.some((f) => !f?.properties)
  )
    throw new Error("Invalid USGS response");
  return {
    rows: data.features,
    partial: data.links?.some((link) => link.rel === "next") ?? false,
  };
}

function asReading(
  p: Record<string, unknown>,
  station: string,
  now: number,
): Reading | undefined {
  const code = p.parameter_code;
  if (
    typeof code !== "string" ||
    !/^\d{5}$/.test(code) ||
    (!chemicals[code] && !indicators[code])
  )
    return;
  if (p.statistic_id != null && p.statistic_id !== "00011") return;
  if (typeof p.time !== "string" || !/(?:Z|[+-]\d\d:\d\d)$/.test(p.time))
    return;
  const t = Date.parse(p.time);
  if (!Number.isFinite(t) || t < now - week || t > now) return;
  const rawUnit = p.unit_of_measure;
  if (typeof rawUnit !== "string" || !rawUnit.trim() || rawUnit.length > 40)
    return;
  let unit =
    code === "90860" && rawUnit === "None"
      ? "PSU"
      : Object.hasOwn(units, rawUnit)
        ? units[rawUnit]
        : rawUnit;
  if (unit === "None") return;
  const basis = chemicals[code]?.[1];
  if (basis && !unit.includes(" as ")) unit += " " + basis;
  const flags = Array.isArray(p.qualifier)
    ? p.qualifier
    : p.qualifier
      ? [p.qualifier]
      : [];
  if (
    flags.some(
      (f) =>
        typeof f !== "string" ||
        f.length > 48 ||
        /^(?:DRY|EQUIP|MAINT|SEASONAL|UNAVAIL|DISCONTINUED|DEBRIS|ICE|ZEROFLOW)$/i.test(
          f,
        ),
    )
  )
    return;
  const raw =
    typeof p.value === "string" || typeof p.value === "number"
      ? String(p.value).trim()
      : "";
  const match = /^([<>]?)\s*(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)$/i.exec(raw);
  const below = flags.includes("LESSTHAN") || match?.[1] === "<";
  const above = flags.includes("GREATERTHAN") || match?.[1] === ">";
  if ((below && above) || (!match && !below && !above)) return;
  const magnitude = match ? Number(match[2]) : null;
  if (
    magnitude !== null &&
    (!Number.isFinite(magnitude) ||
      (magnitude < 0 &&
        code !== "00010" &&
        code !== "00011" &&
        code !== "00090"))
  )
    return;
  const limit =
    below || above
      ? magnitude === null
        ? below
          ? "Below reporting limit"
          : "Above reporting range"
        : (below ? "Below " : "Above ") + match![2] + " " + unit
      : "";
  const approval =
    p.approval_status === "Approved"
      ? "Approved"
      : p.approval_status === "Provisional"
        ? "Provisional"
        : "Review status unknown";
  return {
    code,
    name: chemicals[code]?.[0] ?? indicators[code],
    unit,
    value: below || above ? null : magnitude,
    time: new Date(t).toISOString(),
    period: "USGS continuous",
    qualifier: [limit, ...flags, approval].filter(Boolean).join(" · "),
    kind: chemicals[code] ? "pollutant" : "indicator",
    url:
      collections +
      "latest-continuous/items?monitoring_location_id=" +
      station +
      "&parameter_code=" +
      code +
      "&f=html",
  };
}

// Round outward to coarse tenths. The query uses a padded radius around the
// public cell center. The client will filter again around the private pin.
function bounds({ lat, lng, radius }: Query) {
  const delta = radius / 69;
  const width =
    delta / Math.cos((Math.min(89, Math.abs(lat) + delta) * Math.PI) / 180);
  const lower = (n: number) => Math.floor(n * 10) / 10;
  const upper = (n: number) => Math.ceil(n * 10) / 10;
  return [
    Math.max(-180, lower(lng - width)),
    Math.max(-90, lower(lat - delta)),
    Math.min(180, upper(lng + width)),
    Math.min(90, upper(lat + delta)),
  ].join(",");
}

export async function fetchWater(query: Query): Promise<Feed> {
  const now = query.now.getTime();
  const since = new Date(now - week);
  since.setUTCMinutes(0, 0, 0);
  const { rows, partial } = await request(
    "latest-continuous",
    {
      bbox: bounds(query),
      datetime: since.toISOString().slice(0, 19) + "Z/..",
      parameter_code: [
        ...Object.keys(chemicals),
        ...Object.keys(indicators),
      ].join(","),
      properties,
      limit: String(maxRows),
    },
    query.signal,
  );
  const sites = new Map<string, Station>();
  const miles = (lng: number, lat: number) =>
    getDistanceMiles([lng, lat], [query.lng, query.lat]);
  // Multiple series at a station can reflect instrument depth. Keep the most
  // recent available value, breaking ties by stable feature ID, never magnitude.
  for (const f of rows.sort((a, b) =>
    String(a.id).localeCompare(String(b.id)),
  )) {
    const p = f.properties!;
    const id = p.monitoring_location_id;
    const xy = f.geometry?.coordinates;
    if (
      typeof id !== "string" ||
      !/^USGS-\d{5,18}$/.test(id) ||
      f.geometry?.type !== "Point" ||
      !Array.isArray(xy)
    )
      continue;
    const [lng, lat] = xy;
    if (
      !Number.isFinite(lng) ||
      !Number.isFinite(lat) ||
      Math.abs(lng) > 180 ||
      Math.abs(lat) > 90 ||
      miles(lng, lat) > query.radius
    )
      continue;
    const reading = asReading(p, id, now);
    if (!reading) continue;
    const station: Station = sites.get(id) ?? {
      id,
      name: id,
      agency: "USGS",
      lng,
      lat,
      url: "https://waterdata.usgs.gov/monitoring-location/" + id + "/",
      readings: [],
    };
    sites.set(id, station);
    const index = station.readings.findIndex((r) => r.code === reading.code);
    if (index < 0) station.readings.push(reading);
    else {
      const old = station.readings[index];
      const newest = reading.time > old.time ? reading : old;
      newest.period = "USGS · one of multiple series";
      station.readings[index] = newest;
    }
  }
  const stations = [...sites.values()]
    .sort((a, b) => miles(a.lng, a.lat) - miles(b.lng, b.lat))
    .slice(0, maxStations);
  for (const station of stations)
    station.readings.sort(
      (a, b) =>
        Number(a.kind === "indicator") - Number(b.kind === "indicator") ||
        a.name.localeCompare(b.name),
    );
  // Names are useful but a metadata outage must not erase valid readings.
  if (stations.length) {
    const timeout = new AbortController();
    const stop = () => timeout.abort();
    query.signal.addEventListener("abort", stop, { once: true });
    const timer = setTimeout(stop, 1600);
    try {
      query.signal.throwIfAborted();
      const labels = await request(
        "monitoring-locations",
        {
          id: stations.map((s) => s.id).join(","),
          properties: "id,monitoring_location_name,site_type",
          skipGeometry: "true",
          limit: String(maxStations),
        },
        timeout.signal,
      );
      for (const { properties: p } of labels.rows) {
        const station = sites.get(String(p?.id));
        if (
          station &&
          typeof p?.monitoring_location_name === "string" &&
          p.monitoring_location_name.trim()
        )
          station.name = p.monitoring_location_name.trim().slice(0, 150);
        if (station && typeof p?.site_type === "string") {
          const siteType = p.site_type.trim();
          if (siteType && siteType.length <= 48) {
            station.siteType = siteType;
            station.agency = "USGS · " + siteType;
          }
        }
      }
    } catch {
      query.signal.throwIfAborted();
    } finally {
      clearTimeout(timer);
      query.signal.removeEventListener("abort", stop);
    }
  }
  return {
    stations,
    partial: partial || sites.size > maxStations,
    note: "USGS sensors · past 7 days. Provisional values may change. A station reading cannot establish tap water quality. Indicators such as pH cannot identify a pollutant.",
  };
}
