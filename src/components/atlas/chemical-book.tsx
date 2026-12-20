import { useState } from "react";
import { ArrowUpRight, ChevronRight, Search } from "lucide-react";
import {
  chemicals,
  getCountyChemicals,
  type NationalChemical,
} from "@/lib/map/chemical-index";
import { shortMass, type Medium } from "@/lib/map/atlas-records";
import { pathKeys, paths } from "./release-story";

export function matchChemical(c: NationalChemical, query: string) {
  return (
    c.name +
    " " +
    c.fullName +
    " " +
    c.cas +
    " " +
    c.triId +
    (c.pfas ? " PFAS" : "")
  )
    .toLowerCase()
    .includes(query.trim().toLowerCase());
}

type Selector = (id: string) => void;

export function ChemicalBook({ select }: { select: Selector }) {
  const [term, setTerm] = useState("");
  const [onlyPFAS, setPFAS] = useState(false);
  const [sort, setSort] = useState<"pounds" | "counties">("pounds");
  const [limit, setLimit] = useState(24);
  const rows = chemicals
    .filter((c) => (!onlyPFAS || c.pfas) && matchChemical(c, term))
    .sort((a, b) => b[sort] - a[sort]);
  return (
    <>
      <div className="eyebrow">U.S. EPA · 2024</div>
      <h2>Chemical index</h2>
      <p>
        Explore {chemicals.length} chemical reporting categories. Select one to
        map its on-site releases and disposal.
      </p>
      <label className="index-search">
        <Search size={16} />
        <input
          placeholder="Name or chemical ID"
          aria-label="Filter chemical index"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setLimit(24);
          }}
        />
      </label>
      <div className="book-tools">
        <button
          aria-pressed={onlyPFAS}
          onClick={() => {
            setPFAS(!onlyPFAS);
            setLimit(24);
          }}
        >
          PFAS only
        </button>
        <select
          aria-label="Sort chemicals"
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
        >
          <option value="pounds">Most pounds</option>
          <option value="counties">Most counties</option>
        </select>
      </div>
      {rows.slice(0, limit).map((c) => (
        <button
          key={c.id}
          className="chemical-row"
          title={c.fullName}
          onClick={() => select(c.id)}
        >
          <span>
            <b>{c.name}</b>
            <small>
              {c.counties.toLocaleString("en-US")}{" "}
              {c.counties === 1 ? "area" : "areas"} · {shortMass(c.pounds)}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {!rows.length && <p>No matches in these reports.</p>}
      {rows.length > limit && (
        <button className="open-rank" onClick={() => setLimit(limit + 30)}>
          Show more ({rows.length - limit} left)
        </button>
      )}
    </>
  );
}

export function CompoundHeader({
  compound,
  medium,
}: {
  compound: NationalChemical;
  medium: Medium;
}) {
  return (
    <>
      <div className="eyebrow">
        EPA TRI · 2024{compound.pfas ? " · PFAS" : ""}
      </div>
      <h2>{compound.name}</h2>
      {compound.name !== compound.fullName && <p>{compound.fullName}</p>}
      <p>
        Reported in {compound.counties.toLocaleString("en-US")} counties or
        equivalents. Zoom in to see individual reporting sites. County dots are
        anchored at the largest reporter across all chemicals.
      </p>
      <p className="compound-total">
        {shortMass(compound[medium])}{" "}
        <span>
          {medium === "pounds" ? "on site" : paths[medium].name.toLowerCase()}
        </span>
      </p>
      <div className="mass-bar">
        {pathKeys.map((m) => (
          <span
            key={m}
            style={{
              width: (100 * compound[m]) / compound.pounds + "%",
              background: paths[m].color,
            }}
          />
        ))}
      </div>
      {pathKeys.map((m) => (
        <div className="record-fact" key={m}>
          <i style={{ background: paths[m].color }} />
          {paths[m].name}
          <b>{shortMass(compound[m])}</b>
        </div>
      ))}
      <p className="chemical-caution">
        Pounds reported cannot establish exposure or health risk.
      </p>
    </>
  );
}

export function CountyInventory({
  area,
  select,
  medium,
}: {
  area: string;
  select: Selector;
  medium: Medium;
}) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const rows = getCountyChemicals(area)
    .filter(
      (c) =>
        c[medium] > 0 &&
        (c.name + " " + c.fullName + (c.pfas ? " PFAS" : ""))
          .toLowerCase()
          .includes(term.toLowerCase()),
    )
    .sort((a, b) => b[medium] - a[medium]);
  return (
    <>
      <h3>
        Top chemicals ·{" "}
        {medium === "pounds" ? "all media" : paths[medium].name.toLowerCase()}
      </h3>
      {open && (
        <input
          className="list-search"
          placeholder="Filter county chemicals"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          aria-label="Filter county chemicals"
        />
      )}
      {rows.slice(0, open ? rows.length : 5).map((c) => (
        <button
          key={c.id}
          className="record-fact chemical-fact"
          title={"Map " + c.fullName}
          onClick={() => select(c.id)}
        >
          <span>{c.name}</span>
          <b>{shortMass(c[medium])}</b>
          <ArrowUpRight size={13} />
        </button>
      ))}
      {open && !rows.length && <p>No matching chemical.</p>}
      {(rows.length > 5 || open) && (
        <button
          className="open-rank"
          onClick={() => {
            setOpen(!open);
            setTerm("");
          }}
        >
          {open ? "Show top five" : "See all " + rows.length + " categories"}
        </button>
      )}
    </>
  );
}
