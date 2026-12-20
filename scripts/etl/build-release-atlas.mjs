/**
 * Run `node scripts/etl/build-release-atlas.mjs [--check]` from the project root
 * after the existing EPA TRI ingestion. Rebuild from the raw national CSV.
 * The older facility ETL includes off-site totals and assigns one medium per
 * record, so it cannot answer how much was released locally to air or water.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { csvParseRows } from "d3";

const year = 2024;
const output = "src/data/release-atlas.json";
const raw = readFileSync(`scripts/etl/raw/epa-tri/tri_basic_${year}_US.csv`);
const byArea = new Map();
const documents = new Set();
const facilities = new Set();
const byUnit = { Pounds: 0, Grams: 0 };
const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const precision = (value) => Number(value.toFixed(8));

// Keep historical geography as filed. Reconcile only unambiguous duplicates
// and truncated labels in the national file, including county equivalents.
const countyAliases = {
  "AK:FAIRBANKS NORTH STAR BORO": "FAIRBANKS NORTH STAR BOROUGH",
  "AK:ALEUTIANS WEST CENSUS ARE": "ALEUTIANS WEST CENSUS AREA",
  "AK:SOUTHEAST FAIRBANKS CENSU": "SOUTHEAST FAIRBANKS CENSUS AREA",
  "NV:CARSON CITY (CITY)": "CARSON CITY",
};

function countyLabel(state, name) {
  const isCity = name.endsWith(" (CITY)");
  const equivalent =
    ["AK", "AS", "DC", "GU", "LA", "MP", "PR", "VI"].includes(state) ||
    (state === "NV" && name === "CARSON CITY");
  const label = name
    .toLowerCase()
    .replace(/ \(city\)$/, " city")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
    .replace(/'S\b/g, "'s")
    .replace(/^Mc[a-z]/, (prefix) => "Mc" + prefix[2].toUpperCase())
    .replace(/ (Of|And|The) /g, (word) => word.toLowerCase());
  return equivalent || isCity ? label : `${label} County`;
}

csvParseRows(raw.toString("utf8"), (row, index) => {
  // Use 1-based column numbers from EPA's Basic Data File guide.
  row.unshift("");
  if (index === 0) {
    for (const [i, name] of Object.entries({
      1: "YEAR",
      2: "TRIFD",
      3: "FRS ID",
      4: "FACILITY NAME",
      7: "COUNTY",
      8: "ST",
      12: "LATITUDE",
      13: "LONGITUDE",
      36: "DOC_CTRL_NUM",
      37: "CHEMICAL",
      50: "UNIT OF MEASURE",
      51: "5.1 - FUGITIVE AIR",
      52: "5.2 - STACK AIR",
      53: "5.3 - WATER",
      65: "ON-SITE RELEASE TOTAL",
    }))
      assert.equal(row[i], `${i}. ${name}`);
    return;
  }

  const triId = row[2];
  const state = row[8];
  const county = countyAliases[`${state}:${row[7]}`] ?? row[7];
  const chemical = row[37];
  const unit = row[50];
  assert.equal(Number(row[1]), year);
  assert(triId && row[4] && county && state && chemical && row[36]);
  assert(!documents.has(row[36]), `Repeated TRI filing ${row[36]}`);
  documents.add(row[36]);
  assert(unit === "Grams" || unit === "Pounds");
  for (let i = 51; i <= 65; i++) {
    assert(
      /^\d+(\.\d+)?$/.test(row[i]),
      `Invalid quantity at row ${index}, column ${i}`,
    );
    row[i] = Number(row[i]);
  }
  // Sum the actual component columns. Field 65 is authoritative for ranking.
  // EPA rounds fields independently, which can differ by 0.001 of the raw unit.
  const air = row[51] + row[52];
  const water = row[53];
  const land = row.slice(54, 65).reduce((sum, amount) => sum + amount, 0);
  assert(
    Math.abs(air + water + land - row[65]) < 0.00101,
    `Unbalanced row ${index}`,
  );
  byUnit[unit] += row[65];
  if (row[65] === 0) return;
  const divisor = unit === "Grams" ? 453.59237 : 1;
  const pounds = row[65] / divisor;
  const id = slugify(`${state}-${county}`);
  if (!byArea.has(id))
    byArea.set(id, {
      id,
      county: countyLabel(state, county),
      state,
      pounds: 0,
      air: 0,
      water: 0,
      land: 0,
      chemicals: new Map(),
      sites: new Map(),
    });
  const area = byArea.get(id);
  area.pounds += pounds;
  area.air += air / divisor;
  area.water += water / divisor;
  area.land += land / divisor;
  area.chemicals.set(chemical, (area.chemicals.get(chemical) ?? 0) + pounds);
  facilities.add(triId);
  if (!area.sites.has(triId)) {
    const latitude = Number(row[12]);
    const longitude = Number(row[13]);
    assert(
      latitude &&
        longitude &&
        Math.abs(latitude) <= 90 &&
        Math.abs(longitude) <= 180,
    );
    area.sites.set(triId, {
      triId,
      name: row[4],
      slug: row[3] ? `frs-${row[3]}` : `tri-${slugify(triId)}`,
      latitude,
      longitude,
      pounds: 0,
    });
  }
  area.sites.get(triId).pounds += pounds;
});

// Share EPA chemical names across areas to keep the browser payload small.
const names = [];
const areas = [...byArea.values()]
  .map((area) => {
    const { id, county, state, air, water, land, pounds, sites, chemicals } =
      area;
    const [leader] = [...sites.values()].sort((a, b) => b.pounds - a.pounds);
    const { latitude, longitude, ...leadingSite } = leader;
    const topChemicals = [...chemicals]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, mass]) => {
        if (!names.includes(name)) names.push(name);
        return [names.indexOf(name), precision(mass)];
      });
    return {
      id,
      county,
      state,
      latitude,
      longitude,
      pounds: precision(pounds),
      air: precision(air),
      water: precision(water),
      land: precision(land),
      facilities: sites.size,
      chemicals: topChemicals,
      leadingSite: { ...leadingSite, pounds: precision(leadingSite.pounds) },
    };
  })
  .sort((a, b) => b.pounds - a.pounds || a.id.localeCompare(b.id, "en"));

const meta = {
  year,
  sourceName: "EPA Toxics Release Inventory",
  sourceUrl:
    "https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-data-files-calendar-years-1987-present",
  downloadUrl: `https://data.epa.gov/efservice/downloads/tri/mv_tri_basic_download/${year}_US/csv`,
  sourceSha256: createHash("sha256").update(raw).digest("hex"),
  filings: documents.size,
  facilities: facilities.size,
  pounds: precision(byUnit.Pounds + byUnit.Grams / 453.59237),
  method:
    "Annual on-site releases and disposal by county or equivalent, including U.S. territories. Dioxin quantities converted from grams. Only positive totals are shown. Each marker sits at the leading facility by mass. Land includes underground injection.",
  limitation:
    "TRI covers certain facilities and chemicals. Reported mass can include estimates and does not measure toxicity, exposure or health risk. Off-site transfers are excluded. Components may differ from totals due to rounding.",
};
assert.equal(
  areas.reduce((sum, area) => sum + area.facilities, 0),
  facilities.size,
);
assert(
  Math.abs(areas.reduce((sum, area) => sum + area.pounds, 0) - meta.pounds) <
    0.001,
);
assert.equal(
  new Set(areas.map((area) => area.state)).size,
  56,
  "Expected nationwide coverage",
);

const serialized = JSON.stringify({ meta, names, areas }) + "\n";
if (process.argv.includes("--check")) {
  assert(
    readFileSync(output, "utf8").trim() === serialized.trim(),
    "Rebuild the TRI release atlas.",
  );
} else {
  writeFileSync(output, serialized);
}
console.log({
  ...meta,
  areas: areas.length,
  bytes: Buffer.byteLength(serialized),
});
