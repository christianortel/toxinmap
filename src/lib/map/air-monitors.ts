import data from "@/data/air-monitors.json";
import type { Pin } from "./atlas-records";
type Sample = [string, number, number, number, string];
type Station = [string, string, string, number, number, Sample[]];
export type AirSeries = {
  code: string;
  name: string;
  unit: string;
  metric: string;
  mean: number;
  count: number;
  poc: number;
  duration: string;
};
export const airSource =
  "https://aqs.epa.gov/aqsweb/airdata/download_files.html";
const labels: Record<string, string> = {
  "Micrograms/cubic meter (LC)": "µg/m³ (local)",
  "Micrograms/cubic meter (25 C)": "µg/m³ (25°C)",
  "Parts per million": "ppm",
  "Parts per billion": "ppb",
  "Parts per billion Carbon": "ppb carbon",
};
export const airOptions = Object.entries(data.parameters)
  .map(([code, [name]]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name));
export function concentration(s: AirSeries) {
  return (
    s.mean.toLocaleString("en-US", { maximumSignificantDigits: 5 }) +
    " " +
    (labels[s.unit] ?? s.unit)
  );
}
export const monitors: Pin[] = (data.sites as Station[]).map(
  ([id, name, location, lat, lng, rows]) => {
    const series = rows
      .map(([code, mean, count, poc, duration]) => {
        const [name, unit, metric] =
          data.parameters[code as keyof typeof data.parameters];
        return { code, name, unit, metric, mean, count, poc, duration };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      id: "air-" + id,
      name,
      location,
      lat,
      lng,
      layer: "monitors",
      url: airSource,
      period: String(data.year),
      monitor: { id, series },
      compounds: series.map((s) => s.name),
      value:
        series.length === 1
          ? concentration(series[0])
          : series.length + " pollutants",
    };
  },
);
export function filterAir(pins: Pin[], pollutant: string, query: string) {
  const q = query.trim().toLowerCase();
  return pins.flatMap((p) => {
    if (
      q &&
      !(p.name + " " + p.location + " " + p.id).toLowerCase().includes(q)
    )
      return [];
    if (!pollutant) return [p];
    const sample = p.monitor?.series.find((s) => s.code === pollutant);
    return sample
      ? [{ ...p, value: concentration(sample), compounds: [sample.name] }]
      : [];
  });
}
