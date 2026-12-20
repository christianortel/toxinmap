import { distanceMiles } from "../map/atlas-projection";
import { cardinal, direction } from "../map/transport";
import { receivingWaters, type ReceivingData } from "../map/receiving";
import { riverApproach, type RiverRoute } from "../map/river-routes";
import type { Facility } from "../map/tri-facilities";
import type { InventorySite, Medium, Point, Reading, Station } from "./types";

export const examples = {
  detroit: {
    name: "Detroit, MI",
    lat: 42.3314,
    lng: -83.0458,
    kind: "pin" as const,
  },
  philadelphia: {
    name: "Philadelphia, PA",
    lat: 39.9526,
    lng: -75.1652,
    kind: "pin" as const,
  },
  desmoines: {
    name: "Des Moines, IA",
    lat: 41.59,
    lng: -93.62,
    kind: "pin" as const,
  },
};
export type Example = keyof typeof examples;
export type Match = InventorySite & {
  miles: number;
  evidence?: string;
  river?: RiverRoute;
  facility?: Facility;
  chemicalId?: string;
  source: "TRI" | "NEI";
};
export type Hydro = {
  routes: Map<string, RiverRoute[]>;
  receiving: ReceivingData;
};
const metals = (key: string) => [
  key,
  key + "-compounds",
  key + "-and-" + key + "-compounds",
];
const nitrate = ["nitrate-compounds-aqueous"];
const waterCategories: Record<string, string[]> = {
  "99133": nitrate,
  "99137": nitrate,
  "00618": nitrate,
  "00630": nitrate,
  "00608": ["ammonia"],
  "00610": ["ammonia"],
  "01025": metals("cadmium"),
  "01042": metals("copper"),
  "01049": metals("lead"),
  "01055": metals("manganese"),
  "01056": metals("manganese"),
  "01065": metals("nickel"),
  "01090": ["zinc-compounds"],
};
const airCategories: Record<string, string[]> = {
  NH3: ["ammonia"],
  H2S: ["hydrogen-sulfide"],
};
export function triCategories(medium: Medium, reading: Reading) {
  return (
    (medium === "water" ? waterCategories : airCategories)[reading.code] ?? []
  );
}
// Only explicit USGS surface-water types qualify. A station name can mention
// a nearby river even when the instrument is in a groundwater well.
const surfaceWaterTypes = new Set([
  "stream",
  "canal",
  "ditch",
  "tidal stream",
  "lake, reservoir, impoundment",
  "estuary",
]);
export function isSurfaceWater(station: Station | undefined): boolean {
  return surfaceWaterTypes.has(station?.siteType?.trim().toLowerCase() ?? "");
}
export function compareTri(
  station: Station,
  reading: Reading,
  medium: Medium,
  radius: number,
  sites: Facility[],
  hydro?: Hydro,
) {
  const categories = triCategories(medium, reading);
  if (!categories.length) return [];
  const rivers =
    medium === "water" && isSurfaceWater(station) ? hydro : undefined;
  const out: Match[] = [];
  for (const facility of sites) {
    if (!facility[medium]) continue;
    const miles = distanceMiles(station, facility);
    if (miles > radius) continue;
    for (const chemical of facility.chemicals) {
      if (!categories.includes(chemical.id) || !(chemical[medium] > 0))
        continue;
      const item: Match = {
        id: facility.id + "-" + chemical.id,
        name: facility.name,
        lat: facility.lat,
        lng: facility.lng,
        pounds: chemical[medium],
        year: 2024,
        pollutant: chemical.name,
        source: "TRI",
        facility,
        chemicalId: chemical.id,
        miles,
        relation: medium === "air" ? "same" : "related",
        url:
          "/?facility=" +
          encodeURIComponent(facility.id) +
          "&substance=" +
          encodeURIComponent(chemical.id),
      };
      if (rivers) {
        const streams = receivingWaters(
          rivers.receiving,
          facility.id,
          chemical.id,
        );
        let best = 0.5;
        for (const route of rivers.routes.get(facility.id) ?? []) {
          if (!streams.some((s) => s.name === route.receiving)) continue;
          const approach = riverApproach(route, station);
          if (approach.distanceMiles > best || approach.downstreamMiles < 0.1)
            continue;
          best = approach.distanceMiles;
          item.river = route;
          item.evidence =
            route.name +
            " route passes " +
            best.toFixed(2) +
            " mi from station, " +
            approach.downstreamMiles.toFixed(1) +
            " mi downstream of mapped start";
        }
      }
      out.push(item);
    }
  }
  return out;
}
export function sameHourWind(station: Station, reading: Reading) {
  const w = station.wind;
  return w &&
    w.time === reading.time &&
    Number.isFinite(w.mph) &&
    Number.isFinite(w.from)
    ? w
    : undefined;
}
export function compareAir(
  station: Station,
  reading: Reading,
  inventory: InventorySite[],
  tri: Match[],
): Match[] {
  const wind = sameHourWind(station, reading);
  // Keep inventories separate. An older estimate never gets added to a TRI total.
  const candidates: Match[] = inventory.map((site) => ({
    ...site,
    miles: distanceMiles(station, site),
    source: "NEI",
  }));
  return [...candidates, ...tri].map((m) => {
    if (!wind || wind.mph < 2 || m.miles < 0.1) return m;
    const bearing = direction(station, m);
    const difference = Math.abs(((bearing - wind.from + 540) % 360) - 180);
    return difference <= 30
      ? {
          ...m,
          evidence: "Upwind sector · " + cardinal(bearing) + " of station",
        }
      : m;
  });
}
export function rankMatches(items: Match[]) {
  return items.sort(
    (a, b) =>
      Number(!!b.evidence) - Number(!!a.evidence) ||
      a.miles - b.miles ||
      b.pounds - a.pounds,
  );
}
export function units(r: Reading) {
  return r.value === null
    ? r.qualifier || "Unquantified"
    : String(r.value) + " " + r.unit;
}
export function ago(t: string, now: number) {
  const mins = Math.floor((now - Date.parse(t)) / 60000);
  if (mins < 0) return "Check timestamp";
  if (mins < 60) return mins < 1 ? "Just now" : mins + " min ago";
  return mins < 1440
    ? Math.floor(mins / 60) + "h " + (mins % 60) + "m ago"
    : Math.floor(mins / 1440) + "d " + (Math.floor(mins / 60) % 24) + "h ago";
}
export function stamp(t: string) {
  return new Date(t).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}
export function range<T extends Point>(
  list: T[],
  focus: Point,
  radius: number,
) {
  return list
    .map((item) => ({ item, miles: distanceMiles(item, focus) }))
    .filter((r) => r.miles <= radius)
    .sort((a, b) => a.miles - b.miles);
}
