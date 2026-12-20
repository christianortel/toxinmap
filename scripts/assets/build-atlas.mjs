// Source URLs and attribution are in docs/ASSET_PROVENANCE.md.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const load = (name) =>
  JSON.parse(readFileSync(`.local/${name}.json`, "utf8")).features;
const round = (value) => Math.round(1000 * value) / 1000;
const lines = (name, states = false) =>
  load(name)
    .filter(
      (f) => !states || ["USA", "CAN", "MEX"].includes(f.properties.ADM0_A3),
    )
    .flatMap((f) =>
      f.geometry.type === "LineString"
        ? [f.geometry.coordinates]
        : f.geometry.coordinates,
    )
    .map((line) => line.map(([x, y]) => [round(x), round(y)]));
writeFileSync(
  "public/textures/atlas-lines.json",
  JSON.stringify([lines("borders"), lines("state-lines", true)]),
);
const cities = load("cities")
  .map((f) => f.properties)
  .filter((p) => p.adm0_a3 === "USA" || p.pop_max > 750000 || p.adm0cap === 1)
  .sort((a, b) => b.pop_max - a.pop_max)
  .map((p) => ({
    name: p.name,
    region: p.adm0_a3 === "USA" ? p.adm1name || "USA" : p.adm0name,
    lng: round(p.longitude),
    lat: round(p.latitude),
  }));
writeFileSync("src/data/atlas-cities.json", JSON.stringify(cities));

// These images use the same equirectangular lon/lat coordinates as the NASA raster.
// A second regional texture retains the original 2 km cells at national zoom.
const raster = () => sharp(".local/bmng-july.jpg", { sequentialRead: true });
await raster()
  .resize(4096, 2048)
  .jpeg({ quality: 91, mozjpeg: true })
  .toFile("public/textures/atlas-world.jpg");
await raster()
  .extract({ left: 2640, top: 1800, width: 4320, height: 2880 })
  .jpeg({ quality: 94, mozjpeg: true })
  .toFile("public/textures/atlas-usa.jpg");
