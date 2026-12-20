import { useEffect, useState, useMemo } from "react";
import type { Pin } from "@/lib/map/atlas-records";
import { landmarkCases } from "@/data/landmark-cases";
import { reproductiveStudies } from "@/data/reproductive-studies";

export type EvidenceSection = "cancer" | "research" | "cases";
type Registry = typeof import("@/lib/map/health-data");
export const palette = [
  "#4771be",
  "#42b5cb",
  "#85dbc0",
  "#f4dc92",
  "#fea264",
  "#df6071",
  "#ba407d",
];
export const missing = "#646d7b";
export function rate(v: number | null) {
  return v == null ? "Unavailable" : v.toFixed(1);
}
export function useEvidence(
  enabled: boolean,
  start?: EvidenceSection,
  entry?: string,
  category?: string,
  diagnosed?: number,
) {
  const [section, setSection] = useState<EvidenceSection>(start ?? "cancer");
  const [selection, select] = useState(start ? (entry ?? "") : "");
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [failed, setFailed] = useState(false);
  const [siteId, setSite] = useState(category ?? "all");
  const [period, setPeriod] = useState(diagnosed);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!enabled || registry || section !== "cancer") return;
    let active = true;
    import("@/lib/map/health-data")
      .then((d) => {
        if (active) setRegistry(d);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [enabled, registry, section]);
  const site = registry?.sites.find((s) => s.id === siteId)?.id ?? "all";
  const years = registry?.years;
  const year =
    years && period != null && years.includes(period)
      ? period
      : (years?.at(-1) ?? 2023);
  const index = years?.indexOf(year) ?? 0;
  useEffect(() => {
    if (!enabled || !years || section !== "cancer" || !playing) return;
    const timer = window.setTimeout(() => {
      if (index === years.length - 1) setPlaying(false);
      else setPeriod(years[index + 1]);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [playing, years, index, enabled, section]);
  function togglePlay() {
    if (!playing && year === years?.at(-1)) setPeriod(years?.[0]);
    setPlaying(!playing);
  }
  const extent = useMemo(
    () => registry?.range(site) ?? [0, 1],
    [registry, site],
  );
  const records = useMemo(
    () =>
      section === "cases"
        ? landmarkCases.filter((r) =>
            [r.name, r.substance, r.location, r.year, r.summary]
              .join(" ")
              .toLowerCase()
              .includes(search.trim().toLowerCase()),
          )
        : section === "research"
          ? reproductiveStudies.filter((r) => !topic || r.topic === topic)
          : [],
    [section, search, topic],
  );
  const pins = useMemo<Pin[]>(() => {
    if (!enabled) return [];
    if (section === "cancer") {
      if (!registry) return [];
      return Object.entries(registry.boundaries).map(
        ([id, { lat, lng, rings }]) => {
          const s = registry.states[id];
          const v = s.rates[site][index];
          const color =
            v == null
              ? missing
              : palette[
                  Math.min(
                    palette.length - 1,
                    Math.floor(
                      (palette.length * (v - extent[0])) /
                        (extent[1] - extent[0] || 1),
                    ),
                  )
                ];
          return {
            id,
            layer: "wildlife",
            name: s.name,
            location: "New cases per 100,000",
            lat,
            lng,
            period: String(year),
            value: rate(v),
            compounds: [],
            url: registry.source,
            evidence: {
              section,
              active: id === selection,
              color,
              tag: id,
              rings,
            },
          };
        },
      );
    }
    return records.map((r) => ({
      id: r.id,
      layer: "wildlife",
      name: r.name,
      location: r.location,
      lat: r.lat,
      lng: r.lng,
      period: String(r.year),
      value: "topic" in r ? r.topic : r.substance,
      compounds: [],
      url: r.url,
      evidence: {
        section,
        active: r.id === selection,
        color:
          "topic" in r
            ? r.topic === "Semen quality"
              ? "#65d4f6"
              : "#f2a7d8"
            : "#ffae71",
        tag: r.location.split(",")[0],
      },
    }));
  }, [
    enabled,
    section,
    index,
    site,
    year,
    registry,
    selection,
    extent,
    records,
  ]);
  const selected = pins.find((p) => p.id === selection);
  return {
    section,
    setSection,
    select,
    selection,
    selected,
    records,
    topic,
    setTopic,
    search,
    setSearch,
    registry,
    failed,
    site,
    setSite,
    year,
    index,
    playing,
    setPlaying,
    setPeriod,
    togglePlay,
    pins,
    extent,
  };
}
export type HealthView = ReturnType<typeof useEvidence>;
