import { project, type Frame, type Location } from "../map/atlas-projection";
import type { Hit } from "../map/atlas-overlay";
import type { Pin } from "../map/atlas-records";

export function paintObservations(
  ctx: CanvasRenderingContext2D,
  f: Frame,
  pins: Pin[],
  focus: Location,
  hover: Pin | null,
) {
  const hits: Hit[] = [];
  ctx.save();
  const center = project(f, focus.lng, focus.lat);
  if (center) {
    ctx.strokeStyle = "white";
    ctx.lineWidth = 1.5;
    ctx.shadowColor = "#001019";
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.arc(center.x, center.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(center.x - 14, center.y);
    ctx.lineTo(center.x + 14, center.y);
    ctx.moveTo(center.x, center.y - 14);
    ctx.lineTo(center.x, center.y + 14);
    ctx.stroke();
  }
  const selected = pins.find((p) => p.live?.source && p.live.active);
  if (selected?.live?.route) {
    ctx.beginPath();
    let started = false;
    for (const p of selected.live.route) {
      const point = project(f, p.lng, p.lat);
      if (!point) {
        started = false;
        continue;
      }
      if (!started) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
      started = true;
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#052437cb";
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#50cfff";
    ctx.stroke();
  }
  for (const pin of pins) {
    const pos = project(f, pin.lng, pin.lat);
    if (!pos || pos.x < 0 || pos.x > f.width || pos.y < 0 || pos.y > f.height)
      continue;
    hits.push({ pin, x: pos.x, y: pos.y });
  }
  const boxes: { x: number; y: number; w: number; h: number }[] = [];
  const active = (pin: Pin) => pin === hover || pin.live?.active;
  for (const hit of [...hits].sort(
    (a, b) => Number(active(b.pin)) - Number(active(a.pin)),
  )) {
    const { pin, x, y } = hit;
    const source = !!pin.live?.source;
    if (!active(pin) && (source || boxes.length >= (f.compact ? 3 : 8)))
      continue;
    let title = source ? pin.name : pin.location + "  " + pin.value;
    ctx.font = "600 12px system-ui";
    const max = f.compact ? 158 : 205;
    if (ctx.measureText(title).width > max) {
      while (title.length && ctx.measureText(title + "…").width > max)
        title = title.slice(0, -1);
      title += "…";
    }
    const w = ctx.measureText(title).width + 20,
      h = 27;
    const left = Math.min(f.width - w - 4, Math.max(3, x - w / 2)),
      top = y < 125 ? y + 17 : y - 46;
    if (
      boxes.some(
        (b) =>
          left < b.x + b.w + 4 &&
          left + w + 4 > b.x &&
          top < b.y + b.h + 3 &&
          top + h + 3 > b.y,
      )
    )
      continue;
    if (
      !active(pin) &&
      hits.some(
        (a) =>
          a.y > top - 9 &&
          a.y < top + h + 9 &&
          a.x > left - 10 &&
          a.x < left + w + 10,
      )
    )
      continue;
    const box = { x: left, y: top, w, h };
    hit.label = box;
    boxes.push(box);
    ctx.fillStyle = "rgba(6,17,28,.93)";
    ctx.strokeStyle = source ? "#ffad78" : "#9ce5ee90";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(left, top, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title, left + 10, top + h / 2);
  }
  for (const { pin, x, y } of [...hits]
    .reverse()
    .sort((a, b) => Number(active(a.pin)) - Number(active(b.pin)))) {
    const source = pin.live?.source;
    const c = source
      ? "#ffab74"
      : pin.live?.medium === "air"
        ? "#69e6c6"
        : "#70ceff";
    const r = active(pin) ? 9 : source ? 5 : 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 6;
    ctx.fillStyle = c;
    ctx.strokeStyle = "#071826";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (source) {
      ctx.rotate(Math.PI / 4);
      ctx.rect(-r, -r, 2 * r, 2 * r);
    } else ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (active(pin) || pin.live?.aligned || !source) {
      ctx.lineWidth = active(pin) ? 2 : 1.2;
      ctx.strokeStyle = active(pin) ? "white" : c;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  return hits;
}
