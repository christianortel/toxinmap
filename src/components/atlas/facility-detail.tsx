import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Factory,
  Fish,
  HeartPulse,
  Link2,
  MapPin,
  X,
} from "lucide-react";
import { useState } from "react";
import { humanEffects } from "@/data/human-effects";
import { wildlifeEffects } from "@/data/wildlife-effects";
import { facilitySource } from "@/lib/map/local-search";
import type { Facility, FacilityChemical } from "@/lib/map/tri-facilities";
import { media, type Medium } from "@/lib/map/atlas-records";
import type { CountyChemical } from "@/lib/map/chemical-index";
import { paths, pathKeys } from "./release-story";

export function preciseMass(n: number) {
  if (n > 0 && n < 0.000001) return n.toPrecision(3) + " lb";
  return (
    n.toLocaleString("en-US", { maximumFractionDigits: n >= 0.001 ? 3 : 9 }) +
    " lb"
  );
}
export function SiteAmounts({ value }: { value: Facility | FacilityChemical }) {
  const split = "fugitive" in value;
  return (
    <div className="site-amounts">
      <div className="mass-bar">
        {pathKeys.map((m) => (
          <span
            key={m}
            style={{
              width: (value[m] / value.pounds) * 100 + "%",
              background: paths[m].color,
            }}
          />
        ))}
      </div>
      {pathKeys.map((m) => {
        const { Icon, color, name } = paths[m];
        return (
          <div key={m}>
            <div className="record-fact">
              <Icon color={color} size={15} />
              {name}
              <b>{preciseMass(value[m])}</b>
            </div>
            {split && m === "land" && value.injection > 0 && (
              <small>
                Includes {preciseMass(value.injection)} injected underground
              </small>
            )}
            {split && m === "air" && value.air > 0 && (
              <small>
                Stack {preciseMass(value.stack)} · Fugitive{" "}
                {preciseMass(value.fugitive)}
              </small>
            )}
          </div>
        );
      })}
    </div>
  );
}
type Effect = { text: string; url: string; source: string };
const hasCAS = (c: CountyChemical) => /^\d{2,7}-\d{2}-\d$/.test(c.cas);
function EffectCard({
  people,
  entry,
  c,
}: {
  people: boolean;
  entry?: Effect;
  c: CountyChemical;
}) {
  const Icon = people ? HeartPulse : Fish;
  const fallback = people
    ? "https://pubchem.ncbi.nlm.nih.gov/#query=" +
      encodeURIComponent(hasCAS(c) ? c.cas : c.fullName)
    : "https://cfpub.epa.gov/ecotox/";
  return (
    <section className={"effect-card " + (people ? "people" : "animals")}>
      <h3>
        <Icon size={17} />
        {people ? "People" : "Wildlife"}
      </h3>
      <p>
        {entry?.text ??
          "We haven’t reviewed a substance-specific summary for this category. Missing evidence here doesn’t establish safety."}
      </p>
      <a target="_blank" rel="noreferrer" href={entry?.url ?? fallback}>
        {entry?.source ?? (people ? "Search NIH PubChem" : "Search EPA ECOTOX")}{" "}
        <ArrowUpRight size={13} />
      </a>
    </section>
  );
}
export function Effects({ c }: { c: CountyChemical }) {
  return (
    <div className="effects">
      <p className="hazard-note">
        These are potential effects of exposure. The dose, route, chemical form
        and duration matter. Reported pounds and distance alone can’t tell us
        who was exposed or whether harm occurred. Annual pounds can’t be
        compared directly with a concentration in water.
      </p>
      <EffectCard people c={c} entry={humanEffects[c.id]} />
      <EffectCard people={false} c={c} entry={wildlifeEffects[c.id]} />
    </div>
  );
}
export function SiteDetail({
  trace,
  site,
  substance,
  onSubstance,
  back,
  close,
  fly,
  share,
  minimize,
  onMap,
  medium,
  neighbors,
  onSite,
  distance,
}: {
  trace: React.ReactNode;
  site: Facility;
  substance: string;
  onSubstance: (id: string) => void;
  back: () => void;
  close: () => void;
  fly: () => void;
  share: () => void;
  minimize: () => void;
  onMap: (id: string) => void;
  medium: Medium;
  neighbors: Facility[];
  onSite: (site: Facility) => void;
  distance?: number;
}) {
  const [term, setTerm] = useState("");
  const [path, setPath] = useState(medium);
  const c = site.chemicals.find((x) => x.id === substance);
  const displayed = site.chemicals
    .filter(
      (x) =>
        x[path] > 0 &&
        (
          x.fullName +
          " " +
          x.name +
          " " +
          x.triId +
          " " +
          x.cas +
          (x.pfas ? " PFAS" : "")
        )
          .toLowerCase()
          .includes(term.trim().toLowerCase()),
    )
    .sort((a, b) => b[path] - a[path]);
  const zip =
    site.zip.length === 9
      ? site.zip.slice(0, 5) + "-" + site.zip.slice(5)
      : site.zip;
  return (
    <div className="atlas-panel atlas-record site-record">
      <div className="atlas-heading">
        <button
          className="text-button"
          onClick={() => (c ? onSubstance("") : back())}
        >
          <ArrowLeft size={15} />
          {c ? "Facility" : "Back"}
        </button>
        <button className="mobile-only fold-button" onClick={minimize}>
          View map
        </button>
        <button
          className="icon-button"
          onClick={close}
          aria-label="Close facility"
        >
          <X size={18} />
        </button>
      </div>
      <div className="record-body">
        <div className="eyebrow">
          <Factory size={14} /> EPA TRI · 2024 · {c ? "Chemical" : "Facility"}
        </div>
        <h2>{c?.name ?? site.name}</h2>
        {c ? (
          <>
            <div className="record-date">
              {site.name} · {site.city}, {site.state}
            </div>
            {c.name !== c.fullName && (
              <p className="formal-name">{c.fullName}</p>
            )}
            <div className="chem-code">
              {hasCAS(c) ? "CAS " + c.cas : "EPA category " + c.triId}
              {c.pfas && " · PFAS"}
            </div>
          </>
        ) : (
          <>
            <p className="site-address">
              {site.street}
              <br />
              {site.city}, {site.state} {zip}
            </p>
            <div className="record-date">
              {site.industry}
              {distance !== undefined && (
                <> · {distance.toFixed(2)} mi from search point</>
              )}
            </div>
          </>
        )}
        <div className="site-figure">
          <strong>{preciseMass((c ?? site).pounds)}</strong>
          {c?.triId === "N150" && (
            <span>
              Reported as{" "}
              {(c.pounds * 453.59237).toLocaleString("en-US", {
                maximumFractionDigits: 3,
              })}{" "}
              grams
            </span>
          )}
          <span>
            {c ? "This chemical" : "All chemicals"} · Released or disposed of
            on-site
          </span>
        </div>
        <SiteAmounts value={c ?? site} />
        {trace}
        {c && c.air > 0 && (
          <details className="air-explainer">
            <summary>What do stack and fugitive mean?</summary>
            <p>
              Stack emissions leave through a stack, duct or vent. Fugitive
              emissions escape through other paths, such as equipment leaks or
              evaporation from an open tank.
            </p>
          </details>
        )}
        {c ? (
          <>
            <Effects c={c} />
            <button className="open-rank" onClick={() => onMap(c.id)}>
              Map this chemical nationwide <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <>
            <h3 className="site-inventory-title">
              Reported chemicals <span>{site.chemicals.length}</span>
            </h3>
            <p className="record-muted">
              Select a chemical for the release breakdown and possible effects
              on people and wildlife.
            </p>
            <div
              className="media-tabs"
              role="group"
              aria-label="Filter site chemicals"
            >
              {(Object.keys(media) as Medium[]).map((m) => (
                <button
                  aria-pressed={m === path}
                  onClick={() => setPath(m)}
                  key={m}
                >
                  {media[m]}
                </button>
              ))}
            </div>
            {site.chemicals.length > 5 && (
              <input
                className="list-search"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                aria-label="Filter facility chemicals"
                placeholder="Filter by name, CAS or PFAS"
              />
            )}
            {displayed.map((item) => (
              <button
                className="site-substance"
                key={item.id}
                onClick={() => onSubstance(item.id)}
              >
                <span>{item.name}</span>
                <b>{preciseMass(item[path])}</b>
                <ChevronRight size={15} />
              </button>
            ))}
            {!displayed.length && <p>No matching releases for that filter.</p>}
            {neighbors.length > 0 && (
              <>
                <h3>Other reports at these coordinates</h3>
                {neighbors.map((s) => (
                  <button
                    key={s.id}
                    className="site-substance"
                    onClick={() => onSite(s)}
                  >
                    {s.name} <ChevronRight size={15} />
                  </button>
                ))}
              </>
            )}
          </>
        )}
        <div className="report-reference">
          <span>TRI ID · {site.id}</span>
          <a
            className="source-link"
            href={facilitySource(site)}
            target="_blank"
            rel="noreferrer"
          >
            EPA 2024 forms <ArrowUpRight size={15} />
          </a>
          {site.frs && (
            <a
              className="source-link"
              href={
                "https://echo.epa.gov/detailed-facility-report?fid=" + site.frs
              }
              target="_blank"
              rel="noreferrer"
            >
              EPA compliance history <ArrowUpRight size={15} />
            </a>
          )}
          <p className="record-muted">
            Reported site coordinates may differ from individual stacks and
            outfalls. EPA may revise filings. Totals and components can differ
            slightly due to rounding.
          </p>
        </div>
        <div className="record-footer">
          <button className="solid-button" onClick={fly}>
            <MapPin size={15} />
            Center on facility
          </button>
          <button className="text-button" onClick={share}>
            <Link2 size={15} />
            Copy record link
          </button>
        </div>
      </div>
    </div>
  );
}
