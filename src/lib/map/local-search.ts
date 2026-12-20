import type { Location } from "./atlas-projection";
import { places, shortMass, type Pin, type Medium } from "./atlas-records";
import type { Facility } from "./tri-facilities";

export type SearchPoint = Location & {
  name?: string;
  region?: string;
  kind?: "zip" | "place" | "pin" | "gps" | "coordinates";
  accuracy?: number;
};
type Town = [string, string, number, number];
type ZipPoints = Record<string, [number, number]>;
export type PlaceIndex = {
  towns: {
    name: string;
    region: string;
    lat: number;
    lng: number;
    key: string;
  }[];
  zips: ZipPoints;
};
const normalized = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[,\s.]+/g, " ")
    .trim();
const locality = (name: string, region: string) =>
  normalized(name + " " + region);
async function readIndex<T>(path: string) {
  const res = await fetch(path);
  if (!res.ok) throw new Error("Location index unavailable");
  return res.json() as Promise<T>;
}
export async function loadPlaces(): Promise<PlaceIndex> {
  const [rows, zips] = await Promise.all([
    readIndex<Town[]>("/data/us-places.json"),
    readIndex<ZipPoints>("/data/zip-points.json"),
  ]);
  return {
    towns: rows.map(([name, region, lat, lng]) => ({
      name,
      region,
      lat,
      lng,
      key: locality(name, region),
    })),
    zips,
  };
}
export function searchPlaces(
  text: string,
  index: PlaceIndex | null,
): SearchPoint[] {
  const q = text.trim();
  if (!q) return [];
  const code = q.match(/^(\d{5})(?:-\d{4})?$/)?.[1];
  if (code) {
    const point = index?.zips[code];
    return point
      ? [
          {
            name: "ZIP " + code,
            region: "Census ZIP area",
            lat: point[0],
            lng: point[1],
            kind: "zip",
          },
        ]
      : [];
  }
  const pair = q.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (pair) {
    const lat = Number(pair[1]),
      lng = Number(pair[2]);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180
      ? [{ name: "Coordinates", lat, lng, kind: "coordinates" }]
      : [];
  }
  const key = normalized(q);
  if (key.length < 2) return [];
  const best: SearchPoint[] = [];
  const push = (p: SearchPoint) => {
    if (
      best.length >= 7 ||
      best.some(
        (b) =>
          b.name === p.name &&
          Math.abs(b.lat - p.lat) < 0.2 &&
          Math.abs(b.lng - p.lng) < 0.2,
      )
    )
      return;
    best.push({ ...p, kind: "place" });
  };
  const matches = index?.towns.filter((c) => c.key.startsWith(key)) ?? [];
  const featured = places.filter((c) =>
    locality(c.name, c.region).startsWith(key),
  );
  const exact = (c: { name: string; region: string }) =>
    normalized(c.name) === key || locality(c.name, c.region) === key;
  featured.filter(exact).forEach(push);
  matches.filter(exact).forEach(push);
  featured.forEach(push);
  matches.forEach(push);
  if (!best.length)
    places
      .filter((c) => locality(c.name, c.region).includes(key))
      .forEach(push);
  return best;
}

export const facilitySource = (site: Facility) =>
  "https://enviro.epa.gov/envirofacts/tri/form-r/dcn-list/" +
  encodeURIComponent(site.id) +
  "/2024";
export const siteMatches = (site: Facility, text: string) => {
  const q = normalized(text);
  if (!q) return true;
  return (
    normalized(
      site.name +
        " " +
        site.id +
        " " +
        site.street +
        " " +
        site.city +
        " " +
        site.state,
    ).includes(q) || site.frs === q
  );
};
export function facilityPin(
  site: Facility,
  medium: Medium = "pounds",
  chemicalId = "",
): Pin {
  const chemical = chemicalId
    ? site.chemicals.find((c) => c.id === chemicalId)
    : undefined;
  const entries = chemical
    ? [chemical]
    : medium === "pounds"
      ? site.chemicals
      : site.chemicals
          .filter((c) => c[medium] > 0)
          .sort((a, b) => b[medium] - a[medium]);
  return {
    id: "facility-" + site.id,
    name: site.name,
    location: site.city + ", " + site.state,
    layer: "releases",
    period: "2024",
    lat: site.lat,
    lng: site.lng,
    facility: site,
    chemical,
    value: shortMass((chemical ?? site)[medium]),
    compounds: entries.map((c) => c.name),
    url: facilitySource(site),
  };
}
export function facilityPins(
  sites: Facility[],
  medium: Medium,
  chemicalId: string,
  scope: string,
  county: string,
) {
  const pins: Pin[] = [];
  for (const site of sites) {
    if (
      (scope && site.state !== scope) ||
      (county && site.countyId !== county) ||
      !site[medium]
    )
      continue;
    if (
      chemicalId &&
      !site.chemicals.some((c) => c.id === chemicalId && c[medium] > 0)
    )
      continue;
    pins.push(facilityPin(site, medium, chemicalId));
  }
  return pins.sort(
    (a, b) =>
      (b.chemical ?? b.facility!)[medium] - (a.chemical ?? a.facility!)[medium],
  );
}
export const pointLabel = (s: SearchPoint) =>
  [s.name ?? "Map pin", s.region].filter(Boolean).join(", ");
