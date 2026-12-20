import assert from "node:assert/strict";
import { fetchAir } from "../../src/lib/observations/air";
import type { Query } from "../../src/lib/observations/types";

const query: Query = {
  lat: 40,
  lng: -80,
  radius: 10,
  now: new Date("2026-01-01T01:45:00Z"),
  signal: new AbortController().signal,
};

async function fixtures() {
  const original = globalThis.fetch;
  const calls: string[] = [];
  const directory = [
    "420030008|O3|0008|Local station|Active|PA3|Agency|R3|40.001|-80.003|0|-5|US|||",
    "420030008|PM2.5|0008|Local station|Active|PA3|Agency|R3|40.001|-80.003|0|-5|US|||",
    "840420030009|CO|0009|Second site|Active|PA3|Agency|R3|40.01|-80|0|-5|US|||",
    "420030010|PM10|0010|Remote|Active|PA3|Agency|R3|39|-81|0|-5|US|||",
    "420030011|O3|0011|Closed|Inactive|PA3|Agency|R3|40|-80|0|-5|US|||",
    "000030303|O3|0303|Elsewhere|Active|123|Agency|CA|40|-80|0|-5|CA|||",
    "420030012|O3|0012|No coordinates|Active|PA3|Agency|R3||-80|0|-5|US|||",
  ].join("\r\n");
  function row(id: string, data: string, at = "01/01/26|00:00") {
    return at + "|" + id + "|Test|-5|" + data + "|Reporting partner";
  }
  const files = new Map<string, string>([
    ["today/monitoring_site_locations.dat", directory],
    [
      "2026/20260101/HourlyData_2026010100.dat",
      [
        row("420030008", "PM2.5|UG/M3|12.345"),
        row("420030008", "OZONE|PPB|0"),
        row("420030008", "SO2|PPB|-0.04"),
        row("420030008", "CO|PPM|"),
        row("420030008", "SO4|PPB|17"),
        row("420030008", "NO|PPB|-999"),
        row("420030008", "NOY|PPB|13", "01/02/26|00:00"),
        row("420030008", "NOX|PPB|17", "01/01/26|03:00"),
        row("420030008", "WD|DEGREES|120"),
        row("420030008", "WS|M/S|3"),
        row("420030008", "RWD|DEGREES|315"),
        row("420030008", "RWS|KNOTS|10"),
        row("840420030009", "CO|PPM|0.9"),
        row("840420030009", "WD|DEGREES|25"),
        row("840420030009", "RWS|KNOTS|12"),
        ...["420030010", "420030011", "000030303", "420030012"].map((id) =>
          row(id, "OZONE|PPB|13"),
        ),
      ].join("\r\n"),
    ],
    [
      "2025/20251231/HourlyData_2025123123.dat",
      [
        row("420030008", "PM2.5|UG/M3|7", "12/31/25|23:00"),
        row("420030008", "NO2|PPB|15", "12/31/25|23:00"),
        row("840420030009", "WS|M/S|10", "12/31/25|23:00"),
      ].join("\r\n"),
    ],
  ]);
  try {
    globalThis.fetch = async (input, options) => {
      const url = String(input);
      assert.ok(url.startsWith("https://files.airnowtech.org/airnow/"));
      assert.equal(options?.redirect, "manual");
      assert.ok(options?.signal);
      calls.push(url);
      const key = url.split("/airnow/")[1];
      const data = files.get(key);
      if (data === undefined) return new Response("missing", { status: 404 });
      return new Response(data);
    };
    const feed = await fetchAir(query);
    assert.equal(calls.length, 4);
    assert.equal(feed.partial, true);
    assert.equal(feed.stations.length, 2);
    assert.match(feed.note ?? "", /preliminary/i);
    const [site, second] = feed.stations;
    assert.equal(site.agency, "Reporting partner");
    assert.equal(site.id, "420030008");
    assert.deepEqual(
      site.readings.map(({ code, value, unit }) => [code, value, unit]),
      [
        ["PM25", 12.345, "µg/m³"],
        ["OZONE", 0, "ppb"],
        ["SO2", -0.04, "ppb"],
        ["NO2", 15, "ppb"],
      ],
    );
    assert.match(site.readings[2].qualifier ?? "", /Negative/);
    assert.match(site.readings[3].period ?? "", /Computed/);
    assert.equal(site.readings[3].time, "2025-12-31T23:00:00.000Z");
    assert.match(site.readings[3].url ?? "", /2025123123.dat$/);
    assert.equal(site.wind?.time, site.readings[0].time);
    assert.equal(site.wind?.from, 315);
    assert.ok(Math.abs((site.wind?.mph ?? 0) - 11.5078) < 0.001);
    assert.equal(
      second.wind,
      undefined,
      "Never combine wind fields across methods or hours",
    );
    assert.equal(second.readings[0].unit, "ppm");
    assert.equal((await fetchAir({ ...query, lat: 38 })).stations.length, 0);
    assert.equal(
      calls.length,
      5,
      "Public files are reused across locations; failures retry",
    );
    const aborted = AbortSignal.abort();
    await assert.rejects(fetchAir({ ...query, signal: aborted }), {
      name: "AbortError",
    });
    files.set(
      "2026/20260101/HourlyData_2026010100.dat",
      "<html>unavailable</html>",
    );
    files.delete("2025/20251231/HourlyData_2025123123.dat");
    await assert.rejects(
      fetchAir({ ...query, now: new Date("2026-01-01T01:52:00Z") }),
      /No usable/,
    );
    files.set("today/monitoring_site_locations.dat", "bad metadata");
    await assert.rejects(
      fetchAir({ ...query, now: new Date("2026-01-01T02:15:00Z") }),
      /directory/,
    );
    console.log(
      "AirNow units, agency, coordinate filtering, rollover, timing, wind pairing, cache, bad files and cancellation passed",
    );
  } finally {
    globalThis.fetch = original;
  }
}

async function live() {
  const feed = await fetchAir({
    ...query,
    lat: 39,
    lng: -96,
    radius: 5600,
    now: new Date(),
    signal: AbortSignal.timeout(16000),
  });
  assert.ok(feed.stations.length > 0);
  const readings = feed.stations.flatMap((s) => s.readings);
  for (const { readings, wind } of feed.stations) {
    assert.equal(new Set(readings.map((r) => r.code)).size, readings.length);
    assert.ok(
      readings.every(
        (r) =>
          Number.isFinite(r.value) &&
          Date.parse(r.time) + 3600000 <= Date.now(),
      ),
    );
    if (wind)
      assert.ok(
        readings.some((r) => r.time === wind.time) &&
          wind.from >= 0 &&
          wind.from < 360 &&
          wind.mph >= 0,
      );
  }
  console.log(
    feed.stations.length,
    "AirNow stations,",
    readings.length,
    "hourly values,",
    feed.stations.filter((s) => s.wind).length,
    "same-hour wind pairs",
  );
}

if (process.argv.includes("--live")) await live();
else await fixtures();
