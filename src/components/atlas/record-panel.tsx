import { AirObservations } from "./air-stations";
import { CountyTrend } from "./release-story";
import { CountyInventory } from "./chemical-book";
import { WildlifePhoto } from "./wildlife-photo";
import { ArrowUpRight, ChevronLeft, Link2, MapPin, X } from "lucide-react";
import {
  type Medium,
  type Pin,
  layers,
  massLabel,
  fullMass,
  recordsHref,
  shortMass,
} from "@/lib/map/atlas-records";
import { releaseMeta } from "@/lib/map/release-atlas";

export function RecordPanel({
  onStation,
  pollutant,
  onFacilities,
  pin,
  onChemical,
  onYear,
  minimize,
  medium,
  close,
  back,
  fly,
  share,
}: {
  onStation: () => void;
  pollutant: string;
  onFacilities: () => void;
  pin: Pin;
  onChemical: (id: string) => void;
  onYear: (year: number) => void;
  minimize: () => void;
  medium: Medium;
  close: () => void;
  back: () => void;
  fly: () => void;
  share: () => void;
}) {
  const { area, study, sample, layer } = pin;
  const color = layers[layer].color;
  return (
    <div className="atlas-panel atlas-record" aria-live="polite">
      <div className="atlas-heading">
        <button className="text-button" onClick={back}>
          <ChevronLeft size={16} /> Back
        </button>
        <button className="mobile-only fold-button" onClick={minimize}>
          View map
        </button>
        <button
          className="icon-button"
          onClick={close}
          aria-label="Close record"
        >
          <X size={18} />
        </button>
      </div>
      <div className="record-body">
        <div className="eyebrow" style={{ color }}>
          {study?.kind ?? layers[layer].label}
        </div>
        <h2>{pin.name}</h2>
        <div className="record-date">
          {area ? "EPA TRI" : pin.location} · {pin.period}
        </div>
        {area && (
          <>
            {pin.chemical && (
              <div className="selected-chemical">
                <b>{pin.chemical.name}</b>
                <p>
                  {fullMass(pin.chemical[medium])} · {massLabel(medium)}
                </p>
              </div>
            )}
            {pin.chemical && <h3>All county chemicals</h3>}
            <p className="mass-number">{fullMass(area[medium])}</p>
            <p className="record-muted">
              {massLabel(medium)} in {pin.period}. Across all media,{" "}
              {area.facilities}{" "}
              {area.facilities === 1
                ? "facility reported"
                : "facilities reported"}{" "}
              on-site releases or disposal here.
            </p>
            <div className="mass-bar">
              {(["air", "water", "land"] as const).map((key, i) => (
                <span
                  key={key}
                  style={{
                    width: (100 * area[key]) / area.pounds + "%",
                    background: ["#b294ff", "#67cafa", color][i],
                  }}
                />
              ))}
            </div>
            {(["air", "water", "land"] as const).map((key, i) => (
              <div className="record-fact" key={key}>
                <i style={{ background: ["#b294ff", "#67cafa", color][i] }} />
                {["Air", "Surface water", "Land & injection"][i]}
                <b>{fullMass(area[key])}</b>
              </div>
            ))}
            {pin.period === "2024" ? (
              <>
                <button
                  className="locate-action primary"
                  onClick={onFacilities}
                >
                  View reporting facilities <ArrowUpRight size={16} />
                </button>
                <CountyInventory
                  area={area.id}
                  medium={medium}
                  select={onChemical}
                />
              </>
            ) : (
              <>
                <h3>Top chemicals · all media</h3>
                {area.chemicals.map((c) => (
                  <div
                    className="record-fact"
                    key={c.fullName}
                    title={c.fullName}
                  >
                    <span>{c.name}</span>
                    <b>{shortMass(c.pounds)}</b>
                  </div>
                ))}
              </>
            )}
            {!pin.chemical && (
              <CountyTrend pin={pin} medium={medium} change={onYear} />
            )}
            <h3>Marker location</h3>
            <p>{area.leadingSite.name}</p>
            <p className="record-muted">
              The largest reporter here accounted for{" "}
              {shortMass(area.leadingSite.pounds)} across all media. The figures
              above cover the whole area. Reported mass alone cannot tell us who
              was exposed or how toxic a release was.
            </p>
          </>
        )}
        {study && (
          <>
            <WildlifePhoto id={pin.id} />
            <h3>
              {study.substance === "Cause unknown"
                ? "What the survey found"
                : study.substance}
            </h3>
            <p>{study.finding}</p>
            <h3>What remains uncertain</h3>
            <p className="record-muted">{study.limitation}</p>
            {study.kind === "Laboratory" && (
              <p className="record-muted">
                This study gives no reading for the surrounding area.
              </p>
            )}
          </>
        )}
        {pin.monitor && (
          <AirObservations pin={pin} pollutant={pollutant} locate={onStation} />
        )}
        {sample && (
          <>
            <h3>{pin.value}</h3>
            {pin.compounds.length > 0 && (
              <div className="compound-list">
                {pin.compounds.map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </div>
            )}
            <p>{sample.detail}</p>
            {layer !== "wastewater" && (
              <p className="record-muted">
                This historical sample describes one collection. It cannot
                establish current water quality or an effect on people or
                wildlife.
              </p>
            )}
          </>
        )}
        <a
          className="source-link"
          href={area ? releaseMeta.sourceUrl : pin.url}
          target="_blank"
          rel="noreferrer"
        >
          {study?.source ?? layers[layer].source}
          <ArrowUpRight size={15} />
        </a>
        {study?.secondaryUrl && (
          <a
            className="source-link"
            href={study.secondaryUrl}
            target="_blank"
            rel="noreferrer"
          >
            {study.secondaryLabel}
            <ArrowUpRight size={15} />
          </a>
        )}
        {area?.leadingSite.slug.startsWith("frs-") && (
          <a
            className="source-link"
            href={
              "https://echo.epa.gov/detailed-facility-report?fid=" +
              area.leadingSite.slug.slice(4)
            }
            target="_blank"
            rel="noreferrer"
          >
            Leading facility · EPA ECHO
            <ArrowUpRight size={15} />
          </a>
        )}
        <div className="record-footer">
          <button className="solid-button" onClick={fly}>
            <MapPin size={15} /> Center on map
          </button>
          <button className="text-button" onClick={share}>
            <Link2 size={15} />
            Copy record link
          </button>
          {pin.lng < -60 && pin.lat < 72 && (
            <a className="text-button" href={recordsHref(pin)}>
              Explore nearby records
              <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
