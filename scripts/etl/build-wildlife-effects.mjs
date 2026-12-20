import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const dir = ".local/ecotox/";
const data = JSON.parse(readFileSync("src/data/chemical-index.json", "utf8"));
const categories = new Map(
  data.dictionary
    .filter((c) => /^\d+-\d\d-\d$/.test(c.cas))
    .map((c) => [c.cas.replaceAll("-", ""), c.id]),
);
async function eachTable(name, callback, filter = () => true) {
  const stream = createReadStream(dir + name + ".txt", { encoding: "latin1" });
  let columns;
  for await (const line of createInterface({
    input: stream,
    crlfDelay: Infinity,
  })) {
    if (!columns) {
      columns = line.trim().split("|");
      continue;
    }
    if (!filter(line)) continue;
    const v = line.split("|");
    if (v.length !== columns.length) continue;
    const idx = Object.fromEntries(columns.map((k, i) => [k, v[i]]));
    callback(idx);
  }
}
const options = new Map();
function consider(id, t, r, s, ref) {
  const endpoint =
    r.endpoint === "LC50" &&
    r.effect === "MOR" &&
    ["MORT", "SURV"].includes(r.measurement)
      ? "mortality"
      : r.endpoint === "EC50" && r.measurement === "IMBL"
        ? "immobility"
        : null;
  const value = +r.conc1_mean;
  const hour =
    +r.obs_duration_mean * ({ h: 1, d: 24 }[r.obs_duration_unit] || 0);
  if (
    /mixture|combina|joint|interact|irradiat|synerg|resistan|photoinduc|nanomaterial|nano.?particl|formulation|binary|cocktail|simultaneous/i.test(
      ref.title,
    )
  )
    return;
  if (/aerosols|fume-or-dust|fibrous|friable/.test(id)) return;
  if (
    !endpoint ||
    !(value > 0) ||
    r.conc1_mean_op ||
    r.obs_duration_mean_op ||
    ![24, 48, 72, 96, 120].includes(hour)
  )
    return;
  if (
    !/^(AI )?(ug|mg|ng)\/L$/.test(r.conc1_unit) ||
    !["NR", "NC"].includes(r.ion1)
  )
    return;
  if (
    !["A", "D", "T"].includes(r.conc1_type) &&
    !(r.conc1_type === "F" && t.test_formulation === "PU")
  )
    return;
  if (
    !["C", "S", "V", "M", "K"].includes(t.control_type) ||
    !["PU", "AI", "NR", "--", "NC", "LD", "PO", "CRY", "G"].includes(
      t.test_formulation,
    )
  )
    return;
  if (!["NR", "NC", "ACUTE", "ELS", "ACTELS"].includes(t.test_type)) return;
  if (
    s.common_name === "Ciliated Protozoa" ||
    !s.common_name ||
    !s.species ||
    !/^[A-Za-z]+ [a-z]+$/.test(s.latin_name)
  )
    return;
  if (
    ![
      "Fish",
      "Amphibians",
      "Crustaceans",
      "Molluscs",
      "Insects",
      "Other Invertebrates",
      "Worms",
    ].includes(s.ecotox_group.split(";")[0])
  )
    return;
  if (!/^\d{4}$/.test(ref.publication_year)) return;
  const doi = /^10\.\d{4,9}\/\S+$/i.test(ref.doi) ? ref.doi : null;
  const score =
    (r.chem_analysis_method === "M" ? 50 : 0) +
    (doi ? 20 : 0) +
    (s.ecotox_group.includes("Standard Test Species") ? 12 : 0) +
    (s.ecotox_group.includes("Fish") ? 6 : 0) +
    (hour === 96 ? 10 : hour === 48 ? 6 : 0) +
    (t.exposure_type === "F" ? 4 : 0) +
    (t.media_type === "FW" ? 3 : 0) +
    (s.species_number === "1" ? 1 : 0) +
    (t.test_formulation === "PU" ? 3 : 0) +
    (t.control_type === "K" ? 0 : 2);
  const input = {
    id,
    score,
    year: +ref.publication_year,
    doi,
    author: ref.author.split(",")[0],
    ref: ref.reference_number,
    test: t.test_id,
    result: r.result_id,
    cas: t.test_cas,
    measure: r.chem_analysis_method,
    hour,
    endpoint,
    value,
    matrix: r.conc1_type,
    unit: r.conc1_unit,
    medium: t.media_type,
    common: s.common_name.split(",")[0],
    latin: s.latin_name,
    form: t.test_formulation,
    life: t.organism_lifestage,
  };
  if (!options.has(id)) options.set(id, []);
  options.get(id).push(input);
}
function best() {
  return [...options.values()]
    .map(
      (group) =>
        group.sort(
          (a, b) =>
            b.score - a.score || b.year - a.year || +a.result - +b.result,
        )[0],
    )
    .sort((a, b) => a.id.localeCompare(b.id, "en"));
}
const refs = new Map(),
  species = new Map(),
  tests = new Map();
await eachTable("references", (row) => refs.set(row.reference_number, row));
await eachTable("species", (row) => {
  if (row.kingdom === "Animalia") species.set(row.species_number, row);
});

await eachTable(
  "tests",
  (t) => {
    if (
      !categories.has(t.test_cas) ||
      !species.has(t.species_number) ||
      t.test_location !== "LAB" ||
      !["FW", "SW"].includes(t.media_type) ||
      !["S", "F", "R"].includes(t.exposure_type)
    )
      return;
    tests.set(t.test_id, t);
  },
  (l) =>
    l.includes("|LAB|") &&
    (l.includes("|FW|") || l.includes("|SW|")) &&
    categories.has(l.split("|", 3)[2]),
);
console.log("tests", tests.size);
await eachTable(
  "results",
  (r) => {
    const t = tests.get(r.test_id);
    if (
      !t ||
      !["LC50", "EC50", "LOEC"].includes(r.endpoint) ||
      !["MOR", "BEH", "GRO", "REP", "DVP", "PHY", "ITX"].includes(r.effect)
    )
      return;
    const s = species.get(t.species_number),
      ref = refs.get(t.reference_number);
    if (!ref) return;
    consider(categories.get(t.test_cas), t, r, s, ref);
  },
  (l) =>
    (l.includes("|LC50|") || l.includes("|EC50|") || l.includes("|LOEC|")) &&
    tests.has(l.split("|", 2)[1]),
);

// The EPA Duluth summary is preferred for replicated tests. Its geometric mean
// is already in mg/L. Exclude nonpositive sentinels and tests with caveats.
let d = readFileSync(dir + "fathead/FHMDB.DBF"),
  len = d.readUInt16LE(8),
  r = d.readUInt16LE(10),
  f = [];
for (let i = 32; i < len - 1; i += 32) {
  let k = d
      .subarray(i, i + 11)
      .toString()
      .split("\0")[0],
    n = d[i + 16];
  f.push([k, n]);
}

const minnow = new Map();
for (let i = len; i + r <= d.length; i += r) {
  let o = i + 1;
  const x = {};
  for (const [k, n] of f) {
    x[k] = d
      .subarray(o, o + n)
      .toString()
      .trim();
    o += n;
  }
  const id = categories.get(x.CAS);
  if (!id || !(Number(x.GEOM_MEAN) > 0)) continue;
  if (x.REMARKS) {
    minnow.set(id, null);
    continue;
  }
  if (minnow.get(id) !== null)
    minnow.set(id, { id, cas: x.CAS, mean: +x.GEOM_MEAN });
}
const rows = new Map(best().map((item) => [item.id, item]));
for (const [id, item] of minnow)
  if (item && !rows.get(id)?.doi) rows.set(id, item);
const ordered = [...rows.values()].sort((a, b) =>
  a.id.localeCompare(b.id, "en"),
);
writeFileSync("src/data/wildlife-tests.json", JSON.stringify(ordered) + "\n");
console.log(ordered.length, "matched lab endpoints");
