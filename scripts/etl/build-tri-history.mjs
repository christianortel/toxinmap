/**
 * node scripts/etl/build-tri-history.mjs [--download] [--check]
 *
 * EPA's national Basic Data Files, one revised submission per document.
 * https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-data-files-calendar-years-1987-present
 *
 * The existing release-atlas.json remains authoritative for the latest year.
 * Older CSVs live in .local/tri-history/{year}.csv. Source hashes are retained
 * because EPA may revise historical years and add reportable chemicals.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { csvParseRows } from "d3";
import { format } from "prettier";

const latest = JSON.parse(readFileSync("src/data/release-atlas.json", "utf8"));
const firstYear = 2015;
const cache = ".local/tri-history";
const output = "src/data/tri-history.json";
const totalsFile = "src/lib/map/tri-totals.ts";
const download = process.argv.includes("--download");
const check = process.argv.includes("--check");
const precision = (value) => Number(value.toFixed(8));
const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const fields = ["pounds", "air", "water", "land", "facilities"];
const countyAliases = {
  "AK:FAIRBANKS NORTH STAR BORO": "FAIRBANKS NORTH STAR BOROUGH",
  "AK:ALEUTIANS WEST CENSUS ARE": "ALEUTIANS WEST CENSUS AREA",
  "AK:SOUTHEAST FAIRBANKS CENSU": "SOUTHEAST FAIRBANKS CENSUS AREA",
  "NV:CARSON CITY (CITY)": "CARSON CITY",
};

// Reuse existing canonical labels whenever a county appears in the base atlas.
const baseline = new Map(latest.areas.map(({ id, county }) => [id, county]));
function countyName(id, state, raw) {
  if (baseline.has(id)) return baseline.get(id);
  const equivalent =
    raw.endsWith(" (CITY)") ||
    ["AK", "AS", "DC", "GU", "LA", "MP", "PR", "VI"].includes(state) ||
    (state === "NV" && raw === "CARSON CITY");
  const name = raw
    .toLowerCase()
    .replace(/ \(city\)$/, " city")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
    .replace(/'S\b/g, "'s")
    .replace(/^Mc[a-z]/, (prefix) => "Mc" + prefix[2].toUpperCase())
    .replace(/ (Of|And|The) /g, (word) => word.toLowerCase());
  return equivalent ? name : name + " County";
}

// EPA added a CSC field before the unit column after the 2024 download.
// Resolve by names and reject shifts within the consecutive component fields.
function schema(header) {
  const names = header.map((field) => field.replace(/^\d+\. /, ""));
  function column(name) {
    const i = names.indexOf(name);
    assert(
      i >= 0 && names.lastIndexOf(name) === i,
      "Missing or repeated column " + name,
    );
    return i;
  }
  const unit = column("UNIT OF MEASURE");
  const quantityFields = [
    "5.1 - FUGITIVE AIR",
    "5.2 - STACK AIR",
    "5.3 - WATER",
    "5.4 - UNDERGROUND",
    "5.4.1 - UNDERGROUND CL I",
    "5.4.2 - UNDERGROUND C II-V",
    "5.5.1 - LANDFILLS",
    "5.5.1A - RCRA C LANDFILL",
    "5.5.1B - OTHER LANDFILLS",
    "5.5.2 - LAND TREATMENT",
    "5.5.3 - SURFACE IMPNDMNT",
    "5.5.3A - RCRA SURFACE IM",
    "5.5.3B - OTHER SURFACE I",
    "5.5.4 - OTHER DISPOSAL",
    "ON-SITE RELEASE TOTAL",
  ];
  assert.deepEqual(names.slice(unit + 1, unit + 16), quantityFields);
  return {
    year: column("YEAR"),
    id: column("TRIFD"),
    frs: column("FRS ID"),
    name: column("FACILITY NAME"),
    county: column("COUNTY"),
    state: column("ST"),
    lat: column("LATITUDE"),
    lng: column("LONGITUDE"),
    doc: column("DOC_CTRL_NUM"),
    chemical: column("CHEMICAL"),
    unit,
  };
}

function group(raw, year) {
  let c;
  const reports = new Set(),
    facilities = new Set(),
    counties = new Map();
  const unitTotals = { Pounds: 0, Grams: 0 };
  csvParseRows(raw.toString("utf8"), (row, line) => {
    if (line === 0) {
      c = schema(row);
      return;
    }
    const document = row[c.doc],
      unit = row[c.unit],
      triId = row[c.id],
      name = row[c.name];
    const chemical = row[c.chemical],
      state = row[c.state];
    const county = countyAliases[state + ":" + row[c.county]] ?? row[c.county];
    assert.equal(Number(row[c.year]), year);
    assert(
      document && triId && name && county && state && chemical,
      "Missing required field on line " + line,
    );
    assert(!reports.has(document), "Repeated document " + document);
    reports.add(document);
    assert(unit === "Grams" || unit === "Pounds", "Unexpected unit " + unit);
    const weights = row.slice(c.unit + 1, c.unit + 16).map((value) => {
      assert(/^\d+(\.\d+)?$/.test(value), "Invalid amount at line " + line);
      return Number(value);
    });
    assert.equal(weights.length, 15);
    const air = weights[0] + weights[1],
      water = weights[2];
    const land = weights.slice(3, 14).reduce((s, x) => s + x, 0);
    const total = weights[14];
    // Components and total are rounded independently to 0.001 raw units.
    assert(
      Math.abs(air + water + land - total) <= 0.007501,
      "Unbalanced media at line " + line,
    );
    unitTotals[unit] += total;
    if (!total) return;
    const factor = unit === "Grams" ? 453.59237 : 1;
    const pounds = total / factor;
    const id = slug(state + "-" + county);
    if (!counties.has(id)) {
      counties.set(id, {
        id,
        state,
        county: countyName(id, state, county),
        pounds: 0,
        air: 0,
        water: 0,
        land: 0,
        sites: new Map(),
        compounds: new Map(),
      });
    }
    const area = counties.get(id);
    area.pounds += pounds;
    area.air += air / factor;
    area.water += water / factor;
    area.land += land / factor;
    area.compounds.set(chemical, (area.compounds.get(chemical) ?? 0) + pounds);
    if (!area.sites.has(triId)) {
      const latitude = Number(row[c.lat]),
        longitude = Number(row[c.lng]);
      assert(
        latitude &&
          longitude &&
          Math.abs(latitude) <= 90 &&
          Math.abs(longitude) <= 180,
        "Invalid coordinates at line " + line,
      );
      area.sites.set(triId, {
        name,
        triId,
        latitude,
        longitude,
        pounds: 0,
        slug: row[c.frs] ? "frs-" + row[c.frs] : "tri-" + slug(triId),
      });
    }
    area.sites.get(triId).pounds += pounds;
    facilities.add(triId);
  });
  assert(reports.size > 60000, "Expected the full national file");
  const areas = [...counties.values()]
    .map(({ sites, compounds, ...area }) => {
      const [leader] = [...sites.values()].sort((a, b) => b.pounds - a.pounds);
      const { latitude, longitude, pounds, ...site } = leader;
      return {
        ...area,
        latitude,
        longitude,
        pounds: precision(area.pounds),
        air: precision(area.air),
        water: precision(area.water),
        land: precision(area.land),
        facilities: sites.size,
        leadingSite: { ...site, pounds: precision(pounds) },
        chemicals: [...compounds]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([name, mass]) => [name, precision(mass)]),
      };
    })
    .sort((a, b) => b.pounds - a.pounds || a.id.localeCompare(b.id, "en"));
  assert.equal(new Set(areas.map((area) => area.state)).size, 56);
  const totals = sum(areas);
  assert.equal(totals.facilities, facilities.size);
  assert(
    Math.abs(totals.pounds - unitTotals.Pounds - unitTotals.Grams / 453.59237) <
      0.001,
  );
  return { areas, filings: reports.size };
}

function sum(areas) {
  return Object.fromEntries(
    fields.map((key) => [
      key,
      precision(areas.reduce((s, a) => s + a[key], 0)),
    ]),
  );
}

// Store site metadata, county labels and EPA chemical names only once.
function dictionary() {
  const keys = new Map(),
    values = [];
  return {
    values,
    add(value) {
      const key = JSON.stringify(value);
      if (!keys.has(key)) {
        keys.set(key, values.length);
        values.push(value);
      }
      return keys.get(key);
    },
  };
}
const counties = dictionary(),
  sites = dictionary(),
  chemicals = dictionary();
const snapshots = [],
  totals = {};
for (let year = firstYear; year < latest.meta.year; year++) {
  const path = cache + "/" + year + ".csv";
  const url =
    "https://data.epa.gov/efservice/downloads/tri/mv_tri_basic_download/" +
    year +
    "_US/csv";
  if (download && !existsSync(path)) {
    mkdirSync(cache, { recursive: true });
    const res = await fetch(url, { signal: AbortSignal.timeout(180000) });
    assert(res.ok, url + " " + res.status);
    const body = Buffer.from(await res.arrayBuffer());
    assert(
      body.subarray(0, 7).toString() === "1. YEAR" && body.length > 40000000,
    );
    writeFileSync(path, body);
  }
  const raw = readFileSync(path);
  const { areas, filings } = group(raw, year);
  totals[year] = sum(areas);
  const sourceSha256 = createHash("sha256").update(raw).digest("hex");
  const rows = areas.map((area) => {
    const {
      id,
      county,
      state,
      latitude,
      longitude,
      leadingSite,
      facilities,
      pounds,
      air,
      water,
      land,
    } = area;
    const { pounds: sitePounds, ...site } = leadingSite;
    return [
      counties.add({ id, county, state }),
      sites.add({ ...site, latitude, longitude }),
      facilities,
      pounds,
      air,
      water,
      land,
      sitePounds,
      ...area.chemicals.flatMap(([name, mass]) => [chemicals.add(name), mass]),
    ];
  });
  snapshots.push({ year, url, sourceSha256, filings, rows });
  console.log(year, filings, areas.length, totals[year]);
}
totals[latest.meta.year] = sum(latest.areas);
assert.equal(totals[latest.meta.year].facilities, latest.meta.facilities);
assert(Math.abs(totals[latest.meta.year].pounds - latest.meta.pounds) < 0.001);
// Preserve the original nationwide total before county-level rounding.
totals[latest.meta.year].pounds = latest.meta.pounds;

// Ensure the history parser agrees with the original pipeline when the
// base-year download is available. It is not needed by the shipped site.
const baseCsv = `scripts/etl/raw/epa-tri/tri_basic_${latest.meta.year}_US.csv`;
if (check && existsSync(baseCsv)) {
  const { areas, filings } = group(readFileSync(baseCsv), latest.meta.year);
  assert.equal(filings, latest.meta.filings);
  assert.equal(areas.length, latest.areas.length);
  for (const [i, area] of areas.entries()) {
    const ref = latest.areas[i];
    assert.deepEqual(area, {
      ...ref,
      chemicals: ref.chemicals.map(([index, mass]) => [
        latest.names[index],
        mass,
      ]),
    });
  }
  console.log("Verified against every base-year county", latest.meta.year);
}

const json =
  JSON.stringify({
    counties: counties.values,
    sites: sites.values,
    chemicals: chemicals.values,
    snapshots,
  }) + "\n";
console.log("Bytes", Buffer.byteLength(json), "gzipped", gzipSync(json).length);
const moduleText = `// Generated by scripts/etl/build-tri-history.mjs. Masses are pounds reported on site.
type AnnualTotal = { facilities: number; pounds: number; air: number; water: number; land: number };
export const annualTotals: Record<number, AnnualTotal> = ${JSON.stringify(totals, null, 2)};
export const years: number[] = Object.keys(annualTotals).map(Number).sort((a,b)=>a-b);
`;
for (const [path, contents] of [
  [output, json],
  [totalsFile, await format(moduleText, { parser: "typescript" })],
]) {
  if (check)
    assert(
      readFileSync(path, "utf8").replaceAll("\r\n", "\n") === contents,
      "Rebuild " + path,
    );
  else writeFileSync(path, contents);
}
