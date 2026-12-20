import type { Hit } from "./atlas-overlay";
import type { Pin } from "./atlas-records";
import { project, type Frame } from "./atlas-projection";

export function paintEvidence(
  ctx: CanvasRenderingContext2D,
  f: Frame,
  pins: Pin[],
  hover: Pin | null,
) {
  const results: Hit[] = [];
  ctx.save();
  const labels: { x: number; y: number; w: number; h: number }[] = [];
  ctx.font = "600 12px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const order = [...pins].sort(
    (a, b) => Number(b.evidence?.active) - Number(a.evidence?.active),
  );
  for (const pin of order) {
    const { rings } = pin.evidence!;
    const p = project(f, pin.lng, pin.lat);
    if (!rings) {
      if (p) results.push({ ...p, pin });
      continue;
    }
    const region = new Path2D();
    let drawn = false;
    for (const ring of rings) {
      const polygon = new Path2D();
      let i = 0;
      for (const [lng, lat] of ring) {
        const projected = project(f, lng, lat);
        if (!projected) break;
        if (i === 0) polygon.moveTo(projected.x, projected.y);
        else polygon.lineTo(projected.x, projected.y);
        i++;
      }
      if (i === ring.length) {
        polygon.closePath();
        region.addPath(polygon);
        drawn = true;
      }
    }
    if (drawn) results.push({ pin, x: p?.x ?? -10, y: p?.y ?? -10, region });
  }
  for (const { pin, region, x, y } of [...results].reverse()) {
    const { color, active, section } = pin.evidence!;
    const hot = active || hover?.id === pin.id;
    ctx.save();
    if (region) {
      ctx.globalAlpha = hot ? 0.93 : 0.78;
      ctx.fillStyle = color;
      ctx.fill(region);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = hot ? "#fff" : "#132433";
      ctx.lineWidth = hot ? 2.2 : 0.85;
      ctx.stroke(region);
    } else {
      ctx.translate(x, y);
      ctx.shadowColor = "#050715";
      ctx.shadowBlur = 8;
      ctx.fillStyle = color;
      ctx.strokeStyle = "#081526";
      ctx.lineWidth = 2;
      const r = hot ? 9 : 6;
      ctx.beginPath();
      if (section === "cases") {
        ctx.rotate(Math.PI / 4);
        ctx.rect(-r, -r, 2 * r, 2 * r);
      } else ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = hot ? "white" : color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const hit of results) {
    const { x, y, pin, region } = hit;
    const { active, tag } = pin.evidence!;
    const hot = active || hover?.id === pin.id;
    const show = !region || hot || f.zoom >= 1.6;
    if (!show || x < 1 || y < 1 || x >= f.width || y >= f.height) continue;
    const text = hot && region ? tag + "  " + pin.value : tag;
    const w = ctx.measureText(text).width + 14,
      h = 22;
    const b = { x: x - w / 2, y: y - (region ? 11 : 42), w, h };
    if (
      labels.some(
        (l) =>
          b.x < l.x + l.w + 3 &&
          b.x + w + 3 > l.x &&
          b.y < l.y + l.h + 2 &&
          b.y + h + 2 > l.y,
      )
    )
      continue;
    labels.push(b);
    if (!region) hit.label = b;
    ctx.fillStyle = "rgba(3,12,22,.85)";
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, x, b.y + h / 2);
  }
  ctx.restore();
  return results;
}
