import { fetchAir } from "@/lib/observations/air";
import { fetchWater } from "@/lib/observations/water";
import type { Report } from "@/lib/observations/types";

const recent = new Map<string, Report>();
const respond = (data: object, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ medium: string }> },
) {
  const { medium } = await params;
  if (medium !== "air" && medium !== "water")
    return respond({ error: "Unknown feed." }, 404);
  if (
    !request.headers
      .get("content-type")
      ?.startsWith("application/x-www-form-urlencoded")
  )
    return respond({ error: "Expected form data." }, 415);
  const invalid = () =>
    respond({ error: "Choose a location and radius." }, 400);
  if (Number(request.headers.get("content-length")) > 100) return invalid();
  const body = await request.text();
  if (body.length > 100) return invalid();
  const q = new URLSearchParams(body);
  const coordinate = (key: string) => {
    const s = q.get(key);
    return s && /^-?\d{1,3}([.]\d)?$/.test(s) ? Number(s) : NaN;
  };
  const lat = coordinate("lat"),
    lng = coordinate("lng"),
    radius = Number(q.get("radius"));
  if (
    !(
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180 &&
      [10, 25, 50, 100].includes(radius)
    )
  )
    return invalid();
  const key = [medium, lat, lng, radius].join("/");
  const now = new Date(),
    cached = recent.get(key);
  if (cached && now.getTime() - Date.parse(cached.checkedAt) < 180000)
    return respond(cached);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    // Rounding each axis to 0.1 degrees displaces the center by <5 mi.
    // The browser alone has the original pin and filters the buffered region.
    const result = await (medium === "air" ? fetchAir : fetchWater)({
      lat,
      lng,
      radius: radius + 5,
      signal: controller.signal,
      now,
    });
    const report: Report = { ...result, medium, checkedAt: now.toISOString() };
    if (recent.size >= 20) recent.delete(recent.keys().next().value!);
    if (
      !report.partial &&
      report.stations.length &&
      report.stations.length < 200
    )
      recent.set(key, report);
    return respond(report);
  } catch {
    return respond(
      { error: "The monitoring feed did not respond. Please retry." },
      503,
    );
  } finally {
    clearTimeout(timer);
  }
}
