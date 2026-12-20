import raw from "@/data/cancer-history.json";
import outlines from "@/data/state-outlines.json";

type Series = {
  name: string;
  rates: Record<string, (number | null)[]>;
  ci: Record<string, (number[] | null)[]>;
  count: Record<string, (number | null)[]>;
};
export const states: Record<string, Series> = raw.states;
export const { years, source, sites } = raw;
export const boundaries: Record<
  string,
  { name: string; lat: number; lng: number; rings: number[][][] }
> = outlines;
export function range(site: string) {
  const values = Object.keys(boundaries)
    .flatMap((id) => states[id].rates[site])
    .filter((v): v is number => v != null);
  return [Math.min(...values), Math.max(...values)] as const;
}
