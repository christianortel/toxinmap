import {
  project,
  rad,
  distanceMiles,
  type Frame,
  type Location,
} from "./atlas-projection";
import { layers, places, type Pin, type Medium } from "./atlas-records";
import { annotate, paintReleases } from "./release-light";
import type { FlowScene } from "./transport";
import { flowMarkers } from "./transport-paint";
import { paintEvidence } from "./health-map";
import { paintObservations } from "../observations/paint";

export type Hit = {
  x: number;
  y: number;
  pin: Pin;
  region?: Path2D;
  label?: { x: number; y: number; w: number; h: number };
};
export type Boundaries = [number, number][][][];
const countries: [string, number, number][] = [
  ["CANADA", -99, 54.7],
  ["MEXICO", -102, 23.7],
  ["UNITED STATES", -97.6, 38.3],
  ["GREENLAND", -41, 72],
  ["BRAZIL", -54, -10],
  ["PERU", -74, -10],
  ["ARGENTINA", -65, -36],
  ["COLOMBIA", -73, 4],
  ["AUSTRALIA", 134, -24],
  ["INDIA", 78, 22],
  ["CHINA", 104, 35],
  ["RUSSIA", 97, 59],
  ["SOUTH AFRICA", 25, -30],
  ["ALGERIA", 2, 27],
  ["EGYPT", 29, 26],
  ["GERMANY", 10.4, 51.2],
  ["FRANCE", 2, 46.7],
  ["SPAIN", -4, 40],
  ["UNITED KINGDOM", -3, 54],
  ["JAPAN", 139, 37],
  ["TURKEY", 35, 39],
  ["IRAN", 55, 32],
  ["MONGOLIA", 103, 47],
];

export function paintStars(canvas: HTMLCanvasElement, w: number, h: number) {
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  let seed = 21473;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < (w * h) / 212; i++) {
    const x = random() * w,
      y = random() * h,
      r = 0.22 + random() ** 10 * 1.04;
    const t = 0.15 + 0.39 * Math.exp(-((x / w + y / h - 1.16) ** 2) / 0.048);
    ctx.fillStyle =
      "rgba(196,214,246," + (0.065 + random() * t + r * 0.11) + ")";
    if (r > 1.09) {
      ctx.shadowBlur = 6;
      ctx.shadowColor = "#99ccff";
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

function boundaries(ctx: CanvasRenderingContext2D, f: Frame, data: Boundaries) {
  if (f.zoom > 13) return;
  data.forEach((lines, index) => {
    ctx.lineWidth = index ? 0.75 : 1;
    ctx.strokeStyle = index ? "rgba(222,237,244,.2)" : "rgba(247,251,255,.28)";
    ctx.beginPath();
    for (const line of lines) {
      let drawing = false;
      for (const [lng, lat] of line) {
        const point = project(f, lng, lat);
        if (!point) {
          drawing = false;
          continue;
        }
        if (drawing) ctx.lineTo(point.x, point.y);
        else ctx.moveTo(point.x, point.y);
        drawing = true;
      }
    }
    ctx.stroke();
  });
}

function marker(
  ctx: CanvasRenderingContext2D,
  hit: Hit,
  focus: boolean,
  hover: boolean,
  mobile: boolean,
) {
  const { x, y, pin } = hit;
  const active = hover || focus;
  const color = layers[pin.layer].color;
  const r = active ? 6 : mobile ? 3.3 : 4;
  const circle = (radius: number, fill: string, stroke?: string) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  };
  ctx.save();
  ctx.lineWidth = 1;
  ctx.shadowColor = "#020710";
  ctx.shadowBlur = 4;
  circle(r + 3.2, color + "40", color + "99");
  ctx.shadowColor = color;
  ctx.shadowBlur = active ? 14 : 7;
  circle(r, color, "#ffffffbc");
  ctx.shadowBlur = 0;
  if (active) {
    circle(2.3, "#fff");
    ctx.lineWidth = 1.5;
    circle(r + 7, "transparent", "#fff");
    circle(r + 11, "transparent", color + "bf");
  }
  ctx.restore();
}

// Follow a circle of constant great-circle distance, including off-center
// perspectives and high latitudes. Do not draw through the far hemisphere.
function searchBoundary(
  ctx: CanvasRenderingContext2D,
  f: Frame,
  center: Location,
  miles: number,
) {
  const a = center.lat * rad,
    d = miles / 3958.76;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const bearing = (i * Math.PI) / 60;
    const b = Math.asin(
      Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(bearing),
    );
    const delta = Math.atan2(
      Math.sin(bearing) * Math.sin(d) * Math.cos(a),
      Math.cos(d) - Math.sin(a) * Math.sin(b),
    );
    const p = project(f, center.lng + delta / rad, b / rad);
    if (!p) {
      ctx.restore();
      return;
    }
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(111,255,211,.06)";
  ctx.fill();
  ctx.strokeStyle = "rgba(165,255,225,.85)";
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function paintOverlay(
  canvas: HTMLCanvasElement,
  f: Frame,
  lines: Boundaries,
  pins: Pin[],
  selected: Pin | null,
  hovered: Pin | null,
  focus: Location | null,
  radius: number,
  medium: Medium,
  scene: FlowScene | null = null,
) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (
    canvas.width !== Math.round(f.width * dpr) ||
    canvas.height !== Math.round(f.height * dpr)
  ) {
    canvas.width = Math.round(f.width * dpr);
    canvas.height = Math.round(f.height * dpr);
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, f.width, f.height);
  boundaries(ctx, f, lines);
  if (pins[0]?.evidence) return paintEvidence(ctx, f, pins, hovered);
  if (focus && !selected) searchBoundary(ctx, f, focus, radius);
  if (scene && focus) return flowMarkers(ctx, f, scene, focus, pins, hovered);
  if (pins[0]?.live && focus)
    return paintObservations(ctx, f, pins, focus, hovered);
  const hits: Hit[] = [];
  const lights: Hit[] = [];
  const boxes: number[][] = [];
  const fits = (x: number, y: number, w: number, h: number) =>
    !boxes.some(
      ([a, b, c, d]) => Math.abs(a - x) < c + w && Math.abs(b - y) < d + h,
    );
  const onScreen = (x: number, y: number) =>
    x >= 0 && x <= f.width && y >= 0 && y <= f.height;
  const countryLabels: { name: string; x: number; y: number }[] = [];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (f.zoom < 3.4) {
    for (const [name, lng, lat] of countries) {
      const point = project(f, lng, lat);
      if (
        !point ||
        !onScreen(point.x, point.y) ||
        Math.hypot(point.x - f.cx, point.y - f.cy) > f.radius * 0.91
      )
        continue;
      if (name === "UNITED STATES" && pins.length > 0) continue;
      const halfWidth = name.length * (f.compact ? 3.6 : 5.35);
      if (!fits(point.x, point.y, halfWidth, 10)) continue;
      boxes.push([point.x, point.y, halfWidth, 10]);
      countryLabels.push({ ...point, name });
    }
  }
  const spacing = Math.min(
    f.compact ? 24 : 33,
    Math.max(f.compact ? 18 : 21, f.radius * 0.085),
  );
  const cells = new Map<number, Hit[]>();
  for (const pin of pins) {
    if (pin.facility && f.zoom > 6 && Math.abs(pin.lat - f.lat) > 220 / f.zoom)
      continue;
    const p = project(f, pin.lng, pin.lat);
    if (!p || !onScreen(p.x, p.y)) continue;
    const { x, y } = p;
    if (pin.area || pin.facility) {
      lights.push({ x, y, pin });
      if (pin === selected || pin === hovered || (pin.facility && f.zoom >= 10))
        boxes.push([x, y, 10, 10]);
      continue;
    }
    if (
      pin !== selected &&
      !pin.study &&
      countryLabels.some(
        (label) =>
          Math.abs(label.y - y) < 17 &&
          Math.abs(label.x - x) < label.name.length * 5 + 9,
      )
    )
      continue;
    const key = Math.floor(x / spacing) * 10000 + Math.floor(y / spacing);
    let collision = false;
    for (let a = -1; a <= 1 && !collision; a++)
      for (let b = -1; b <= 1 && !collision; b++) {
        const near = cells.get(key + a * 10000 + b);
        if (
          near?.some(
            (pt) => (pt.x - x) ** 2 + (pt.y - y) ** 2 < spacing * spacing,
          )
        )
          collision = true;
      }
    if (collision && pin !== selected) continue;
    const hit = { x, y, pin };
    hits.push(hit);
    const bin = cells.get(key);
    if (bin) bin.push(hit);
    else cells.set(key, [hit]);
    boxes.push([x, y, 11, 10]);
  }
  if (lights.length) {
    const dim = hits.length > 0 || !!selected;
    if (focus && !selected) {
      const inRange: Hit[] = [],
        outside: Hit[] = [];
      for (const light of lights)
        (distanceMiles(focus, light.pin) <= radius ? inRange : outside).push(
          light,
        );
      paintReleases(ctx, f, outside, medium, true);
      paintReleases(ctx, f, inRange, medium, false);
    } else paintReleases(ctx, f, lights, medium, dim);
  }
  ctx.save();
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = "rgba(244,248,254,.86)";
  ctx.font = (f.compact ? "500 9px" : "500 12px") + " Geist, sans-serif";
  ctx.letterSpacing = f.compact ? "2px" : "3.5px";
  for (const { name, x, y } of countryLabels) {
    if (
      !hits.some(
        (p) =>
          Math.abs(p.y - y) < 15 && Math.abs(p.x - x) < name.length * 5 + 7,
      )
    )
      ctx.fillText(name, x, y);
  }
  ctx.letterSpacing = "0px";
  ctx.font = (f.compact ? "500 10px" : "500 12px") + " Geist, sans-serif";
  const featured = [
    "Vancouver",
    "Toronto",
    "New York",
    "Seattle",
    "Los Angeles",
    "Denver",
    "Chicago",
    "Dallas",
    "Miami",
    "Havana",
    "Mexico City",
    "San Francisco",
    "Houston",
    "Atlanta",
    "Winnipeg",
    "Montreal",
    "Ottawa",
    "Calgary",
    "Anchorage",
    "Boston",
    "Phoenix",
    "Las Vegas",
  ];
  const cityLimit = f.compact ? (f.zoom < 1.4 ? 4 : 10) : f.zoom < 1.4 ? 8 : 28;
  let drawn = 0;
  for (const place of places) {
    if (drawn >= cityLimit) break;
    if (f.zoom < 1.4 && !featured.includes(place.name)) continue;
    const p = project(f, place.lng, place.lat);
    if (
      !p ||
      !onScreen(p.x, p.y) ||
      Math.hypot(p.x - f.cx, p.y - f.cy) > f.radius * 0.91
    )
      continue;
    const w = ctx.measureText(place.name).width * 0.5 + 4;
    const dy = lights.length ? -11 : 0;
    if (!fits(p.x, p.y + dy, w, 10)) continue;
    if (focus && distanceMiles(place, focus) < radius * 0.08) continue;
    if (
      f.zoom < 1.4 &&
      lights.length &&
      ![
        "Los Angeles",
        "New York",
        "Chicago",
        "Dallas",
        "Seattle",
        "Miami",
        "Vancouver",
        "Mexico City",
      ].includes(place.name)
    )
      continue;
    boxes.push([p.x, p.y + dy, w + 17, 19]);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#020814c4";
    ctx.strokeText(place.name, p.x, p.y + dy);
    ctx.fillText(place.name, p.x, p.y + dy);
    drawn++;
  }
  ctx.restore();
  for (const hit of hits) {
    ctx.globalAlpha =
      focus &&
      !selected &&
      hit.pin !== hovered &&
      distanceMiles(focus, hit.pin) > radius
        ? 0.37
        : 1;
    marker(ctx, hit, hit.pin === selected, hit.pin === hovered, f.compact);
  }
  ctx.globalAlpha = 1;
  if (
    !hits.length &&
    !selected &&
    !focus &&
    lights.length > 30 &&
    !lights[0]?.pin.facility
  )
    annotate(ctx, f, lights, medium);
  if (f.zoom >= 10 && lights[0]?.pin.facility) {
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    let count = 0;
    for (const hit of lights) {
      if (count >= (f.compact ? 2 : 5)) break;
      const { x, y, pin } = hit;
      if (selected && pin.id !== selected.id) continue;
      if (focus && !selected && distanceMiles(focus, pin) > radius) continue;
      const name = pin.name;
      const label = name.length > 24 ? name.slice(0, 23) + "…" : name;
      ctx.font = "550 11px Geist, sans-serif";
      const w = Math.max(94, Math.ceil(ctx.measureText(label).width) + 20);
      const h = 42;
      const dy = y > f.cy ? 1 : -1;
      const labelY = y + dy * 40;
      const labelX = x + (x < f.cx ? -1 : 1) * (w / 2 + 16);
      if (
        labelX - w / 2 <
          (f.compact ? 5 : Math.min(450, Math.max(365, f.width * 0.285))) ||
        labelX + w / 2 > f.width - (f.compact ? 5 : 94) ||
        labelY < (f.compact ? 120 : 120) ||
        labelY > f.height - 70 ||
        !fits(labelX, labelY, w / 2, h / 2)
      )
        continue;
      const left = labelX - w / 2,
        top = labelY - h / 2;
      ctx.strokeStyle = "#fff9";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + dy * 9);
      ctx.lineTo(x, labelY);
      ctx.lineTo(labelX, labelY);
      ctx.stroke();
      ctx.fillStyle = "rgba(7,13,21,.92)";
      ctx.strokeStyle = "#f5dfce55";
      ctx.beginPath();
      ctx.roundRect(left, top, w, h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#eff4fc";
      ctx.fillText(label, left + 10, labelY - 8);
      ctx.fillStyle = "#ffab7c";
      ctx.fillText(pin.value, left + 10, labelY + 8);
      hit.label = { x: left, y: top, w, h };
      boxes.push([labelX, labelY, w / 2 + 6, h / 2 + 5]);
      count++;
    }
    ctx.restore();
  }
  for (const hit of lights) {
    if (hit.pin === hovered || hit.pin === selected)
      marker(ctx, hit, hit.pin === selected, hit.pin === hovered, f.compact);
  }
  const point = focus && !selected ? project(f, focus.lng, focus.lat) : null;
  if (point) {
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.shadowColor = "#01060c";
    ctx.shadowBlur = 3;
    ctx.lineWidth = 1.75;
    ctx.strokeStyle = "white";
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, 2 * Math.PI);
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(7, 0);
      ctx.lineTo(15, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.stroke();
    ctx.restore();
  }
  return hits.concat(lights);
}
