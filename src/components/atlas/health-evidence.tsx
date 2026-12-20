import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Play,
  Pause,
  ChevronRight,
  ChevronLeft,
  Factory,
  Waves,
  RadioTower,
  Zap,
} from "lucide-react";
import {
  palette,
  rate,
  type HealthView,
  type EvidenceSection,
} from "./use-evidence";
import type { Pin } from "@/lib/map/atlas-records";
import "./health-evidence.css";

type Props = {
  view: HealthView;
  choose: (id: string) => void;
  switchTo: (section: EvidenceSection) => void;
  nearby: (pin: Pin, mode: "live" | "reports") => void;
  releases: (code: string) => void;
  samples: () => void;
};
type County = {
  name: string;
  fips: string;
  rates: Record<string, number | null>;
  ci: Record<string, [number, number] | null>;
};
let dataset: Promise<Record<string, County[]>> | undefined;
function getCounties() {
  return (dataset ??= fetch("/data/county-cancer.json")
    .then((response) => {
      if (!response.ok) throw Error("Unavailable");
      return response.json() as Promise<Record<string, County[]>>;
    })
    .catch((e) => {
      dataset = undefined;
      throw e;
    }));
}
function interval(ci: number[] | null) {
  return ci ? "95% confidence interval " + ci.map(rate).join("–") : "";
}
function CountyRate({ state, site }: { state: string; site: string }) {
  const [counties, setCounties] = useState<County[] | null>(null);
  const [id, setId] = useState("");
  useEffect(() => {
    let active = true;
    getCounties()
      .then((data) => {
        if (active) setCounties(data[state] ?? []);
      })
      .catch(() => {
        if (active) setCounties([]);
      });
    return () => {
      active = false;
    };
  }, [state]);
  const c = counties?.find((c) => c.fips === id);
  return (
    <div className="health-county">
      <div className="health-kicker">County data · 2019–2023 combined</div>
      {!counties ? (
        <p>Loading counties…</p>
      ) : !counties.length ? (
        <p>County figures unavailable.</p>
      ) : (
        <select
          aria-label="County"
          value={id}
          onChange={(e) => setId(e.target.value)}
        >
          <option value="">Choose a county</option>
          {counties.map((c) => (
            <option key={c.fips} value={c.fips}>
              {c.name}
            </option>
          ))}
        </select>
      )}
      {c && (
        <p>
          {c.rates[site] == null ? (
            "CDC did not publish this rate."
          ) : (
            <>
              <strong>{rate(c.rates[site])}</strong> per 100,000 a year
              <br />
              {interval(c.ci[site])}
            </>
          )}
        </p>
      )}
      <p>
        County rates pool five years. The year slider changes only the state and
        U.S. figures.
      </p>
    </div>
  );
}

function Trend({
  values,
  national,
  ix,
  code,
}: {
  values: (number | null)[];
  national: (number | null)[];
  ix: number;
  code: string;
}) {
  const numbers = values.concat(national).filter((v): v is number => v != null);
  const low = Math.min(...numbers),
    high = Math.max(...numbers);
  const x = (i: number) => 39 + (i * 248) / (values.length - 1);
  const y = (n: number) => 10 + (70 * (high - n)) / (high - low || 1);
  const series = code === "US" ? [values] : [national, values];
  return (
    <svg
      className="health-trend"
      viewBox="0 0 295 103"
      role="img"
      aria-label={
        code +
        " new cases per 100,000 from 1999 to 2023. Use the year slider to read each value."
      }
    >
      {[low, (low + high) / 2, high].map((n, i) => (
        <g key={i}>
          <line x1="39" x2="287" y1={y(n)} y2={y(n)} stroke="#ffffff24" />
          <text x="0" y={y(n) + 4}>
            {rate(n)}
          </text>
        </g>
      ))}
      <line
        x1={x(ix)}
        x2={x(ix)}
        y1="4"
        y2="86"
        stroke="#eaf6ff88"
        strokeDasharray="3 3"
      />
      {series.map((row, i) => {
        const main = i === series.length - 1;
        const color = main ? "#7eeace" : "#9dbbf6";
        const d = row
          .map((v, j) =>
            v == null
              ? ""
              : (j === 0 || row[j - 1] == null ? "M" : "L") + x(j) + " " + y(v),
          )
          .join(" ");
        return (
          <g key={i}>
            <path
              stroke={color}
              fill="none"
              strokeWidth={main ? 2.4 : 1.8}
              strokeDasharray={main ? undefined : "4 3"}
              d={d}
            />
            {row.map((v, j) =>
              v != null &&
              (j === ix || (row[j - 1] == null && row[j + 1] == null)) ? (
                <circle
                  key={j}
                  cx={x(j)}
                  cy={y(v)}
                  r={j === ix ? 4 : 2}
                  fill={color}
                  stroke="#102b31"
                />
              ) : null,
            )}
          </g>
        );
      })}
      {[0, 8, 16, 24].map((i) => (
        <text key={i} textAnchor={i === 24 ? "end" : "middle"} x={x(i)} y="100">
          {1999 + i}
        </text>
      ))}
    </svg>
  );
}

function Incidence({
  view: v,
  choose,
  releases,
}: Pick<Props, "view" | "choose" | "releases">) {
  const { registry, selected, site, index, year, extent } = v;
  if (!registry)
    return (
      <p role="status">
        {v.failed
          ? "Couldn’t load the cancer registry. Refresh to try again."
          : "Loading cancer statistics…"}
      </p>
    );
  const code = selected?.id ?? "US";
  const record = registry.states[code];
  const values = record.rates[site],
    national = registry.states.US.rates[site];
  const count = record.count[site][index],
    ci = record.ci[site][index];
  function showYear(y: number) {
    v.setPlaying(false);
    v.setPeriod(y);
  }
  return (
    <>
      <div className="health-kicker">
        U.S. Cancer Statistics · CDC &amp; NCI
      </div>
      <h2>Cancer incidence</h2>
      <div className="health-selects">
        <select
          aria-label="State"
          value={code}
          onChange={(e) =>
            choose(e.target.value === "US" ? "" : e.target.value)
          }
        >
          {Object.entries(registry.states).map(([id, s]) => (
            <option key={id} value={id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Cancer type"
          value={site}
          onChange={(e) => v.setSite(e.target.value)}
        >
          {registry.sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id === "all" ? "All cancers" : s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="health-chart">
        <div className="health-rate">
          <div>
            <span>
              {code} · {year}
            </span>
            <strong>{rate(values[index])}</strong>
          </div>
          {code !== "US" && (
            <div>
              <span>U.S. · {year}</span>
              <strong>{rate(national[index])}</strong>
            </div>
          )}
        </div>
        <p>New cases per 100,000 people, age-adjusted</p>
        <Trend values={values} national={national} code={code} ix={index} />
        <div className="health-time">
          <button
            onClick={v.togglePlay}
            aria-label={v.playing ? "Pause years" : "Play years"}
          >
            {v.playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button
            disabled={!index}
            aria-label="Previous diagnosis year"
            onClick={() => showYear(year - 1)}
          >
            <ChevronLeft size={15} />
          </button>
          <input
            type="range"
            aria-label="Diagnosis year"
            min={registry.years[0]}
            max={registry.years.at(-1)}
            step="1"
            value={year}
            onChange={(e) => showYear(e.target.valueAsNumber)}
          />
          <button
            disabled={year === registry.years.at(-1)}
            aria-label="Next diagnosis year"
            onClick={() => showYear(year + 1)}
          >
            <ChevronRight size={15} />
          </button>
          <strong>{year}</strong>
        </div>
        {values[index] != null ? (
          <p>
            {count != null && (
              <>
                {count.toLocaleString("en-US")} diagnoses · {record.name}
                <br />
              </>
            )}
            {interval(ci)}
          </p>
        ) : (
          <p>This rate was withheld or unavailable.</p>
        )}
      </div>
      <div className="health-scale">
        <span>{rate(extent[0])}</span>
        <div>
          {palette.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </div>
        <span>{rate(extent[1])}</span>
      </div>
      <p>
        State rates use the same scale across all years for this cancer. Gray
        means unavailable.
      </p>
      <p className="health-note">
        Screening disruptions affected 2020 diagnoses. These rates alone cannot
        establish a cancer cluster or identify a pollution source.
      </p>
      {code !== "US" ? (
        <>
          <CountyRate state={code} site={site} key={code} />
          <button className="health-link" onClick={() => releases(code)}>
            <Factory size={16} />
            Explore {code} releases in 2024
            <ChevronRight size={14} />
          </button>
        </>
      ) : (
        <p>Select a state on the globe or in the menu for county figures.</p>
      )}
      <details>
        <summary>Sources and interpretation</summary>
        <p>
          All ages, sexes and racial groups combined, adjusted to the 2000 U.S.
          standard population. National rates cover qualifying registries each
          year. Small counts may be withheld. Gaps indicate unpublished rates.
        </p>
        <a href={registry.source} target="_blank" rel="noreferrer">
          U.S. Cancer Statistics · June 2026 <ArrowUpRight size={13} />
        </a>
        <a
          href="https://www.cdc.gov/united-states-cancer-statistics/technical-notes/guidance.html"
          target="_blank"
          rel="noreferrer"
        >
          CDC regional comparisons <ArrowUpRight size={13} />
        </a>
      </details>
    </>
  );
}
function ResearchSummary({ topic }: { topic: string }) {
  return (
    <div className="health-insight">
      {topic !== "Ovarian reserve" && (
        <>
          <div className="health-kicker">Global study review · 1973–2018</div>
          <p>
            A review of 223 studies estimated declines of{" "}
            <strong>51.6% in mean sperm concentration</strong> and{" "}
            <strong>62.3% in total sperm count</strong> among men unselected for
            fertility. Those estimates cannot identify a cause or describe any
            one town.
          </p>
          <a
            href="https://pubmed.ncbi.nlm.nih.gov/36377604/"
            target="_blank"
            rel="noreferrer"
          >
            Levine et al. · 2023 <ArrowUpRight size={13} />
          </a>
        </>
      )}
      {topic !== "Semen quality" && (
        <>
          <p>
            Hormone levels and follicle counts can help estimate ovarian
            reserve. They cannot measure regional egg production or predict an
            individual’s fertility.
          </p>
          <a
            href="https://www.asrm.org/practice-guidance/practice-committee-documents/testing-and-interpreting-measures-of-ovarian-reserve-a-committee-opinion-2020/"
            target="_blank"
            rel="noreferrer"
          >
            ASRM guidance <ArrowUpRight size={13} />
          </a>
        </>
      )}
    </div>
  );
}
export function CancerPlayback({ view: v }: { view: HealthView }) {
  if (!v.registry || v.section !== "cancer") return null;
  return (
    <section
      className="mobile-only health-playback"
      aria-label="Cancer map timeline"
    >
      <div>
        {v.registry.sites.find((s) => s.id === v.site)?.name} &middot; per
        100,000
      </div>
      <div className="health-time">
        <button
          aria-label={v.playing ? "Pause map animation" : "Play map animation"}
          onClick={v.togglePlay}
        >
          {v.playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <input
          aria-label="Map year"
          type="range"
          min={v.registry.years[0]}
          max={v.registry.years.at(-1)}
          value={v.year}
          onChange={(e) => {
            v.setPlaying(false);
            v.setPeriod(e.target.valueAsNumber);
          }}
        />
        <strong>{v.year}</strong>
      </div>
      <div className="health-scale">
        <span>{rate(v.extent[0])}</span>
        <div>
          {palette.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </div>
        <span>{rate(v.extent[1])}</span>
      </div>
    </section>
  );
}

export function HealthEvidence(props: Props) {
  const { view: v, choose, switchTo, nearby, samples } = props;
  const { selected, section, records } = v;
  const detail = records.find((r) => r.id === selected?.id);
  const research = section === "research";
  const state =
    section === "cases"
      ? detail?.location.match(/, ([A-Z]{2})$/)?.[1]
      : undefined;
  return (
    <section className="health-panel">
      <div className="health-tabs">
        {(["cancer", "research", "cases"] as const).map((s, i) => (
          <button
            key={s}
            aria-pressed={section === s}
            onClick={() => switchTo(s)}
          >
            {["Cancer", "Fertility", "Lawsuits"][i]}
          </button>
        ))}
      </div>
      {section === "cancer" ? (
        <Incidence {...props} />
      ) : detail && selected ? (
        <article>
          <div className="health-kicker">
            {detail.location} · {detail.year}
          </div>
          <h2>{detail.name}</h2>
          {"topic" in detail ? (
            <>
              <p>
                {detail.topic} · {detail.period}
              </p>
              <h3>{detail.finding}</h3>
            </>
          ) : (
            <>
              <p>{detail.substance}</p>
              <h3>{detail.outcome}</h3>
            </>
          )}
          <p>{detail.summary}</p>
          <p className="health-note">{detail.limit}</p>
          <a href={detail.url} target="_blank" rel="noreferrer">
            {detail.source} <ArrowUpRight size={15} />
          </a>
          {detail.id === "anniston-pcbs" && (
            <>
              <p>
                EPA traced PCB contamination from the plant through Snow Creek
                and Choccolocco Creek to the Coosa River.
              </p>
              <a
                href="https://cumulis.epa.gov/supercpad/SiteProfiles/index.cfm?fuseaction=second.cleanup&id=0400123"
                target="_blank"
                rel="noreferrer"
              >
                EPA site and cleanup history <ArrowUpRight size={15} />
              </a>
            </>
          )}
          {(!research || detail.location.endsWith("USA")) && (
            <>
              <h3>Explore the area today</h3>
              <p>
                These searches use the mapped location. Today’s readings and
                facility records cannot establish historical exposure.
              </p>
              <button
                className="health-link"
                onClick={() => nearby(selected, "live")}
              >
                <RadioTower size={16} />
                Nearby readings
                <ChevronRight size={14} />
              </button>
              <button
                className="health-link"
                onClick={() => nearby(selected, "reports")}
              >
                <Factory size={16} />
                Nearby facilities
                <ChevronRight size={14} />
              </button>
            </>
          )}
          {state && (
            <button
              className="health-link"
              onClick={() => {
                switchTo("cancer");
                choose(state);
              }}
            >
              Statewide cancer trends in {state}
              <ChevronRight size={14} />
            </button>
          )}
          <button className="health-link" onClick={() => choose("")}>
            <ChevronLeft size={16} />
            All {research ? "studies" : "cases"}
          </button>
        </article>
      ) : (
        <>
          <div className="health-kicker">
            {research
              ? "Human studies · Selected regions"
              : "U.S. environmental litigation"}
          </div>
          <h2>{research ? "Reproductive health" : "Landmark cases"}</h2>
          <p>
            {research
              ? "Pins mark study areas or recruitment centers. Select a paper to see its findings, study period and limits."
              : "Explore documented legal outcomes by year. Pins mark representative places, including court venues. They do not show exposure boundaries."}
          </p>
          {research ? (
            <>
              <select
                aria-label="Study topic"
                value={v.topic}
                onChange={(e) => v.setTopic(e.target.value)}
              >
                <option value="">All study topics</option>
                <option>Semen quality</option>
                <option>Ovarian reserve</option>
              </select>
              <ResearchSummary topic={v.topic} />
            </>
          ) : (
            <input
              type="search"
              placeholder="Search company, chemical or place"
              aria-label="Search lawsuits"
              value={v.search}
              onChange={(e) => v.setSearch(e.target.value)}
            />
          )}
          <div className="health-kicker">
            {records.length}{" "}
            {research
              ? "studies · Publication year"
              : "cases · Legal milestone"}
          </div>
          {[...records]
            .sort((a, b) => b.year - a.year)
            .map((r) => (
              <button
                key={r.id}
                className="health-row"
                onClick={() => choose(r.id)}
              >
                <span
                  style={{
                    color: v.pins.find((p) => p.id === r.id)?.evidence?.color,
                  }}
                >
                  {r.year}
                </span>
                <span>
                  {r.name}
                  <small>
                    {r.location} · {"topic" in r ? r.topic : r.outcome}
                  </small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
          {!records.length && <p>No matches. Try another name or substance.</p>}
        </>
      )}
      <footer>
        <div className="health-kicker">Explore other records</div>
        <button className="health-link" onClick={samples}>
          <Waves size={16} />
          Pharmaceuticals in streams
          <ChevronRight size={15} />
        </button>
        <a className="health-link" href="/explore?layers=power-plants">
          <Zap size={16} />
          Power plants in selected basins
          <ArrowUpRight size={15} />
        </a>
      </footer>
    </section>
  );
}
