import assert from "node:assert/strict";
import {
  compareAir,
  compareTri,
  range,
  triCategories,
  type Hydro,
} from "../../src/lib/observations/compare";
import type {
  Reading,
  Station,
  InventorySite,
} from "../../src/lib/observations/types";
import type { Facility } from "../../src/lib/map/tri-facilities";
const time = "2026-12-19T20:00:00Z";
const s: Station = {
  id: "fixture",
  lat: 41,
  lng: -93,
  name: "River",
  url: "",
  wind: { time, from: 359, mph: 8 },
  readings: [],
};
const p: Reading = {
  name: "Test",
  code: "OZONE",
  time,
  kind: "pollutant",
  unit: "ppb",
  value: 12,
};
const item: InventorySite = {
  lat: 41.05,
  lng: -93,
  pollutant: "NOx",
  name: "F",
  year: 2023,
  relation: "precursor",
  id: "f",
  pounds: 12,
  url: "",
};
assert.ok(compareAir(s, p, [item], [])[0].evidence);
assert.equal(
  compareAir(s, p, [{ ...item, lat: 40.95 }], [])[0].evidence,
  undefined,
);
assert.equal(
  compareAir(s, { ...p, time: "2026-12-19T19:00:00Z" }, [item], [])[0].evidence,
  undefined,
);
assert.equal(
  compareAir({ ...s, wind: { time, from: 0, mph: 0.5 } }, p, [item], [])[0]
    .evidence,
  undefined,
);
assert.equal(range([item], s, 2).length, 0);
assert.equal(range([item], s, 5).length, 1);
const nitrate = { ...p, code: "99133" };
const id = "nitrate-compounds-aqueous";
const site = {
  id: "F1",
  lat: 41.05,
  lng: -93,
  name: "X",
  water: 100,
  chemicals: [{ id, name: "nitrate", water: 100 }],
} as Facility;
const hydro: Hydro = {
  routes: new Map([
    [
      "F1",
      [
        {
          receiving: "branch",
          snapMiles: 0.1,
          lengthMiles: 10,
          matched: true,
          name: "River",
          points: [
            { lat: 41.04, lng: -93 },
            { lat: 40.9, lng: -93 },
          ],
        },
      ],
    ],
  ]),
  receiving: {
    meta: {
      schema: 1,
      year: 2024,
      sourceUrl: "",
      sites: 1,
      waterFacilities: 1,
      siteStreams: 1,
    },
    sites: { F1: [{ name: "branch", chemicals: { [id]: 100 } }] },
  },
};
const stream = { ...s, siteType: "Stream" };
assert.ok(compareTri(stream, nitrate, "water", 10, [site], hydro)[0].evidence);
assert.equal(compareTri(stream, nitrate, "water", 2, [site], hydro).length, 0);
for (const siteType of [
  undefined,
  "Well",
  "Groundwater",
  "Spring",
  "Unknown",
]) {
  const [nearby] = compareTri(
    { ...s, siteType },
    nitrate,
    "water",
    10,
    [site],
    hydro,
  );
  assert.equal(nearby.pounds, 100);
  assert.equal(nearby.evidence, undefined);
  assert.equal(nearby.river, undefined);
}
hydro.receiving.sites.F1[0].name = "different receiving stream";
assert.equal(
  compareTri(stream, nitrate, "water", 10, [site], hydro)[0].evidence,
  undefined,
);
for (const code of ["00400", "00010", "00300", "00940", "00665", "51289"])
  assert.deepEqual(triCategories("water", { ...p, code }), []);
console.log(
  "Station radius, same-hour wind, calm, reversed bearings, chemical categories and downstream stream matching passed",
);
