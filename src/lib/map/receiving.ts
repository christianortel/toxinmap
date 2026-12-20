/** 2024 TRI Basic Plus Form R stream descriptions, not surveyed outfall points.
 * Amounts are pounds, including the converted dioxin reports. */
export type ReceivingData = {
  meta: {
    schema: number;
    year: number;
    sourceUrl: string;
    sites: number;
    waterFacilities: number;
    siteStreams: number;
  };
  sites: Record<string, { name: string; chemicals: Record<string, number> }[]>;
};

export type ReceivingWater = { name: string; pounds: number };

async function fetchReceiving(): Promise<ReceivingData> {
  const response = await fetch("/data/receiving.json");
  if (!response.ok) {
    throw new Error(
      "EPA receiving water records unavailable (" + response.status + ")",
    );
  }
  const data: ReceivingData = await response.json();
  if (
    data.meta?.schema !== 1 ||
    data.meta.year !== 2024 ||
    !data.meta.sites ||
    Object.keys(data.sites).length !== data.meta.sites
  ) {
    throw new Error("Unexpected EPA receiving water dataset");
  }
  return data;
}

let request: Promise<ReceivingData> | undefined;

export function loadReceiving(): Promise<ReceivingData> {
  request ??= fetchReceiving().catch((error) => {
    request = undefined;
    throw error;
  });
  return request;
}

/** A missing label or unmatched filing is an information gap, not zero discharge.
 * Basic Plus can have more decimal places than the facility totals in Basic. */
export function receivingWaters(
  data: ReceivingData,
  facilityId: string,
  chemicalId?: string,
): ReceivingWater[] {
  const streams = data.sites[facilityId];
  if (!Array.isArray(streams)) return [];
  return streams
    .map(({ name, chemicals }) => ({
      name,
      pounds: chemicalId
        ? (chemicals[chemicalId] ?? 0)
        : Object.values(chemicals).reduce((sum, amount) => sum + amount, 0),
    }))
    .filter(({ pounds }) => pounds > 0)
    .sort((a, b) => b.pounds - a.pounds);
}
