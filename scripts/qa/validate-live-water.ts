import assert from "node:assert/strict";
import { fetchWater } from "../../src/lib/observations/water";
import { isSurfaceWater } from "../../src/lib/observations/compare";
import type { Query } from "../../src/lib/observations/types";

const fetchOriginal = globalThis.fetch;
const query: Query = {
  lat: 41.6,
  lng: -93.6,
  radius: 30,
  signal: new AbortController().signal,
  now: new Date("2026-12-20T05:00:00Z"),
};
const id = "USGS-05482000";
function sample(
  properties: Record<string, unknown> = {},
  coordinates = [-93.61, 41.61],
) {
  return {
    type: "Feature",
    id: "sensor",
    geometry: { type: "Point", coordinates },
    properties: {
      parameter_code: "99133",
      monitoring_location_id: id,
      time: "2026-12-20T04:15:00+00:00",
      statistic_id: "00011",
      value: "9.0",
      unit_of_measure: "mg/l",
      approval_status: "Provisional",
      qualifier: null,
      ...properties,
    },
  };
}
function collection(features: unknown[], more = false) {
  return Response.json({
    type: "FeatureCollection",
    features,
    links: more ? [{ rel: "next" }] : [],
  });
}

async function run() {
  const calls: URL[] = [];
  globalThis.fetch = async (input, options) => {
    const url = new URL(String(input));
    calls.push(url);
    assert.equal(url.origin, "https://api.waterdata.usgs.gov");
    assert.equal(options?.redirect, "manual");
    assert.equal(options?.cache, "no-store");
    assert.ok(options?.signal);
    if (url.pathname.endsWith("monitoring-locations/items")) {
      assert.equal(url.searchParams.get("id"), id);
      return collection([
        {
          properties: {
            id,
            monitoring_location_name: "Des Moines River",
            site_type: "Stream",
          },
        },
      ]);
    }
    assert.equal(url.searchParams.get("bbox"), "-94.2,41.1,-93,42.1");
    assert.equal(url.searchParams.get("datetime"), "2026-12-13T05:00:00Z/..");
    return collection(
      [
        sample(),
        sample({ value: "13.1", time: "2026-12-19T14:15:00+00:00" }),
        sample({
          parameter_code: "99137",
          qualifier: ["LESSTHAN"],
          value: "0.05",
        }),
        sample({
          parameter_code: "00010",
          value: "-0.1",
          unit_of_measure: "degC",
        }),
        sample({
          parameter_code: "00095",
          value: "0",
          unit_of_measure: "uS/cm",
        }),
        sample({ parameter_code: "51289", value: "<0.002" }),
        sample({
          parameter_code: "00665",
          value: null,
          qualifier: ["SEASONAL"],
        }),
        sample({ parameter_code: "01049", value: "-999999" }),
        sample({ parameter_code: "99404", value: "80" }),
        sample({ monitoring_location_id: "USGS-12345", value: "NaN" }),
        sample({
          monitoring_location_id: "USGS-12346",
          time: "2026-12-13T04:59:59Z",
        }),
        sample({
          monitoring_location_id: "USGS-12347",
          time: "2026-12-20T05:00:01Z",
        }),
        sample({ monitoring_location_id: "USGS-12348", qualifier: ["EQUIP"] }),
        sample({ monitoring_location_id: "USGS-12349" }, [-90, 41.6]),
        sample({ monitoring_location_id: "USGS-12350", value: null }),
        sample({ monitoring_location_id: "USGS-12351", statistic_id: "00003" }),
      ],
      true,
    );
  };
  const { stations, partial } = await fetchWater(query);
  assert.equal(calls.length, 2);
  assert.equal(stations.length, 1);
  assert.equal(stations[0].name, "Des Moines River");
  assert.equal(stations[0].agency, "USGS · Stream");
  assert.equal(stations[0].siteType, "Stream");
  assert.ok(isSurfaceWater(stations[0]));
  assert.equal(partial, true);
  const readings = Object.fromEntries(
    stations[0].readings.map((r) => [r.code, r]),
  );
  assert.equal(stations[0].readings.length, 5);
  assert.equal(readings["99133"].value, 9);
  assert.equal(readings["99133"].time, "2026-12-20T04:15:00.000Z");
  assert.equal(readings["99133"].unit, "mg/L as N");
  assert.equal(readings["99133"].kind, "pollutant");
  assert.match(readings["99133"].period!, /multiple/);
  assert.match(readings["99133"].qualifier!, /Provisional/);
  assert.equal(readings["99137"].value, null);
  assert.match(readings["99137"].qualifier!, /Below 0.05 mg\/L as N/);
  assert.equal(readings["51289"].value, null);
  assert.match(readings["51289"].qualifier!, /Below 0.002 mg\/L as P/);
  assert.equal(readings["00010"].kind, "indicator");
  assert.equal(readings["00010"].value, -0.1);
  assert.equal(readings["00095"].value, 0);

  globalThis.fetch = async () => collection([]);
  assert.equal((await fetchWater(query)).stations.length, 0);
  globalThis.fetch = async () => Response.json({ features: [] });
  await assert.rejects(fetchWater(query), /Invalid USGS/);
  globalThis.fetch = async () => new Response(null, { status: 429 });
  await assert.rejects(fetchWater(query), /429/);

  // If metadata fails, retain the valid observation and the USGS site ID.
  globalThis.fetch = async (input) =>
    String(input).includes("monitoring-locations/")
      ? new Response(null, { status: 503 })
      : collection([sample()]);
  const withoutMetadata = (await fetchWater(query)).stations[0];
  assert.equal(withoutMetadata.name, id);
  assert.equal(isSurfaceWater(withoutMetadata), false);
  globalThis.fetch = async (input) =>
    String(input).includes("monitoring-locations/")
      ? collection([{ properties: { id, site_type: "Well" } }])
      : collection([sample()]);
  const well = (await fetchWater(query)).stations[0];
  assert.equal(well.siteType, "Well");
  assert.equal(isSurfaceWater(well), false);
  globalThis.fetch = async (input) =>
    String(input).includes("monitoring-locations/")
      ? collection([])
      : collection(
          Array.from({ length: 106 }, (_, i) =>
            sample(
              {
                monitoring_location_id: "USGS-" + (10000000 + i),
              },
              [-93.6, 41.7 - i / 10000],
            ),
          ),
        );
  const full = await fetchWater(query);
  assert.equal(full.stations.length, 100);
  assert.equal(full.partial, true);
  assert.equal(full.stations[0].id, "USGS-10000105");
  console.log(
    "USGS water readings, reporting limits, delays, status flags, radius, caps and outages passed",
  );
}
run()
  .finally(() => {
    globalThis.fetch = fetchOriginal;
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
