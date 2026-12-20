import { distanceMiles } from "../map/atlas-projection";
import type { InventorySite, Point } from "./types";

// Columns follow scripts/etl/build_nei.py. Missing trailing amounts are omitted.
// Zero is a placeholder for no positive estimate, never evidence of zero emissions.
const codes = [
  "PM25-PRI",
  "PM10-PRI",
  "CO",
  "SO2",
  "NOX",
  "VOC",
  "NH3",
  "7783064",
  "NO3",
  "SO4",
  "EC",
  "OC",
] as const;
const names = [
  "Primary PM2.5",
  "Primary PM10",
  "Carbon monoxide",
  "Sulfur dioxide",
  "Nitrogen oxides (NOₓ)",
  "Volatile organic compounds (VOCs)",
  "Ammonia",
  "Hydrogen sulfide",
  "Nitrate in primary PM2.5",
  "Sulfate in primary PM2.5",
  "Elemental carbon in primary PM2.5",
  "Organic carbon in primary PM2.5",
];
type Row = [
  id: number,
  name: string,
  lat: number,
  lng: number,
  ...pounds: number[],
];
export type Inventory = {
  schema: 1;
  year: 2023;
  codes: string[];
  flags: Record<string, "High" | "Low" | "National">;
  rows: Row[];
};
type Path = [code: (typeof codes)[number], relation: InventorySite["relation"]];

function pathways(code: string): Path[] {
  switch (code.toUpperCase()) {
    case "PM25":
    case "PM2.5":
      return [["PM25-PRI", "same"]];
    case "PM10":
      return [["PM10-PRI", "same"]];
    case "CO":
    case "COT":
      return [["CO", "same"]];
    case "SO2":
    case "SO2T":
      return [["SO2", "same"]];
    case "NOX":
      return [["NOX", "same"]];
    case "NH3":
      return [["NH3", "same"]];
    case "H2S":
      return [["7783064", "same"]];
    case "NO":
    case "NO2":
    case "NO2T":
    case "NO2Y":
      return [["NOX", "related"]];
    case "NO3":
      return [["NO3", "related"]];
    case "SO4":
      return [["SO4", "related"]];
    case "EC":
      return [["EC", "related"]];
    case "OC":
      return [["OC", "related"]];
    case "OZONE":
      // Keep the two precursor masses separate. Ozone forms in the air.
      return [
        ["NOX", "precursor"],
        ["VOC", "precursor"],
      ];
    default:
      return [];
  }
}

export function supportsInventory(code: string): boolean {
  return pathways(code).length > 0;
}

let cached: Inventory | undefined;
export async function loadInventory(signal: AbortSignal): Promise<Inventory> {
  signal.throwIfAborted();
  if (cached) return cached;
  // The same static resource is used everywhere. Location never enters its URL.
  const response = await fetch("/data/nei/2023.json", { signal });
  if (!response.ok) throw new Error("EPA inventory unavailable");
  const inventory: Inventory = await response.json();
  signal.throwIfAborted();
  if (
    inventory.schema !== 1 ||
    inventory.year !== 2023 ||
    !inventory.flags ||
    !Array.isArray(inventory.codes) ||
    inventory.codes.join() !== codes.join() ||
    !Array.isArray(inventory.rows) ||
    inventory.rows.length !== 93311
  )
    throw new Error("Unexpected EPA inventory format");
  cached = inventory;
  return inventory;
}

export function inventoryMatches(
  inventory: Inventory,
  code: string,
  point: Point,
  radius: number,
): InventorySite[] {
  const paths = pathways(code).map(([category, relation]) => ({
    category,
    relation,
    column: codes.indexOf(category),
  }));
  if (
    !paths.length ||
    !Number.isFinite(radius) ||
    radius < 0 ||
    !Number.isFinite(point.lat) ||
    !Number.isFinite(point.lng) ||
    Math.abs(point.lat) > 90 ||
    Math.abs(point.lng) > 180
  )
    return [];
  // Use a conservative latitude band to avoid scanning all 93k rows on each
  // station change. Great-circle distance sets the final radius in miles.
  const delta = radius / 69;
  const rows = inventory.rows;
  let start = 0;
  let end = rows.length;
  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    if (rows[middle][2] < point.lat - delta) start = middle + 1;
    else end = middle;
  }
  const result: InventorySite[] = [];
  for (let i = start; i < rows.length; i++) {
    const row = rows[i];
    const [id, name, lat, lng] = row;
    if (lat > point.lat + delta) break;
    if (distanceMiles(point, { lat, lng }) > radius) continue;
    for (const { category, relation, column } of paths) {
      const pounds = row[column + 4] as number;
      if (!(pounds > 0)) continue;
      const recordKey = id + "-" + category;
      const flag = inventory.flags[recordKey];
      result.push({
        id: "nei-" + recordKey,
        name,
        lat,
        lng,
        pounds,
        year: inventory.year,
        relation,
        pollutant: names[column] + (flag ? " (EPA outlier flag)" : ""),
        url: "https://enviro.epa.gov/envirofacts/nei/search",
      });
    }
  }
  return result;
}
