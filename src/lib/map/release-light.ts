import type { Frame } from "./atlas-projection";
import type { Hit } from "./atlas-overlay";
import type { Medium } from "./atlas-records";

// Class boundaries stay fixed across years, media and individual chemicals.
// These symbols encode the magnitude of a report, with no implied plume.
export const classes = [
  { threshold: 0, color: "#edb751", label: "<1K", size: 0.8 },
  { threshold: 1000, color: "#ffbf52", label: "1K", size: 1.2 },
  { threshold: 10000, color: "#ff9635", label: "10K", size: 1.65 },
  { threshold: 100000, color: "#ff6828", label: "100K", size: 2.15 },
  { threshold: 1000000, color: "#ff4528", label: "1M", size: 3.3 },
  { threshold: 10000000, color: "#ff271e", label: "10M+", size: 5.8 },
];

const stamps: HTMLCanvasElement[] = [];
function light(index: number) {
  if (stamps[index]) return stamps[index];
  const image = document.createElement("canvas");
  image.width = image.height = 96;
  const c = image.getContext("2d")!;
  const color = classes[index].color;
  const glow = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  glow.addColorStop(0, "#fff4c2");
  glow.addColorStop(0.083, index < 4 ? "#ffda7c" : "#ffbf72");
  glow.addColorStop(0.126, color);
  glow.addColorStop(0.195, color + "c4");
  glow.addColorStop(0.32, color + "64");
  glow.addColorStop(0.55, color + "23");
  glow.addColorStop(1, color + "00");
  c.fillStyle = glow;
  c.fillRect(0, 0, 96, 96);
  stamps[index] = image;
  return image;
}

export function paintReleases(
  ctx: CanvasRenderingContext2D,
  frame: Frame,
  hits: Hit[],
  medium: Medium,
  muted: boolean,
) {
  const scale = frame.compact
    ? Math.min(0.85, Math.max(0.45, frame.radius / 364))
    : Math.min(1.22, Math.max(0.68, frame.radius / 405));
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const { pin, x, y } of hits) {
    const mass = (pin.chemical ?? pin.facility ?? pin.area!)[medium];
    let bucket = 0;
    while (bucket < classes.length - 1 && mass >= classes[bucket + 1].threshold)
      bucket++;
    const r = classes[bucket].size * scale;
    if (pin.facility && frame.zoom >= 10) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = muted ? 0.42 : 1;
      const radius = (frame.compact ? 4 : 4.5) + bucket * 0.9;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = classes[bucket].color;
      ctx.shadowColor = "#0a101d";
      ctx.shadowBlur = 6;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#211614";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.41, 0, 2 * Math.PI);
      ctx.fillStyle = "#fff7ec";
      ctx.fill();
      ctx.restore();
      continue;
    }
    const d = Math.max(
      (frame.compact ? 2 : 3.5) + Math.min(10, frame.zoom),
      r * 5.75,
    );
    ctx.globalAlpha = (muted ? 0.47 : 1) * (0.66 + bucket * 0.066);
    ctx.drawImage(light(bucket), x - d, y - d, d * 2, d * 2);
    if ((pin.chemical && hits.length <= 90) || frame.zoom > 2.5) {
      ctx.globalAlpha = muted ? 0.45 : 0.88;
      ctx.strokeStyle = classes[bucket].color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(5, 1.25 * r), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// A pair of quiet callouts connects the two biggest visible county totals
// to their anchors. Avoid the polar limb and leave space for map controls.
export function annotate(
  ctx: CanvasRenderingContext2D,
  frame: Frame,
  hits: Hit[],
  medium: Medium,
) {
  if (
    frame.zoom > 1.24 ||
    frame.zoom < 0.83 ||
    frame.compact ||
    frame.width < 1000
  )
    return;
  const used: number[] = [];
  const sorted = hits
    .filter((h) => h.pin.area)
    .sort(
      (a, b) =>
        (b.pin.chemical ?? b.pin.area!)[medium] -
        (a.pin.chemical ?? a.pin.area!)[medium],
    );
  for (const h of sorted) {
    if (used.length === 2) break;
    const dx = h.x - frame.cx,
      dy = h.y - frame.cy;
    if (
      Math.hypot(dx, dy) > 0.85 * frame.radius ||
      Math.abs(dx) < frame.radius * 0.18
    )
      continue;
    const side = Math.sign(dx);
    if (used.includes(side)) continue;
    const a = h.pin.area!;
    const mass = (h.pin.chemical ?? a)[medium];
    if (mass < 1000) continue;
    const label = a.county.replace(/ County$/, "") + ", " + a.state;
    ctx.save();
    ctx.font = "500 12px Geist, sans-serif";
    const value =
      mass.toLocaleString("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
      }) + " lb";
    const w = Math.max(115, Math.ceil(ctx.measureText(label).width) + 28),
      height = 53;
    const destY =
      frame.cy +
      Math.sign(dy || 1) *
        Math.min(frame.radius * 0.68, Math.abs(dy) + frame.radius * 0.24);
    const boundary = frame.cx + side * frame.radius * 0.88;
    const destX =
      side > 0
        ? Math.min(boundary, frame.width - 100 - w)
        : Math.max(
            boundary,
            Math.min(470, Math.max(332, frame.width * 0.28)) + w,
          );
    const left = destX - (side === 1 ? 0 : w);
    if (
      (destX - h.x) * side < 55 ||
      Math.abs(destX - frame.cx) < frame.radius * 0.68 ||
      destY < 168
    ) {
      ctx.restore();
      continue;
    }
    used.push(side);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255,201,165,.78)";
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    ctx.lineTo(
      h.x +
        side * Math.min(Math.abs(destX - h.x) * 0.66, Math.abs(destY - h.y)),
      destY,
    );
    ctx.lineTo(destX, destY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x, h.y, 8, 0, 2 * Math.PI);
    ctx.strokeStyle = "#ffd8aa";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x, h.y, 3, 0, 2 * Math.PI);
    ctx.fillStyle = "#fff5de";
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(left, destY - height / 2, w, height, 10);
    ctx.fillStyle = "rgba(8,13,20,.94)";
    ctx.fill();
    ctx.strokeStyle = "#f3dab044";
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f6f7f8";
    ctx.fillText(label, left + 13, destY - 9);
    ctx.font = "600 13px Geist, sans-serif";
    ctx.fillStyle = "#ff9860";
    ctx.fillText(value, left + 13, destY + 9);
    ctx.restore();
    h.label = { x: left, y: destY - height / 2, w, h: height };
  }
}
