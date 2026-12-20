import { getCloudflareContext } from "@opennextjs/cloudflare";
import { readFile } from "node:fs/promises";
import { getDistanceMiles } from "./geo";
import { hashIndex, keyPart } from "./snapshot-index";
import type {
  ExplorerEntity,
  ExplorerLayerId,
  ExplorerReleaseRecord,
} from "@/types/explorer";

type Point = [number, number];
type Shard = {
  id: number;
  box: [number, number, number, number];
  rich: boolean;
  size: number;
};
type Manifest = {
  version: number;
  counts: Partial<Record<ExplorerLayerId, number>>;
  releaseLinks: number;
  cells: Shard[];
};
type Row = [
  string,
  string,
  number,
  number,
  string,
  number,
  ExplorerReleaseRecord[]?,
];
type Pack = {
  dict: Omit<
    ExplorerEntity,
    "id" | "slug" | "coordinates" | "title" | "locationLabel"
  >[];
  rows: Row[];
};
type Assets = { fetch: (input: string) => Promise<Response> };

function getAssets() {
  try {
    return (getCloudflareContext({ async: false }).env as { ASSETS?: Assets })
      .ASSETS;
  } catch {
    return undefined;
  }
}

async function loadAsset<T>(file: string): Promise<T> {
  // The only possible keys are internal fixed files and numbered data partitions.
  if (!/^(?:manifest\.json|(?:overview|[isc]\d{1,5})\.bin)$/.test(file))
    throw Error("Invalid atlas file");
  const path = "/data/snapshot/" + file;
  const assets = getAssets();
  const response = assets
    ? await assets.fetch("https://snapshot.invalid" + path)
    : new Response(
        new Uint8Array(
          await readFile(
            /* turbopackIgnore: true */ process.cwd() + "/public" + path,
          ),
        ),
      );
  if (!response.ok || !response.body)
    throw Error("Explorer snapshot unavailable");
  const stream = file.endsWith(".bin")
    ? new Response(response.body.pipeThrough(new DecompressionStream("gzip")))
    : response;
  return (await stream.json()) as T;
}

// Completed, immutable data only. Streams and in-flight promises are scoped
// to the current request so one Worker execution can never own another's I/O.
let manifest: Manifest | undefined;
let overview: Pack | undefined;
const shards = new Map<number, Pack>();
async function getManifest() {
  if (manifest) return manifest;
  const data = await loadAsset<Manifest>("manifest.json");
  if (
    data.version !== 1 ||
    !data.cells.length ||
    Object.keys(data.counts).length !== 6 ||
    Object.values(data.counts).reduce((n, v) => n + v, 0) !==
      data.cells.reduce((n, c) => n + c.size, 0)
  )
    throw Error("Incomplete atlas inventory");
  return (manifest = data);
}
async function getOverview() {
  if (overview) return overview;
  const data = await loadAsset<Pack>("overview.bin");
  if (!data.rows.length || !data.dict.length)
    throw Error("Incomplete national atlas");
  return (overview = data);
}
export async function snapshotStatus() {
  const [info] = await Promise.all([getManifest(), getOverview()]);
  return { counts: info.counts, releaseLinks: info.releaseLinks };
}
function hydrate(pack: Pack, row: Row): ExplorerEntity {
  const [id, title, x, y, locationLabel, ref] = row;
  return {
    ...pack.dict[ref],
    id,
    title,
    slug: id,
    coordinates: [x, y],
    locationLabel,
  };
}
async function cell(id: number) {
  const cached = shards.get(id);
  if (cached) return cached;
  const data = await loadAsset<Pack>("c" + id + ".bin");
  if (shards.size >= 8) shards.delete(shards.keys().next().value!);
  shards.set(id, data);
  return data;
}
export async function snapshotRecord(id: string) {
  if (!id || id.length > 384) return null;
  const index = await loadAsset<Record<string, number>>(
    "i" + hashIndex(id) + ".bin",
  );
  const key = index[id];
  if (!Number.isInteger(key)) return null;
  const pack = await cell(key);
  const row = pack.rows.find((r) => r[0] === id);
  return row ? { entity: hydrate(pack, row), releases: row[6] ?? [] } : null;
}
function gap([lng, lat]: Point, [west, south, east, north]: Shard["box"]) {
  const x = [lng, lng - 360, lng + 360].map((val) =>
    Math.min(east, Math.max(west, val)),
  );
  const y = Math.min(north, Math.max(south, lat));
  return Math.min(...x.map((a) => getDistanceMiles([lng, lat], [a, y])));
}

export async function snapshotArea(
  focus: Point | null,
  radius = 120,
  includeOverview = true,
) {
  const rows = new Map<string, ExplorerEntity>();
  if (includeOverview || !focus) {
    const pack = await getOverview();
    for (const row of pack.rows) rows.set(row[0], hydrate(pack, row));
  }
  let truncated = false;
  if (focus) {
    const info = await getManifest();
    const ordered = info.cells
      .map((c) => ({ c, gap: gap(focus, c.box) }))
      .filter((e) => e.gap <= radius * 1.05 + 0.01)
      .sort((a, b) => a.gap - b.gap);
    const chosen = [true, false].flatMap((rich) => {
      const found = ordered.filter((e) => e.c.rich === rich);
      const limit = includeOverview ? 4 : 8;
      if (found.length > limit) truncated = true;
      return found.slice(0, limit);
    });
    for (let i = 0; i < chosen.length; i += 4) {
      const packs = await Promise.all(
        chosen.slice(i, i + 4).map((e) => cell(e.c.id)),
      );
      for (const part of packs)
        for (const row of part.rows) {
          if (getDistanceMiles(focus, [row[2], row[3]]) <= radius)
            rows.set(row[0], hydrate(part, row));
        }
    }
  }
  return { entities: Array.from(rows.values()), truncated };
}

export async function snapshotSearch(text: string, limit: number) {
  const needle = text.toLowerCase().trim();
  const prefix = keyPart(needle);
  if (prefix.length < 2) return [];
  // Direct lookups preserve official slugs when a matching title is uncommon.
  if (/^(frs|tri|echo|power|hazard|usgs|atsdr|npdes)-/.test(needle)) {
    const hit = await snapshotRecord(needle);
    if (hit) return [hit.entity];
  }
  const lines = await loadAsset<string[]>("s" + hashIndex(prefix) + ".bin");
  const options: { id: number; i: number; score: number }[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    if (!line.includes(needle)) continue;
    const [bucket, offset, priority, title, place, highlights] =
      line.split("\t");
    if (![title, place, highlights].some((v) => v?.includes(needle))) continue;
    const key = bucket + "/" + offset;
    if (seen.has(key)) continue;
    seen.add(key);
    const score =
      (title === needle
        ? 100
        : title.startsWith(needle)
          ? 55
          : place.startsWith(needle)
            ? 40
            : 19) +
      Number(priority) * 4;
    options.push({ id: Number(bucket), i: Number(offset), score });
  }
  options.sort((a, b) => b.score - a.score);
  const best = options.slice(0, Math.min(12, limit));
  const packs = new Map<number, Pack>();
  const keys = Array.from(new Set(best.map((o) => o.id)));
  for (let i = 0; i < keys.length; i += 4)
    await Promise.all(
      keys.slice(i, i + 4).map(async (key) => packs.set(key, await cell(key))),
    );
  const entities = best.map((o) => {
    const pack = packs.get(o.id)!;
    return hydrate(pack, pack.rows[o.i]);
  });
  if (entities.length < limit) {
    const overview = await getOverview();
    for (const row of overview.rows) {
      const info = overview.dict[row[5]];
      if (
        [
          row[1],
          row[4],
          info.category,
          info.subcategory,
          ...info.chemicalHighlights,
          ...info.sourceIds,
        ].some((term) => term.toLowerCase().includes(needle)) &&
        !entities.some((e) => e.id === row[0])
      ) {
        entities.push(hydrate(overview, row));
        if (entities.length === limit) break;
      }
    }
  }
  return entities;
}
