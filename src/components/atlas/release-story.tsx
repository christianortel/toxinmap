import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ChevronDown,
  CircleHelp,
  Droplet,
  LocateFixed,
  MapPin,
  Mountain,
  Pause,
  Play,
  Wind,
} from "lucide-react";
import { annualTotals, years, getAreas } from "@/lib/map/tri-history";
import { classes } from "@/lib/map/release-light";
import {
  fullMass,
  media,
  shortMass,
  type Medium,
  type Pin,
} from "@/lib/map/atlas-records";

export const pathKeys = ["land", "air", "water"] as const;
export const paths = {
  land: {
    name: "Land & injection",
    color: "#ff744a",
    Icon: Mountain,
    label: "pounds disposed of on land or sent to underground injection wells.",
  },
  air: {
    name: "Air",
    color: "#c7b2ff",
    Icon: Wind,
    label: "pounds of chemicals released into the air.",
  },
  water: {
    name: "Surface water",
    color: "#62c3f6",
    Icon: Droplet,
    label: "pounds of chemicals discharged to surface water.",
  },
};
export function describe(n: number) {
  const [scale, unit] =
    n >= 1e9
      ? ([1e9, "billion"] as const)
      : n >= 1e6
        ? ([1e6, "million"] as const)
        : n >= 1e3
          ? ([1e3, "thousand"] as const)
          : ([1, ""] as const);
  return {
    num:
      n > 0 && n < 0.01
        ? "<0.01"
        : (n / scale).toLocaleString("en-US", { maximumSignificantDigits: 3 }),
    unit,
  };
}

export function MassKey({ sites }: { sites: boolean }) {
  return (
    <div className="release-key">
      <span>Reported pounds by {sites ? "facility" : "county"}</span>
      <div className="key-dots">
        {classes.map((k, i) => (
          <div key={k.label}>
            <i
              style={{
                width: (i + 2) * 1.7,
                height: (i + 2) * 1.7,
                background: k.color,
                boxShadow: "0 0 " + (i + 2) + "px " + k.color + "99",
              }}
            />
            {k.label}
          </div>
        ))}
      </div>
    </div>
  );
}

type Totals = (typeof annualTotals)[number];
type OverviewProps = {
  find: () => void;
  year: number;
  totals: Totals;
  medium: Medium;
  onMedium: (m: Medium) => void;
  onInfo: () => void;
  scope: string;
  onScope: (scope: string) => void;
  states: string[];
  children: ReactNode;
  onRank: () => void;
};

export function Overview({
  find,
  year,
  totals,
  medium,
  onMedium,
  onInfo,
  scope,
  onScope,
  states,
  children,
  onRank,
}: OverviewProps) {
  const selected = totals[medium];
  const { num, unit } = describe(selected);
  const [daily, setDaily] = useState(false);
  const average =
    selected /
    (new Date(Date.UTC(year, 1, 29)).getUTCDate() === 29 ? 366 : 365);
  const dailyText = describe(average);
  return (
    <section className="release-story">
      <div className="story-kicker">
        <label>
          <MapPin size={14} />
          {scope || "United States"}
          <ChevronDown size={14} />
          <select
            value={scope}
            aria-label="Reporting area"
            onChange={(e) => onScope(e.target.value)}
          >
            <option value="">United States</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <span className="kicker-slash" /> <span>EPA TRI · {year}</span>
      </div>
      <div className="story-total">
        <button
          className={
            "big-mass " +
            ((daily ? dailyText.unit : unit) === "thousand" ? "long-unit" : "")
          }
          aria-label={daily ? "Show annual total" : "Show daily average"}
          title={fullMass(selected) + " per year · Click to change time scale"}
          onClick={() => setDaily(!daily)}
        >
          <strong key={daily ? "daily" : "annual"}>
            {daily ? dailyText.num : num}
          </strong>
          <em>{daily ? dailyText.unit : unit}</em>
        </button>
        <p>
          {medium === "pounds"
            ? "pounds of chemicals released or disposed of on-site."
            : paths[medium].label}
        </p>
        <button className="time-context" onClick={() => setDaily(!daily)}>
          {daily
            ? "Daily average · Show annual total"
            : medium === "pounds"
              ? totals.facilities.toLocaleString("en-US") +
                " reporting facilities"
              : "Annual total"}
          {!daily && <span>Daily average</span>}
        </button>
      </div>
      <button
        className="find-entry"
        aria-label="Find facilities near me"
        onClick={find}
      >
        <LocateFixed size={17} /> Find facilities near me{" "}
        <ArrowRight size={15} />
      </button>
      <div className="breakdown">
        <div className="story-heading">
          <h3>{daily ? "Annual pathways" : "Release pathways"}</h3>
          <button
            className="all-media"
            aria-label="Total"
            aria-pressed={medium === "pounds"}
            onClick={() => onMedium("pounds")}
          >
            All
          </button>
        </div>
        <div className="path-stacks">
          {pathKeys.map((m) => (
            <button
              key={m}
              tabIndex={-1}
              title={paths[m].name + " · " + fullMass(totals[m])}
              onClick={() => onMedium(m === medium ? "pounds" : m)}
              aria-label={"Filter by " + paths[m].name}
              style={{
                width: totals.pounds
                  ? (totals[m] / totals.pounds) * 100 + "%"
                  : 0,
                background: paths[m].color,
                opacity: medium === m || medium === "pounds" ? 1 : 0.32,
              }}
            />
          ))}
        </div>
        {pathKeys.map((m) => {
          const { name, Icon, color } = paths[m];
          return (
            <button
              className="pathway"
              key={m}
              aria-pressed={medium === m}
              aria-label={media[m]}
              onClick={() => onMedium(m === medium ? "pounds" : m)}
            >
              <Icon size={16} color={color} />
              <span>{name}</span>
              <b>{shortMass(totals[m])}</b>
              <small>
                {totals.pounds
                  ? ((100 * totals[m]) / totals.pounds).toFixed(1)
                  : "0"}
                %
              </small>
            </button>
          );
        })}
      </div>
      <div className="top-counties">
        <div className="story-heading">
          <h3>{daily ? "Annual hotspots" : "Release hotspots"}</h3>
          <button aria-label="How releases are ranked" onClick={onInfo}>
            <CircleHelp size={15} />
          </button>
        </div>
        {children}
        <button className="rank-link" onClick={onRank}>
          View all rankings <ArrowRight size={15} />
        </button>
      </div>
    </section>
  );
}

export function Timeline({
  year,
  playing,
  change,
  play,
}: {
  year: number;
  playing: boolean;
  change: (year: number) => void;
  play: () => void;
}) {
  return (
    <div className="atlas-timeline">
      <button
        aria-label={playing ? "Pause timeline" : "Play timeline"}
        title={playing ? "Pause timeline" : "Play 2015–2024 releases"}
        onClick={play}
        className="play-button"
      >
        {playing ? (
          <Pause size={16} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" />
        )}
      </button>
      <div
        className="timeline-steps"
        role="group"
        aria-label="EPA reporting year"
      >
        <div className="timeline-track">
          <span
            style={{
              width: (years.indexOf(year) / (years.length - 1)) * 100 + "%",
            }}
          />
        </div>
        {years.map((y) => (
          <button
            key={y}
            aria-pressed={y === year}
            aria-label={String(y)}
            onClick={() => change(y)}
            title={
              y + " · " + shortMass(annualTotals[y].pounds) + " nationwide"
            }
          >
            <i />
            <span>{y}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
export function SummaryTag({ pin }: { pin: Pin }) {
  const count = pin.area?.facilities;
  return count ? (
    <span className="summary-tag">
      {count} reporting {count === 1 ? "facility" : "facilities"}
    </span>
  ) : null;
}
export function CountyTrend({
  pin,
  medium,
  change,
}: {
  pin: Pin;
  medium: Medium;
  change: (year: number) => void;
}) {
  const data = useMemo(
    () =>
      years.map((year) => ({
        year,
        area: getAreas(year).find((a) => a.id === pin.id),
      })),
    [pin.id],
  );
  const peak = Math.max(1, ...data.map((d) => d.area?.[medium] ?? 0));
  const [preview, setPreview] = useState<number>();
  const here = data.find((d) => d.year === (preview ?? Number(pin.period)));
  return (
    <section className="county-trend">
      <h3>Reported pounds · {media[medium].toLowerCase()}</h3>
      <div className="trend-value">
        {here?.year}
        <b>{here?.area ? fullMass(here.area[medium]) : "No matching report"}</b>
      </div>
      <div
        className="trend-plot"
        onPointerLeave={() => setPreview(undefined)}
        onBlur={() => setPreview(undefined)}
      >
        {data.map(({ year, area }) => (
          <button
            key={year}
            onPointerEnter={() => setPreview(year)}
            onFocus={() => setPreview(year)}
            onClick={() => {
              if (area) change(year);
            }}
            aria-disabled={!area}
            aria-label={
              year +
              " · " +
              (area ? fullMass(area[medium]) : "No matching report")
            }
            aria-pressed={year === Number(pin.period)}
          >
            {area ? (
              <i style={{ height: Math.max(1, (area[medium] / peak) * 60) }} />
            ) : (
              <span>–</span>
            )}
            <small>{String(year).slice(2)}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
