import type { CountyChemical } from "./chemical-index";

/** In pounds. Fugitive and stack are parts of air. Injection is part of land. */
export type FacilityChemical = CountyChemical & {
  fugitive: number;
  stack: number;
  injection: number;
};

export type Facility = {
  /** EPA TRIFID. Multiple facilities can share a coordinate or registry ID. */
  id: string;
  name: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  countyId: string;
  lat: number;
  lng: number;
  /** An empty string means no FRS ID was supplied. */
  frs: string;
  industry: string;
  pounds: number;
  air: number;
  water: number;
  land: number;
  chemicals: FacilityChemical[];
};

type Category = Omit<CountyChemical, "pounds" | "air" | "water" | "land"> & {
  unit: "Pounds" | "Grams";
};
type Snapshot = {
  meta: {
    schema: number;
    year: number;
    facilities: number;
    categories: number;
  };
  dictionary: Category[];
  countyIds: string[];
  industries: string[];
  rows: [
    string,
    string,
    string,
    string,
    string,
    string,
    number,
    number,
    number,
    string,
    number,
    ...number[],
  ][];
};

async function fetchSnapshot(): Promise<Facility[]> {
  const response = await fetch("/data/tri-facilities.json");
  if (!response.ok)
    throw new Error("EPA facility data unavailable (" + response.status + ")");
  const { meta, dictionary, countyIds, industries, rows }: Snapshot =
    await response.json();
  if (
    meta.schema !== 1 ||
    meta.year !== 2024 ||
    !rows.length ||
    rows.length !== meta.facilities ||
    dictionary.length !== meta.categories
  ) {
    throw new Error("Unexpected EPA facility dataset");
  }
  const categories = dictionary.map(({ unit, ...chemical }) => ({
    chemical,
    unitsPerPound: unit === "Grams" ? 453592.37 : 1000,
  }));
  return rows.map(
    ([
      id,
      name,
      street,
      city,
      state,
      zip,
      county,
      lat,
      lng,
      frs,
      sector,
      ...values
    ]) => {
      const chemicals: FacilityChemical[] = [];
      let pounds = 0,
        air = 0,
        water = 0,
        land = 0;
      if (
        !values.length ||
        values.length % 7 ||
        !countyIds[county] ||
        !industries[sector]
      ) {
        throw new Error("Incomplete EPA facility " + id);
      }
      // Per chemical, the seven packed fields are the category index, total,
      // fugitive air, stack air, surface water, land and underground injection.
      for (let i = 0; i < values.length; i += 7) {
        const { chemical, unitsPerPound: d } = categories[values[i]];
        const item = {
          ...chemical,
          pounds: values[i + 1] / d,
          fugitive: values[i + 2] / d,
          stack: values[i + 3] / d,
          air: (values[i + 2] + values[i + 3]) / d,
          water: values[i + 4] / d,
          land: values[i + 5] / d,
          injection: values[i + 6] / d,
        };
        chemicals.push(item);
        pounds += item.pounds;
        air += item.air;
        water += item.water;
        land += item.land;
      }
      return {
        id,
        name,
        street,
        city,
        state,
        zip,
        countyId: countyIds[county],
        lat,
        lng,
        frs,
        industry: industries[sector],
        pounds,
        air,
        water,
        land,
        chemicals,
      };
    },
  );
}

let request: Promise<Facility[]> | undefined;

/** Fetch only on demand. Both facilities and their chemicals are ordered by mass. */
export function loadFacilities(): Promise<Facility[]> {
  request ??= fetchSnapshot().catch((error) => {
    request = undefined;
    throw error;
  });
  return request;
}
