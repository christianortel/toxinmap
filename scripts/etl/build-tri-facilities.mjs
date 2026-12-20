/**
 * node scripts/etl/build-tri-facilities.mjs [--check]
 * Run after building the 2024 county atlas and chemical index from the same
 * EPA TRI Basic Data File. No database or external request is needed.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { csvParseRows } from "d3";

const output = "public/data/tri-facilities.json";
const atlas = JSON.parse(readFileSync("src/data/release-atlas.json", "utf8"));
const index = JSON.parse(readFileSync("src/data/chemical-index.json", "utf8"));
const { dictionary, countyIds } = index;
const { year, sourceSha256, sourceUrl, downloadUrl } = atlas.meta;
assert.equal(year, 2024);
assert.equal(index.meta.year, year);
assert.equal(index.meta.sourceSha256, sourceSha256);
const raw = readFileSync(`scripts/etl/raw/epa-tri/tri_basic_${year}_US.csv`);
assert.equal(
  createHash("sha256").update(raw).digest("hex"),
  sourceSha256,
  "The source differs from the county atlas. Rebuild both parent snapshots first.",
);

const countyIndex = new Map(countyIds.map((id, i) => [id, i]));
// EPA uses some chemical codes for two different reporting labels. Use the
// original label to distinguish combined metal and compound-only filings.
const chemicalIndex = new Map(dictionary.map((c, i) => [c.fullName, i]));
assert.equal(chemicalIndex.size, dictionary.length);
const aliases = {
  "ak-fairbanks-north-star-boro": "ak-fairbanks-north-star-borough",
  "ak-aleutians-west-census-are": "ak-aleutians-west-census-area",
  "ak-southeast-fairbanks-censu": "ak-southeast-fairbanks-census-area",
  "nv-carson-city-city": "nv-carson-city",
};
const unitsPerPound = dictionary.map((c) =>
  c.unit === "Grams" ? 453592.37 : 1000,
);
const filings = new Set(),
  facilities = new Map();
let positiveFilings = 0;
csvParseRows(raw.toString("utf8"), (row, i) => {
  row.unshift("");
  if (i === 0) {
    for (const [j, label] of Object.entries({
      1: "YEAR",
      2: "TRIFD",
      3: "FRS ID",
      4: "FACILITY NAME",
      5: "STREET ADDRESS",
      6: "CITY",
      7: "COUNTY",
      8: "ST",
      9: "ZIP",
      12: "LATITUDE",
      13: "LONGITUDE",
      23: "INDUSTRY SECTOR",
      36: "DOC_CTRL_NUM",
      37: "CHEMICAL",
      38: "ELEMENTAL METAL INCLUDED",
      39: "TRI CHEMICAL/COMPOUND ID",
      40: "CAS#",
      48: "PFAS",
      50: "UNIT OF MEASURE",
      51: "5.1 - FUGITIVE AIR",
      52: "5.2 - STACK AIR",
      53: "5.3 - WATER",
      54: "5.4 - UNDERGROUND",
      55: "5.4.1 - UNDERGROUND CL I",
      56: "5.4.2 - UNDERGROUND C II-V",
      57: "5.5.1 - LANDFILLS",
      64: "5.5.4 - OTHER DISPOSAL",
      65: "ON-SITE RELEASE TOTAL",
    }))
      assert.equal(row[j], j + ". " + label);
    return;
  }
  assert.equal(+row[1], year);
  assert(
    row[36] && !filings.has(row[36]),
    "Duplicate or missing EPA document " + i,
  );
  filings.add(row[36]);
  // Preserve original thousandths, including grams, until browser decoding.
  for (let n = 51; n <= 65; n++) {
    assert(/^\d+\.\d{3}$/.test(row[n]), "Invalid quantity at row " + i);
    row[n] = Number(row[n].replace(".", ""));
  }
  const total = row[65],
    fugitive = row[51],
    stack = row[52],
    water = row[53];
  const injection = row[54] + row[55] + row[56];
  const land = injection + row.slice(57, 65).reduce((s, v) => s + v, 0);
  const media = fugitive + stack + water + land;
  assert(Math.abs(total - media) <= 1, "Unbalanced EPA filing " + row[36]);
  if (!total) {
    assert.equal(media, 0);
    return;
  }
  positiveFilings++;
  const id = row[2],
    frs = row[3],
    name = row[4],
    street = row[5],
    city = row[6],
    state = row[8],
    zip = row[9];
  const key = (state + "-" + row[7])
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const county = countyIndex.get(aliases[key] ?? key);
  assert(county !== undefined, "Unknown county " + key);
  const lat = Number(row[12]),
    lng = Number(row[13]);
  const sector = row[23];
  assert(/^[A-Z0-9]{15}$/.test(id) && (!frs || /^\d{12}$/.test(frs)));
  assert(
    name &&
      street &&
      city &&
      sector &&
      /^[A-Z]{2}$/.test(state) &&
      /^\d{5}(\d{4})?$/.test(zip),
  );
  assert(!/[\uFFFD]/.test(name + street + city));
  assert(
    lat && lng && Math.abs(lat) <= 90 && Math.abs(lng) <= 180,
    "Invalid point " + id,
  );
  const location = [id, name, street, city, state, zip, county, lat, lng, frs];
  if (!facilities.has(id))
    facilities.set(id, {
      location,
      industries: new Set(),
      items: new Map(),
      pounds: 0,
    });
  const facility = facilities.get(id);
  assert.deepEqual(
    facility.location,
    location,
    "Conflicting facility metadata for " + id,
  );
  facility.industries.add(sector);
  const j = chemicalIndex.get(row[37]);
  const category = dictionary[j];
  assert(
    category &&
      category.triId === row[39] &&
      category.cas === row[40] &&
      category.combined === (row[38] === "YES") &&
      category.pfas === (row[48] === "YES") &&
      category.unit === row[50],
    "Unknown chemical at row " + i,
  );
  // Distinct filings at a single TRIFID can contribute to the same category.
  const item = facility.items.get(j) ?? [j, 0, 0, 0, 0, 0, 0];
  item[1] += total;
  item[2] += fugitive;
  item[3] += stack;
  item[4] += water;
  item[5] += land;
  item[6] += injection;
  facility.items.set(j, item);
  facility.pounds += total / unitsPerPound[j];
});
assert.equal(filings.size, index.meta.filings);
assert.equal(positiveFilings, index.meta.positiveFilings);
assert.equal(facilities.size, atlas.meta.facilities);

const industries = [];
const grouped = countyIds.map(() => new Map());
let pairs = 0;
const rows = [...facilities.values()]
  .sort(
    (a, b) =>
      b.pounds - a.pounds || a.location[0].localeCompare(b.location[0], "en"),
  )
  .map((facility) => {
    const industry = [...facility.industries].sort().join(" / ");
    if (!industries.includes(industry)) industries.push(industry);
    const county = grouped[facility.location[6]];
    const items = [...facility.items.values()].sort(
      (a, b) =>
        b[1] / unitsPerPound[b[0]] - a[1] / unitsPerPound[a[0]] || a[0] - b[0],
    );
    pairs += items.length;
    for (const [category, total, fugitive, stack, water, land] of items) {
      const sums = county.get(category) ?? [0, 0, 0, 0];
      sums[0] += total;
      sums[1] += fugitive + stack;
      sums[2] += water;
      sums[3] += land;
      county.set(category, sums);
    }
    return [
      ...facility.location,
      industries.indexOf(industry),
      ...items.flat(),
    ];
  });

// Exact parity with the independently built chemical snapshot before any
// conversion to pounds. A nonzero difference means a filing was lost or counted twice.
const national = dictionary.map(() => [0, 0, 0, 0, 0]);
for (const [i, county] of grouped.entries()) {
  const values = index.rows[i];
  assert.equal(values.length, county.size * 5);
  for (let k = 0; k < values.length; k += 5) {
    const j = values[k];
    const sums = county.get(j);
    assert.deepEqual(
      sums,
      values.slice(k + 1, k + 5),
      countyIds[i] + " " + dictionary[j].id,
    );
    sums.forEach((v, n) => {
      national[j][n] += v;
    });
    national[j][4]++;
  }
}
assert.deepEqual(national, index.national);
const meta = {
  schema: 1,
  year,
  sourceUrl,
  downloadUrl,
  sourceSha256,
  facilities: rows.length,
  categories: dictionary.length,
  positiveFilings,
  pairs,
  method:
    "Positive reported 2024 on-site releases and disposal aggregated by EPA TRIFID and chemical label. Values stored in thousandths of EPA filing units. Injection is included in land. Off-site transfers excluded.",
};
const json =
  JSON.stringify({ meta, dictionary, countyIds, industries, rows }) + "\n";
if (process.argv.includes("--check")) {
  assert.equal(
    readFileSync(output, "utf8").trim() === json.trim(),
    true,
    "Rebuild TRI facilities",
  );
  // Exercise the real browser loader offline, including concurrent calls and retry.
  const { loadFacilities } =
    await import("../../src/lib/map/tri-facilities.ts");
  const originalFetch = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = async (url) => {
    assert.equal(url, "/data/tri-facilities.json");
    requests++;
    return requests === 1
      ? new Response(null, { status: 503 })
      : new Response(json);
  };
  let sites;
  try {
    await assert.rejects(loadFacilities(), /503/);
    const [first, second] = await Promise.all([
      loadFacilities(),
      loadFacilities(),
    ]);
    assert.equal(first, second);
    assert.equal(first, await loadFacilities());
    assert.equal(requests, 2);
    sites = first;
  } finally {
    globalThis.fetch = originalFetch;
  }
  const byCounty = new Map(),
    frsIds = new Map(),
    points = new Map();
  const near = (a, b) =>
    assert(Math.abs(a - b) < 0.0001, `${a} differs from ${b}`);
  const ranked = (a, b) => assert(!a || a.pounds + 0.000001 >= b.pounds);
  const keys = ["pounds", "air", "water", "land"];
  assert.equal(new Set(sites.map((s) => s.id)).size, meta.facilities);
  for (const [i, site] of sites.entries()) {
    ranked(sites[i - 1], site);
    const original = facilities.get(site.id);
    assert.deepEqual(
      [
        site.id,
        site.name,
        site.street,
        site.city,
        site.state,
        site.zip,
        countyIndex.get(site.countyId),
        site.lat,
        site.lng,
        site.frs,
      ],
      original.location,
    );
    assert.equal(site.industry, [...original.industries].sort().join(" / "));
    assert.equal(
      new Set(site.chemicals.map((c) => c.id)).size,
      original.items.size,
    );
    for (const [k, c] of site.chemicals.entries()) {
      ranked(site.chemicals[k - 1], c);
      const j = chemicalIndex.get(c.fullName);
      assert.equal(c.id, dictionary[j].id);
      const expected = original.items.get(j);
      ["pounds", "fugitive", "stack", "water", "land", "injection"].forEach(
        (field, n) => near(c[field], expected[n + 1] / unitsPerPound[j]),
      );
      near(c.air, c.stack + c.fugitive);
      assert(c.pounds > 0 && c.injection <= c.land);
    }
    if (site.frs) frsIds.set(site.frs, (frsIds.get(site.frs) ?? 0) + 1);
    const point = site.lat + "," + site.lng;
    points.set(point, (points.get(point) ?? 0) + 1);
    if (!byCounty.has(site.countyId)) byCounty.set(site.countyId, []);
    byCounty.get(site.countyId).push(site);
  }
  for (const area of atlas.areas) {
    const group = byCounty.get(area.id);
    assert.equal(group.length, area.facilities);
    const leader = group.find((s) => s.id === area.leadingSite.triId);
    assert.equal(leader.name, area.leadingSite.name);
    assert.equal(leader.lat, area.latitude);
    assert.equal(leader.lng, area.longitude);
    near(leader.pounds, area.leadingSite.pounds);
    near(group[0].pounds, leader.pounds);
    for (const field of keys)
      near(
        group.reduce((s, f) => s + f[field], 0),
        area[field],
      );
  }
  for (const field of keys)
    near(
      sites.reduce((s, f) => s + f[field], 0),
      index.meta[field],
    );
  console.log({
    locations: points.size,
    sharedLocations: [...points.values()].filter((n) => n > 1).length,
    missingFRS: sites.filter((s) => !s.frs).length,
    sharedFRS: [...frsIds.values()].filter((n) => n > 1).length,
    multipleIndustries: [...facilities.values()].filter(
      (s) => s.industries.size > 1,
    ).length,
    zipPlus4: sites.filter((s) => s.zip.length === 9).length,
  });
} else {
  mkdirSync("public/data", { recursive: true });
  writeFileSync(output, json);
}
console.log({
  ...meta,
  bytes: Buffer.byteLength(json),
  gzipBytes: gzipSync(json).length,
});
