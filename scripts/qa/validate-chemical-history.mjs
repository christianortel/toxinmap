// node --import tsx scripts/qa/validate-chemical-history.mjs
// Runs entirely from shipping snapshots and the selectors used by the map.
import assert from "node:assert/strict";
import history from "../../src/data/tri-history.json" with { type: "json" };
import current from "../../src/data/chemical-index.json" with { type: "json" };
import {
  annualTotals,
  getAreas,
  years,
} from "../../src/lib/map/tri-history.ts";
import { releaseMeta } from "../../src/lib/map/release-atlas.ts";
import {
  chemicals,
  chemicalMeta,
  getCountyChemicals,
} from "../../src/lib/map/chemical-index.ts";
import {
  areaPin,
  categoryPins,
  ranking,
  records,
  visiblePins,
} from "../../src/lib/map/atlas-records.ts";

const media = ["pounds", "air", "water", "land"];
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
function near(actual, expected, context, tolerance = 1e-7) {
  assert(
    Math.abs(actual - expected) <= tolerance,
    `${context}: ${actual} vs ${expected}`,
  );
}
function checkRows(rows, label) {
  let last = Infinity;
  for (const row of rows) {
    for (const key of media)
      assert(
        Number.isFinite(row[key]) && row[key] >= 0,
        `${label} ${row.id} ${key}`,
      );
    assert(
      row.pounds > 0 && row.pounds <= last,
      `${label}: invalid amount or order at ${row.id}`,
    );
    last = row.pounds;
  }
  assert.equal(
    new Set(rows.map((row) => row.id)).size,
    rows.length,
    label + " duplicate ID",
  );
}
function checkRankings(pins, label) {
  for (const key of media) {
    // Check against the selected chemical when present, never the county total.
    const amounts = pins
      .map((pin) => (pin.chemical ?? pin.area)[key])
      .filter((n) => n > 0)
      .sort((a, b) => b - a);
    const ranked = ranking(key, pins);
    assert.deepEqual(
      ranked.map((pin) => (pin.chemical ?? pin.area)[key]),
      amounts,
      label + " ranking by " + key,
    );
    assert.equal(
      new Set(ranked.map((pin) => pin.id)).size,
      amounts.length,
      label + " repeated ranking ID",
    );
  }
}

assert.deepEqual(
  years,
  Array.from({ length: 10 }, (_, i) => 2015 + i),
);
assert.deepEqual(
  history.snapshots.map((s) => s.year),
  years.slice(0, -1),
);
assert.equal(years.at(-1), releaseMeta.year);
assert.deepEqual(getAreas(2014), []);
assert.deepEqual(getAreas(2025), []);
const nonReleaseIds = new Set(
  records.filter((pin) => !pin.area).map((pin) => pin.id),
);
const labels = new Map();
let countyYears = 0;
for (const year of years) {
  const source =
    year === releaseMeta.year
      ? releaseMeta
      : history.snapshots.find((s) => s.year === year);
  const rows = getAreas(year);
  const totals = annualTotals[year];
  checkRows(rows, String(year));
  assert.match(source.sourceSha256, /^[0-9a-f]{64}$/);
  assert(
    source.filings >= totals.facilities && totals.facilities >= rows.length,
    `${year} reporting counts`,
  );
  assert.equal(
    new Set(rows.map((area) => area.state)).size,
    56,
    `${year} state and territory coverage`,
  );
  assert.equal(
    sum(rows, "facilities"),
    totals.facilities,
    `${year} facility count`,
  );
  for (const key of media)
    near(sum(rows, key), totals[key], year + " " + key, 0.0001);
  const pins = rows.map((area) => areaPin(area, year));
  for (const pin of pins) {
    const { area, id } = pin;
    const label = year + " " + id;
    assert(
      id === area.id &&
        id.startsWith(area.state.toLowerCase() + "-") &&
        !nonReleaseIds.has(id),
      label,
    );
    assert.equal(pin.period, String(year), label);
    assert.equal(pin.name, area.county + ", " + area.state, label);
    if (labels.has(id)) assert.equal(pin.name, labels.get(id), label);
    labels.set(id, pin.name);
    assert(
      pin.lng === area.longitude &&
        Math.abs(pin.lng) <= 180 &&
        pin.lat === area.latitude &&
        Math.abs(pin.lat) <= 90,
      label,
    );
    assert(
      area.leadingSite.triId &&
        area.leadingSite.name &&
        area.leadingSite.pounds > 0 &&
        area.leadingSite.pounds <= area.pounds,
      label,
    );
    assert(Number.isInteger(area.facilities) && area.facilities > 0, label);
    // Allow rounding differences between reported media and on-site totals.
    near(
      area.air + area.water + area.land,
      area.pounds,
      label + " media",
      0.01,
    );
    assert(
      area.chemicals.length > 0 &&
        area.chemicals.length <= 5 &&
        sum(area.chemicals, "pounds") <= area.pounds + 1e-7,
      label,
    );
    area.chemicals.forEach((c, i) => {
      assert(
        c.fullName &&
          c.name &&
          c.pounds > 0 &&
          (!i || area.chemicals[i - 1].pounds >= c.pounds),
        label,
      );
    });
  }
  checkRankings(pins, year);
  const shown = visiblePins(["releases"], "pounds", null, "", pins);
  assert.deepEqual(
    shown.map((pin) => pin.id),
    rows.map((area) => area.id),
    `${year} map order`,
  );
  countyYears += rows.length;
}

// Only the current year has a full inventory. Historical summaries expose
// at most five categories per area and must not inherit these extra entries.
const base = getAreas(chemicalMeta.year);
assert.equal(chemicalMeta.year, releaseMeta.year);
assert.equal(chemicalMeta.sourceSha256, releaseMeta.sourceSha256);
assert.equal(chemicalMeta.filings, releaseMeta.filings);
for (const key of media)
  near(
    chemicalMeta[key],
    annualTotals[chemicalMeta.year][key],
    "Metadata " + key,
    0.0001,
  );
assert.deepEqual(
  current.countyIds,
  base.map((area) => area.id),
);
assert.equal(base.length, chemicalMeta.areas);
assert.deepEqual(getCountyChemicals("unknown"), []);
assert.deepEqual(categoryPins("unknown"), []);
checkRows(chemicals, "2024 national chemicals");
assert.equal(chemicals.length, chemicalMeta.categories);
assert.equal(new Set(chemicals.map((c) => c.triId)).size, chemicalMeta.triIds);
const joins = new Map(chemicals.map((c) => [c.id, new Map()]));
let pairs = 0;
for (const area of base) {
  const items = getCountyChemicals(area.id);
  checkRows(items, area.id);
  for (const key of media)
    near(sum(items, key), area[key], area.id + " " + key, 0.00001);
  for (const item of items) {
    assert(joins.has(item.id), area.id + " unknown category " + item.id);
    joins.get(item.id).set(area.id, item);
  }
  for (const [i, top] of area.chemicals.entries()) {
    near(items[i].pounds, top.pounds, area.id + " rank " + (i + 1));
    near(
      items.find((c) => c.fullName === top.fullName)?.pounds,
      top.pounds,
      area.id + " " + top.fullName,
    );
  }
  pairs += items.length;
}
assert.equal(pairs, chemicalMeta.pairs);
for (const category of chemicals) {
  assert.match(category.id, /^[a-z0-9-]+$/);
  assert(category.fullName && category.name && category.triId, category.id);
  const linked = joins.get(category.id);
  const pins = categoryPins(category.id);
  assert.equal(linked.size, category.counties, category.id);
  assert.equal(pins.length, linked.size, category.id);
  for (const pin of pins) {
    assert.equal(pin.period, String(chemicalMeta.year));
    assert.equal(pin.chemical.id, category.id);
    assert.equal(pin.chemical.fullName, category.fullName);
    assert.deepEqual(
      pin.chemical,
      linked.get(pin.id),
      category.id + " " + pin.id,
    );
  }
  checkRankings(pins, category.id);
  for (const key of media)
    near(
      sum([...linked.values()], key),
      category[key],
      category.id + " " + key,
      0.00001,
    );
}
for (const key of media)
  near(
    sum(chemicals, key),
    annualTotals[chemicalMeta.year][key],
    "National " + key,
    0.0001,
  );
console.log(
  `Verified ${years.length} years, ${countyYears} county-year records, ${labels.size} area IDs, ${chemicals.length} chemical selectors and ${pairs} county/category joins.`,
);
