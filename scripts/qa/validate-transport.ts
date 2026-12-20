import assert from "node:assert/strict";
import type { Pin } from "../../src/lib/map/atlas-records";
import type { Location } from "../../src/lib/map/atlas-projection";
import { windTrace } from "../../src/lib/map/transport";

const source: Pin = {
  id: "example",
  name: "Synthetic source",
  lat: 0,
  lng: 0,
  layer: "releases",
  location: "",
  period: "",
  value: "",
  compounds: [],
  url: "",
};
const degreesPerMile = 180 / (Math.PI * 3958.76);
const offset = (east: number, north: number): Location => ({
  lng: east * degreesPerMile,
  lat: north * degreesPerMile,
});
const winds = (...hours: [number, number][]) =>
  hours.map(([from, mph], i) => ({
    time: new Date(Date.UTC(2026, 0, 1, i)).toISOString(),
    from,
    mph,
  }));
function close(actual: number | undefined, expected: number, tolerance = 1e-6) {
  assert(
    actual !== undefined && Math.abs(actual - expected) <= tolerance,
    `Expected ${expected} ± ${tolerance}, got ${actual}`,
  );
}

// The closest point is between steps. Compass bearings name the wind's origin.
for (const [from, target] of [
  [0, offset(0, -3.75)],
  [90, offset(-3.75, 0)],
  [180, offset(0, 3.75)],
  [270, offset(3.75, 0)],
  [360, offset(0, -3.75)],
] as const) {
  const pass = windTrace(source, target, winds([from, 10]), 0.01);
  assert(pass.near);
  close(pass.approach?.distanceMiles, 0);
  close(pass.approach?.downstreamMiles, 3.75);
  close(pass.approach?.hours, 0.375);
  const reversed = windTrace(
    source,
    target,
    winds([(from + 180) % 360, 10]),
    5,
  );
  assert(!reversed.near);
  assert.equal(reversed.approach, undefined);
}

// Being in range at the start is insufficient when moving away or stationary.
for (const series of [winds([90, 8]), winds([270, 0]), winds()]) {
  const away = windTrace(source, offset(0.5, 0), series, 1);
  assert(!away.near);
  assert.equal(away.approach, undefined);
}
const still = windTrace(source, offset(1, 0), winds([270, 0]), 5);
assert.deepEqual(still.points, [offset(0, 0)]);

// Travel east, hold for an hour, then turn north at half the initial speed.
const turn = windTrace(
  source,
  offset(10, 2),
  winds([270, 10], [0, 0], [180, 5]),
  0.01,
);
assert(turn.near);
close(turn.approach?.distanceMiles, 0);
close(turn.approach?.downstreamMiles, 12);
close(turn.approach?.hours, 2.4);

// Crosswind distance sets the cutoff, and a track ends at the last hour.
const east = winds([270, 10]);
const miss = windTrace(source, offset(6, 1.2), east, 1);
assert(!miss.near);
close(miss.approach?.distanceMiles, 1.2);
assert(windTrace(source, offset(6, 1.2), east, 1.3).near);
const beyond = windTrace(source, offset(13, 0), east, 1);
assert(!beyond.near);
close(beyond.approach?.distanceMiles, 3);
close(beyond.approach?.hours, 1);

// At 70°N, 0.3° of longitude spans about seven miles across the date line.
for (const sign of [-1, 1]) {
  const polar = windTrace(
    { ...source, lat: 70, lng: sign * 179.9 },
    { lat: 70, lng: -sign * 179.8 },
    winds([sign === 1 ? 270 : 90, 10]),
    0.1,
  );
  assert(polar.near);
  assert(polar.points.every((p) => p.lng >= -180 && p.lng < 180));
  assert(Math.sign(polar.points[polar.points.length - 1].lng) === -sign);
  close(polar.approach?.downstreamMiles, 7.09, 0.02);
  close(polar.approach?.hours, 0.709, 0.002);
}

console.log(
  "Wind direction, reversal, calm, turns, timed passes, distance limits and high-latitude date line crossings passed",
);
