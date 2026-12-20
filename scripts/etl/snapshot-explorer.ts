import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { getSql, closeDbConnection } from "@/db/client";
import {
  buildExplorerEntityFromDatabase,
  getDatabaseEntitiesForMapQueryForTesting,
} from "@/lib/data/repository";
import type {
  ExplorerEntity,
  ExplorerLayerId,
  ExplorerReleaseRecord,
} from "@/types/explorer";
import { hashIndex, searchKeys } from "@/lib/data/snapshot-index";

const dir = "public/data/snapshot";
type Packed = [
  string,
  string,
  number,
  number,
  string,
  number,
  ExplorerReleaseRecord[]?,
];
type Core = Omit<
  ExplorerEntity,
  "id" | "slug" | "title" | "coordinates" | "locationLabel"
>;
type Item = { row: Packed; priority: number };
const templates: Core[] = [];
const templateLookup = new Map<string, number>();
const counts: Partial<Record<ExplorerLayerId, number>> = {};
const feature: Item[] = [],
  other: Item[] = [];
const idIndex: Record<string, number>[] = Array.from(
  { length: 256 },
  () => ({}),
);
const search: string[][] = Array.from({ length: 256 }, () => []);
const cells: { id: number; box: number[]; rich: boolean; size: number }[] = [];
const overview: Item[] = [];
const records = new Map<string, ExplorerReleaseRecord[]>();
let releases = 0;
const mainLayers: ExplorerLayerId[] = [
  "power-plants",
  "pfas-sites",
  "wastewater-sites",
  "hazardous-sites",
  "legal-markers",
];

function add(entity: ExplorerEntity) {
  const {
    id,
    title,
    slug,
    coordinates: [lng, lat],
    locationLabel,
    ...core
  } = entity;
  if (
    !id ||
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    Math.abs(lng) > 180 ||
    Math.abs(lat) > 90
  )
    throw Error("Invalid snapshot point");
  if (slug && slug !== id) throw Error("Unexpected entity slug");
  const key = JSON.stringify(core);
  let ref = templateLookup.get(key);
  if (ref === undefined) {
    ref = templates.length;
    templateLookup.set(key, ref);
    templates.push(core);
  }
  const row: Packed = [id, title, lng, lat, locationLabel, ref];
  const links = records.get(id);
  if (links?.length) {
    row.push(links);
    releases += links.length;
  }
  const primary =
    core.layerId !== "industrial-sites" || core.sourceIds.includes("epa-tri");
  const priority =
    core.layerId === "pfas-sites"
      ? 5
      : core.layerId === "wastewater-sites"
        ? 4
        : core.layerId === "legal-markers"
          ? 1
          : primary
            ? 3
            : 0;
  (primary ? feature : other).push({ row, priority });
  counts[core.layerId] = (counts[core.layerId] ?? 0) + 1;
}
function save(name: string, value: unknown) {
  const encoded = gzipSync(JSON.stringify(value), { level: 6 });
  writeFileSync(dir + "/" + name + ".bin", encoded);
}
function pack(items: Item[]) {
  const refs = new Map<number, number>(),
    dict: Core[] = [];
  const rows = items.map(({ row }) => {
    const out = row.slice();
    if (!refs.has(row[5])) {
      refs.set(row[5], dict.length);
      dict.push(templates[row[5]]);
    }
    out[5] = refs.get(row[5]);
    return out;
  });
  return { dict, rows };
}
function partition(items: Item[], rich: boolean) {
  const [xmin, ymin, xmax, ymax] = items.reduce(
    ([x1, y1, x2, y2], { row }) => [
      Math.min(x1, row[2]),
      Math.min(y1, row[3]),
      Math.max(x2, row[2]),
      Math.max(y2, row[3]),
    ],
    [180, 90, -180, -90],
  );
  if (items.length > (rich ? 420 : 560)) {
    const axis = (xmax - xmin) * 0.8 > ymax - ymin ? 2 : 3;
    items.sort((a, b) => a.row[axis] - b.row[axis]);
    const mid = items.length >> 1;
    partition(items.slice(0, mid), rich);
    partition(items.slice(mid), rich);
    return;
  }
  const id = cells.length;
  cells.push({ id, box: [xmin, ymin, xmax, ymax], rich, size: items.length });
  save("c" + id, pack(items));
  const candidates = new Map<string, Item>();
  for (let i = 0; i < items.length; i++) {
    const item = items[i],
      [key, title, , , place, ref] = item.row;
    const bucket = idIndex[hashIndex(key)];
    if (Object.hasOwn(bucket, key)) throw Error("Duplicate " + key);
    bucket[key] = id;
    const core = templates[ref];
    if (rich) {
      const group = core.layerId;
      const extra =
        group === "pfas-sites"
          ? 4
          : group === "wastewater-sites"
            ? 3
            : group === "industrial-sites"
              ? 5
              : 2;
      const label = group + (i % extra);
      if (!candidates.has(label)) candidates.set(label, item);
    }
    const terms = searchKeys(title, place, core.chemicalHighlights);
    for (const idx of terms) {
      search[idx].push(
        [id, i, item.priority, title, place, core.chemicalHighlights.join(" ")]
          .join("\t")
          .toLowerCase()
          .replace(/[\r\n]/g, " "),
      );
    }
  }
  if (!rich) overview.push(items[0]);
  else overview.push(...candidates.values());
}
async function main() {
  const sql = getSql();
  if (!sql) throw Error("Local project data is required");
  mkdirSync(dir, { recursive: true });
  for (const row of await sql`select i.slug,t.id,t.chemical_name,t.reporting_year,t.quantity_kg,t.release_medium,t.source_ids
 from toxic_release_records t join industrial_sites i on i.id=t.site_id
 where st_x(i.location) between -180 and 180 and st_y(i.location) between -90 and 90
 order by i.slug,t.reporting_year desc,t.quantity_kg desc nulls last,t.id`) {
    const list = records.get(row.slug) ?? [];
    if (list.length < 5)
      list.push({
        id: "tri-record-" + row.id,
        chemicalName: row.chemical_name,
        reportingYear: row.reporting_year,
        quantityKg: row.quantity_kg === null ? null : Number(row.quantity_kg),
        releaseMedium: row.release_medium,
        sourceId: row.source_ids[0] ?? null,
      });
    records.set(row.slug, list);
  }
  console.log("Release links", records.size);
  for await (const rows of sql`select id,slug,facility_name as title,layer_group as "layerGroup",category,subcategory,summary,notes,source_ids as "sourceIds",source_name as "sourceName",source_url as "sourceUrl",source_updated_at as "sourceUpdatedAt",evidence_type as "evidenceType",confidence_level as "confidenceLevel",metadata,st_y(location) as latitude,st_x(location) as longitude,date_range_label as "dateLabel",active_year as "yearStart",active_year as "yearEnd",coalesce(nullif(metadata->>'locationLabel',''),nullif(metadata->>'city',''),source_name,'United States') as "locationLabel" from industrial_sites where st_x(location) between -180 and 180 and st_y(location) between -90 and 90 order by id`.cursor(
    1500,
  )) {
    for (const row of rows)
      add(
        buildExplorerEntityFromDatabase(
          row as Parameters<typeof buildExplorerEntityFromDatabase>[0],
          "industrial-sites",
        ),
      );
  }
  console.log("Industry", counts, templates.length);
  for (const layer of mainLayers) {
    const entities = await getDatabaseEntitiesForMapQueryForTesting([layer], {
      cameraBand: "local",
      focusCoordinates: null,
      selectedEntityId: null,
    });
    entities.sort((a, b) => a.id.localeCompare(b.id)).forEach(add);
    console.log(layer, entities.length, templates.length);
  }
  if (!feature.length || !other.length || Object.keys(counts).length !== 6)
    throw Error("Incomplete database");
  templateLookup.clear();
  partition(feature, true);
  partition(other, false);
  for (let i = 0; i < 256; i++) {
    save("i" + i, idIndex[i]);
    save("s" + i, search[i]);
  }
  console.log(
    "Overview",
    overview.length,
    "cells",
    cells.length,
    "release links",
    releases,
  );
  save("overview", pack(overview));
  writeFileSync(
    dir + "/manifest.json",
    JSON.stringify({ version: 1, counts, releaseLinks: releases, cells }),
  );
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(closeDbConnection);
