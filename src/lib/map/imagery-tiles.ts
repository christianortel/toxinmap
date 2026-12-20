const TILE = 256;
const TILE_URL =
  "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile";
const MAX_CACHED = 64; // 16 MiB of decoded RGBA tiles
const PARALLEL = 4;

type Mosaic = {
  canvas: HTMLCanvasElement;
  west: number;
  north: number;
  spanX: number;
  spanY: number;
};

const mercatorX = (lng: number) => (lng + 180) / 360;
const mercatorY = (lat: number) =>
  (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;

function viewport(
  lng: number,
  lat: number,
  pixelsPerRadian: number,
  width: number,
  height: number,
) {
  if (
    pixelsPerRadian <= 4700 ||
    lng < -125.5 ||
    lng > -66 ||
    lat < 24 ||
    lat > 50 ||
    width <= 0 ||
    height <= 0 ||
    !Number.isFinite(lng + lat + pixelsPerRadian + width + height)
  ) {
    return null;
  }

  // Match the globe's local scale. Keep the zoom choice independent of the
  // fractional tile position so a small drag never changes the image scale.
  const world = 2 * Math.PI * pixelsPerRadian * Math.cos((lat * Math.PI) / 180);
  const zoom = Math.min(16, Math.round(Math.log2(world / TILE)));
  for (let z = zoom; z >= 4; z--) {
    const n = 2 ** z;
    const columns = Math.ceil((1.08 * width * n) / world) + 1;
    const rows = Math.ceil((1.08 * height * n) / world) + 1;
    if (columns > 8 || rows > 8 || columns * rows > 40) continue;

    const x = mercatorX(lng) * n;
    const y = mercatorY(lat) * n;
    const left = Math.round(x - columns / 2);
    const top = Math.round(y - rows / 2);
    return {
      z,
      n,
      x,
      y,
      west: Math.max(left, Math.floor(mercatorX(-125.5) * n)),
      north: Math.max(top, Math.floor(mercatorY(50) * n)),
      east: Math.min(left + columns, Math.ceil(mercatorX(-66) * n)),
      south: Math.min(top + rows, Math.ceil(mercatorY(24) * n)),
    };
  }
  return null;
}

type Grid = NonNullable<ReturnType<typeof viewport>>;
const PROBE = 32;

// In addition to ArcGIS blankTile=false, reject solid white, black and
// transparent placeholders. Never read pixels back from the full mosaic.
function hasImagery(probe: CanvasRenderingContext2D, tile: ImageBitmap) {
  probe.globalCompositeOperation = "copy";
  probe.drawImage(tile, 0, 0, PROBE, PROBE);
  const { data } = probe.getImageData(0, 0, PROBE, PROBE);
  for (let i = 0; i < data.length; i += 4) {
    const sum = data[i] + data[i + 1] + data[i + 2];
    if (data[i + 3] > 0 && sum > 6 && sum < 759) return true;
  }
  return false;
}

// Some edge tiles have a valid photograph on one side and a rectangular
// block of white no-data on the other. Let the base globe show through
// only for large, flat runs that connect to a tile edge. Leave small
// bright features such as buildings alone.
async function handleCoverageEdge(
  probe: CanvasRenderingContext2D,
  tile: ImageBitmap,
) {
  const pixels = probe.getImageData(0, 0, PROBE, PROBE).data;
  let blank = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i] + pixels[i + 1] + pixels[i + 2] >= 762) blank++;
  }
  if (blank < 10) return tile;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return tile;
  ctx.drawImage(tile, 0, 0);
  const image = ctx.getImageData(0, 0, TILE, TILE);
  const { data } = image;
  let changed = false;
  for (const right of [false, true]) {
    const spans = new Uint16Array(TILE);
    const offset = (x: number, y: number) =>
      (y * TILE + (right ? TILE - 1 - x : x)) * 4;
    for (let y = 0; y < TILE; y++) {
      let x = 0;
      for (; x < TILE; x++) {
        const i = offset(x, y);
        if (data[i] + data[i + 1] + data[i + 2] < 723) break;
      }
      spans[y] = x;
    }
    let start = 0;
    for (let end = 0; end <= TILE; end++) {
      if (end < TILE && spans[end] >= 10) continue;
      if (end - start >= 36) {
        for (let y = start; y < end; y++) {
          for (let x = 0; x < spans[y]; x++) data[offset(x, y) + 3] = 0;
        }
        changed = true;
      }
      start = end + 1;
    }
  }
  if (!changed) return tile;
  const replacement = await createImageBitmap(image);
  tile.close();
  return replacement;
}

export class ImageryTiles {
  private readonly cache = new Map<string, ImageBitmap | null>();
  private readonly onUpdate: (mosaic: Mosaic | null) => void;
  private key = "";
  private controller?: AbortController;
  private timer?: ReturnType<typeof setTimeout>;
  private visible = false;
  private disposed = false;
  private resumeAt = 0;

  constructor(onUpdate: (mosaic: Mosaic | null) => void) {
    this.onUpdate = onUpdate;
  }

  update(
    lng: number,
    lat: number,
    pixelsPerRadian: number,
    width: number,
    height: number,
  ) {
    if (this.disposed) return;
    const grid = viewport(lng, lat, pixelsPerRadian, width, height);
    const key = grid
      ? [grid.z, grid.west, grid.north, grid.east, grid.south].join("/")
      : "";
    if (key === this.key) return;
    this.key = key;
    clearTimeout(this.timer);
    this.controller?.abort();
    if (!grid) {
      if (this.visible) this.onUpdate(null);
      this.visible = false;
      return;
    }
    this.timer = setTimeout(() => {
      this.controller = new AbortController();
      void this.load(grid, this.controller);
    }, 180);
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.timer);
    this.controller?.abort();
    for (const tile of this.cache.values()) tile?.close();
    this.cache.clear();
  }

  private async getTile(
    path: string,
    signal: AbortSignal,
    probe: CanvasRenderingContext2D,
  ) {
    const hit = this.cache.get(path);
    if (hit !== undefined) {
      this.cache.delete(path);
      this.cache.set(path, hit);
      return hit;
    }
    if (Date.now() < this.resumeAt) return null;
    let tile: ImageBitmap | null = null;
    try {
      const response = await fetch(`${TILE_URL}/${path}?blankTile=false`, {
        signal,
        mode: "cors",
        credentials: "omit",
      });
      if (
        response.ok &&
        response.headers.get("content-type")?.startsWith("image/")
      ) {
        tile = await createImageBitmap(await response.blob());
        if (
          signal.aborted ||
          tile.width !== TILE ||
          tile.height !== TILE ||
          !hasImagery(probe, tile)
        ) {
          tile.close();
          tile = null;
        } else {
          tile = await handleCoverageEdge(probe, tile);
        }
      } else if (response.status !== 404) {
        this.resumeAt = Date.now() + 60_000;
        return null;
      }
    } catch {
      tile?.close();
      if (!signal.aborted) this.resumeAt = Date.now() + 15_000;
      return null;
    }
    if (signal.aborted) {
      tile?.close();
      return null;
    }
    // Remember missing tiles as well, so dragging over the coast is cheap.
    if (this.cache.size >= MAX_CACHED) {
      const oldest = this.cache.keys().next().value!;
      this.cache.get(oldest)?.close();
      this.cache.delete(oldest);
    }
    this.cache.set(path, tile);
    return tile;
  }

  private async load(grid: Grid, controller: AbortController) {
    const { signal } = controller;
    const { z, n, west, north, east, south } = grid;
    const canvas = document.createElement("canvas");
    canvas.width = (east - west) * TILE;
    canvas.height = (south - north) * TILE;
    const ctx = canvas.getContext("2d");
    const sample = document.createElement("canvas");
    sample.width = sample.height = PROBE;
    const probe = sample.getContext("2d", { willReadFrequently: true });
    if (!ctx || !probe) return;
    const mosaic = {
      canvas,
      west: west / n,
      north: north / n,
      spanX: (east - west) / n,
      spanY: (south - north) / n,
    };
    const queue: { x: number; y: number; distance: number }[] = [];
    for (let y = north; y < south; y++) {
      for (let x = west; x < east; x++) {
        const distance = Math.hypot(x + 0.5 - grid.x, y + 0.5 - grid.y);
        queue.push({ x, y, distance });
      }
    }
    queue.sort((a, b) => a.distance - b.distance);

    let cursor = 0;
    let dirty = false;
    let lastUpload = 0;
    const publish = () => {
      dirty = false;
      this.visible = true;
      lastUpload = Date.now();
      this.onUpdate(mosaic);
    };
    const worker = async () => {
      while (!signal.aborted && cursor < queue.length) {
        const { x, y } = queue[cursor++];
        const tile = await this.getTile(`${z}/${y}/${x}`, signal, probe);
        if (!tile || signal.aborted) continue;
        ctx.drawImage(tile, (x - west) * TILE, (y - north) * TILE);
        dirty = true;
        // Coalesce GPU uploads while preserving transparent gaps for the globe.
        if (Date.now() - lastUpload >= 150) publish();
      }
    };
    const timeout = setTimeout(() => controller.abort(), 18_000);
    try {
      await Promise.all(Array.from({ length: PARALLEL }, worker));
      if (!signal.aborted && dirty) publish();
    } finally {
      clearTimeout(timeout);
    }
  }
}
