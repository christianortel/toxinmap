import {
  clamp,
  distanceMiles,
  rad,
  wrap,
  type Location,
} from "./atlas-projection";
import type { Pin } from "./atlas-records";
import type { WindHour } from "./wind-source";
import type { RiverRoute } from "./river-routes";

export type PathMode = "air" | "water";
export type Approach = {
  point: Location;
  distanceMiles: number;
  downstreamMiles: number;
  hours?: number;
};
export type Trace = {
  pin: Pin;
  points: Location[];
  approach?: Approach;
  river?: RiverRoute;
  reportedChemicals?: string[];
  outlets?: { name: string; pounds: number }[];
  near: boolean;
};
export type FlowScene = {
  mode: PathMode;
  tracks: Trace[];
  active?: Trace;
  wind?: WindHour;
  tolerance: number;
  paused: boolean;
};

export const cardinal = (deg: number) =>
  [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ][Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
const earth = 3958.76;
export function direction(a: Location, b: Location) {
  const dl = (b.lng - a.lng) * rad,
    x = a.lat * rad,
    y = b.lat * rad;
  return (
    (360 +
      Math.atan2(
        Math.sin(dl) * Math.cos(y),
        Math.cos(x) * Math.sin(y) - Math.sin(x) * Math.cos(y) * Math.cos(dl),
      ) /
        rad) %
    360
  );
}
// Advance in short great-circle steps, resetting to the supplied true
// bearing on each step so long east/west runs follow a parallel closely.
export function advance(p: Location, bearing: number, miles: number): Location {
  const lat = p.lat * rad,
    d = miles / earth,
    br = bearing * rad;
  const b = Math.asin(
    clamp(
      Math.sin(lat) * Math.cos(d) + Math.cos(lat) * Math.sin(d) * Math.cos(br),
      -1,
      1,
    ),
  );
  return {
    lat: b / rad,
    lng: wrap(
      p.lng +
        Math.atan2(
          Math.sin(br) * Math.sin(d) * Math.cos(lat),
          Math.cos(d) - Math.sin(lat) * Math.sin(b),
        ) /
          rad,
    ),
  };
}

// An illustrative parcel in a spatially uniform wind, beginning at the
// facility. Each forecast vector applies for one hour, including calm hours.
export function windTrace(
  pin: Pin,
  target: Location,
  winds: WindHour[],
  tolerance: number,
): Trace {
  let p: Location = { lat: pin.lat, lng: pin.lng };
  const points = [p];
  let approach: Approach | undefined;
  let miles = 0;
  const initialDistance = distanceMiles(p, target);
  winds.forEach(({ from, mph }, hour) => {
    if (!Number.isFinite(mph) || !Number.isFinite(from) || mph <= 0) return;
    const n = Math.ceil(mph / 5),
      leg = mph / n,
      bearing = (from + 180) % 360;
    for (let i = 0; i < n; i++) {
      const angular = distanceMiles(p, target) / earth;
      const angle = (direction(p, target) - bearing) * rad;
      const along = clamp(
        earth *
          Math.atan2(Math.sin(angular) * Math.cos(angle), Math.cos(angular)),
        0,
        leg,
      );
      const next = advance(p, bearing, leg);
      const closest =
        along === leg ? next : along === 0 ? p : advance(p, bearing, along);
      const gap = distanceMiles(closest, target);
      if (!approach || gap < approach.distanceMiles) {
        approach = {
          point: closest,
          distanceMiles: gap,
          downstreamMiles: miles + along,
          hours: hour + (i + along / leg) / n,
        };
      }
      miles += leg;
      points.push(next);
      p = next;
    }
  });
  // A facility already close to the pin with wind blowing away isn't a pass.
  if (approach && approach.distanceMiles >= initialDistance - 1e-7)
    approach = undefined;
  return {
    pin,
    points,
    approach,
    near: !!approach && approach.distanceMiles <= tolerance,
  };
}

export function sortedTraces(traces: Trace[], focus: Location) {
  return traces.sort(
    (a, b) =>
      (a.approach?.distanceMiles ?? Infinity) -
        (b.approach?.distanceMiles ?? Infinity) ||
      Number(b.points.length > 1) - Number(a.points.length > 1) ||
      distanceMiles(focus, a.pin) - distanceMiles(focus, b.pin),
  );
}
