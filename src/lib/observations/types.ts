export type Medium = "air" | "water";
export type Point = { lat: number; lng: number };
/** Coarse public query center, radius in miles. All clocks are UTC. */
export type Query = Point & { radius: number; signal: AbortSignal; now: Date };
export type Reading = {
  url?: string;
  code: string;
  name: string;
  /** Numeric reported value or null when below detection / not quantified. */
  value: number | null;
  unit: string;
  time: string;
  /** Optional provider flags or non-detect notation for this result. */
  qualifier?: string;
  /** Short description of the averaging period or measurement method. */
  period?: string;
  kind: "pollutant" | "indicator";
};
export type Report = Feed & { medium: Medium; checkedAt: string };
export type Station = Point & {
  id: string;
  name: string;
  url: string;
  agency?: string;
  /** USGS monitoring location type, when the station directory supplied it. */
  siteType?: string;
  /** Same-site hourly observations. Match the UTC hour with each pollutant before comparing. */
  wind?: { time: string; from: number; mph: number };
  readings: Reading[];
};
export type Feed = {
  stations: Station[];
  /** Whether the upstream returned only a subset. */
  partial?: boolean;
  note?: string;
};
export type InventorySite = Point & {
  id: string;
  name: string;
  /** Annual reported or estimated mass, in pounds. */
  pounds: number;
  pollutant: string;
  year: number;
  relation: "same" | "related" | "precursor";
  url: string;
};
