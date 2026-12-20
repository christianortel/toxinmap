export type Location = { lng: number; lat: number };
export type Camera = Location & { zoom: number };
export const homeCamera: Camera = { lng: -97.6, lat: 38.2, zoom: 1 };
export const rad = Math.PI / 180;
export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
export const wrap = (lng: number) => (((lng % 360) + 540) % 360) - 180;

export function distanceMiles(a: Location, b: Location) {
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 3958.76 * Math.asin(Math.sqrt(Math.min(h, 1)));
}

export function frameFor(camera: Camera, width: number, height: number) {
  const compact = width < 800;
  const reserve = compact ? 0 : Math.min(402, Math.max(250, width * 0.246));
  const cx = (width + reserve) / 2;
  const cy = compact ? height * (height < 641 ? 0.49 : 0.483) : height * 0.49;
  const half = compact
    ? Math.min(
        width * 0.484,
        height * (height < 641 ? 0.255 : height < 781 ? 0.247 : 0.239),
      )
    : Math.min((width - reserve - 95) / 2, height * 0.419);
  const distance = 1.335 + Math.max(0, 1 - camera.zoom) ** 2 * 10;
  const radius = Math.max(1, half) * camera.zoom;
  const focal = radius * Math.sqrt(distance * distance - 1);
  const sin = Math.sin(camera.lat * rad);
  const cos = Math.cos(camera.lat * rad);
  const scale = focal / (distance - 1);
  return {
    ...camera,
    width,
    height,
    compact,
    cx,
    cy,
    distance,
    radius,
    sin,
    cos,
    focal,
    scale,
  };
}
export type Frame = ReturnType<typeof frameFor>;

// Perspective projection shared by picking, geography and the WebGL ray intersection.
export function project(f: Frame, lng: number, lat: number) {
  const dl = (lng - f.lng) * rad;
  const a = Math.cos(lat * rad);
  const b = Math.sin(lat * rad);
  const c = a * Math.cos(dl);
  const z = f.sin * b + f.cos * c;
  if (z * f.distance < 1) return null;
  const k = f.focal / (f.distance - z);
  return {
    x: f.cx + k * a * Math.sin(dl),
    y: f.cy - k * (f.cos * b - f.sin * c),
  };
}

export function unproject(f: Frame, x: number, y: number): Location | null {
  const dx = (x - f.cx) / f.radius;
  const dy = (f.cy - y) / f.radius;
  const r2 = dx * dx + dy * dy;
  if (r2 > 1) return null;
  const lens = f.focal / f.radius;
  const k = (lens * (f.distance - Math.sqrt(1 - r2))) / (lens * lens + r2);
  const z = f.distance - k * lens;
  return {
    lat: Math.asin(clamp(f.cos * dy * k + f.sin * z, -1, 1)) / rad,
    lng: wrap(f.lng + Math.atan2(dx * k, f.cos * z - f.sin * dy * k) / rad),
  };
}
