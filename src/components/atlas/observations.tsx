import {
  ArrowUpRight,
  ChevronRight,
  ChevronsUpDown,
  Download,
  Droplets,
  Factory,
  MapPin,
  RadioTower,
  RefreshCw,
  Wind,
} from "lucide-react";
import {
  ago,
  sameHourWind,
  isSurfaceWater,
  stamp,
  units,
  type Match,
} from "@/lib/observations/compare";
import { cardinal } from "@/lib/map/transport";
import type { Point, Station, Reading, Medium } from "@/lib/observations/types";
import type { Observations } from "./use-observations";
import type { SearchPoint } from "@/lib/map/local-search";
import "./observations.css";

function exportRows(o: Observations) {
  const quote = (v: unknown) => {
    let text = String(v ?? "");
    if (typeof v === "string" && /^[\s]*[-+@=]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const data = [
    [
      "Provider",
      "Reporting agency",
      "Status",
      "Station",
      "Station ID",
      "Station latitude",
      "Station longitude",
      "Parameter",
      "Code",
      "Value",
      "Unit",
      "Kind",
      "Qualifier",
      "Period",
      "Reading UTC",
      "Checked UTC",
      "Source",
    ],
    ...o.rows.flatMap(({ station: s, readings }) =>
      readings.map((r) => [
        o.medium === "air" ? "EPA AirNow" : "USGS",
        s.agency,
        o.medium === "air" ? "Preliminary" : (r.qualifier ?? "Check provider"),
        s.name,
        s.id,
        s.lat,
        s.lng,
        r.name,
        r.code,
        r.value,
        r.unit,
        r.kind,
        r.qualifier,
        r.period,
        r.time,
        o.feed.report?.checkedAt,
        r.url ?? s.url,
      ]),
    ),
  ];
  const blob = new Blob(
    ["\uFEFF" + data.map((row) => row.map(quote).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "toxinmap-" + o.medium + "-readings.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function Age({ reading: r, now }: { reading: Reading; now: number }) {
  const late = now - Date.parse(r.time) > 10800000;
  return (
    <span
      className={"obs-age" + (late ? " delayed" : "")}
      title={stamp(r.time)}
    >
      {late ? "Older · " : ""}
      {ago(r.time, now)}
    </span>
  );
}
export function MonitorSwitch({
  medium,
  change,
}: {
  medium: Medium;
  change: (m: Medium) => void;
}) {
  return (
    <div className="obs-switch" role="group" aria-label="Monitoring network">
      <button aria-pressed={medium === "air"} onClick={() => change("air")}>
        <Wind size={16} />
        Air
      </button>
      <button aria-pressed={medium === "water"} onClick={() => change("water")}>
        <Droplets size={16} />
        Water
      </button>
    </div>
  );
}
function Candidate({
  match: m,
  active,
  pick,
}: {
  match: Match;
  active: boolean;
  pick: () => void;
}) {
  return (
    <div className={"obs-candidate" + (active ? " chosen" : "")}>
      <button onClick={pick} aria-pressed={active}>
        <span className="obs-line">
          <strong>{m.name}</strong>
          <span>{m.miles.toFixed(1)} mi</span>
        </span>
        <span>
          {m.pollutant} ·{" "}
          {m.relation === "same"
            ? "same pollutant"
            : m.relation === "related"
              ? "related category"
              : "precursor"}
        </span>
        <span>
          {m.year} EPA {m.source} ·{" "}
          {m.pounds < 0.01
            ? "<0.01"
            : m.pounds.toLocaleString("en-US", {
                maximumFractionDigits: 2,
              })}{" "}
          lb/yr
        </span>
        {m.evidence && <span className="obs-evidence">{m.evidence}</span>}
      </button>
      {active && (
        <>
          <small>
            {m.source === "NEI"
              ? "EPA EIS " + m.id.split("-")[1]
              : "EPA TRI " + m.facility?.id}{" "}
            · {m.lat.toFixed(4)}, {m.lng.toFixed(4)}
          </small>
          <a href={m.url} target="_blank" rel="noreferrer">
            {m.source === "NEI"
              ? "EPA inventory lookup"
              : "Open facility report"}{" "}
            <ArrowUpRight size={13} />
          </a>
        </>
      )}
    </div>
  );
}
type Props = {
  o: Observations;
  focus: SearchPoint;
  radius: number;
  resize: (v: number) => void;
  move: () => void;
  change: () => void;
  inspect: (s: Station) => void;
  pick: (m: Match) => void;
  fit: (p: Point) => void;
  reports: () => void;
  annual: () => void;
  trace: () => void;
  siteError: boolean;
  sitesReady: boolean;
  retrySites: () => void;
};
export function ObservationsPanel({
  o,
  focus,
  radius,
  move,
  resize,
  change,
  inspect,
  pick,
  fit,
  reports,
  annual,
  trace,
  siteError,
  sitesReady,
  retrySites,
}: Props) {
  const { feed, rows, station, reading: r, medium, lookup } = o;
  const air = medium === "air";
  const icon = air ? <Wind size={14} /> : <Droplets size={14} />;
  const wind = station && r && air ? sameHourWind(station, r) : undefined;
  const needsTri = o.tri && (!o.nei || lookup.failed);
  const missing = needsTri && !sitesReady;
  const source = air ? "EPA AirNow" : "USGS";
  const age = feed.report && stamp(feed.report.checkedAt);
  const message = air
    ? "Hourly concentrations are preliminary. Times mark the start of each sample hour."
    : "USGS monitors outdoor water and wells. These readings cannot establish tap water quality.";
  return (
    <section className={"obs " + medium} aria-label="Latest measurements">
      <div className="obs-line">
        <div className="obs-label">
          {icon}
          {source} · {air ? "Preliminary" : "Sensor data"}
        </div>
        <button
          className="obs-refresh"
          disabled={feed.loading}
          onClick={feed.retry}
        >
          <RefreshCw size={13} />
          {feed.loading ? "Checking…" : "Refresh"}
        </button>
      </div>
      {!station && (
        <>
          <h2>Live readings</h2>
          <div className="obs-place">
            <button onClick={change}>
              <MapPin size={15} />
              <span>{focus.name || "Map pin"}</span>
              <ChevronsUpDown size={15} />
            </button>
            <button onClick={move}>Move pin</button>
          </div>
          <MonitorSwitch
            medium={medium}
            change={(m) => {
              o.setMedium(m);
              fit(focus);
            }}
          />
          <div
            className="obs-radius"
            role="group"
            aria-label="Sensor search radius"
          >
            {[10, 25, 50, 100].map((v) => (
              <button
                key={v}
                aria-pressed={v === radius}
                onClick={() => resize(v)}
              >
                {v} mi
              </button>
            ))}
          </div>
        </>
      )}
      {o.missingSeries && (
        <div className="obs-alert" role="status">
          The selected measurement is no longer in the latest report. Pick
          another station or refresh to check again.{" "}
          <button onClick={o.clear}>Dismiss</button>
        </div>
      )}
      {feed.failed && (
        <div className="obs-alert" role="status">
          {source} didn’t respond.{" "}
          {feed.report
            ? "Showing the last successful check."
            : "No current results are available."}{" "}
          <button onClick={feed.retry}>Try again</button>
        </div>
      )}
      {feed.loading && !feed.report && (
        <div role="status" className="obs-wait">
          Checking nearby {air ? "air" : "water"} stations…
        </div>
      )}
      {feed.report && !station && (
        <>
          {(o.options.length > 0 || o.filter) && (
            <label className="local-select">
              <select
                aria-label="Filter measured parameter"
                value={o.filter}
                onChange={(e) => o.setFilter(e.target.value)}
              >
                <option value="">All measured parameters</option>
                {!air && (
                  <option value="chemicals">Chemical measurements only</option>
                )}
                {o.filter &&
                  o.filter !== "chemicals" &&
                  !o.options.some((r) => r.code === o.filter) && (
                    <option value={o.filter}>
                      Selected parameter unavailable
                    </option>
                  )}
                {o.options.map((r) => (
                  <option value={r.code} key={r.code}>
                    {r.name}
                  </option>
                ))}
                {o.filter &&
                  o.filter !== "chemicals" &&
                  !o.options.some((r) => r.code === o.filter) && (
                    <option value={o.filter}>
                      Previous filter unavailable
                    </option>
                  )}
              </select>
            </label>
          )}
          <div className="obs-line obs-results">
            <strong>
              {rows.length} {rows.length === 1 ? "station" : "stations"} ·{" "}
              {rows.reduce((n, s) => n + s.readings.length, 0)} readings
            </strong>
            {rows.length > 0 && (
              <button
                onClick={() => exportRows(o)}
                title="Download filtered station readings"
              >
                <Download size={14} /> CSV
              </button>
            )}
          </div>
          <small>Checked {age} · refreshes every 10 min while open</small>
          {feed.report.partial && (
            <div className="obs-alert">
              Partial coverage. {feed.report.note}
            </div>
          )}
          <p>{message}</p>
          {rows.length === 0 ? (
            <div className="obs-empty">
              {o.all.length
                ? "No readings match this filter."
                : "No recent readings returned within " +
                  radius +
                  " miles."}{" "}
              A gap in monitoring tells us nothing about safety.
              {o.filter && (
                <button onClick={() => o.setFilter("")}>Clear filter</button>
              )}
              {radius < 100 && (
                <button
                  onClick={() =>
                    resize(radius === 10 ? 25 : radius === 25 ? 50 : 100)
                  }
                >
                  Expand search area
                </button>
              )}
            </div>
          ) : (
            rows.map(({ station: s, miles, readings }) => (
              <button className="obs-row" key={s.id} onClick={() => inspect(s)}>
                <span className="obs-line">
                  <strong>{s.name}</strong>
                  <span>
                    {miles.toFixed(1)} mi <ChevronRight size={13} />
                  </span>
                </span>
                {readings.slice(0, 3).map((r) => (
                  <span className="obs-metric" key={r.code}>
                    <span>{r.name}</span>
                    <b>{units(r)}</b>
                    <Age reading={r} now={feed.now} />
                  </span>
                ))}
                {readings.length > 3 && (
                  <span>+ {readings.length - 3} more</span>
                )}
                <small>
                  {s.agency || source}
                  {air ? " · EPA AirNow" : ""}
                </small>
              </button>
            ))
          )}
        </>
      )}
      {station && r && (
        <>
          <h2>{station.name}</h2>
          <small>
            {o.current!.miles.toFixed(1)} mi from {focus.name || "your pin"} ·{" "}
            {station.id}
          </small>
          <p>
            {station.agency || source}
            {air ? " · EPA AirNow" : ""}
          </p>
          <label className="local-select">
            <select
              aria-label="Station parameter"
              value={r.code}
              onChange={(e) => o.changeReading(e.target.value)}
            >
              {station.readings.map((v) => (
                <option key={v.code} value={v.code}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <div className="obs-reading">
            <div className="obs-line">
              <span>
                {r.kind === "indicator"
                  ? "Water indicator"
                  : air
                    ? "Ambient air"
                    : "Water sample"}
              </span>
              <Age reading={r} now={feed.now} />
            </div>
            <strong>
              {r.value === null ? "Unquantified" : String(r.value)}{" "}
              <span>{r.value !== null && r.unit}</span>
            </strong>
            <span>{stamp(r.time)}</span>
            <small>{[r.period, r.qualifier].filter(Boolean).join(" · ")}</small>
            {r.value !== null && r.value <= 0 && (
              <small>
                Zero and negative instrument values do not establish a
                detection.
              </small>
            )}
            <a href={r.url ?? station.url} target="_blank" rel="noreferrer">
              Source reading <ArrowUpRight size={13} />
            </a>
          </div>
          <p>{message}</p>
          <h3>
            <Factory size={15} /> Facility comparison
          </h3>
          {!o.eligible ? (
            <p>
              {r.kind === "indicator"
                ? "This indicator cannot identify a specific chemical. Select a chemical measurement to compare releases."
                : "A source comparison requires a positive, quantified reading."}
            </p>
          ) : !o.nei && !o.tri ? (
            <p>
              There’s no comparable pollutant category in this map’s facility
              inventories. A different substance with a similar name could be
              misleading.
            </p>
          ) : (
            <>
              <p>
                Within {radius} miles of the station. Annual inventories cannot
                establish who contributed at the time of a reading.
              </p>
              {air && r.code === "OZONE" && (
                <p>
                  Ozone forms in sunlight from nitrogen oxides and volatile
                  organic compounds. The facilities below report these
                  precursors.{" "}
                  <a
                    href="https://www.epa.gov/ground-level-ozone-pollution/ground-level-ozone-basics"
                    target="_blank"
                    rel="noreferrer"
                  >
                    EPA explanation
                  </a>
                </p>
              )}
              {air ? (
                <div className="obs-method">
                  {wind && wind.mph >= 2 ? (
                    <>
                      <b>
                        Wind from {cardinal(wind.from)} · {wind.mph.toFixed(1)}{" "}
                        mph
                      </b>{" "}
                      Measured at this station in the same hour. Sites within
                      30° of that bearing appear first. Conditions along the way
                      may differ.
                    </>
                  ) : (
                    <>
                      No matching same-hour wind above the 2 mph screening
                      threshold. Sorted by distance only.
                    </>
                  )}
                </div>
              ) : (
                <div className="obs-method">
                  {isSurfaceWater(station)
                    ? "Related 2024 surface-water reports only. A mapped downstream route passing within 0.5 mi is flagged. Proximity cannot confirm a shared waterway or intake."
                    : "Nearby surface-water reports only. This station is a well or lacks a confirmed surface-water type. No river path is inferred and the map does not model groundwater flow."}
                </div>
              )}
              {(lookup.pending || (missing && !siteError)) && (
                <p role="status">Comparing facility records…</p>
              )}
              {missing && siteError && (
                <button className="open-rank" onClick={retrySites}>
                  Retry facility inventory
                </button>
              )}
              {lookup.failed && (
                <button className="open-rank" onClick={lookup.retry}>
                  {air ? "Air inventory" : "River routes"} unavailable · Retry
                </button>
              )}
              {!missing &&
                !lookup.pending &&
                !lookup.failed &&
                !o.matches.length && (
                  <p>
                    No matching inventory entries in this radius. Unreported
                    sources and longer-distance transport remain possible.
                  </p>
                )}
              {o.matches.length > 0 && (
                <>
                  <div className="obs-key">
                    <i /> Station <i /> Facility · {o.matches.length}{" "}
                    {o.matches.length === 1 ? "entry" : "entries"}
                  </div>
                  {o.visible.map((m) => (
                    <Candidate
                      key={m.id}
                      match={m}
                      active={m.id === o.selected?.id}
                      pick={() => pick(m)}
                    />
                  ))}
                  {o.matches.length > 6 && (
                    <button
                      className="open-rank"
                      onClick={() => o.expand(!o.showAll)}
                    >
                      {o.showAll
                        ? "Show fewer"
                        : "Show all " + o.matches.length + " entries"}
                    </button>
                  )}
                  {o.showAll && o.matches.length > 100 && (
                    <small>Map shows the first 100 plus your selection.</small>
                  )}
                </>
              )}
              <p>
                {air
                  ? "Traffic, smoke and transported pollution can also contribute. NEI amounts are annual estimates."
                  : "Agriculture, wastewater and natural sources can also affect readings. TRI pounds and sensor concentrations have different units."}
              </p>
            </>
          )}
          <button className="locate-action" onClick={() => fit(station)}>
            <RadioTower size={15} />
            Center this station
          </button>
          <button className="locate-action" onClick={trace}>
            Explore {air ? "wind" : "river"} paths from TRI facilities{" "}
            <ChevronRight size={14} />
          </button>
          <small>
            Opens a separate scenario around this station. It cannot reconstruct
            this measurement.
          </small>
          {!air && (
            <a href={station.url} target="_blank" rel="noreferrer">
              Open full USGS station history <ArrowUpRight size={13} />
            </a>
          )}
          <small>Feed checked {age}.</small>
        </>
      )}
      <button className="locate-action" onClick={reports}>
        Facilities near the original pin <ChevronRight size={14} />
      </button>
      {air && (
        <button className="open-rank" onClick={annual}>
          Browse 2024 air averages
        </button>
      )}
      <p>
        Exact distances are computed here. The readings service receives a
        center rounded to 0.1°.{" "}
        <a href="/methodology" target="_blank" rel="noreferrer">
          Methods and limits
        </a>
      </p>
    </section>
  );
}
