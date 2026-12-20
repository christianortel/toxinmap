import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const projectRoot = process.cwd();
const sourceRoot = path.join(
  projectRoot,
  "public",
  "cesium",
  "Assets",
  "Textures",
  "NaturalEarthII",
  "2",
);
const outputPath = path.join(
  projectRoot,
  "public",
  "textures",
  "earth-natural-day.jpg",
);
const tileSize = 256;
const tileColumns = 8;
const tileRows = 4;

const tiles = [];
for (let x = 0; x < tileColumns; x += 1) {
  for (let y = 0; y < tileRows; y += 1) {
    tiles.push({
      input: path.join(sourceRoot, String(x), `${y}.jpg`),
      left: x * tileSize,
      // Cesium's geographic tiles count Y from south to north, while raster
      // texture rows are composed from top to bottom.
      top: (tileRows - 1 - y) * tileSize,
    });
  }
}

await mkdir(path.dirname(outputPath), { recursive: true });
await sharp({
  create: {
    width: tileColumns * tileSize,
    height: tileRows * tileSize,
    channels: 3,
    background: "#0b2636",
  },
})
  .composite(tiles)
  .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
  .toFile(outputPath);

console.log(outputPath);
