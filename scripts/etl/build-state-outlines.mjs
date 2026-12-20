// Public domain 2017 Census cartographic boundaries, distributed by US Atlas.
// node scripts/etl/build-state-outlines.mjs .local/states-10m.json
// https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-10m.json
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
const raw = JSON.parse(readFileSync(process.argv[2], "utf8"));
const codes =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
    " ",
  );
const items = feature(raw, raw.objects.states)
  .features.filter((s) => +s.id <= 56)
  .sort((a, b) => +a.id - +b.id);
if (items.length !== codes.length) throw Error("State inventory changed");
const data = {};
for (const [i, item] of items.entries()) {
  const { geometry: g } = item;
  const shapes = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  // A representative point inside the widest central horizontal slice of the
  // main land area anchors labels. Rates describe the entire reporting state.
  const rings = shapes.map((shape) =>
    shape[0].map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)]),
  );
  const area = (ring) =>
    Math.abs(
      ring.reduce(
        (a, p, j) =>
          a + (j ? ring[j - 1][0] * p[1] - p[0] * ring[j - 1][1] : 0),
        0,
      ),
    );
  rings.sort((a, b) => area(b) - area(a));
  const ring = rings[0],
    ys = ring.map((p) => p[1]);
  const lat = (Math.min(...ys) + Math.max(...ys)) / 2;
  const xs = [];
  for (let j = 1; j < ring.length; j++) {
    const [x, y] = ring[j - 1],
      [x2, y2] = ring[j];
    if (y > lat !== y2 > lat) xs.push(x + ((lat - y) * (x2 - x)) / (y2 - y));
  }
  xs.sort((a, b) => a - b);
  let largest = 0,
    lng;
  for (let j = 0; j < xs.length; j += 2)
    if (xs[j + 1] - xs[j] > largest) {
      largest = xs[j + 1] - xs[j];
      lng = (xs[j + 1] + xs[j]) / 2;
    }
  if (!lng) throw Error("Missing center");
  data[codes[i]] = {
    name: item.properties.name,
    lat: +lat.toFixed(3),
    lng: +lng.toFixed(3),
    rings,
  };
}
writeFileSync("src/data/state-outlines.json", JSON.stringify(data) + "\n");
