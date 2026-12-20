"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  CircleHelp,
  Crosshair,
  Database,
  Droplets,
  Earth as EarthIcon,
  Factory,
  Fish,
  Globe2,
  HeartPulse,
  Info,
  Layers3,
  RadioTower,
  MapPin,
  Maximize,
  Minus,
  Minimize,
  Moon,
  LocateFixed,
  PawPrint,
  Pill,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Waves,
  X,
} from "lucide-react";
import { Earth, type GlobeActions } from "./earth";
import { StationFilters } from "./air-stations";
import {
  airOptions,
  airSource,
  monitors,
  filterAir,
} from "@/lib/map/air-monitors";
import { RecordPanel } from "./record-panel";
import {
  layerIds,
  layers,
  media,
  ranking,
  records,
  areaPin,
  categoryPins,
  releases,
  recordsHref,
  shortMass,
  studies,
  visiblePins,
  type Layer,
  type Medium,
  type Pin,
} from "@/lib/map/atlas-records";
import { releaseMeta } from "@/lib/map/release-atlas";
import type { Hit } from "@/lib/map/atlas-overlay";
import { distanceMiles } from "@/lib/map/atlas-projection";
import { Overview, Timeline, MassKey, SummaryTag } from "./release-story";
import { matchChemical, ChemicalBook, CompoundHeader } from "./chemical-book";
import { chemicals } from "@/lib/map/chemical-index";
import { annualTotals, years, getAreas } from "@/lib/map/tri-history";
import { WildlifePhoto } from "./wildlife-photo";
import "./atlas.css";
import "./observatory.css";
import "./facilities.css";
import "./pathways.css";
import { PathPanel, PathKey, PathEntry } from "./pathways";
import { useTransport } from "./use-transport";
import type { PathMode, Trace } from "@/lib/map/transport";
import { HealthEvidence, CancerPlayback } from "./health-evidence";
import { useEvidence, type EvidenceSection } from "./use-evidence";
import { ObservationsPanel, MonitorSwitch } from "./observations";
import { useObservations } from "./use-observations";
import {
  examples as livePlaces,
  type Example,
  type Match,
} from "@/lib/observations/compare";
import type { Station, Point } from "@/lib/observations/types";
import { Finder, ReportingList } from "./nearby";
import { SiteDetail, Effects } from "./facility-detail";
import { loadFacilities, type Facility } from "@/lib/map/tri-facilities";
import {
  facilityPins,
  facilityPin,
  loadPlaces,
  siteMatches,
  searchPlaces,
  type PlaceIndex,
  type SearchPoint,
} from "@/lib/map/local-search";

const icons = {
  releases: Factory,
  pfas: Droplets,
  pharma: Pill,
  wastewater: Waves,
  monitors: RadioTower,
  wildlife: Fish,
};
const modes = Object.keys(media) as Medium[];
type Panel =
  | "layers"
  | "index"
  | "compound"
  | "options"
  | "air"
  | "wildlife"
  | "rank"
  | "sources"
  | "help"
  | "results"
  | "find"
  | "evidence"
  | "live"
  | "nearby";
const layerInfo = {
  releases: releaseMeta.sourceUrl,
  pfas: records.find((p) => p.layer === "pfas")?.url,
  pharma: records.find((p) => p.layer === "pharma")?.url,
  wastewater: "https://echo.epa.gov/trends/loading-tool",
  monitors: airSource,
  wildlife: "",
};
function filterForPanel(panel: Panel, filter: string, city?: string) {
  return {
    layers: "Visible layers",
    rank: "Release hotspots",
    air: "Air monitors",
    wildlife: "Wildlife studies",
    index: "Chemical index",
    options: "Map layers",
    sources: "Data sources",
    help: "Map guide",
    results: filter,
    find: "Find facilities",
    evidence: "Health & cases",
    live: "Live readings",
    nearby: city || "Nearby records",
    compound: "Chemical map",
  }[panel];
}
function Logo() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="17" />
      <g transform="rotate(-36 20 20)" strokeLinecap="round">
        <path d="M4 14 Q11 10 20 14 T36 14 M3 20 Q11 16 20 20 T37 20 M4 26 Q11 22 20 26 T36 26 M8 32 Q13 29 20 32 T32 32 M8 8 Q13 5 20 8 T32 8" />
      </g>
    </svg>
  );
}
const examples = ["PFOS", "Benzene", "Fluoxetine", "Atrazine"];
const pittsburgh: SearchPoint = {
  name: "Pittsburgh",
  region: "PA",
  kind: "pin",
  lat: 40.4417,
  lng: -80.0089,
};
const evidence = records.filter((p) => !p.area);
const states = Array.from(new Set(releases.map((p) => p.area!.state))).sort();
const pinsForYear = (year: number) =>
  year === 2024 ? releases : getAreas(year).map((a) => areaPin(a, year));
const mass = (p: Pin, m: Medium) => (p.chemical ?? p.facility ?? p.area!)[m];
const allChemicals = Array.from(
  new Set(evidence.flatMap((p) => p.compounds)),
).filter((name) => name !== "Cause unknown");
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
function searchFor(
  text: string,
  annual: Pin[],
  index: PlaceIndex | null,
  sites: Facility[],
) {
  const q = norm(text);
  const matches = (s: string) => norm(s).includes(q);
  return {
    locations: searchPlaces(text, index).slice(0, 5),
    sites:
      q.length >= 3
        ? sites
            .filter((site) => siteMatches(site, q))
            .slice(0, 6)
            .map((site) => facilityPin(site))
        : [],
    chemicals: allChemicals
      .filter(matches)
      .sort((a, b) => a.length - b.length)
      .slice(0, 4),
    industrial: chemicals
      .filter((c) => matchChemical(c, q))
      .sort((a, b) => a.name.length - b.name.length)
      .slice(0, 4),
    pins: [...evidence, ...annual]
      .filter(
        (p) =>
          matches(p.name + ", " + p.location) ||
          matches(p.area?.leadingSite.name ?? "") ||
          (p.study &&
            (matches(p.study.finding) || matches(p.study.substance))) ||
          matches(p.value),
      )
      .sort(
        (a, b) =>
          Number(norm(b.name).startsWith(q)) -
          Number(norm(a.name).startsWith(q)),
      )
      .slice(0, 10),
  };
}
export function Atlas({
  initialEvidence,
  initialEntry,
  initialCancer,
  initialDiagnosis,
  initialLive,
  liveExample,
  initialAir,
  initialPollutant,
  initialExample,
  initialFinder,
  initialFacility,
  initialSubstance,
  initialRecord,
  initialYear,
  initialChemical,
  initialMedium,
}: {
  initialEvidence?: EvidenceSection;
  initialEntry?: string;
  initialCancer?: string;
  initialDiagnosis?: number;
  initialLive?: PathMode;
  liveExample?: Example;
  initialAir?: boolean;
  initialPollutant?: string;
  initialExample?: PathMode;
  initialFacility?: string;
  initialFinder?: boolean;
  initialSubstance?: string;
  initialMedium?: string;
  initialRecord?: string;
  initialYear: number;
  initialChemical?: string;
}) {
  const startEvidence =
    initialLive ||
    initialFinder ||
    initialRecord ||
    initialFacility ||
    initialChemical ||
    initialAir
      ? undefined
      : initialEvidence;
  const liveStart = initialLive && liveExample ? livePlaces[liveExample] : null;
  const example =
    startEvidence ||
    initialLive ||
    initialAir ||
    initialFinder ||
    initialRecord ||
    initialFacility ||
    initialChemical
      ? undefined
      : initialExample;
  const globe = useRef<GlobeActions | null>(null);
  const root = useRef<HTMLDivElement>(null),
    search = useRef<HTMLInputElement>(null);
  const [night, setNight] = useState(false),
    [full, setFull] = useState(false);
  const [category, setCategory] = useState(
    chemicals.some((c) => c.id === initialChemical) ? initialChemical : "",
  );
  const [year, setYear] = useState(
    !category && !example && years.includes(initialYear) ? initialYear : 2024,
  );
  const [scope, setScope] = useState("");
  const [playing, setPlaying] = useState(false);
  const [panel, setPanel] = useState<Panel>(
    startEvidence
      ? "evidence"
      : category
        ? "compound"
        : initialLive
          ? "live"
          : initialAir
            ? "air"
            : initialFinder
              ? "find"
              : example
                ? "nearby"
                : "layers",
  );
  const annual = useMemo(() => pinsForYear(year), [year]);
  const compound = chemicals.find((c) => c.id === category);
  const areas = useMemo(
    () =>
      compound
        ? categoryPins(compound.id)
        : scope
          ? annual.filter((p) => p.area!.state === scope)
          : annual,
    [compound, annual, scope],
  );
  const [initial] = useState(
    () =>
      areas.find((p) => p.id === initialRecord) ??
      (!compound ? evidence.find((p) => p.id === initialRecord) : null) ??
      null,
  );
  const [mobileOpen, setMobile] = useState(
    !!startEvidence ||
      !!initial ||
      !!initialLive ||
      !!initialAir ||
      !!category ||
      !!initialFinder ||
      !!example,
  );
  const [selected, setSelected] = useState<Pin | null>(initial),
    [hover, setHover] = useState<Hit | null>(null);
  const [focus, setFocus] = useState<SearchPoint | null>(
    example ? pittsburgh : liveStart,
  );
  const [flow, setFlow] = useState<PathMode | null>(example ?? null);
  const [radius, setRadius] = useState(initialLive ? 25 : 10);
  const [sites, setSites] = useState<Facility[]>([]);
  const [siteError, setSiteError] = useState(false);
  const [reloadSites, retrySites] = useState(0);
  const [placeIndex, setPlaceIndex] = useState<PlaceIndex | null>(null);
  const [placeError, setPlaceError] = useState(false);
  const [localZoom, setLocalZoom] = useState(false);
  const [pinpoint, setPinpoint] = useState(false);
  const [positioning, setPositioning] = useState(false);
  const [gpsMessage, setGpsMessage] = useState("");
  const [county, setCounty] = useState<Pin | null>(null);
  const [other, setOther] = useState<false | "records" | "air">(false);
  const [pollutant, setPollutant] = useState(
    airOptions.find((o) => o.code === initialPollutant)?.code ?? "",
  );
  const [airQuery, setAirQuery] = useState("");
  const airPins = useMemo(
    () => filterAir(monitors, pollutant, airQuery),
    [pollutant, airQuery],
  );
  const [localChemical, setLocalChemical] = useState("");
  const [siteQuery, setSiteQuery] = useState("");
  const [order, setOrder] = useState<"mass" | "distance">("distance");
  const [substance, setSubstance] = useState("");
  const [pendingSite, setPendingSite] = useState(initialFacility);
  const lookupToken = useRef(0);
  const [active, setActive] = useState<Layer[]>([initial?.layer ?? "releases"]);
  const [medium, setMedium] = useState<Medium>(
    modes.find((m) => m === initialMedium) ?? "pounds",
  );
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let current = true;
    void loadPlaces()
      .then((index) => {
        if (current) setPlaceIndex(index);
      })
      .catch(() => {
        if (current) setPlaceError(true);
      });
    return () => {
      current = false;
    };
  }, []);
  useEffect(() => {
    let current = true;
    void loadFacilities()
      .then((list) => {
        if (!current) return;
        setSites(list);
        setSiteError(false);
        if (pendingSite) {
          const found = list.find((f) => f.id === pendingSite);
          setPendingSite(undefined);
          if (found) {
            const item = facilityPin(found);
            setPanel("layers");
            setYear(2024);
            setCategory("");
            setScope("");
            setMedium("pounds");
            setActive(["releases"]);
            setSelected(item);
            setMobile(true);
            if (
              initialSubstance &&
              found.chemicals.some((c) => c.id === initialSubstance)
            )
              setSubstance(initialSubstance);
            globe.current?.fly(item, 280);
          } else {
            setNotice("Facility ID missing from 2024 reports.");
            window.setTimeout(() => setNotice(""), 5000);
          }
        }
      })
      .catch(() => {
        if (current) setSiteError(true);
      });
    return () => {
      current = false;
    };
  }, [pendingSite, initialSubstance, reloadSites]);
  const [query, setQuery] = useState(""),
    [searching, setSearching] = useState(false);
  const [filter, setFilter] = useState("");
  const [limit, setLimit] = useState(40);
  const [region, setRegion] = useState("");

  const [floating, setFloating] = useState(false);
  const filteredPanel = panel === "wildlife";
  const ranked = useMemo(() => ranking(medium, areas), [medium, areas]);
  const totals = useMemo(
    () =>
      !scope
        ? annualTotals[year]
        : areas.reduce(
            (sum, p) => {
              const a = p.area!;
              return {
                pounds: sum.pounds + a.pounds,
                air: sum.air + a.air,
                land: sum.land + a.land,
                water: sum.water + a.water,
                facilities: sum.facilities + a.facilities,
              };
            },
            { pounds: 0, air: 0, land: 0, water: 0, facilities: 0 },
          ),
    [year, areas, scope],
  );
  const home = panel === "layers" && !selected;
  const hasReleases =
    !!compound ||
    (!filteredPanel &&
      panel !== "evidence" &&
      panel !== "live" &&
      panel !== "air" &&
      panel !== "results" &&
      active.includes("releases"));
  useEffect(() => {
    if (!playing) return;
    const handle = setInterval(
      () => setYear((y) => years[(years.indexOf(y) + 1) % years.length]),
      1850,
    );
    return () => clearInterval(handle);
  }, [playing]);
  const rows = ranked.filter((p) => norm(p.name).includes(norm(region)));
  const basePins = useMemo(
    () =>
      visiblePins(
        filteredPanel
          ? ["wildlife"]
          : compound
            ? ["releases"]
            : panel === "results"
              ? layerIds.filter((id) => id !== "releases")
              : active,
        medium,
        selected,
        filter,
        areas,
      ),
    [active, medium, selected, filter, filteredPanel, compound, panel, areas],
  );
  const showingEvidence = panel === "evidence";
  const health = useEvidence(
    showingEvidence,
    startEvidence,
    initialEntry,
    initialCancer,
    initialDiagnosis,
  );
  const chosenEvidence = health.selected?.id;
  const centerLat = health.selected?.lat;
  const centerLng = health.selected?.lng;
  useEffect(() => {
    if (!showingEvidence) return;
    if (centerLat != null && centerLng != null)
      globe.current?.fly(
        { lat: centerLat, lng: centerLng },
        health.section === "cancer" ? 1.6 : 2.1,
      );
    else if (health.section === "research")
      globe.current?.fly({ lat: 46, lng: 1 }, 0.71);
    else globe.current?.home();
  }, [showingEvidence, health.section, centerLat, centerLng]);
  function chooseEvidence(id: string) {
    health.select(id);
    setHover(null);
    setMobile(true);
    if (health.section !== "cancer" && !id) {
      health.setSearch("");
      health.setTopic("");
    }
  }
  function switchEvidence(section: EvidenceSection) {
    health.setSection(section);
    health.setSearch("");
    health.setTopic("");
    health.setPlaying(false);
    chooseEvidence("");
  }
  const live = panel === "live";
  const obs = useObservations(
    live ? focus : null,
    radius,
    sites,
    initialLive ?? "air",
  );
  const browsing = panel === "nearby";
  const tracing = browsing && focus && !selected ? flow : null;
  const path = useTransport(tracing, focus, sites, radius);
  const siteView =
    !!selected?.facility ||
    (year === 2024 &&
      hasReleases &&
      sites.length > 0 &&
      !selected?.area &&
      ((browsing && !other) || (!browsing && localZoom)));
  const allSites = useMemo(
    () =>
      siteView && !tracing
        ? facilityPins(
            sites,
            medium,
            browsing ? localChemical : (compound?.id ?? ""),
            scope,
            county?.id ?? "",
          )
        : [],
    [
      siteView,
      sites,
      medium,
      localChemical,
      browsing,
      compound,
      scope,
      county,
      tracing,
    ],
  );
  const matches = useMemo(
    () =>
      !browsing
        ? allSites
        : allSites.filter(
            (p) =>
              (!focus || distanceMiles(focus, p) <= radius) &&
              (!siteQuery.trim() || siteMatches(p.facility!, siteQuery)),
          ),
    [browsing, allSites, focus, radius, siteQuery],
  );
  const highlighted = useMemo(
    () =>
      selected?.facility
        ? facilityPin(selected.facility, "pounds", substance)
        : selected,
    [selected, substance],
  );
  const pins = useMemo(() => {
    if (panel === "air") return airPins;
    if (browsing && other)
      return other === "air" ? monitors : evidence.filter((p) => !p.monitor);
    if (!siteView) return browsing ? [] : basePins;
    const result =
      browsing || compound
        ? [...matches]
        : [...basePins.filter((p) => !p.area), ...matches];
    if (highlighted?.facility) {
      const idx = result.findIndex((p) => p.id === highlighted.id);
      if (idx >= 0) result.splice(idx, 1);
      result.unshift(highlighted);
    }
    return result;
  }, [
    panel,
    airPins,
    browsing,
    other,
    siteView,
    basePins,
    matches,
    compound,
    highlighted,
  ]);
  const nearbyEvidence = useMemo(
    () =>
      !focus
        ? []
        : evidence
            .map((pin) => ({ pin, miles: distanceMiles(focus, pin) }))
            .filter((e) => e.miles <= radius)
            .sort((a, b) => a.miles - b.miles),
    [focus, radius],
  );
  const nearby = nearbyEvidence.filter(
    ({ pin }) => Boolean(pin.monitor) === (other === "air"),
  );
  const airCount = nearbyEvidence.filter(({ pin }) => pin.monitor).length;
  const neighbors = useMemo(
    () =>
      selected?.facility
        ? sites.filter(
            (s) =>
              s.id !== selected.facility!.id &&
              s.lat === selected.lat &&
              s.lng === selected.lng,
          )
        : [],
    [selected, sites],
  );
  const rail = useRef<HTMLElement>(null);
  useEffect(() => {
    rail.current?.scrollTo(0, 0);
  }, [
    selected,
    panel,
    filter,
    focus,
    substance,
    tracing,
    obs.station?.id,
    health.section,
    chosenEvidence,
  ]);
  const results = useMemo(
    () => (query.trim() ? searchFor(query, annual, placeIndex, sites) : null),
    [query, annual, placeIndex, sites],
  );
  const activePanel = mobileOpen ? "open" : "";
  function dismissSearch() {
    setSearching(false);
    search.current?.blur();
  }
  function open(next: Panel) {
    setFlow(null);
    lookupToken.current++;
    setPositioning(false);
    setGpsMessage("");
    setSubstance("");
    setPendingSite(undefined);
    setPinpoint(false);
    setCounty(null);
    setOther(false);
    setLocalChemical("");
    setSiteQuery("");
    setOrder("distance");
    setPlaying(false);
    if (next !== "compound") setCategory("");
    if (next !== "evidence") health.setPlaying(false);
    setPanel(next);
    setSelected(null);
    setHover(null);
    setMobile(true);
    setLimit(40);
    setRegion("");
    dismissSearch();
    if (next !== "nearby") setFocus(null);
    if (next !== "results") setFilter("");
    if (next === "wildlife" || next === "air") globe.current?.home();
  }
  function close() {
    open("layers");
    setMobile(false);
  }
  function reset() {
    close();
    setQuery("");
    setActive(["releases"]);
    setMedium("pounds");
    setYear(2024);
    setScope("");
    globe.current?.home();
  }
  function showYear(y: number) {
    setPlaying(false);
    setHover(null);
    setYear(y);
  }
  function play() {
    if (!playing && year === 2024) setYear(years[0]);
    setPlaying(!playing);
    setHover(null);
  }
  function changeScope(state: string) {
    setScope(state);
    setPlaying(false);
    setHover(null);
    if (!active.includes("releases")) toggle("releases");
    const subset = annual.filter((p) => p.area!.state === state);
    if (!subset.length) {
      globe.current?.home();
      return;
    }
    const lngs = subset.map((p) =>
        state === "AK" && p.lng > 0 ? p.lng - 360 : p.lng,
      ),
      lats = subset.map((p) => p.lat);
    const lng = (Math.min(...lngs) + Math.max(...lngs)) / 2,
      lat = (Math.min(...lats) + Math.max(...lats)) / 2;
    globe.current?.fly(
      { lat, lng },
      Math.min(
        22,
        15 /
          Math.max(
            Math.max(...lats) - lat,
            (Math.max(...lngs) - lng) * Math.cos((lat * Math.PI) / 180) * 0.8,
            0.5,
          ),
      ),
    );
  }
  function showCompound(id: string) {
    setCategory(id);
    setActive(["releases"]);
    setScope("");
    setYear(2024);
    setMedium("pounds");
    setQuery("");
    open("compound");
    globe.current?.home();
  }
  function fly(pin: Pin) {
    if (pin.facility) {
      globe.current?.fly(pin, 280);
      return;
    }
    globe.current?.fly(
      pin,
      pin.monitor ? 45 : pin.study ? 1.75 : pin.layer === "pfas" ? 3.5 : 4.25,
    );
  }
  useEffect(() => {
    if (initial) fly(initial);
    else if (example) globe.current?.fly(pittsburgh, 95);
    else if (liveStart) globe.current?.fly(liveStart, 930 / 25);
  }, [initial, example, liveStart]);
  useEffect(() => {
    if (pendingSite) return;
    const url = new URL(window.location.href);
    if (tracing && focus === pittsburgh) {
      url.searchParams.set("example", "pittsburgh");
      url.searchParams.set("flow", tracing);
    } else {
      url.searchParams.delete("example");
      url.searchParams.delete("flow");
    }
    if (panel === "air") url.searchParams.set("air", "1");
    else url.searchParams.delete("air");
    if (panel === "air" && pollutant)
      url.searchParams.set("pollutant", pollutant);
    else url.searchParams.delete("pollutant");
    for (const key of ["evidence", "entry", "cancer", "diagnosis"])
      url.searchParams.delete(key);
    if (showingEvidence) {
      url.searchParams.set("evidence", health.section);
      if (chosenEvidence) url.searchParams.set("entry", chosenEvidence);
      if (health.section === "cancer" && health.registry) {
        if (health.site !== "all") url.searchParams.set("cancer", health.site);
        url.searchParams.set("diagnosis", String(health.year));
      }
    }
    if (live) {
      url.searchParams.set("live", obs.medium);
      const demo = Object.entries(livePlaces).find(([, p]) => p === focus);
      if (demo) url.searchParams.set("example", demo[0]);
    } else url.searchParams.delete("live");
    if (panel === "find" && !selected) url.searchParams.set("nearby", "1");
    else url.searchParams.delete("nearby");
    if (selected?.facility) {
      url.searchParams.set("facility", selected.facility.id);
      if (substance) url.searchParams.set("substance", substance);
      else url.searchParams.delete("substance");
    } else {
      url.searchParams.delete("facility");
      url.searchParams.delete("substance");
    }
    if (!selected?.facility && medium !== "pounds")
      url.searchParams.set("medium", medium);
    else url.searchParams.delete("medium");
    if (year !== 2024) url.searchParams.set("period", String(year));
    else url.searchParams.delete("period");
    if (category && !selected?.facility)
      url.searchParams.set("compound", category);
    else url.searchParams.delete("compound");
    if (selected && !selected.facility)
      url.searchParams.set("record", selected.id);
    else url.searchParams.delete("record");
    if (url.href !== window.location.href)
      window.history.replaceState(null, "", url);
  }, [
    selected,
    year,
    category,
    medium,
    substance,
    pendingSite,
    live,
    obs.medium,
    showingEvidence,
    chosenEvidence,
    health.section,
    health.year,
    health.site,
    health.registry,
    pollutant,
    panel,
    tracing,
    focus,
  ]);
  function select(pin: Pin, fromMap = false) {
    setPendingSite(undefined);
    setPinpoint(false);
    setSubstance(pin.facility ? (pin.chemical?.id ?? "") : "");
    if (pin.facility && searching) {
      open("layers");
      setScope("");
      setMedium("pounds");
      setYear(2024);
      setActive(["releases"]);
    }

    if (!fromMap) {
      setActive((prev) =>
        prev.includes(pin.layer) ? prev : [...prev, pin.layer],
      );
      if (pin.area && !mass(pin, medium)) setMedium("pounds");
      if ((panel === "wildlife" && !pin.study) || searching) {
        setPanel("layers");
        setCategory("");
        setScope("");
        setFilter("");
        setFocus(null);
      }
      fly(pin);
    } else if (pin.facility)
      globe.current?.fly(pin, Math.max(280, globe.current.center().zoom));
    else if (window.innerWidth < 800) fly(pin);
    setSelected(pin);
    setHover(null);
    setPlaying(false);
    setMobile(true);
    dismissSearch();
    setQuery("");
  }
  function changeRecordYear(next: number) {
    if (!selected?.area || next === year) return;
    const item = pinsForYear(next).find((p) => p.id === selected.id);
    if (item) {
      if (!mass(item, medium)) setMedium("pounds");
      showYear(next);
      setSelected(item);
      fly(item);
    }
  }
  function toggle(id: Layer) {
    setActive(
      active.includes(id) ? active.filter((l) => l !== id) : [...active, id],
    );
  }
  function changeMedium(next: Medium) {
    setMedium(next);
    if (!active.includes("releases")) toggle("releases");
    setLimit(40);
  }
  function locate(place: SearchPoint, r = 10) {
    if (live) {
      watchPlace(place, focus ? radius : 25);
      return;
    }
    reportsAt(place, r);
  }
  function reportsAt(place: SearchPoint, r: number) {
    open("nearby");
    setFocus(place);
    setRadius(r);
    setQuery("");
    setActive(["releases"]);
    setScope("");
    setYear(2024);
    setMedium("pounds");
    globe.current?.fly(place, 950 / r);
  }
  function watchPlace(place: SearchPoint | null, r = 25, m = obs.medium) {
    open("live");
    setFocus(place);
    setQuery("");
    setRadius(r);
    obs.setMedium(m);
    if (place) globe.current?.fly(place, 930 / r);
  }
  function fitLive(p: Point) {
    globe.current?.fly(p, 930 / radius);
  }
  function inspectStation(station: Station) {
    obs.inspect(station);
    fitLive(station);
    setMobile(true);
    setHover(null);
  }
  function inspectMatch(m: Match) {
    obs.setCandidate(m.id);
    setMobile(true);
    setHover(null);
    if (obs.station) {
      const lat = (obs.station.lat + m.lat) / 2;
      const lng = (obs.station.lng + m.lng) / 2;
      globe.current?.fly(
        { lat, lng },
        Math.min(350, 1300 / Math.max(1, m.miles)),
      );
    }
    requestAnimationFrame(() =>
      rail.current
        ?.querySelector(".obs-candidate.chosen")
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  function startPath(m: PathMode, demo = false) {
    const site = selected?.facility;
    const target = demo
      ? pittsburgh
      : (focus ??
        (site
          ? {
              lat: site.lat,
              lng: site.lng,
              name: "Facility location",
              kind: "pin" as const,
            }
          : null));
    if (!target) return;
    const size = focus && !demo ? radius : 10;
    const id = demo ? "" : site ? substance : localChemical;
    if (!focus || demo) locate(target, size);
    else {
      setSelected(null);
      setSubstance("");
      setOther(false);
      setHover(null);
      globe.current?.fly(target, 950 / size);
    }
    setFlow(m);
    path.start(id, site ? "facility-" + site.id : "");
    setMobile(true);
  }
  function showTrace(row: Trace) {
    path.select(row);
    setMobile(true);
    setHover(null);
    requestAnimationFrame(() => {
      const holder = rail.current,
        card = holder?.querySelector(".path-detail");
      if (holder && card)
        holder.scrollTo({
          top:
            holder.scrollTop +
            card.getBoundingClientRect().top -
            holder.getBoundingClientRect().top -
            92,
        });
    });
  }
  function fitPath() {
    if (!focus || !path.scene?.active) return;
    const { points, pin } = path.scene.active;
    let extent = distanceMiles(focus, pin);
    for (const p of points) extent = Math.max(extent, distanceMiles(p, focus));
    globe.current?.fly(focus, 960 / Math.max(extent, 1));
  }
  function browseCounty(pin: Pin) {
    open("nearby");
    setActive(["releases"]);
    setScope("");
    setYear(2024);
    setCounty(pin);
    setLocalChemical(pin.chemical?.id ?? "");
    centerCounty(pin);
  }
  function centerCounty(pin: Pin) {
    const entries = sites.filter((s) => s.countyId === pin.id);
    if (!entries.length) {
      globe.current?.fly(pin, 20);
      return;
    }
    const latitudes = entries.map((s) => s.lat),
      longitudes = entries.map((s) =>
        s.lng > 0 && s.state === "AK" ? s.lng - 360 : s.lng,
      );
    const lat = (Math.max(...latitudes) + Math.min(...latitudes)) / 2,
      lng = (Math.max(...longitudes) + Math.min(...longitudes)) / 2;
    const extent = Math.max(
      ...entries.map((site) => distanceMiles(site, { lat, lng })),
    );
    globe.current?.fly(
      { lat, lng },
      Math.max(6, Math.min(180, 880 / Math.max(1, extent))),
    );
  }
  function searchCenter() {
    const view = globe.current?.center();
    if (!view) return;
    const distance =
      view.zoom >= 400
        ? 1
        : view.zoom >= 130
          ? 5
          : view.zoom >= 55
            ? 10
            : view.zoom >= 28
              ? 25
              : view.zoom >= 12
                ? 50
                : 100;
    locate({ lat: view.lat, lng: view.lng, kind: "pin" }, distance);
  }
  function dropPin() {
    setPinpoint(true);
    setMobile(false);
    dismissSearch();
    setHover(null);
  }
  function backFromReport() {
    if (selected?.facility && substance) {
      setSubstance("");
      return;
    }
    setSelected(null);
    if (panel === "layers") setMobile(false);
    if (focus) globe.current?.fly(focus, 950 / radius);
    else if (county) centerCounty(county);
  }
  function share() {
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => notify("Record link copied."))
      .catch(() => notify("Copy this page’s address to share the record."));
  }
  function chemical(name: string) {
    setMedium("pounds");
    setFilter(name);
    setQuery("");
    open("results");
    const first = evidence.find((p) => p.compounds.includes(name));
    if (first) globe.current?.fly(first, 1.5);
  }
  function notify(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 5000);
  }
  function gps() {
    open(live ? "live" : "find");
    const token = lookupToken.current;
    const fail = () => {
      if (token !== lookupToken.current) return;
      setPositioning(false);
      setGpsMessage(
        "Couldn’t get a position. Search a city or ZIP, or drop a map pin instead.",
      );
    };
    if (!navigator.geolocation) {
      fail();
      return;
    }
    setPositioning(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (token === lookupToken.current)
          locate({
            name: "My location",
            kind: "gps",
            accuracy: p.coords.accuracy,
            lng: p.coords.longitude,
            lat: p.coords.latitude,
          });
      },
      fail,
      { timeout: 10000, enableHighAccuracy: true, maximumAge: 60000 },
    );
  }
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (e.key === "/" && (e.target as HTMLElement).tagName !== "INPUT") {
        e.preventDefault();
        search.current?.focus();
      }
      if (e.key === "Escape") {
        if (searching) {
          setSearching(false);
          setQuery("");
          search.current?.blur();
        } else if (pinpoint) {
          setPinpoint(false);
          setMobile(true);
        } else if (live && obs.station) {
          obs.clear();
          if (focus) globe.current?.fly(focus, 930 / radius);
          setMobile(true);
        } else if (selected && substance) setSubstance("");
        else if (selected) {
          setSelected(null);
          if (panel === "layers") setMobile(false);
        } else if (tracing) {
          setFlow(null);
          setMobile(true);
        } else {
          lookupToken.current++;
          setCounty(null);
          setPositioning(false);
          setLocalChemical("");
          setPanel("layers");
          setCategory("");
          setPlaying(false);
          setFilter("");
          setFocus(null);
          setMobile(false);
        }
      }
    };
    const fullscreen = () => setFull(!!document.fullscreenElement);
    document.addEventListener("keydown", keyboard);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      document.removeEventListener("keydown", keyboard);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [
    searching,
    selected,
    substance,
    pinpoint,
    panel,
    tracing,
    live,
    obs,
    focus,
    radius,
  ]);
  const controlModes = (
    <div
      className="media-tabs"
      role="group"
      aria-label="Rank by release medium"
    >
      {modes.map((key) => (
        <button
          key={key}
          aria-pressed={medium === key}
          onClick={() => changeMedium(key)}
        >
          {media[key]}
        </button>
      ))}
    </div>
  );
  function renderRanks(items: Pin[], offset = 0) {
    const max = ranked[0] ? mass(ranked[0], medium) : 1;
    return items.map((p, i) => (
      <button key={p.id} className="rank-row" onClick={() => select(p)}>
        <span className="rank-index">
          {String(region ? ranked.indexOf(p) + 1 : offset + i + 1).padStart(
            2,
            "0",
          )}
        </span>
        <span className="rank-name" title={p.name}>
          {p.name
            .replace(" County, ", ", ")
            .replace(" City and Borough, ", ", ")
            .replace(" Borough, ", ", ")}
        </span>
        <strong>{shortMass(mass(p, medium))}</strong>
        <span className="rank-track">
          <i style={{ width: (100 * mass(p, medium)) / max + "%" }} />
        </span>
      </button>
    ));
  }
  function resultRow(pin: Pin, miles?: number) {
    const Icon = icons[pin.layer];
    return (
      <button
        className="atlas-list-row"
        key={pin.id}
        onClick={() => select(pin)}
      >
        <Icon size={18} color={layers[pin.layer].color} />
        <span>
          <b>{pin.name}</b>
          <small>
            {miles !== undefined
              ? "~" +
                miles.toFixed(1) +
                " mi · " +
                (pin.compounds.slice(0, 2).join(", ") || pin.value)
              : pin.area
                ? pin.value + " · " + pin.compounds[0]
                : pin.monitor
                  ? pin.location + " \u00b7 " + pin.value
                  : pin.location + " · " + pin.period}
          </small>
        </span>
        <ChevronRight size={15} />
      </button>
    );
  }
  const details = panel === "help" || panel === "sources";
  return (
    <div
      ref={root}
      className={
        "atlas-app " +
        (pinpoint ? "placing " : "") +
        (tracing ? "tracing " : "") +
        (showingEvidence ||
        live ||
        browsing ||
        selected?.facility ||
        panel === "find"
          ? "facility-mode "
          : "") +
        (floating ? "floating " : "") +
        (night ? "night" : "")
      }
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest(".atlas-search"))
          dismissSearch();
      }}
    >
      <Earth
        scene={path.scene}
        onLocal={setLocalZoom}
        pinpoint={pinpoint}
        facilityView={siteView}
        medium={tracing ?? medium}
        control={globe}
        pins={
          showingEvidence
            ? health.pins
            : live
              ? obs.pins
              : tracing
                ? path.pins
                : pins
        }
        selected={highlighted}
        focus={focus}
        radius={radius}
        night={night}
        onSelect={(pin) => {
          if (showingEvidence) {
            chooseEvidence(pin.id);
            return;
          }
          if (live) {
            const row = obs.rows.find(
              (r) => r.station.id === pin.live?.station,
            );
            const match = obs.matches.find((m) => m.id === pin.live?.source);
            if (row) inspectStation(row.station);
            else if (match) inspectMatch(match);
            return;
          }
          if (tracing) {
            const row = path.traces.find((r) => r.pin === pin);
            if (row) showTrace(row);
          } else select(pin, true);
        }}
        onHover={setHover}
        onBackground={(point) => {
          if (pinpoint) {
            if (point) {
              if (tracing) {
                setFocus({ ...point, kind: "pin" });
                setPinpoint(false);
                setMobile(true);
                globe.current?.fly(point, 950 / radius);
              } else locate({ ...point, kind: "pin" }, focus ? radius : 10);
            }
            return;
          }
          if (showingEvidence || live || tracing) {
            if (window.innerWidth < 800) setMobile(false);
            return;
          }
          if (
            point &&
            !selected &&
            panel !== "wildlife" &&
            panel !== "results" &&
            !compound &&
            !searching &&
            (!mobileOpen || window.innerWidth >= 800)
          )
            locate(point);
          else {
            setSelected(null);
            setMobile(false);
          }
        }}
      />
      <header className="atlas-header">
        <button
          className="atlas-brand"
          aria-label="ToxinMap home"
          onClick={reset}
        >
          <Logo />
          <span>ToxinMap</span>
        </button>
        <nav className="atlas-tabs" aria-label="Views">
          <button
            aria-label="Globe"
            className={
              !showingEvidence &&
              !live &&
              !filteredPanel &&
              !compound &&
              panel !== "index" &&
              panel !== "air"
                ? "current"
                : ""
            }
            onClick={reset}
          >
            <Globe2 size={17} />
            <span>Globe</span>
          </button>
          <button
            aria-label="Chemical index"
            className={compound || panel === "index" ? "current" : ""}
            onClick={() => open("index")}
          >
            <FlaskConical size={17} />
            <span>Chemical index</span>
          </button>
          <button
            className={filteredPanel ? "current" : ""}
            onClick={() => (filteredPanel ? close() : open("wildlife"))}
            aria-label="Wildlife studies"
          >
            <PawPrint size={17} />
            <span>Wildlife</span>
          </button>
          <button
            aria-label="Health & cases"
            title="Health & cases"
            className={showingEvidence ? "current" : ""}
            onClick={() => (showingEvidence ? close() : open("evidence"))}
          >
            <HeartPulse size={17} />
            <span>Health &amp; cases</span>
          </button>
          <button
            className={live ? "live-tab current" : "live-tab"}
            onClick={() =>
              live
                ? close()
                : watchPlace(
                    focus ??
                      (selected
                        ? {
                            lat: selected.lat,
                            lng: selected.lng,
                            name: selected.name,
                            kind: "pin",
                          }
                        : null),
                  )
            }
            aria-label="Live readings"
          >
            <i aria-hidden="true" />
            Live<span> readings</span>
          </button>
        </nav>
        <div
          className={"atlas-search " + (searching ? "searching" : "")}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setSearching(false);
          }}
        >
          <Search size={18} />
          <input
            ref={search}
            value={query}
            aria-label="Search places, chemicals or species"
            placeholder="City, ZIP, facility, chemical or species"
            onFocus={() => setSearching(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearching(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results) {
                if (
                  results.chemicals[0] &&
                  norm(results.chemicals[0]) === norm(query)
                )
                  chemical(results.chemicals[0]);
                else if (
                  results.industrial.length &&
                  norm(results.industrial[0].name) === norm(query)
                )
                  showCompound(results.industrial[0].id);
                else if (results.locations.length) locate(results.locations[0]);
                else if (results.sites.length) select(results.sites[0]);
                else if (results.pins.length) select(results.pins[0]);
                else if (results.industrial.length)
                  showCompound(results.industrial[0].id);
                else if (results.chemicals.length)
                  chemical(results.chemicals[0]);
              }
            }}
          />
          {searching || query ? (
            <button
              className="icon-button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                dismissSearch();
              }}
            >
              <X size={16} />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
          {searching && (
            <div className="search-results atlas-panel">
              {!results ? (
                <>
                  <button
                    className="locate-action"
                    onClick={() => open("find")}
                  >
                    <LocateFixed size={17} />
                    Find nearby facilities
                    <ArrowRight size={15} />
                  </button>
                  <button className="locate-action" onClick={() => open("air")}>
                    <RadioTower size={17} />
                    Browse air monitors <ArrowRight size={15} />
                  </button>
                  <button
                    className="locate-action"
                    onClick={() => watchPlace(null)}
                  >
                    <RadioTower size={17} />
                    Live air and water readings <ArrowRight size={15} />
                  </button>
                  <h3>Explore a chemical</h3>
                  <div className="compound-list">
                    {examples.map((c) => (
                      <button
                        onClick={() =>
                          c === "Benzene"
                            ? showCompound("benzene")
                            : chemical(c)
                        }
                        key={c}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <h3>Featured studies</h3>
                  {studies.slice(1, 4).map((pin) => resultRow(pin))}
                </>
              ) : (
                <>
                  {results.locations.map((p) => (
                    <button
                      className="atlas-list-row"
                      key={[p.name, p.lat, p.lng].join("-")}
                      onClick={() => locate(p)}
                    >
                      <MapPin size={17} />
                      <b>
                        {p.name}
                        {p.region ? ", " + p.region : ""}
                      </b>
                    </button>
                  ))}
                  {results.industrial.map((c) => (
                    <button
                      className="atlas-list-row"
                      key={c.id}
                      onClick={() => showCompound(c.id)}
                    >
                      <FlaskConical size={17} color="#ff845c" />
                      <span>
                        <b>{c.name}</b>
                        <small>
                          Industrial releases · 2024 · {shortMass(c.pounds)}
                        </small>
                      </span>
                    </button>
                  ))}
                  {results.chemicals.map((c) => (
                    <button
                      className="atlas-list-row"
                      key={c}
                      onClick={() => chemical(c)}
                    >
                      <Droplets size={17} />
                      <span>
                        <b>{c}</b>
                        <small>Air, water & wildlife records</small>
                      </span>
                    </button>
                  ))}
                  {results.sites.length > 0 && (
                    <h3>Reporting facilities · 2024</h3>
                  )}
                  {results.sites.map((pin) => resultRow(pin))}
                  {results.pins.length > 0 && <h3>Other records</h3>}
                  {results.pins.map((pin) => resultRow(pin))}
                  {!results.sites.length &&
                    !results.pins.length &&
                    !results.industrial.length &&
                    !results.chemicals.length &&
                    !results.locations.length && (
                      <p>
                        {(!placeIndex && !placeError) ||
                        (!sites.length && !siteError)
                          ? "Loading locations and facilities…"
                          : "No matches. Try a city, ZIP, facility, compound or species."}
                      </p>
                    )}
                </>
              )}
            </div>
          )}
        </div>
        <nav className="atlas-about">
          <button
            className={panel === "sources" ? "current" : ""}
            onClick={() => open("sources")}
            aria-label="Data sources"
          >
            <Database size={17} />
            <span>Data sources</span>
          </button>
          <i />
          <button onClick={() => open("help")} aria-label="Map guide">
            <CircleHelp size={20} />
          </button>
        </nav>
      </header>
      <aside
        ref={rail}
        className={
          "atlas-rail " +
          activePanel +
          " " +
          (home && hasReleases ? "overview" : "") +
          " " +
          (selected || showingEvidence || live || panel === "nearby"
            ? "has-selection"
            : "")
        }
        aria-label="Map controls and evidence"
      >
        {selected?.facility ? (
          <SiteDetail
            trace={
              <PathEntry
                trace={startPath}
                air={!!(highlighted?.chemical ?? selected.facility).air}
                water={!!(highlighted?.chemical ?? selected.facility).water}
              />
            }
            key={selected.id}
            site={selected.facility}
            substance={substance}
            onSubstance={setSubstance}
            medium={flow ?? medium}
            onMap={showCompound}
            onSite={(site) => select(facilityPin(site))}
            neighbors={neighbors}
            distance={focus ? distanceMiles(focus, selected) : undefined}
            back={backFromReport}
            close={close}
            minimize={() => setMobile(false)}
            fly={() => globe.current?.fly(selected, 950)}
            share={share}
          />
        ) : selected ? (
          <RecordPanel
            pollutant={panel === "air" ? pollutant : ""}
            onStation={() =>
              locate({
                lat: selected.lat,
                lng: selected.lng,
                name: selected.name,
                kind: "pin",
              })
            }
            onFacilities={() => browseCounty(selected)}
            key={selected.id}
            onChemical={showCompound}
            pin={selected}
            onYear={changeRecordYear}
            minimize={() => setMobile(false)}
            medium={medium}
            close={close}
            back={backFromReport}
            fly={() => fly(selected)}
            share={share}
          />
        ) : home && hasReleases ? (
          <>
            <button
              className="mobile-only close-summary"
              aria-label="Close overview"
              onClick={close}
            >
              <X size={18} />
            </button>
            <Overview
              year={year}
              medium={medium}
              totals={totals}
              find={() => open("find")}
              onMedium={changeMedium}
              onInfo={() => open("sources")}
              scope={scope}
              states={states}
              onScope={changeScope}
              onRank={() => {
                changeMedium(medium);
                open("rank");
              }}
            >
              {ranked.length ? (
                renderRanks(ranked.slice(0, 3))
              ) : (
                <p>No matching releases reported.</p>
              )}
            </Overview>
          </>
        ) : (
          <div className="atlas-panel list-panel" key={panel}>
            <div className="atlas-heading">
              <button
                className="text-button"
                onClick={
                  showingEvidence && chosenEvidence
                    ? () => chooseEvidence("")
                    : live && obs.station
                      ? () => {
                          obs.clear();
                          if (focus) fitLive(focus);
                        }
                      : tracing
                        ? () => {
                            setFlow(null);
                            if (focus) globe.current?.fly(focus, 950 / radius);
                          }
                        : compound
                          ? () => open("index")
                          : close
                }
              >
                <ChevronLeft size={16} />{" "}
                {showingEvidence && chosenEvidence
                  ? health.section === "cases"
                    ? "Cases"
                    : health.section === "research"
                      ? "Studies"
                      : "United States"
                  : live && obs.station
                    ? "Stations"
                    : tracing
                      ? "Facilities"
                      : compound
                        ? "Chemical index"
                        : "Globe"}
              </button>
              <button
                className="mobile-only fold-button"
                onClick={() => setMobile(false)}
              >
                View map
              </button>
              <button
                className="icon-button"
                aria-label="Close panel"
                onClick={close}
              >
                <X size={18} />
              </button>
            </div>
            {home && !hasReleases && (
              <>
                <h2>Visible layers</h2>
                {active.map((id) => (
                  <div key={id} className="source-group">
                    <h3 style={{ color: layers[id].color }}>
                      {layers[id].label} ·{" "}
                      {pins
                        .filter((p) => p.layer === id)
                        .length.toLocaleString("en-US")}
                    </h3>
                    <p>{layers[id].description}</p>
                  </div>
                ))}
                <button className="open-rank" onClick={() => open("options")}>
                  Change layers <Layers3 size={16} />
                </button>
                <button className="open-rank" onClick={reset}>
                  Return to industrial releases <ArrowRight size={16} />
                </button>
              </>
            )}
            {panel === "options" && (
              <>
                <h2>Map layers</h2>
                <p>
                  Choose which records appear on the globe. The timeline changes
                  industrial releases only.
                </p>
                <button className="locate-action" onClick={() => open("air")}>
                  <RadioTower size={17} />
                  Browse air monitors <ArrowRight size={15} />
                </button>
                <div className="layer-content">
                  {layerIds.map((id) => {
                    const Icon = icons[id],
                      l = layers[id];
                    return (
                      <button
                        key={id}
                        className="layer-row"
                        role="switch"
                        aria-checked={active.includes(id)}
                        title={l.description}
                        onClick={() => toggle(id)}
                      >
                        <Icon size={19} color={l.color} />
                        {l.label}
                        <span
                          className="switch"
                          style={
                            active.includes(id)
                              ? { background: l.color }
                              : undefined
                          }
                        >
                          <i />
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  className="open-rank"
                  onClick={() =>
                    setActive(
                      active.length === layerIds.length
                        ? ["releases"]
                        : layerIds,
                    )
                  }
                >
                  {active.length === layerIds.length
                    ? "Industrial releases only"
                    : "Show all layers"}
                </button>
                <button className="open-rank" onClick={() => open("sources")}>
                  Coverage and sources <ArrowRight size={15} />
                </button>
              </>
            )}
            {showingEvidence && (
              <HealthEvidence
                view={health}
                choose={chooseEvidence}
                switchTo={switchEvidence}
                nearby={(p, mode) => {
                  const place = {
                    name: p.location,
                    lng: p.lng,
                    lat: p.lat,
                    kind: "pin" as const,
                  };
                  if (mode === "live") watchPlace(place, 25, "air");
                  else reportsAt(place, 25);
                }}
                releases={(code) => {
                  open("layers");
                  setYear(2024);
                  setMedium("pounds");
                  changeScope(code);
                  setActive(["releases"]);
                }}
                samples={() => {
                  open("layers");
                  setScope("");
                  setActive(["pharma"]);
                  globe.current?.fly({ lat: 44, lng: -85 }, 3.4);
                }}
              />
            )}
            {live && !focus && (
              <MonitorSwitch medium={obs.medium} change={obs.setMedium} />
            )}
            {live && focus && (
              <ObservationsPanel
                o={obs}
                focus={focus}
                radius={radius}
                resize={(r) => watchPlace(focus, r)}
                change={() => watchPlace(null)}
                move={dropPin}
                inspect={inspectStation}
                pick={inspectMatch}
                fit={fitLive}
                reports={() => reportsAt(focus, radius)}
                annual={() => open("air")}
                trace={() => {
                  if (obs.station) {
                    reportsAt({ ...obs.station, kind: "pin" }, radius);
                    setFlow(obs.medium);
                    path.start("", "");
                  }
                }}
                siteError={siteError}
                sitesReady={!!sites.length}
                retrySites={() => retrySites((n) => n + 1)}
              />
            )}
            {(panel === "find" || (live && !focus)) && (
              <Finder
                live={live ? obs.medium : undefined}
                liveExample={() =>
                  watchPlace(
                    obs.medium === "air"
                      ? livePlaces.detroit
                      : livePlaces.desmoines,
                  )
                }
                monitor={() => watchPlace(null)}
                demo={(mode) => startPath(mode, true)}
                locate={locate}
                gps={gps}
                positioning={positioning}
                warning={gpsMessage}
                pin={dropPin}
                points={placeIndex}
                placeError={placeError}
                center={searchCenter}
              />
            )}
            {panel === "index" && <ChemicalBook select={showCompound} />}
            {(panel === "rank" || compound) && (
              <>
                {compound ? (
                  <>
                    <CompoundHeader compound={compound} medium={medium} />
                    <details className="effect-disclosure">
                      <summary>Effects on people &amp; wildlife</summary>
                      <Effects c={compound} />
                    </details>
                  </>
                ) : (
                  <>
                    <h2>Release hotspots</h2>
                    <p>
                      {year} EPA TRI · {scope ? scope + " · " : ""}Counties and
                      equivalents ranked by pounds reported on site, including
                      disposal. Mass alone cannot measure health risk.
                    </p>
                  </>
                )}
                {controlModes}
                <input
                  className="list-search"
                  value={region}
                  placeholder="Filter by county or state code"
                  onChange={(e) => {
                    setLimit(40);
                    setRegion(e.target.value);
                  }}
                />
                {renderRanks(rows.slice(0, limit))}
                {!rows.length && <p>No matching releases here.</p>}
                {rows.length > limit && (
                  <button
                    className="open-rank"
                    onClick={() => setLimit(limit + 40)}
                  >
                    Show more <ChevronDown size={15} />
                  </button>
                )}
              </>
            )}
            {panel === "air" && (
              <>
                <h2>Air monitors</h2>
                <p>
                  Compare outdoor air measurements from EPA stations in 2024.
                  Choose one pollutant to see its annual average at each site.
                </p>
                <StationFilters
                  pollutant={pollutant}
                  change={(v) => {
                    setPollutant(v);
                    setLimit(40);
                  }}
                  query={airQuery}
                  search={(v) => {
                    setAirQuery(v);
                    setLimit(40);
                  }}
                />
                <h3>
                  {airPins.length.toLocaleString("en-US")}{" "}
                  {airPins.length === 1 ? "station" : "stations"}
                </h3>
                {!airPins.length && (
                  <p>Try a wider area or a different pollutant.</p>
                )}
                {airPins.slice(0, limit).map((pin) => resultRow(pin))}
                {airPins.length > limit && (
                  <button
                    className="open-rank"
                    onClick={() => setLimit(limit + 40)}
                  >
                    Show more stations
                  </button>
                )}
              </>
            )}
            {panel === "wildlife" && (
              <>
                <h2>Wildlife studies</h2>
                <p>
                  Explore {studies.length} studies. Field markers locate study
                  areas. Lab markers locate the research institution.
                </p>
                {studies.map((pin) => (
                  <article key={pin.id} className="wild-card">
                    <WildlifePhoto id={pin.id} select={() => select(pin)} />
                    {resultRow(pin)}
                  </article>
                ))}
              </>
            )}
            {tracing &&
              focus &&
              (!sites.length ? (
                siteError ? (
                  <button
                    className="open-rank"
                    onClick={() => retrySites((n) => n + 1)}
                  >
                    Retry facility reports
                  </button>
                ) : (
                  <p role="status">Loading facility reports…</p>
                )
              ) : (
                <PathPanel
                  mode={tracing}
                  t={path}
                  focus={focus}
                  radius={radius}
                  resize={(r) => {
                    setRadius(r);
                    globe.current?.fly(focus, 950 / r);
                  }}
                  changeMode={(m) => {
                    setFlow(m);
                    path.select();
                    setHover(null);
                  }}
                  report={select}
                  movePin={dropPin}
                  changeLocation={() => open("find")}
                  fit={fitPath}
                  show={showTrace}
                />
              ))}
            {browsing && !tracing && (
              <ReportingList
                monitor={
                  focus
                    ? () => watchPlace(focus, Math.max(10, radius))
                    : undefined
                }
                trace={startPath}
                focus={focus}
                county={county}
                nearby={matches}
                source={sites}
                loading={!sites.length}
                failed={siteError}
                retry={() => {
                  setSiteError(false);
                  retrySites((n) => n + 1);
                }}
                medium={medium}
                setMedium={changeMedium}
                chemical={localChemical}
                setChemical={(id) => {
                  setLocalChemical(id);
                  setLimit(40);
                }}
                radius={radius}
                resize={(r) => {
                  setRadius(r);
                  setLimit(40);
                  setSiteQuery("");
                  setLocalChemical("");
                  if (focus) globe.current?.fly(focus, 950 / r);
                }}
                limit={limit}
                more={() => setLimit(limit + 40)}
                onSelect={select}
                other={other}
                setOther={setOther}
                otherCount={nearbyEvidence.length - airCount}
                airCount={airCount}
                movePin={dropPin}
                find={() => open("find")}
                query={siteQuery}
                setQuery={(q) => {
                  setSiteQuery(q);
                  setLimit(40);
                }}
                order={order}
                setOrder={setOrder}
              >
                {nearby
                  .slice(0, limit)
                  .map(({ pin, miles }) => resultRow(pin, miles))}
                {nearby.length > limit && (
                  <button
                    className="open-rank"
                    onClick={() => setLimit(limit + 40)}
                  >
                    Show more
                  </button>
                )}
              </ReportingList>
            )}
            {panel === "results" && (
              <>
                <h2>{filter}</h2>
                <p>
                  {pins.length} matching air, water and wildlife records across
                  all study periods. Industrial reports are searchable
                  separately in the chemical index.
                </p>
                {pins.slice(0, limit).map((pin) => resultRow(pin))}
                {pins.length > limit && (
                  <button
                    className="open-rank"
                    onClick={() => setLimit(limit + 40)}
                  >
                    Show more <ChevronDown size={15} />
                  </button>
                )}
              </>
            )}
            {details && (
              <>
                <h2>{panel === "help" ? "Map guide" : "Data sources"}</h2>
                {panel === "help" ? (
                  <>
                    <h3>Find nearby facilities</h3>
                    <p>
                      Search for a U.S. city, ZIP or facility. In 2024 the globe
                      switches from county totals to individual reporting sites
                      as you zoom in. Select a facility and then any reported
                      chemical for amounts and possible effects. Use the nearby
                      list to distinguish facilities that share coordinates.
                    </p>
                    <p>
                      Choose a search radius to measure straight-line distances.
                      The circle is a search boundary. It does not predict where
                      chemicals travel.
                    </p>
                    <h3>Explore the globe</h3>
                    <p>
                      Drag to rotate. Scroll, pinch or double-click to zoom.
                      Hover over a dot to preview the evidence. Select a dot for
                      details or click between dots for nearby records.
                    </p>
                    <h3>Trace wind and rivers</h3>
                    <p>
                      Choose a location, then select Trace wind or Trace water.
                      Change the wind by dragging the dial or load an hourly
                      forecast. Select a facility marker to inspect its closest
                      pass. These paths show hypothetical travel and mapped flow
                      directions. They cannot tell you whether a release reached
                      you.
                    </p>
                    <h3>Read the markers</h3>
                    <p>
                      Larger, redder lights indicate more reported pounds per
                      county. Gold, blue, purple, pink and green dots mark the
                      other layers. Zoom in to separate overlapping records.
                      Only a selection can fit at once. Blank areas don’t
                      establish clean air or water.
                    </p>
                    <h3>Follow a chemical</h3>
                    <p>
                      Use the chemical index to map a single reporting category
                      in 2024. In the overview, select a year or press play for
                      a decade of annual totals. Select the large number to see
                      a daily average.
                    </p>
                    <h3>Compare releases</h3>
                    <p>
                      Choose air, water or land to rank U.S. counties by
                      reported pounds for that medium. Land includes underground
                      injection. A heavier release can be less toxic than a
                      lighter one.
                    </p>
                    <h3>Keyboard shortcuts</h3>
                    <p>
                      Press / to search. Focus the globe and use arrow keys to
                      move, + and − to zoom, Enter to select the marker nearest
                      the center, and Home to reset the view. Escape closes
                      details.
                    </p>
                    <button
                      className="open-rank"
                      onClick={() => open("sources")}
                    >
                      See data sources <ArrowRight size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    <p>
                      These are historical records. Coverage is primarily U.S.
                      and varies by dataset.
                    </p>
                    {layerIds.map((id) => (
                      <div className="source-group" key={id}>
                        <h3 style={{ color: layers[id].color }}>
                          {layers[id].label}
                        </h3>
                        <p>{layers[id].description}</p>
                        {id === "releases" && (
                          <p>
                            EPA TRI, 2015–2024, including U.S. territories.
                            Totals include on-site disposal and underground
                            injection. Reporting requirements and chemical lists
                            change over time. Daily averages divide annual
                            totals by calendar days. Only 2024 offers every
                            positive chemical category. Earlier reports show the
                            top five in each area. {releaseMeta.limitation} Zoom
                            in on 2024 to see the individual facilities
                            reporting a chemical. At county scale the marker
                            stays at the largest reporter across all chemicals.
                          </p>
                        )}
                        {id === "wildlife" ? (
                          <button
                            className="source-link"
                            onClick={() => open("wildlife")}
                          >
                            Browse study references <ArrowRight size={14} />
                          </button>
                        ) : (
                          <a
                            className="source-link"
                            href={layerInfo[id]}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {layers[id].source}
                            <ArrowUpRight size={14} />
                          </a>
                        )}
                      </div>
                    ))}
                    <h3>Wind and water paths</h3>
                    <p>
                      One National Weather Service surface forecast drives the
                      hourly wind scenario. Water routes use reported receiving
                      waters and the USGS downstream network. The exact release
                      times and outfalls are unknown.
                    </p>
                    <a
                      className="source-link"
                      href="https://www.weather.gov/documentation/services-web-api"
                      target="_blank"
                      rel="noreferrer"
                    >
                      NWS forecast data <ArrowUpRight size={14} />
                    </a>
                    <a
                      className="source-link"
                      href="https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-plus-data-files-calendar-years-1987-present"
                      target="_blank"
                      rel="noreferrer"
                    >
                      EPA TRI Basic Plus <ArrowUpRight size={14} />
                    </a>
                    <a
                      className="source-link"
                      href="https://doi.org/10.5066/P13IRYTB"
                      target="_blank"
                      rel="noreferrer"
                    >
                      USGS river network <ArrowUpRight size={14} />
                    </a>
                    <h3>Local searches</h3>
                    <p>
                      Industrial sites use 2024 EPA TRI facility coordinates.
                      Nearby results include sites with positive on-site totals.
                      Towns and ZIP tabulation areas use representative points
                      from the 2024 Census Gazetteer. These can be miles from a
                      home. Select a point on the globe for a more local search.
                    </p>
                    <a
                      className="source-link"
                      target="_blank"
                      rel="noreferrer"
                      href="https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html"
                    >
                      Census Gazetteer <ArrowUpRight size={14} />
                    </a>
                    <h3>Imagery</h3>
                    <p>
                      NASA Blue Marble, July 2004. Natural Earth boundaries and
                      places. Cloud composite by Matt Eason. Contains modified
                      EUMETSAT data. Detailed imagery from USDA, USGS The
                      National Map. Imagery dates vary.
                    </p>
                  </>
                )}
                <a className="source-link" href={recordsHref()}>
                  Advanced record explorer <ArrowUpRight size={14} />
                </a>
                <Link
                  className="source-link"
                  prefetch={false}
                  href="/case-studies"
                >
                  <BookOpen size={15} /> Field files <ArrowUpRight size={14} />
                </Link>
              </>
            )}
          </div>
        )}
      </aside>
      {showingEvidence && !mobileOpen && <CancerPlayback view={health} />}
      {(!home || !hasReleases) && !mobileOpen && (
        <button
          className="mobile-only resume-map"
          onClick={() => setMobile(true)}
        >
          <span>
            {showingEvidence
              ? (health.selected?.name ??
                {
                  cancer: "Cancer incidence",
                  cases: "Landmark cases",
                  research: "Reproductive health",
                }[health.section])
              : tracing
                ? "Wind & river controls"
                : (selected?.name ??
                  compound?.name ??
                  filterForPanel(panel, filter, county?.name || focus?.name))}
          </span>
          <ChevronDown size={16} />
        </button>
      )}
      {home && hasReleases && !mobileOpen && (
        <button
          className="mobile-only mini-stat"
          onClick={() => {
            setPlaying(false);
            setMobile(true);
          }}
          aria-label="Show release overview"
        >
          <span>
            EPA TRI · {scope || "U.S."} · {year}
          </span>
          <strong>
            {totals[medium] >= 1e9
              ? (totals[medium] / 1e9).toFixed(2) + "B lb"
              : shortMass(totals[medium])}
          </strong>
          <small>
            {medium === "pounds"
              ? "Released or disposed of on-site"
              : media[medium] + " releases"}{" "}
            <ChevronRight size={14} />
          </small>
        </button>
      )}
      <button
        className="layers-trigger desk-only"
        aria-label="Map layers"
        aria-expanded={panel === "options" && !selected}
        onClick={() =>
          panel === "options" && !selected ? close() : open("options")
        }
      >
        <Layers3 size={17} /> Layers{" "}
        {active.length > 1 && <b>{active.length}</b>}
      </button>
      {pinpoint ? (
        <div className="map-instruction">
          Click or tap where you want to search{" "}
          <button
            onClick={() => {
              setPinpoint(false);
              setMobile(true);
            }}
          >
            Cancel
          </button>
        </div>
      ) : (
        !selected &&
        !tracing &&
        localZoom &&
        (home || browsing) && (
          <button className="search-here" onClick={searchCenter}>
            <Crosshair size={16} />
            Search this area
          </button>
        )
      )}
      {siteError && !browsing && (localZoom || pendingSite) && (
        <div className="atlas-notice">
          Facility data unavailable{" "}
          <button
            onClick={() => {
              setSiteError(false);
              retrySites((n) => n + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
      <div className="globe-tools">
        <button
          className="north-tool"
          title="Reset U.S. view"
          aria-label="Reset U.S. view"
          onClick={reset}
        >
          <span>N</span>
          <svg width="19" height="25" viewBox="0 0 20 28">
            <path d="M10 1L17 14L10 11L3 14Z" fill="#ff806e" />
            <path d="M10 27L3 14L10 17L17 14Z" fill="#e8eef0" />
          </svg>
        </button>
        <div className="tool-group">
          <button
            onClick={() => globe.current?.zoom(1.65)}
            title="Zoom in"
            aria-label="Zoom in"
          >
            <Plus size={20} />
          </button>
          <button
            onClick={() => globe.current?.zoom(1 / 1.65)}
            title="Zoom out"
            aria-label="Zoom out"
          >
            <Minus size={20} />
          </button>
        </div>
        <div className="tool-group">
          <button
            onClick={gps}
            title="Use my location"
            aria-label="Use my location"
          >
            <Crosshair size={18} />
          </button>
          <button
            onClick={() => globe.current?.home()}
            title="Reset camera"
            aria-label="Reset camera"
          >
            <RotateCcw size={17} />
          </button>
        </div>
        <div className="tool-group desk-only">
          <button
            onClick={() => {
              if (!document.fullscreenEnabled) setFloating(!floating);
              else if (full) void document.exitFullscreen();
              else
                void root.current
                  ?.requestFullscreen()
                  .catch(() => setFloating(!floating));
            }}
            title="Fullscreen"
            aria-label="Fullscreen"
          >
            {full || floating ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>
      <div className="atlas-mode">
        <button
          className="mobile-only mobile-layers"
          aria-label="Map layers"
          onClick={() => open("options")}
        >
          <Layers3 size={17} /> Layers
        </button>
        <button
          className="mobile-only finder-mobile"
          aria-label="Find facilities near me"
          onClick={() => open("find")}
        >
          <LocateFixed size={16} />
          Near me
        </button>
        <button
          className="mode-change"
          onClick={() => setNight(!night)}
          aria-label={night ? "Switch to satellite" : "Switch to night"}
          title={night ? "Switch to satellite" : "Switch to night"}
        >
          {night ? <Moon size={16} /> : <EarthIcon size={16} />}
          {night ? "Night" : "Satellite"}
          {night ? <Sun size={14} /> : <Moon size={14} />}
        </button>
      </div>
      {home && hasReleases && (
        <Timeline year={year} playing={playing} change={showYear} play={play} />
      )}
      {tracing && focus && !pinpoint && (
        <PathKey
          t={path}
          recenter={() => globe.current?.fly(focus, 950 / radius)}
        />
      )}
      {hasReleases && !selected && !tracing && !(browsing && other) && (
        <MassKey sites={siteView} />
      )}
      <div className="atlas-footer">
        <button onClick={() => open("sources")}>
          NASA · Natural Earth · USGS <Info size={12} />
        </button>
      </div>
      {hover && !searching && (
        <div
          className="atlas-tooltip"
          style={{
            left: Math.min(window.innerWidth - 267, Math.max(12, hover.x + 18)),
            top:
              hover.y > window.innerHeight - 200
                ? hover.y - 181
                : Math.max(80, hover.y - 46),
          }}
        >
          <div
            className="eyebrow"
            style={{
              color: hover.pin.evidence?.color ?? layers[hover.pin.layer].color,
            }}
          >
            {hover.pin.evidence
              ? {
                  cancer: "Cancer incidence",
                  research: "Published study",
                  cases: "Legal milestone",
                }[hover.pin.evidence.section]
              : hover.pin.live
                ? hover.pin.live.source
                  ? "Inventory facility"
                  : hover.pin.live.medium === "water"
                    ? "USGS water"
                    : "Preliminary air"
                : hover.pin.facility
                  ? "Reporting facility"
                  : layers[hover.pin.layer].label}{" "}
            · {hover.pin.period}
          </div>
          <b>{hover.pin.name}</b>
          <p>
            {hover.pin.facility
              ? hover.pin.location +
                " · " +
                hover.pin.value +
                " · " +
                media[
                  tracing ?? (hover.pin === highlighted ? "pounds" : medium)
                ]
              : hover.pin.area
                ? shortMass(mass(hover.pin, medium)) + " · " + media[medium]
                : hover.pin.location + " · " + hover.pin.value}
          </p>
          {!hover.pin.evidence && !hover.pin.live && !hover.pin.chemical && (
            <SummaryTag pin={hover.pin} />
          )}
          {hover.pin.compounds.length > 0 && (
            <span>
              {hover.pin.area && !hover.pin.chemical && medium !== "pounds"
                ? "All media · "
                : ""}
              {hover.pin.compounds.slice(0, 3).join(" · ")}
            </span>
          )}
        </div>
      )}
      {((!showingEvidence && !live && !pins.length && !browsing) || notice) && (
        <div className="atlas-notice">
          {notice ||
            (active.length
              ? "No records for this filter."
              : "Turn on a layer to see records.")}
          {!notice && (
            <button onClick={reset}>
              <Check size={14} />
              Show all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
