import { ArrowRight, ArrowUpRight, RadioTower, Search } from "lucide-react";
import { airOptions, concentration } from "@/lib/map/air-monitors";
import type { Pin } from "@/lib/map/atlas-records";

export function StationFilters({
  pollutant,
  change,
  query,
  search,
}: {
  pollutant: string;
  change: (v: string) => void;
  query: string;
  search: (v: string) => void;
}) {
  return (
    <div className="air-filter">
      <label className="local-select">
        <select
          aria-label="Air pollutant"
          value={pollutant}
          onChange={(e) => change(e.target.value)}
        >
          <option value="">All {airOptions.length} pollutants</option>
          {airOptions.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="index-search">
        <Search size={15} />
        <input
          type="search"
          aria-label="Find an air station"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="City, state, station or AQS ID"
        />
      </label>
    </div>
  );
}
export function AirObservations({
  pin,
  pollutant,
  locate,
}: {
  pin: Pin;
  pollutant: string;
  locate: () => void;
}) {
  const monitor = pin.monitor!;
  const series = [...monitor.series].sort(
    (a, b) => Number(b.code === pollutant) - Number(a.code === pollutant),
  );
  return (
    <>
      <div className="station-id">
        <RadioTower size={15} />
        EPA AQS · {monitor.id}
      </div>
      <p>
        2024 averages from this outdoor monitoring station. Sampling schedules
        and units vary by pollutant. Measurements alone can’t identify a source
        or establish personal exposure.
      </p>
      <button className="locate-action primary" onClick={locate}>
        Find facilities near this station <ArrowRight size={14} />
      </button>
      <h3>Measured concentrations</h3>
      {series.map((s) => (
        <div className="air-value" key={s.code}>
          <strong>{s.name}</strong>
          <b>{concentration(s)}</b>
          <span>
            Mean of {s.metric.toLowerCase()} · {s.count.toLocaleString("en-US")}{" "}
            observations · {s.duration.toLowerCase()} samples
          </span>
          <small>
            AQS {s.code} · instrument {s.poc}
          </small>
        </div>
      ))}
      <p className="record-muted">
        The map shows one complete series per site and pollutant. Where several
        instruments qualify, it uses the one with the most observations.
        Negative values can occur near detection limits. Parts per billion of
        carbon and parts per billion of a compound are different units.
      </p>
      <a
        className="source-link"
        href="https://aqs.epa.gov/aqsweb/airdata/FileFormats.html"
        target="_blank"
        rel="noreferrer"
      >
        How EPA summarizes measurements <ArrowUpRight size={14} />
      </a>
    </>
  );
}
