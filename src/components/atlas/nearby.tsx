import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Crosshair,
  Factory,
  LocateFixed,
  MapPin,
  Search,
} from "lucide-react";
import {
  media,
  recordsHref,
  shortMass,
  type Medium,
  type Pin,
} from "@/lib/map/atlas-records";
import { distanceMiles } from "@/lib/map/atlas-projection";
import {
  pointLabel,
  searchPlaces,
  siteMatches,
  type SearchPoint,
  type PlaceIndex,
} from "@/lib/map/local-search";
import type { Facility } from "@/lib/map/tri-facilities";
import { preciseMass } from "./facility-detail";
import { PathEntry } from "./pathways";
import type { PathMode } from "@/lib/map/transport";

export function Finder({
  live,
  liveExample,
  monitor,
  demo,
  locate,
  gps,
  positioning,
  warning,
  pin,
  points,
  center,
  placeError,
}: {
  live?: PathMode;
  liveExample: () => void;
  monitor: () => void;
  demo: (mode: PathMode) => void;
  locate: (p: SearchPoint) => void;
  gps: () => void;
  positioning: boolean;
  warning: string;
  pin: () => void;
  points: PlaceIndex | null;
  center: () => void;
  placeError: boolean;
}) {
  const [query, setQuery] = useState("");
  const hits = searchPlaces(query, points);
  return (
    <>
      {live ? (
        <>
          <div className="eyebrow">Monitoring stations</div>
          <h2>Live readings</h2>
          <p>
            Find recent{" "}
            {live === "air" ? "air pollutants" : "water measurements"} near a
            place. The service receives coordinates rounded to 0.1 degrees.
            Station times and coverage vary.
          </p>
        </>
      ) : (
        <>
          <div className="eyebrow">Facility finder · 2024</div>
          <h2>What’s near me?</h2>
          <p>
            Choose a place to see what nearby facilities reported to EPA and
            trace possible paths through wind and rivers.
          </p>
        </>
      )}
      <label className="index-search">
        <Search size={16} />
        <input
          type="search"
          aria-label="Find a city or ZIP"
          placeholder="City, ZIP or latitude, longitude"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && hits.length) locate(hits[0]);
          }}
        />
      </label>
      {hits.map((p) => (
        <button
          className="atlas-list-row"
          key={pointLabel(p) + p.lng}
          onClick={() => locate(p)}
        >
          <MapPin size={15} />
          <span>{pointLabel(p)}</span>
          <ChevronRight size={15} />
        </button>
      ))}
      {placeError && (
        <p>
          Full town and ZIP search is unavailable. You can still drop a pin or
          use coordinates.
        </p>
      )}
      {!hits.length && query.trim().length >= 2 && (
        <p>
          {points || placeError
            ? "No match here. Try a nearby town, a five-digit ZIP or a map pin."
            : "Loading locations…"}
        </p>
      )}
      <button
        className="locate-action primary"
        onClick={gps}
        disabled={positioning}
      >
        <LocateFixed size={17} />
        {positioning ? "Finding your location…" : "Use my location"}
        <ArrowRight size={15} />
      </button>
      {warning && <p role="status">{warning}</p>}
      <button className="locate-action" onClick={pin}>
        <MapPin size={17} />
        Drop a pin on the globe <ArrowRight size={15} />
      </button>
      <button className="locate-action" onClick={center}>
        <Crosshair size={17} />
        Search the map center <ArrowRight size={15} />
      </button>
      {live ? (
        <button className="obs-demo" onClick={liveExample}>
          Try{" "}
          {live === "air" ? "Detroit air monitors" : "Des Moines water sensors"}{" "}
          <ArrowRight size={15} />
        </button>
      ) : (
        <>
          <button className="obs-demo" onClick={monitor}>
            Live air and water readings <ArrowRight size={15} />
          </button>
          <div className="flow-demo">
            <b>Try an example · Pittsburgh, PA</b>
            <PathEntry trace={demo} />
          </div>
        </>
      )}
      <p className="local-note">
        Location access is optional. Distances are calculated in your browser. A
        city or ZIP uses a Census reference point. Detailed satellite imagery
        requests map tiles from USGS.
      </p>
    </>
  );
}

export function ReportingList({
  monitor,
  trace,
  focus,
  county,
  nearby,
  source,
  loading,
  failed,
  retry,
  medium,
  setMedium,
  chemical,
  setChemical,
  radius,
  resize,
  limit,
  more,
  onSelect,
  other,
  setOther,
  otherCount,
  airCount,
  children,
  movePin,
  find,
  query,
  setQuery,
  order,
  setOrder,
}: {
  trace: (mode: PathMode) => void;
  focus: SearchPoint | null;
  county: Pin | null;
  nearby: Pin[];
  source: Facility[];
  loading: boolean;
  failed: boolean;
  retry: () => void;
  medium: Medium;
  setMedium: (m: Medium) => void;
  chemical: string;
  setChemical: (id: string) => void;
  radius: number;
  resize: (miles: number) => void;
  limit: number;
  more: () => void;
  onSelect: (p: Pin) => void;
  other: false | "records" | "air";
  airCount: number;
  setOther: (on: false | "records" | "air") => void;
  monitor?: () => void;
  otherCount: number;
  children: ReactNode;
  movePin: () => void;
  find: () => void;
  query: string;
  setQuery: (query: string) => void;
  order: "mass" | "distance";
  setOrder: (v: "mass" | "distance") => void;
}) {
  const options = useMemo(() => {
    const names = new Map<string, string>();
    for (const site of source) {
      if (
        county
          ? site.countyId !== county.id
          : !focus || distanceMiles(focus, site) > radius
      )
        continue;
      for (const c of site.chemicals) names.set(c.id, c.name);
    }
    return [...names].sort((a, b) => a[1].localeCompare(b[1]));
  }, [county, source, radius, focus]);
  const list = useMemo(() => {
    const items = nearby
      .filter((p) => !query.trim() || siteMatches(p.facility!, query))
      .map((p) => ({ pin: p, miles: focus ? distanceMiles(focus, p) : 0 }));
    if (focus && order === "distance") items.sort((a, b) => a.miles - b.miles);
    return items;
  }, [nearby, focus, order, query]);
  const total = list.reduce(
    (sum, { pin }) => sum + (pin.chemical ?? pin.facility!)[medium],
    0,
  );
  return (
    <>
      <div className="finder-kicker">
        <div className="eyebrow">
          {other === "air"
            ? "EPA AirData"
            : other
              ? "Other records"
              : "EPA TRI · 2024"}
        </div>
        <button className="text-button" onClick={find}>
          Change location
        </button>
      </div>
      <h2>{county?.name ?? focus?.name ?? "Nearby records"}</h2>
      {focus && (
        <>
          <div className="point-info">
            <span>
              {focus.kind === "zip"
                ? "ZIP area reference point"
                : focus.kind === "gps"
                  ? "Device location" +
                    (focus.accuracy
                      ? " · ±" + Math.ceil(focus.accuracy) + " m"
                      : "")
                  : focus.region || "Map pin"}{" "}
              · {focus.lat.toFixed(3)}°, {focus.lng.toFixed(3)}°
            </span>
            <button onClick={movePin}>
              <MapPin size={13} />
              Move pin
            </button>
          </div>
          <div
            className="media-tabs local-radius"
            role="group"
            aria-label="Search radius"
          >
            {[1, 5, 10, 25, 50, 100].map((n) => (
              <button
                key={n}
                aria-pressed={n === radius}
                onClick={() => resize(n)}
              >
                {n} mi
              </button>
            ))}
          </div>
          {monitor && (
            <button className="obs-demo" onClick={monitor}>
              Live air and water readings <ArrowRight size={15} />
            </button>
          )}
          <PathEntry trace={trace} />
          <div className="record-types">
            <button onClick={() => setOther(false)} aria-pressed={!other}>
              Facilities
            </button>
            <button
              onClick={() => setOther("air")}
              aria-pressed={other === "air"}
            >
              Air monitors ({airCount})
            </button>
            <button
              onClick={() => setOther("records")}
              aria-pressed={other === "records"}
            >
              Other records ({otherCount})
            </button>
          </div>
        </>
      )}
      {other && focus ? (
        <>
          {other === "air" ? (
            <p>
              {airCount} air monitoring stations within {radius} miles. Select a
              station for 2024 measurements. Distance alone cannot link a
              reading to a facility.
            </p>
          ) : (
            <p>
              {otherCount} matching records within {radius} miles. Water
              samples, permits and studies retain their original dates. Markers
              may be approximate.
            </p>
          )}
          {children}
        </>
      ) : failed ? (
        <>
          <p>Facility records couldn’t load.</p>
          <button className="open-rank" onClick={retry}>
            Retry
          </button>
        </>
      ) : loading ? (
        <p role="status">Loading facility reports…</p>
      ) : (
        <>
          <div className="local-total">
            <div>
              <strong>{list.length}</strong>
              <span>{list.length === 1 ? "facility" : "facilities"}</span>
            </div>
            <div title={preciseMass(total)}>
              <strong>{shortMass(total)}</strong>
              <span>
                {medium === "pounds"
                  ? "on-site total"
                  : media[medium] + " total"}
              </span>
            </div>
          </div>
          <div
            className="media-tabs"
            role="group"
            aria-label="Facility release pathway"
          >
            {(Object.keys(media) as Medium[]).map((m) => (
              <button
                aria-pressed={m === medium}
                onClick={() => setMedium(m)}
                key={m}
              >
                {media[m]}
              </button>
            ))}
          </div>
          <label className="local-select">
            <select
              aria-label="Filter nearby chemicals"
              value={chemical}
              onChange={(e) => setChemical(e.target.value)}
            >
              <option value="">All chemicals ({options.length})</option>
              {options.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div className="site-search">
            <label className="index-search">
              <Search size={15} />
              <input
                type="search"
                placeholder="Facility or TRI ID"
                aria-label="Filter facilities"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {focus && (
              <select
                aria-label="Sort facilities"
                value={order}
                onChange={(e) => setOrder(e.target.value as typeof order)}
              >
                <option value="distance">Nearest</option>
                <option value="mass">Most pounds</option>
              </select>
            )}
          </div>
          {focus && (
            <p className="matched-records">
              {list.length} matching records within {radius} miles. Distances
              are straight-line estimates.
            </p>
          )}
          {list.slice(0, limit).map(({ pin, miles }) => (
            <button
              key={pin.id}
              className="site-row"
              onClick={() => onSelect(pin)}
            >
              <Factory size={16} />
              <span>
                <b>{pin.name}</b>
                <small>
                  {focus ? miles.toFixed(2) + " mi · " : ""}
                  {pin.location} · <em>{pin.value}</em>
                </small>
                <small>
                  {pin.compounds.slice(0, 2).join(" · ")}
                  {pin.compounds.length > 2
                    ? " +" + (pin.compounds.length - 2)
                    : ""}
                </small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          {list.length > limit && (
            <button className="open-rank" onClick={more}>
              Show more facilities
            </button>
          )}
          {!list.length && (
            <p>
              No matching on-site releases here. Try a larger radius or clear a
              filter. A blank result cannot establish local safety.
            </p>
          )}
          <p className="local-note">
            Includes positive reported releases and disposal at covered
            facilities. Land includes underground injection. Mass and proximity
            alone can’t establish exposure or risk.
          </p>
        </>
      )}
      {focus && focus.kind !== "gps" && (
        <a className="source-link" href={recordsHref(focus)}>
          Advanced record explorer <ArrowUpRight size={14} />
        </a>
      )}
    </>
  );
}
