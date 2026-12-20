import type { Hit } from "./atlas-overlay";
import type { Pin } from "./atlas-records";
import { project, rad, type Frame, type Location } from "./atlas-projection";
import { type FlowScene, type Trace } from "./transport";

type XY = { x: number; y: number };
type Stroke = {
  path: Path2D;
  length: number;
  stops: (XY & { s: number })[];
  trace: Trace;
};
const point = (f: Frame, p: Location) => project(f, p.lng, p.lat);
const color = (s: FlowScene) => (s.mode === "air" ? "#ffc06e" : "#5ce5ff");
function strokeOf(f: Frame, trace: Trace): Stroke {
  const path = new Path2D(),
    stops: Stroke["stops"] = [];
  let length = 0;
  for (const p of trace.points) {
    const screen = point(f, p);
    if (!screen) break;
    const { x, y } = screen;
    const last = stops.at(-1);
    if (last) {
      const ds = Math.hypot(x - last.x, y - last.y);
      if (ds < 0.01) continue;
      length += ds;
      path.lineTo(x, y);
    } else path.moveTo(x, y);
    stops.push({ x, y, s: length });
  }
  return { path, length, stops, trace };
}
function dot(
  ctx: CanvasRenderingContext2D,
  p: XY,
  r: number,
  fill: string,
  edge: string,
  w = 1.5,
) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = w;
  ctx.stroke();
}
function gap(ctx: CanvasRenderingContext2D, a: XY, b: XY, dye: string) {
  ctx.save();
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = dye;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}
function chevrons(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  phase: number,
  main: boolean,
) {
  const { length, stops } = stroke;
  if (length < 6) return;
  const spacing = main ? 64 : 88;
  const n = Math.max(1, Math.ceil(length / spacing)),
    step = length / n;
  let j = 1;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const s = (i + phase) * step;
    while (j < stops.length - 1 && stops[j].s < s) j++;
    const a = stops[j - 1],
      b = stops[j];
    const ux = (b.x - a.x) / (b.s - a.s),
      uy = (b.y - a.y) / (b.s - a.s);
    const x = a.x + (s - a.s) * ux,
      y = a.y + (s - a.s) * uy;
    if (x < 0 || x > ctx.canvas.width || y < 0 || y > ctx.canvas.height)
      continue;
    const size = main ? 6 : 4;
    ctx.moveTo(x - (ux + uy * 0.65) * size, y - (uy - ux * 0.65) * size);
    ctx.lineTo(x, y);
    ctx.lineTo(x - (ux - uy * 0.65) * size, y - (uy + ux * 0.65) * size);
  }
  ctx.strokeStyle = main ? "#fffffa" : "#edffffca";
  ctx.lineWidth = main ? 2.4 : 1.5;
  ctx.stroke();
}

// Keep the geographic overlay and satellite texture static between camera
// changes. Only the transparent direction indicators need a frame loop.
export function makeFlowPainter(
  canvas: HTMLCanvasElement,
  f: Frame,
  scene: FlowScene | null,
  focus: Location | null,
) {
  if (!scene || !focus) {
    if (canvas.width) canvas.width = 0;
    return null;
  }
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  if (
    canvas.width !== Math.round(f.width * dpr) ||
    canvas.height !== Math.round(f.height * dpr)
  ) {
    canvas.width = Math.round(f.width * dpr);
    canvas.height = Math.round(f.height * dpr);
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const target = point(f, focus),
    dye = color(scene);
  const strokes = scene.tracks
    .filter((t) => t.points.length > 1)
    .map((t) => strokeOf(f, t))
    .reverse();
  const wind = scene.mode === "air" && scene.wind?.mph ? scene.wind : undefined;
  const air = scene.mode === "air";
  return (time: number) => {
    ctx.clearRect(0, 0, f.width, f.height);
    ctx.fillStyle = "rgba(2,10,21,.24)";
    ctx.fillRect(0, 0, f.width, f.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (!target) return;
    if (
      wind &&
      f.zoom >= 3 &&
      Math.abs(target.x - f.cx) < f.width &&
      Math.abs(target.y - f.cy) < f.height
    ) {
      const a = (wind.from + 180) * rad,
        dx = Math.sin(a),
        dy = -Math.cos(a);
      const shift = (time * (0.014 + Math.min(40, wind.mph) * 0.0015)) % 100000;
      const w = f.width + 90,
        h = f.height + 90;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        const speed = shift * (1 + k * 0.17);
        for (let i = k; i < (w * h) / 3850; i += 3) {
          const x = ((((i * 167.1 + dx * speed) % w) + w) % w) - 45,
            y = ((((i * i * 137.5 + i * 59.9 + dy * speed) % h) + h) % h) - 45;
          ctx.moveTo(x, y);
          ctx.lineTo(x + dx * (7 + 4 * k), y + dy * (7 + 4 * k));
        }
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = ["#ffedcc49", "#fff2de79", "#fff3dcab"][k];
        ctx.stroke();
      }
    }
    const radius = (scene.tolerance * f.scale) / 3958.76;
    if (radius > 3) {
      ctx.setLineDash([3, 4]);
      dot(ctx, target, radius, "#6ffbd916", "#acffe1ca", 1.2);
      ctx.setLineDash([]);
    }
    for (const s of strokes) {
      const main = s.trace === scene.active;
      ctx.globalAlpha = main ? 1 : s.trace.near ? 0.74 : 0.34;
      const p = point(f, s.trace.pin);
      if (!air && p && s.stops.length)
        gap(ctx, p, s.stops[0], main ? "#fff" : "#b1efff");
      for (const [width, shade] of (main
        ? [
            [13, dye + "2d"],
            [7, "#001224b5"],
            [4, dye],
          ]
        : [
            [4, "#081525ac"],
            [1.9, dye],
          ]) as [number, string][]) {
        ctx.lineWidth = width;
        ctx.strokeStyle = shade;
        ctx.stroke(s.path);
      }
      chevrons(ctx, s, (time / 1750 + 0.5) % 1, main);
      if (main && !air && s.stops.length)
        dot(ctx, s.stops[0], 4, dye, "#06182a");
      ctx.globalAlpha = 1;
    }
    if (scene.active?.approach) {
      const a = point(f, scene.active.approach.point);
      if (a && Math.hypot(a.x - target.x, a.y - target.y) > 12) {
        gap(ctx, a, target, "#f7fff9");
        dot(ctx, a, 4, "#132131", "#ffffff");
      }
    }
  };
}

export function flowMarkers(
  ctx: CanvasRenderingContext2D,
  f: Frame,
  scene: FlowScene,
  focus: Location,
  pins: Pin[],
  hovered: Pin | null,
): Hit[] {
  const t = point(f, focus);
  const hits: Hit[] = [];
  const active = scene.active?.pin,
    dye = color(scene);
  const visible = new Set(scene.tracks.map((row) => row.pin.id));
  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (const pin of pins) {
    const p = point(f, pin);
    if (
      !p ||
      p.x < -10 ||
      p.x > f.width + 10 ||
      p.y < -10 ||
      p.y > f.height + 10
    )
      continue;
    hits.push({ ...p, pin });
    const traced = visible.has(pin.id);
    dot(
      ctx,
      p,
      traced ? 5 : 3.7,
      traced ? "#ff8b51" : "#313e4b",
      traced ? "#fff1dc" : "#e3e9eecc",
      1.4,
    );
  }
  const pick = hits.find((h) => h.pin === active);
  const highlight = hits.find((h) => h.pin === hovered);
  const minX = f.compact ? 5 : Math.max(363, Math.min(f.width * 0.293, 452));
  const maxX = f.width - (f.compact ? 8 : 78);
  const compact = f.compact;
  if (pick) {
    dot(ctx, pick, 11, "#ff804326", dye, 1.8);
    dot(ctx, pick, 6, "#ff8349", "#ffecd5", 2);
    const text =
      pick.pin.name.length > (compact ? 15 : 26)
        ? pick.pin.name.slice(0, compact ? 14 : 25) + "…"
        : pick.pin.name;
    ctx.font = "600 " + (compact ? 10 : 11) + "px Geist, sans-serif";
    const width = ctx.measureText(text).width + 22;
    const x = Math.max(minX, Math.min(maxX - width, pick.x - width / 2));
    const y = pick.y + (t && t.y < pick.y ? 24 : -50);
    if (
      pick.x >= minX &&
      pick.x <= maxX &&
      y > 80 &&
      y < f.height - 44 &&
      x + width <= maxX
    ) {
      ctx.beginPath();
      ctx.roundRect(x, y, width, 26, 8);
      ctx.fillStyle = "#09101df0";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = dye + "ae";
      ctx.stroke();
      ctx.fillStyle = "#fffafa";
      ctx.fillText(text, x + 11, y + 13);
      pick.label = { x, y, w: width, h: 26 };
    }
  }
  if (highlight) dot(ctx, highlight, 9, "#ffffff25", "#fff");
  if (t) {
    dot(ctx, t, 10, "#061e22ed", "#a1ffe2", 2);
    dot(ctx, t, 3.6, "#b3ffeb", "#b3ffeb", 0.5);
    const len = compact ? 42 : 64;
    ctx.font = "600 11px Geist, sans-serif";
    const left = t.x - len / 2,
      top = t.y + (pick && pick.y > t.y ? -40 : 17);
    ctx.beginPath();
    ctx.roundRect(left, top, len, 21, 7);
    ctx.fillStyle = "#06352fef";
    ctx.fill();
    ctx.fillStyle = "#afffe5";
    ctx.textAlign = "center";
    ctx.fillText(compact ? "Pin" : "Your pin", t.x, top + 11);
  }
  ctx.restore();
  return hits;
}
