import atlas from "@/data/tri-history.json" with { type: "json" };
import { releaseAreas, releaseMeta, type ReleaseArea } from "./release-atlas";

export { annualTotals, years } from "./tri-totals";

// Same shortened labels as the 2024 atlas. Preserve the full EPA definition.
const labels = atlas.chemicals.map((fullName) => ({
  fullName,
  name: fullName
    .replace(/ \(acid aerosols including .*\)$/, " aerosols")
    .replace(/ \(water dissociable; .*\)$/, " (aqueous)")
    .replace(/\s*\((except for |only persons who |except when ).*\)$/, "")
    .replace(/\s+/g, " "),
}));

const cache = new Map<number, ReleaseArea[]>([
  [releaseMeta.year, releaseAreas],
]);

/** Positive on-site totals in descending order. No record does not imply zero. */
export function getAreas(year: number): ReleaseArea[] {
  const existing = cache.get(year);
  if (existing) return existing;
  const snapshot = atlas.snapshots.find((entry) => entry.year === year);
  if (!snapshot) return [];
  const decoded = snapshot.rows.map((row): ReleaseArea => {
    const [county, site, facilities, pounds, air, water, land, sitePounds] =
      row;
    const { latitude, longitude, ...reporter } = atlas.sites[site];
    const chemicals: ReleaseArea["chemicals"] = [];
    for (let i = 8; i < row.length; i += 2) {
      chemicals.push({ ...labels[row[i]], pounds: row[i + 1] });
    }
    return {
      ...atlas.counties[county],
      latitude,
      longitude,
      facilities,
      pounds,
      air,
      water,
      land,
      chemicals,
      leadingSite: { ...reporter, pounds: sitePounds },
    };
  });
  cache.set(year, decoded);
  return decoded;
}
