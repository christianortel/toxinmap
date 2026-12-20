import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { GET as health } from "@/app/api/health/route";
import { GET as search } from "@/app/api/search/route";
import { GET as nearby } from "@/app/api/nearby/route";
import { POST as nearbyPost } from "@/app/api/nearby/route";
import { POST as geocodePost } from "@/app/api/geocode/route";
import { POST as searchPost } from "@/app/api/search/route";
import {
  getEntityDetail,
  getLayerSummaries,
  getNearbyEntities,
  getVisibleMapEntities,
} from "@/lib/data/repository";
import { hashIndex } from "@/lib/data/snapshot-index";

function checkFiles() {
  const dir = "public/data/snapshot/";
  const data = JSON.parse(readFileSync(dir + "manifest.json", "utf8"));
  const unpack = (name: string) =>
    JSON.parse(gunzipSync(readFileSync(dir + name + ".bin")).toString());
  const buckets = Array.from({ length: 256 }, (_, i) => unpack("i" + i));
  const counts: Record<string, number> = {};
  const examples: Record<string, string> = {};
  let releaseLinks = 0;
  for (const cell of data.cells) {
    const { rows, dict } = unpack("c" + cell.id);
    assert.equal(rows.length, cell.size);
    for (const [id, , lng, lat, , ref, links] of rows) {
      const [x0, y0, x1, y1] = cell.box;
      assert.ok(x0 <= lng && lng <= x1 && y0 <= lat && lat <= y1);
      const index = buckets[hashIndex(id)];
      assert.equal(index[id], cell.id);
      delete index[id];
      const entity = dict[ref];
      assert.ok(entity.sourceIds.length > 0);
      const key = entity.layerId;
      counts[key] = (counts[key] ?? 0) + 1;
      if (key !== "industrial-sites" || links?.length) examples[key] ??= id;
      releaseLinks += links?.length ?? 0;
    }
  }
  assert.deepEqual(data.counts, counts);
  assert.equal(releaseLinks, data.releaseLinks);
  for (let i = 0; i < 256; i++) {
    assert.equal(Object.keys(buckets[i]).length, 0);
    for (const entry of unpack("s" + i)) {
      const [cell, idx] = entry.split("\t", 2).map(Number);
      assert.ok(idx >= 0 && idx < data.cells[cell].size);
    }
  }
  assert.equal(Object.keys(examples).length, 6);
  console.log("Verified atlas", counts, releaseLinks, "release links");
  return examples;
}

async function main() {
  delete process.env.DATABASE_URL;
  const examples = checkFiles();
  const response = await health();
  assert.ok(response.ok);
  const status = await response.json();
  assert.equal(status.repository.dataMode, "snapshot");
  assert.equal(status.repository.databaseConfigured, false);
  assert.equal(status.ok, true);
  assert.equal(status.totalEntities, status.repository.etlFileEntityCount);
  const summaries = await getLayerSummaries();
  assert.ok(summaries.length >= 6);
  for (const [key, id] of Object.entries(examples)) {
    const detail = await getEntityDetail(id);
    assert.ok(detail);
    assert.equal(detail.backend, "etl-file");
    assert.equal(detail.layerId, key);
    assert.ok(detail.sources.length > 0, "Sources " + key);
    if (key === "industrial-sites") assert.ok(detail.releaseRecords?.length);
  }
  assert.equal(await getEntityDetail("invalid-snapshot-record"), null);
  const invalid = await nearby(
    new Request("https://example.org/api/nearby?lat=91&lng=-75"),
  );
  assert.equal(invalid.status, 400);
  const post = (body: string) =>
    new Request("https://example.org/api", {
      method: "POST",
      body: new URLSearchParams(body),
    });
  const nearbyResponse = await nearbyPost(
    post("lat=39.835&lng=-75.25&radius=10"),
  );
  assert.equal(nearbyResponse.status, 200);
  assert.equal(
    nearbyResponse.headers.get("cache-control"),
    "private, no-store",
  );
  assert.ok((await nearbyResponse.json()).total > 0);
  const searchResponse = await searchPost(post("q=SOUTH+CARY+WRF"));
  assert.ok((await searchResponse.json()).length > 0);
  assert.equal(
    searchResponse.headers.get("cache-control"),
    "private, no-store",
  );
  assert.equal((await geocodePost(post("q="))).status, 400);
  assert.equal((await searchPost(post("q=" + "x".repeat(4097)))).status, 413);
  const linkedSite = await getEntityDetail(examples["industrial-sites"]);
  assert.ok(linkedSite);
  const [siteLng, siteLat] = linkedSite.coordinates;
  const atSite = await getNearbyEntities({
    lat: siteLat,
    lng: siteLng,
    radiusMiles: 0.1,
    layers: ["industrial-sites"],
    year: new Date().getFullYear(),
  });
  assert.ok(atSite.total > 0, "Current view includes prior reporting years");
  for (const cameraBand of ["national", "regional", "local"] as const) {
    const start = performance.now();
    const visible = await getVisibleMapEntities({
      cameraBand,
      centerLat: 39.835,
      centerLng: -75.25,
    });
    console.log(
      cameraBand,
      visible.length,
      "markers",
      Math.round(performance.now() - start),
      "ms",
    );
    assert.ok(visible.length);
    const derived = visible.find(
      (e) => !e.isAggregate && e.layerId === "air-toxics-regions",
    );
    if (derived) assert.ok(await getEntityDetail(derived.id));
  }
  for (const [lat, lng] of [
    [39.835, -75.25],
    [40.441, -79.995],
    [34.05, -118.24],
  ]) {
    const near = await getNearbyEntities({ lat, lng, radiusMiles: 10 });
    console.log("Nearby", lat, lng, near.total);
    assert.ok(near.total > 0);
  }
  for (const term of ["PFAS", "Pittsburgh", "Benzene"]) {
    const res = await search(
      new Request("https://example.org/api/search?q=" + term),
    );
    assert.ok(res.ok);
    const hits = await res.json();
    console.log(term, hits.length, "results");
    assert.ok(hits.length > 0);
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
