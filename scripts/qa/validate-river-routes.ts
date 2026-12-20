import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { distanceMiles } from "../../src/lib/map/atlas-projection";
import {
  decodeRiverRoutes,
  riverApproach,
  type RiverRoute,
} from "../../src/lib/map/river-routes";

function read(file: string) {
  return JSON.parse(readFileSync("public/data/" + file + ".json", "utf8"));
}

const sample: RiverRoute = {
  points: [
    { lat: 38, lng: -90 },
    { lat: 38.1, lng: -90 },
    { lat: 38.1, lng: -89.9 },
  ],
  name: "Test",
  receiving: "TEST",
  lengthMiles: 0,
  snapMiles: 0,
  matched: true,
};

const along = riverApproach(sample, { lat: 38.11, lng: -89.95 });
assert(Math.abs(along.point.lng + 89.95) < 1e-8);
assert.equal(along.point.lat, 38.1);
assert(Math.abs(along.distanceMiles - 0.691) < 0.001);
assert(Math.abs(along.downstreamMiles - 9.627) < 0.02);
const upstream = riverApproach(sample, { lat: 37.99, lng: -90 });
assert.equal(upstream.downstreamMiles, 0);
assert.deepEqual(upstream.point, sample.points[0]);

const snapshot = read("river-routes");
const routes = decodeRiverRoutes(snapshot);
const sites: Record<
  string,
  { name: string; chemicals: Record<string, number> }[]
> = read("receiving").sites;
const rows: [
  string,
  string,
  string,
  string,
  string,
  string,
  number,
  number,
  number,
][] = read("tri-facilities").rows;
const locations = new Map(
  rows.map((row) => [row[0], { lat: row[7], lng: row[8] }]),
);
assert.equal(routes.size, snapshot.meta.facilities);
let count = 0,
  coveredMass = 0;
for (const [id, lines] of routes) {
  const location = locations.get(id);
  assert(location);
  assert.equal(lines.length, new Set(lines.map((line) => line.receiving)).size);
  for (const route of lines) {
    const report = sites[id].find((r) => r.name === route.receiving);
    assert(report);
    assert(!/UN-?NAMED|TRIBUTARY/.test(route.receiving));
    const pounds = Object.values(report.chemicals).reduce((a, b) => a + b, 0);
    assert(pounds > 0);
    coveredMass += pounds;
    assert(route.snapMiles >= 0 && route.snapMiles <= 3);
    assert(
      Math.abs(route.snapMiles - distanceMiles(location, route.points[0])) <
        0.001,
      id,
    );
    assert(route.lengthMiles > 0 && route.lengthMiles < 100.1, id);
    const end = route.points.at(-1)!;
    const atEnd = riverApproach(route, end);
    assert(atEnd.distanceMiles < 0.0001);
    assert(atEnd.downstreamMiles <= route.lengthMiles + 0.0001);
    count++;
  }
}
assert.equal(count, snapshot.meta.routes);
// The Delaware route runs southwest from Paulsboro past Wilmington and then
// south toward the bay. It cannot trace upstream to central Philadelphia.
const delaware = routes
  .get("08066MBLLCBILLI")
  ?.find((line) => line.receiving === "DELAWARE RIVER");
assert(delaware);
const wilmington = riverApproach(delaware, { lat: 39.741, lng: -75.488 });
assert(wilmington.distanceMiles < 0.3);
assert(wilmington.downstreamMiles > 15 && wilmington.downstreamMiles < 16);
const philadelphia = riverApproach(delaware, { lat: 39.95, lng: -75.14 });
assert(philadelphia.distanceMiles > 8);
assert(philadelphia.downstreamMiles < 1);
console.log(
  "Verified",
  count,
  "directed routes at",
  routes.size,
  "sites covering",
  Math.round(coveredMass),
  "lb.",
);
