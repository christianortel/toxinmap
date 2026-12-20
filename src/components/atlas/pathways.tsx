import { useMemo, useState, type PointerEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Crosshair,
  MapPin,
  Maximize2,
  Pause,
  Play,
  RotateCw,
  Waves,
  Wind,
} from "lucide-react";
import {
  cardinal,
  windTrace,
  type PathMode,
  type Trace,
} from "@/lib/map/transport";
import { distanceMiles } from "@/lib/map/atlas-projection";
import { pointLabel, type SearchPoint } from "@/lib/map/local-search";
import { shortMass, type Pin } from "@/lib/map/atlas-records";
import { preciseMass } from "./facility-detail";
import { type Transport, routeKey } from "./use-transport";

const mi = (n: number) =>
  n === 0 ? "0 mi" : n < 0.01 ? "<0.01 mi" : n.toFixed(n < 10 ? 2 : 1) + " mi";
const windLabel = (degrees: number) =>
  cardinal(degrees) + " → " + cardinal(degrees + 180);
const stamp = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
const gapLabel = (t: Trace) =>
  t.approach
    ? mi(t.approach.distanceMiles) + " from pin"
    : t.outlets
      ? "No mapped route"
      : t.points.length < 2
        ? "No movement"
        : "Moves away";
const timeText = (n: number) => {
  const m = Math.round(n * 60);
  return !m
    ? "under a minute"
    : (m >= 60 ? Math.floor(m / 60) + " hr " : "") +
        (m % 60 ? (m % 60) + " min" : "");
};
export function PathEntry({
  trace,
  air = true,
  water = true,
}: {
  trace: (m: PathMode) => void;
  air?: boolean;
  water?: boolean;
}) {
  if (!air && !water) return null;
  return (
    <div className="path-entry">
      {air && (
        <button onClick={() => trace("air")}>
          <Wind size={17} />
          Trace wind
          <ChevronRight size={14} />
        </button>
      )}
      {water && (
        <button onClick={() => trace("water")}>
          <Waves size={17} />
          Trace water
          <ChevronRight size={14} />
        </button>
      )}
    </div>
  );
}

function WindDial({ t }: { t: Transport }) {
  const wind = t.winds[0];
  const deg = wind?.from ?? 0;
  const change = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.x - box.width / 2,
      y = e.clientY - box.y - box.height / 2;
    if (Math.hypot(x, y) < 5) return;
    t.setFrom((Math.round((Math.atan2(x, -y) * 180) / Math.PI) + 360) % 360);
  };
  return (
    <div className="wind-input">
      <svg
        viewBox="0 0 106 106"
        className={t.forecast ? "forecast-dial" : ""}
        role={t.forecast ? "img" : "slider"}
        aria-label={
          t.forecast ? "Forecast wind direction" : "Wind from bearing"
        }
        aria-valuemin={t.forecast ? undefined : 0}
        aria-valuemax={t.forecast ? undefined : 359}
        aria-valuenow={t.forecast ? undefined : Math.round(deg) % 360}
        aria-valuetext={
          t.forecast
            ? undefined
            : (Math.round(deg) % 360) + " degrees from " + cardinal(deg)
        }
        tabIndex={t.forecast ? undefined : 0}
        onKeyDown={(e) => {
          if (t.forecast) return;
          const increment = e.shiftKey ? 15 : 1;
          if (
            [
              "ArrowRight",
              "ArrowUp",
              "ArrowLeft",
              "ArrowDown",
              "Home",
              "End",
            ].includes(e.key)
          ) {
            e.preventDefault();
            t.setFrom(
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? 359
                  : (deg +
                      (["ArrowRight", "ArrowUp"].includes(e.key)
                        ? increment
                        : -increment) +
                      360) %
                    360,
            );
          }
        }}
        onPointerDown={(e) => {
          if (!t.forecast) {
            e.currentTarget.setPointerCapture(e.pointerId);
            change(e);
          }
        }}
        onPointerMove={(e) => {
          if (!t.forecast && e.currentTarget.hasPointerCapture(e.pointerId))
            change(e);
        }}
      >
        <circle cx="53" cy="53" r="39" fill="#111d2a" stroke="#edf5ff36" />
        {Array.from({ length: 36 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + i * 10 + " 53 53)"}
            d={i % 9 ? "M53 16v3" : "M53 16v7"}
            stroke={i % 9 ? "#596472" : "#f8faff"}
          />
        ))}
        {["N", "E", "S", "W"].map((d, i) => (
          <text
            key={d}
            fill="#d2dcea"
            fontSize="10"
            x={[53, 101, 53, 5][i]}
            y={[10, 56, 104, 56][i]}
            textAnchor="middle"
          >
            {d}
          </text>
        ))}
        {!!wind?.mph && (
          <g transform={"rotate(" + deg + " 53 53)"}>
            <circle cx={53} cy={15} r={4.5} fill="#ffc06e" />
            <path
              d="M53 22v57m-8-9 8 10 8-10"
              stroke="#ffc06e"
              fill="none"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
        <circle
          cx="53"
          cy="53"
          r="4"
          fill="#101720"
          stroke="#fff"
          strokeWidth="1.5"
        />
      </svg>
      <div>
        <strong>{!wind?.mph ? "Calm" : windLabel(deg)}</strong>
        <span>
          {wind?.mph ? "From " + (Math.round(deg) % 360) + "° · " : ""}
          {Number((wind?.mph ?? 0).toFixed(1))} mph
        </span>
        {!t.forecast ? (
          <>
            <input
              type="range"
              min="0"
              max="40"
              step="1"
              aria-label="Wind speed in mph"
              value={t.speed}
              onChange={(e) => t.setSpeed(+e.target.value)}
            />
            <small>Drag the dial to turn the wind.</small>
          </>
        ) : (
          <small>First hour · 10 m above ground</small>
        )}
      </div>
    </div>
  );
}
function AirSettings({ t }: { t: Transport }) {
  const data = t.forecast ? t.met?.data : undefined;
  return (
    <div className="wind-settings">
      <div className="weather-choice">
        <button aria-pressed={!t.forecast} onClick={() => t.setForecast(false)}>
          Set wind
        </button>
        <button
          aria-pressed={t.forecast}
          onClick={() => {
            t.setForecast(true);
            if (!t.forecast) t.reload();
          }}
        >
          NWS forecast
        </button>
      </div>
      {(!t.forecast || data) && (
        <>
          <WindDial t={t} />
          {data && (
            <>
              <label className="wind-hour">
                Start · {stamp(data.hours[t.offset].time)}
                <input
                  type="range"
                  min="0"
                  max={24 - t.duration}
                  step="1"
                  aria-label="Forecast start hour"
                  value={t.offset}
                  onChange={(e) => t.setOffset(+e.target.value)}
                />
              </label>
              <div className="wind-strip">
                {t.winds.map((w, i) => (
                  <span
                    key={i}
                    title={
                      stamp(w.time) +
                      " · " +
                      Math.round(w.mph) +
                      " mph from " +
                      cardinal(w.from)
                    }
                  >
                    <ArrowRight
                      size={16}
                      style={{
                        transform: "rotate(" + (w.from + 90) + "deg)",
                        opacity: w.mph ? 1 : 0.2,
                      }}
                    />
                    {Math.round(w.mph)}
                  </span>
                ))}
              </div>
              <div className="weather-source">
                <a href={data.url} target="_blank" rel="noreferrer">
                  NWS issued · {stamp(data.updatedAt)}{" "}
                  <ArrowUpRight size={13} />
                </a>
                <button onClick={t.reload} aria-label="Refresh forecast">
                  <RotateCw size={14} />
                </button>
              </div>
            </>
          )}
          <div className="path-windows">
            <span>Trace for</span>
            {[1, 3, 6, 12].map((n) => (
              <button
                key={n}
                aria-pressed={t.duration === n}
                onClick={() => t.changeDuration(n)}
              >
                {n} hr
              </button>
            ))}
          </div>
        </>
      )}
      <small className="weather-note">
        {t.forecast
          ? "NWS uses one forecast point for this entire area."
          : "Forecast requests send your area rounded to 0.1° to the National Weather Service."}
      </small>
    </div>
  );
}

function Method({ mode }: { mode: PathMode }) {
  return (
    <details className="path-method">
      <summary>How to read these paths</summary>
      <p>
        One ring limits the search for facilities. The other shows your
        comparison distance. A smaller gap means a closer path on the map. It
        says nothing about dose, safety or the odds of exposure.
      </p>
      {mode === "air" ? (
        <>
          <p>
            A hypothetical parcel starts at each reporting site and follows the
            selected wind. Manual winds stay constant. The forecast uses one
            area’s hourly surface winds across the whole path. Wisps show the
            starting wind. Longer paths are especially uncertain.
          </p>
          <p>
            This omits stack height, terrain, turbulence, dispersion, deposition
            and chemical reactions. We don’t know when a facility released a
            chemical. These paths cannot reconstruct 2024 or predict air
            quality.
          </p>
          <a
            href="https://www.epa.gov/rsei/modeling-air-releases-rsei"
            target="_blank"
            rel="noreferrer"
          >
            How EPA models air releases <ArrowUpRight size={13} />
          </a>
        </>
      ) : (
        <>
          <p>
            We look for the receiving water reported to EPA on a USGS flowline
            within 3 miles of the site. A dotted gap to that line shows an
            offset. The exact outfall is unknown. We follow the main mapped
            downstream path up to 100 river miles in the contiguous U.S.
          </p>
          <p>
            Direction can change with tides or operations. The map omits
            tributary splits, seasonal flow, groundwater, water treatment,
            dilution, breakdown and travel times. A nearby river does not
            identify your tap water source.
          </p>
          <a
            href="https://doi.org/10.5066/P13IRYTB"
            target="_blank"
            rel="noreferrer"
          >
            USGS river network <ArrowUpRight size={13} />
          </a>
        </>
      )}
      <p>
        Animation shows direction only. Reports include annual pounds from
        covered facilities. Some records lack a route. A missing path cannot
        establish safety.
      </p>
      <a
        href="https://www.epa.gov/toxics-release-inventory-tri-program/tri-and-estimating-potential-risk"
        target="_blank"
        rel="noreferrer"
      >
        EPA guide to interpreting releases <ArrowUpRight size={13} />
      </a>
    </details>
  );
}

function ForecastPasses({
  t,
  focus,
  pin,
}: {
  t: Transport;
  focus: SearchPoint;
  pin: Pin;
}) {
  const data = t.met?.data;
  const { duration, tolerance } = t;
  const starts = useMemo(
    () =>
      data?.hours.slice(0, data.hours.length - duration + 1).map((w, i) => {
        const pass = windTrace(
          pin,
          focus,
          data.hours.slice(i, i + duration),
          tolerance,
        );
        return { time: w.time, pass, index: i };
      }) ?? [],
    [focus, pin, duration, tolerance, data],
  );
  if (!starts.length) return null;
  function compare(index: number) {
    // Keep the same facility in view when another site would rank first.
    t.select(t.scene?.active);
    t.setOffset(index);
  }
  const found = starts.filter((e) => e.pass.near);
  const best = starts
    .filter((e) => e.pass.approach)
    .sort(
      (a, b) => a.pass.approach!.distanceMiles - b.pass.approach!.distanceMiles,
    )[0];
  return (
    <section className="forecast-passes">
      <b>Compare forecast start times</b>
      <small>
        The {duration}-hour path passes within {tolerance} mi for {found.length}{" "}
        of {starts.length} start times. Green bars mark those times. Each bar
        starts one hour later.
      </small>
      <div
        className="pass-bars"
        role="group"
        aria-label="Hourly starts for the selected facility"
      >
        {starts.map(({ time, pass, index }) => {
          const label = stamp(time) + " · " + gapLabel(pass);
          return (
            <button
              key={time}
              onClick={() => compare(index)}
              title={label}
              aria-label={label}
              aria-pressed={index === t.offset}
              className={pass.near ? "near-pass" : ""}
            />
          );
        })}
      </div>
      <small>Selected start · {stamp(starts[t.offset].time)}</small>
      {best && (
        <button className="best-pass" onClick={() => compare(best.index)}>
          Closest pass · {mi(best.pass.approach!.distanceMiles)}{" "}
          <ArrowRight size={13} />
        </button>
      )}
    </section>
  );
}

function PathDetail({
  row,
  focus,
  mode,
  report,
  fit,
  t,
}: {
  row: Trace;
  focus: SearchPoint;
  mode: PathMode;
  report: (pin: Pin) => void;
  fit: () => void;
  t: Transport;
}) {
  const { pin, approach: a, river } = row;
  const name = pin.chemical?.name;
  const outlet = row.outlets?.find((o) => o.name === river?.receiving);
  const amount = outlet?.pounds ?? (pin.chemical ?? pin.facility!)[mode];
  return (
    <div className="path-detail">
      <b>{pin.name}</b>
      <span>
        {mi(distanceMiles(pin, focus))} from pin · {pin.location}
      </span>
      <p>
        {river ? (
          <>
            {river.name} · mapped start {mi(river.snapMiles)} from facility.
            {a &&
              (a.downstreamMiles < 0.01 ? (
                " The closest point is at the mapped start."
              ) : (
                <> The closest point is {mi(a.downstreamMiles)} downstream.</>
              ))}
          </>
        ) : mode === "water" ? (
          "No matching path. The receiving water may be unnamed, outside coverage or too far from the site."
        ) : a ? (
          <>
            The path passes within <strong>{mi(a.distanceMiles)}</strong> of
            your pin after {timeText(a.hours!)} in this scenario.
          </>
        ) : row.points.length > 1 ? (
          "This path never gets closer than its starting point."
        ) : (
          "The chosen wind is calm throughout this window."
        )}
      </p>
      {river && a && (
        <p>
          Closest gap to pin <strong>{mi(a.distanceMiles)}</strong>
        </p>
      )}
      {mode === "air" && t.forecast && (
        <ForecastPasses t={t} focus={focus} pin={pin} />
      )}
      <div className="path-pounds">
        {preciseMass(amount)} <span>· {name ?? "All chemicals"} · 2024</span>
      </div>
      <small>
        {outlet
          ? "Reported to " + outlet.name
          : mode === "water"
            ? "All surface waters at this site"
            : "Reported to air at this site"}
      </small>
      {!name && (
        <small>
          {(row.reportedChemicals ?? pin.compounds).slice(0, 3).join(" · ")}
          {(row.reportedChemicals ?? pin.compounds).length > 3
            ? " +" + ((row.reportedChemicals ?? pin.compounds).length - 3)
            : ""}
        </small>
      )}
      {!!row.outlets?.length && (
        <details>
          <summary>Reported waters ({row.outlets.length})</summary>
          {row.outlets.map((o) => (
            <small key={o.name}>
              {o.name} · {preciseMass(o.pounds)}
            </small>
          ))}
          <small>
            Available 2024 filings only. Revisions and rounding may affect
            totals.
          </small>
        </details>
      )}
      <button onClick={() => report(pin)} className="path-link">
        Chemicals &amp; effects <ArrowRight size={14} />
      </button>
      {row.points.length > 1 && (
        <div className="path-detail-controls">
          <button onClick={fit}>
            <Maximize2 size={13} /> Fit path
          </button>
          <button
            onClick={() => t.setIsolate(!t.isolate)}
            aria-pressed={t.isolate}
          >
            {t.isolate ? "Show other paths" : "Isolate path"}
          </button>
        </div>
      )}
    </div>
  );
}

export function PathPanel({
  t,
  focus,
  mode,
  radius,
  resize,
  changeMode,
  report,
  movePin,
  changeLocation,
  fit,
  show,
}: {
  t: Transport;
  focus: SearchPoint;
  mode: PathMode;
  radius: number;
  resize: (n: number) => void;
  changeMode: (m: PathMode) => void;
  report: (p: Pin) => void;
  movePin: () => void;
  changeLocation: () => void;
  fit: () => void;
  show: (t: Trace) => void;
}) {
  const [limit, setLimit] = useState(25);
  const air = mode === "air",
    active = t.scene?.active,
    routed = new Set(
      t.traces.filter((r) => r.points.length > 1).map((r) => r.pin.id),
    ).size;
  const near = new Set(t.traces.filter((r) => r.near).map((r) => r.pin.id))
    .size;
  return (
    <div className={"path-panel " + mode}>
      <div className="finder-kicker">
        <div className="eyebrow">Pathways · EPA TRI 2024</div>
        <button className="text-button" onClick={changeLocation}>
          Change location
        </button>
      </div>
      <h2>{pointLabel(focus)}</h2>
      {focus.name === "Facility location" && (
        <small>
          The pin starts at this site. Move it to the place you want to check.
        </small>
      )}
      <div className="path-controls">
        <label>
          Sites within{" "}
          <select
            aria-label="Facility search radius"
            value={radius}
            onChange={(e) => resize(+e.target.value)}
          >
            {[1, 5, 10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n} mi
              </option>
            ))}
          </select>
        </label>
        <button onClick={movePin}>
          <MapPin size={13} />
          Move pin
        </button>
      </div>
      {(focus.kind === "zip" || focus.kind === "place") && (
        <small>
          Distances use the {focus.kind === "zip" ? "ZIP area" : "town"}{" "}
          reference point.
        </small>
      )}
      <div className="path-switch">
        <button aria-pressed={air} onClick={() => changeMode("air")}>
          <Wind size={17} />
          Wind
        </button>
        <button aria-pressed={!air} onClick={() => changeMode("water")}>
          <Waves size={18} />
          River flow
        </button>
      </div>
      <label className="local-select">
        <select
          aria-label="Trace a chemical"
          value={t.substance}
          onChange={(e) => t.setChemical(e.target.value)}
        >
          <option value="">
            All {air ? "air" : "surface water"} chemicals ({t.chemicals.length})
          </option>
          {t.substance && !t.chemicals.some(([id]) => id === t.substance) && (
            <option value={t.substance}>
              No local reports for this chemical
            </option>
          )}
          {t.chemicals.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {air ? (
        <AirSettings t={t} />
      ) : (
        <p className="river-intro">
          Arrows follow mapped downstream flow. The dotted line from a site
          marks an approximate start. Tides and current speeds aren’t modeled.
        </p>
      )}
      <div className="path-warning">
        {air
          ? "Hypothetical air paths. Actual release times and concentrations are unknown."
          : "A river passing nearby does not establish a connection to your drinking water."}{" "}
        These paths cannot establish exposure.
      </div>
      <Method mode={mode} />
      {t.error ? (
        <div className="path-message" role="alert">
          {t.error} <button onClick={t.reload}>Retry</button>
        </div>
      ) : t.loading ? (
        <p role="status">
          {air
            ? "Getting hourly NWS winds…"
            : "Matching reported waters to USGS flowlines…"}
        </p>
      ) : !t.pins.length ? (
        <p role="status">
          No matching {air ? "air" : "surface water"} reports in this radius.
          Try a larger area or another chemical.
        </p>
      ) : (
        <>
          <div className="path-result" aria-live="polite">
            <div>
              <strong>
                {near} of {t.pins.length} sites
              </strong>
              <span>with paths passing within</span>
            </div>
            <select
              aria-label="Distance from path to pin"
              value={t.tolerance}
              onChange={(e) => t.setTolerance(+e.target.value)}
            >
              {[0.25, 0.5, 1, 2, 5].map((n) => (
                <option value={n} key={n}>
                  {n} mi
                </option>
              ))}
            </select>
          </div>
          {!air && (
            <small>
              {routed} of {t.pins.length} sites have a mapped route. Unmatched
              reports remain in the list.
            </small>
          )}
          {active && (
            <PathDetail
              row={active}
              t={t}
              focus={focus}
              mode={mode}
              report={report}
              fit={fit}
            />
          )}
          <h3>Facilities by closest pass</h3>
          <small>
            Showing {t.scene?.tracks.filter((p) => p.points.length > 1).length}{" "}
            paths on the globe. Select a row to focus it. Pounds are 2024
            {air
              ? " air totals."
              : " releases to the listed water, or site totals for unmatched reports."}
          </small>
          {t.traces.slice(0, limit).map((row) => (
            <button
              key={routeKey(row)}
              aria-pressed={row === active}
              className="path-row"
              onClick={() => show(row)}
            >
              <span>
                <b>{row.pin.name}</b>
                <em>
                  {row.river?.name ?? row.pin.location} ·{" "}
                  {shortMass(
                    row.outlets?.find((o) => o.name === row.river?.receiving)
                      ?.pounds ?? (row.pin.chemical ?? row.pin.facility!)[mode],
                  )}
                </em>
                <small className={row.near ? "within" : ""}>
                  {gapLabel(row)}
                </small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          {limit < t.traces.length && (
            <button className="open-rank" onClick={() => setLimit(limit + 25)}>
              Show more paths
            </button>
          )}
        </>
      )}
    </div>
  );
}
export function PathKey({
  t,
  recenter,
}: {
  t: Transport;
  recenter: () => void;
}) {
  const scene = t.scene!;
  const air = scene.mode === "air",
    w = scene.wind,
    Icon = air ? Wind : Waves;
  return (
    <div className={"path-key " + scene.mode}>
      <Icon size={19} />
      <span>
        <b>
          {air
            ? t.forecast
              ? "NWS wind scenario"
              : "Manual wind scenario"
            : "Downstream paths"}
        </b>
        <small>
          {t.loading
            ? "Loading…"
            : t.error
              ? "Data unavailable"
              : air
                ? w?.mph
                  ? windLabel(w.from) +
                    " · " +
                    Number(w.mph.toFixed(1)) +
                    " mph · " +
                    t.duration +
                    " hr"
                  : "Calm at start"
                : "USGS · Flow direction only"}
        </small>
      </span>
      <button
        aria-label={t.paused ? "Play paths" : "Pause paths"}
        title={t.paused ? "Play paths" : "Pause paths"}
        onClick={() => t.pause(!t.paused)}
      >
        {t.paused ? <Play size={16} /> : <Pause size={16} />}
      </button>
      <button
        aria-label="Recenter on pin"
        title="Recenter on pin"
        onClick={recenter}
      >
        <Crosshair size={17} />
      </button>
    </div>
  );
}
