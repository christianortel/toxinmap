/**
 * From the project root, run node scripts/etl/build-chemical-index.mjs [--check]
 * after the 2024 TRI ingestion and build-release-atlas.mjs. The bundled release
 * atlas pins the exact EPA file, date, geography and reporting conventions.
 * --check rebuilds in memory and also exercises the browser selectors on Node 22.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { csvParseRows } from "d3";

const output = "src/data/chemical-index.json";
const atlas = JSON.parse(readFileSync("src/data/release-atlas.json", "utf8"));
const { year, sourceUrl, downloadUrl, sourceSha256 } = atlas.meta;
assert.equal(year, 2024);
const raw = readFileSync(`scripts/etl/raw/epa-tri/tri_basic_${year}_US.csv`);
assert.equal(
  createHash("sha256").update(raw).digest("hex"),
  sourceSha256,
  "The raw TRI source differs from the county snapshot. Rebuild the county atlas first.",
);

// Names and abbreviations are matched on CAS number, never on partial strings.
// EPA PFAS Analyte List, Appendix B, and EPA CCL 5 technical support sheet, p.191.
const references = {
  fields:
    "https://www.epa.gov/system/files/documents/2025-09/basic_data_files_documentation_august_2024.pdf",
  pfas: "https://www.epa.gov/system/files/documents/2024-05/pfas-analyte-list.pdf",
  bpa: "https://www.epa.gov/system/files/documents/2022-10/Technical%20Support%20Document%20for%20the%20Final%20CCL%205%20-%20Contaminant%20Information%20Sheets.pdf#page=191",
};
const abbreviations = {
  "80-05-7": "Bisphenol A (BPA)",
  "13252-13-6": "HFPO-DA",
  "375-22-4": "PFBA",
  "307-24-4": "PFHxA",
  "335-67-1": "PFOA",
  "375-95-1": "PFNA",
  "335-76-2": "PFDA",
  "307-55-1": "PFDoA",
  "376-06-7": "PFTeDA",
  "375-73-5": "PFBS",
  "355-46-4": "PFHxS",
  "1763-23-1": "PFOS",
};
function displayName(fullName, cas, pfas) {
  if (abbreviations[cas]) return abbreviations[cas];
  const short = fullName
    .replace(/ \(acid aerosols including .*\)$/, " aerosols")
    .replace(/ \(water dissociable; .*\)$/, " (aqueous)")
    .replace(/\s*\((except for |only persons who |except when ).*\)$/, "")
    .replace(
      /\s+and\s+(\w+) compounds$/i,
      (_, metal) => ` and ${metal.toLowerCase()} compounds`,
    )
    .replace(/\s+/g, " ");
  // Long polymer names remain searchable and available to record drawers.
  if (short.length > 78 && pfas) return `PFAS · CAS ${cas}`;
  return short;
}

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
// Keep the same county-equivalent keys as build-release-atlas.mjs.
const aliases = {
  "ak-fairbanks-north-star-boro": "ak-fairbanks-north-star-borough",
  "ak-aleutians-west-census-are": "ak-aleutians-west-census-area",
  "ak-southeast-fairbanks-censu": "ak-southeast-fairbanks-census-area",
  "nv-carson-city-city": "nv-carson-city",
};
const byCounty = new Map(atlas.areas.map((area) => [area.id, new Map()]));
const documents = new Set();
const dictionary = [];
const indices = new Map();
const keys = ["pounds", "air", "water", "land"];
let positiveFilings = 0;
const perPound = (unit) => (unit === "Grams" ? 453592.37 : 1000);

csvParseRows(raw.toString("utf8"), (row, i) => {
  // EPA's Basic Data File columns are numbered starting at 1.
  row.unshift("");
  if (!i) {
    for (const [column, name] of Object.entries({
      1: "YEAR",
      7: "COUNTY",
      8: "ST",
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
      64: "5.5.4 - OTHER DISPOSAL",
      65: "ON-SITE RELEASE TOTAL",
    }))
      assert.equal(row[column], `${column}. ${name}`);
    return;
  }
  assert.equal(Number(row[1]), year);
  assert(
    row[36] && !documents.has(row[36]),
    `Duplicate or missing filing at row ${i}`,
  );
  documents.add(row[36]);
  // Sum in exact thousandths of the original reporting unit. EPA rounds field
  // 65 separately, so keep the reported total alongside the three components.
  for (let j = 51; j <= 65; j++) {
    assert(
      /^\d+\.\d{3}$/.test(row[j]),
      `Invalid quantity at row ${i} column ${j}`,
    );
    row[j] = Number(row[j].replace(".", ""));
  }
  const air = row[51] + row[52];
  const water = row[53];
  const land = row.slice(54, 65).reduce((sum, value) => sum + value, 0);
  assert(
    Math.abs(air + water + land - row[65]) <= 1,
    `Unbalanced TRI filing ${row[36]}`,
  );
  if (!row[65]) {
    assert.equal(air + water + land, 0);
    return;
  }
  positiveFilings++;
  const fullName = row[37],
    triId = row[39],
    cas = row[40],
    pfas = row[48] === "YES",
    unit = row[50];
  assert(fullName && triId && cas && ["YES", "NO"].includes(row[48]));
  assert(unit === "Pounds" || unit === "Grams");
  const countyKey = slugify(row[8] + "-" + row[7]);
  const county = byCounty.get(aliases[countyKey] ?? countyKey);
  assert(county, `Unknown release county ${countyKey}`);
  // Fifteen EPA IDs are used for both a compound category and the combined
  // elemental-metal + compound form. Field 37 distinguishes the two labels.
  if (!indices.has(fullName)) {
    const name = displayName(fullName, cas, pfas);
    indices.set(fullName, dictionary.length);
    dictionary.push({
      id: slugify(name),
      name,
      fullName,
      triId,
      cas,
      pfas,
      unit,
      combined: row[38] === "YES",
    });
  }
  const index = indices.get(fullName);
  const category = dictionary[index];
  assert(
    category.triId === triId &&
      category.cas === cas &&
      category.pfas === pfas &&
      category.unit === unit &&
      category.combined === (row[38] === "YES"),
  );
  if (!county.has(index)) county.set(index, [0, 0, 0, 0]);
  const quantities = county.get(index);
  quantities[0] += row[65];
  quantities[1] += air;
  quantities[2] += water;
  quantities[3] += land;
});

assert.equal(documents.size, atlas.meta.filings);
assert.equal(
  new Set(dictionary.map((c) => c.id)).size,
  dictionary.length,
  "Duplicate chemical slug",
);
assert(dictionary.every((c) => c.id.length > 0));
const national = dictionary.map(() => [0, 0, 0, 0, 0]);
const countyIds = [];
const rows = [];
const totals = { Pounds: [0, 0, 0, 0], Grams: [0, 0, 0, 0] };
let pairs = 0,
  pfasCounties = 0,
  pfasPounds = 0;
function pounds(index, value) {
  return value / perPound(dictionary[index].unit);
}
const near = (actual, expected, context) =>
  assert(
    Math.abs(actual - expected) < Math.max(1e-7, Math.abs(expected) * 1e-13),
    `${context} expected ${expected}, got ${actual}`,
  );
for (const area of atlas.areas) {
  const county = byCounty.get(area.id);
  assert(county.size > 0);
  const entries = [...county].sort(
    ([a, x], [b, y]) => pounds(b, y[0]) - pounds(a, x[0]),
  );
  const row = [],
    sums = [0, 0, 0, 0];
  let hasPfas = false;
  for (const [index, quantities] of entries) {
    row.push(index, ...quantities);
    national[index][4]++;
    quantities.forEach((value, j) => {
      national[index][j] += value;
      assert(Number.isSafeInteger(national[index][j]));
      sums[j] += pounds(index, value);
      totals[dictionary[index].unit][j] += value;
    });
    if (dictionary[index].pfas) {
      hasPfas = true;
      pfasPounds += pounds(index, quantities[0]);
    }
  }
  if (hasPfas) pfasCounties++;
  pairs += entries.length;
  countyIds.push(area.id);
  rows.push(row);
  keys.forEach((key, j) => near(sums[j], area[key], area.id + " " + key));
  // Compare both the value at each rank and the value attributed to each name.
  // Equal masses can change order when the old floating-point sums tie.
  area.chemicals.forEach(([nameKey, expected], rank) => {
    const category = indices.get(atlas.names[nameKey]);
    near(
      pounds(category, county.get(category)[0]),
      expected,
      area.id + " " + atlas.names[nameKey],
    );
    near(
      pounds(entries[rank][0], entries[rank][1][0]),
      expected,
      area.id + " rank " + (rank + 1),
    );
  });
}
const nationalPounds = totals.Pounds.map(
  (amount, j) =>
    amount / perPound("Pounds") + totals.Grams[j] / perPound("Grams"),
);
near(nationalPounds[0], atlas.meta.pounds, "National release mass");
const meta = {
  year,
  sourceUrl,
  downloadUrl,
  sourceSha256,
  references,
  filings: documents.size,
  positiveFilings,
  areas: countyIds.length,
  pairs,
  categories: dictionary.length,
  triIds: new Set(dictionary.map((c) => c.triId)).size,
  pfasCategories: dictionary.filter((c) => c.pfas).length,
  pfasCounties,
  pfasPounds: Number(pfasPounds.toFixed(8)),
  pounds: nationalPounds[0],
  air: nationalPounds[1],
  water: nationalPounds[2],
  land: nationalPounds[3],
  method:
    "Reported 2024 on-site releases and disposal by EPA chemical label and county equivalent. Air includes fugitive and stack releases. Land includes underground injection. Excludes off-site transfers.",
  limitation:
    "TRI can include estimates. Mass does not measure toxicity or exposure. EPA rounds totals and media independently. A combined metal and compounds filing cannot separate its elemental and compound shares.",
};
const serialized =
  JSON.stringify({ meta, dictionary, national, countyIds, rows }) + "\n";
if (process.argv.includes("--check")) {
  assert(
    readFileSync(output, "utf8").trim() === serialized.trim(),
    "Rebuild the chemical index",
  );
  // Execute the public API against every area, including the gram conversion.
  const { chemicals, getCountyChemicals } =
    await import("../../src/lib/map/chemical-index.ts");
  assert.equal(chemicals.length, meta.categories);
  assert.deepEqual(getCountyChemicals("unknown"), []);
  const checkDescending = (items) =>
    assert(
      items.every(
        (item, i) =>
          item.pounds > 0 && (!i || items[i - 1].pounds >= item.pounds),
      ),
    );
  checkDescending(chemicals);
  const byName = new Map();
  let flaggedAreas = 0;
  for (const area of atlas.areas) {
    const items = getCountyChemicals(area.id);
    if (items.some((c) => c.pfas)) flaggedAreas++;
    checkDescending(items);
    assert.equal(new Set(items.map((item) => item.id)).size, items.length);
    for (const key of keys)
      near(
        items.reduce((s, item) => s + item[key], 0),
        area[key],
        area.id + " " + key,
      );
    for (const item of items) {
      if (!byName.has(item.id))
        byName.set(item.id, {
          pounds: 0,
          air: 0,
          water: 0,
          land: 0,
          counties: 0,
        });
      const sum = byName.get(item.id);
      for (const key of keys) sum[key] += item[key];
      sum.counties++;
    }
  }
  for (const chemical of chemicals) {
    const sum = byName.get(chemical.id);
    assert.equal(sum.counties, chemical.counties);
    for (const key of keys)
      near(sum[key], chemical[key], chemical.id + " " + key);
  }
  assert.equal(flaggedAreas, meta.pfasCounties);
  const pfas = chemicals.filter((c) => c.pfas);
  assert.equal(pfas.length, meta.pfasCategories);
  near(
    pfas.reduce((s, c) => s + c.pounds, 0),
    meta.pfasPounds,
    "PFAS",
  );
  for (const key of keys)
    near(
      chemicals.reduce((s, c) => s + c[key], 0),
      meta[key],
      "National " + key,
    );
} else writeFileSync(output, serialized);
console.log({
  ...meta,
  bytes: Buffer.byteLength(serialized),
  gzipBytes: gzipSync(serialized).length,
});
