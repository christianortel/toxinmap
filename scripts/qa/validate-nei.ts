// node scripts/local/run-ts.mjs scripts/qa/validate-nei.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { distanceMiles } from "../../src/lib/map/atlas-projection";
import {
  loadInventory,
  inventoryMatches,
  supportsInventory,
} from "../../src/lib/observations/nei";

async function main() {
  const original = globalThis.fetch;
  const archive = readFileSync("public/data/nei/2023.json", "utf8");
  const calls: string[] = [];
  try {
    globalThis.fetch = async (url) => {
      calls.push(String(url));
      return new Response(archive);
    };
    const stopped = new AbortController();
    stopped.abort();
    await assert.rejects(loadInventory(stopped.signal), { name: "AbortError" });
    const inv = await loadInventory(new AbortController().signal);
    assert.equal(await loadInventory(new AbortController().signal), inv);
    assert.deepEqual(calls, ["/data/nei/2023.json"]);
    assert.equal(inv.rows.length, 93311);
    assert.equal(new Set(inv.rows.map((row) => row[0])).size, 93311);
    assert.ok(Object.keys(inv.flags).length > 0);
    let previous = -90,
      total = 0;
    for (const [id, name, lat, lng, ...values] of inv.rows) {
      assert.ok(
        id > 0 && name && lat >= previous && lat <= 90 && Math.abs(lng) <= 180,
      );
      previous = lat;
      assert.ok(
        values.length <= inv.codes.length &&
          values.some((p) => p > 0) &&
          values.every((p) => Number.isFinite(p) && p >= 0),
      );
      total += values.filter((p) => p > 0).length;
    }
    assert.equal(total, 716925);
    const lookup = (id: number, code: string) => {
      const row = inv.rows.find((r) => r[0] === id)!;
      return inventoryMatches(
        inv,
        code,
        { lat: row[2], lng: row[3] },
        0,
      ).filter((r) => r.id.startsWith("nei-" + id + "-"));
    };
    // EIS facility 111 lists 0.67 tons primary PM2.5 and 0.07 tons NOx.
    assert.equal(lookup(111, "PM25")[0].pounds, 1340);
    assert.equal(lookup(111, "NO2T")[0].pounds, 140);
    assert.equal(lookup(111, "NO2T")[0].relation, "related");
    assert.equal(lookup(111, "NOX")[0].relation, "same");
    assert.equal(lookup(111, "NO3").length, 0);
    // Hydrogen sulfide comes in pounds and must not be multiplied by 2,000.
    assert.equal(lookup(18918911, "H2S")[0].pounds, 750);
    const ozone = lookup(8942611, "OZONE");
    assert.equal(ozone.length, 2);
    assert.notEqual(ozone[0].id, ozone[1].id);
    assert.ok(ozone.every((row) => row.relation === "precursor"));
    assert.equal(supportsInventory("UV-AETH"), false);
    assert.equal(supportsInventory("BC"), false);
    assert.equal(supportsInventory("SO2T"), true);
    assert.equal(supportsInventory("COT"), true);
    const flagged = Object.keys(inv.flags).find((k) => k.endsWith("-NOX"))!;
    assert.match(
      lookup(+flagged.split("-")[0], "NO2")[0].pollutant,
      /outlier flag/,
    );
    const point = { lat: 40.44, lng: -80 };
    const matches = inventoryMatches(inv, "PM25", point, 10);
    const reference = inv.rows.filter(
      ([, , lat, lng, mass]) =>
        mass > 0 && distanceMiles(point, { lat, lng }) <= 10,
    );
    assert.ok(matches.length > 0);
    assert.deepEqual(
      matches.map((m) => m.id),
      reference.map(([id]) => "nei-" + id + "-PM25-PRI"),
    );
    assert.equal(inventoryMatches(inv, "unknown", point, 30).length, 0);
    console.log(
      "NEI national coverage, mass conversions, relations, flags, radius lookup, cancellation and cache passed.",
    );
  } finally {
    globalThis.fetch = original;
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
