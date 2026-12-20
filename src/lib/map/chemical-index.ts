import data from "../../data/chemical-index.json" with { type: "json" };

export const chemicalMeta = data.meta;

// The snapshot retains the original EPA field 37 labels and their shorter
// display names. IDs distinguish combined metal reports from compound-only
// reports, even where EPA uses a shared compound code.
const categories = data.dictionary.map(({ unit, ...chemical }) => ({
  chemical,
  unitsPerPound: unit === "Grams" ? 453592.37 : 1000,
}));

// Each mass is stored as an integer in thousandths of the original filing
// unit. Convert once, including the grams used in dioxin filings.
function decode(index: number, values: number[], offset: number) {
  const { chemical, unitsPerPound } = categories[index];
  return {
    ...chemical,
    pounds: values[offset] / unitsPerPound,
    air: values[offset + 1] / unitsPerPound,
    water: values[offset + 2] / unitsPerPound,
    land: values[offset + 3] / unitsPerPound,
  };
}

/** All positive EPA reporting categories in the selected national snapshot. */
export const chemicals = data.national
  .map((values, index) => ({
    ...decode(index, values, 0),
    counties: values[4],
  }))
  .sort((a, b) => b.pounds - a.pounds);

export type CountyChemical = ReturnType<typeof decode>;
export type NationalChemical = (typeof chemicals)[number];

const countyRows = new Map(data.countyIds.map((id, i) => [id, data.rows[i]]));
const decoded = new Map<string, CountyChemical[]>();

/** Positive reports in this county, descending by annual on-site mass (lb). */
export function getCountyChemicals(countyId: string): CountyChemical[] {
  const cached = decoded.get(countyId);
  if (cached) return cached;
  const row = countyRows.get(countyId);
  if (!row) return [];
  const items: CountyChemical[] = [];
  // Sparse groups of five values: dictionary index, total, air, water, land.
  for (let i = 0; i < row.length; i += 5)
    items.push(decode(row[i], row, i + 1));
  decoded.set(countyId, items);
  return items;
}
