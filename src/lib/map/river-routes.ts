import { distanceMiles, rad, type Location } from "./atlas-projection";

/** Ordered USGS flowline points. No straight line from the facility to water. */
export type RiverRoute = {
  points: Location[];
  /** USGS geographic name at the start of the route. */
  name: string;
  /** Exact 2024 EPA receiving-water key used by the chemical inventory. */
  receiving: string;
  snapMiles: number;
  lengthMiles: number;
  matched: true;
};

type Snapshot = {
  meta: { schema: number; year: number; routes: number };
  rows: [string, string, string, number, string][];
};

// Each row encodes one downstream path using signed deltas in 1e-5 degrees.
function decode(encoded: string) {
  let offset = 0;
  function delta() {
    let n = 0,
      shift = 0;
    for (;;) {
      const c = encoded.charCodeAt(offset++) - 63;
      if (!(c >= 0 && c < 64) || shift > 25)
        throw new Error("Invalid river coordinates");
      n |= (c & 31) << shift;
      if (c < 32) return (n >>> 1) ^ -(n & 1);
      shift += 5;
    }
  }
  const points: Location[] = [];
  let lat = 0,
    lng = 0;
  while (offset < encoded.length) {
    lat += delta();
    lng += delta();
    if (Math.abs(lat) > 9e6 || Math.abs(lng) > 18e6)
      throw new Error("Out-of-bounds river coordinates");
    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  if (points.length < 2) throw new Error("Empty river route");
  return points;
}

export function decodeRiverRoutes({ meta, rows }: Snapshot) {
  if (
    meta.schema !== 1 ||
    meta.year !== 2024 ||
    !rows.length ||
    meta.routes !== rows.length
  )
    throw new Error("Unexpected USGS river dataset");
  const routes = new Map<string, RiverRoute[]>();
  for (const [id, receiving, name, snapMiles, data] of rows) {
    const list = routes.get(id) ?? [];
    // Decode only paths actually viewed. The full network can be expensive on phones.
    if (!data || !(snapMiles >= 0 && snapMiles <= 3))
      throw new Error("Invalid river start");
    let points: Location[] | undefined;
    let length: number | undefined;
    list.push({
      receiving,
      name,
      snapMiles,
      matched: true,
      get points() {
        return (points ??= decode(data));
      },
      get lengthMiles() {
        if (length !== undefined) return length;
        const path = this.points;
        let sum = 0;
        for (let i = 1; i < path.length; i++)
          sum += distanceMiles(path[i - 1], path[i]);
        return (length = sum);
      },
    });
    routes.set(id, list);
  }
  return routes;
}

let request: Promise<Map<string, RiverRoute[]>> | undefined;

export function loadRiverRoutes() {
  request ??= fetch("/data/river-routes.json")
    .then(async (response) => {
      if (!response.ok) throw new Error("USGS river data unavailable");
      return decodeRiverRoutes(await response.json());
    })
    .catch((error) => {
      request = undefined;
      throw error;
    });
  return request;
}

/**
 * Closest approach of a line to a pin. Project onto each short segment on
 * its local tangent plane, then measure straight and along-route distances
 * separately. A pin near a line need not draw any water from that river.
 */
export function riverApproach(route: RiverRoute, pin: Location) {
  const path = route.points;
  let point = path[0],
    closest = distanceMiles(point, pin);
  let downstreamMiles = 0,
    along = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i];
    const scale = Math.cos((a.lat + b.lat) * rad * 0.5);
    const dx = (b.lng - a.lng) * scale,
      dy = b.lat - a.lat;
    const norm = dx * dx + dy * dy;
    if (!norm) continue;
    const dot = (pin.lng - a.lng) * scale * dx + (pin.lat - a.lat) * dy;
    const t = Math.min(1, Math.max(0, dot / norm));
    const candidate = { lat: a.lat + dy * t, lng: a.lng + (b.lng - a.lng) * t };
    const gap = distanceMiles(candidate, pin);
    const segment = distanceMiles(a, b);
    if (gap < closest) {
      point = candidate;
      closest = gap;
      downstreamMiles = along + segment * t;
    }
    along += segment;
  }
  return { distanceMiles: closest, downstreamMiles, point };
}
