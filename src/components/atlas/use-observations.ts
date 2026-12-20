import { useEffect, useMemo, useState } from "react";
import { loadRiverRoutes } from "@/lib/map/river-routes";
import { loadReceiving } from "@/lib/map/receiving";
import type { Facility } from "@/lib/map/tri-facilities";
import type { Pin } from "@/lib/map/atlas-records";
import { shortMass } from "@/lib/map/atlas-records";
import {
  inventoryMatches,
  loadInventory,
  supportsInventory,
} from "@/lib/observations/nei";
import type {
  Medium,
  Point,
  Report,
  Station,
  Reading,
} from "@/lib/observations/types";
import {
  range,
  rankMatches,
  compareTri,
  isSurfaceWater,
  compareAir,
  stamp,
  units,
  triCategories,
  type Hydro,
} from "@/lib/observations/compare";

function useFeed(medium: Medium, focus: Point | null, radius: number) {
  const [refresh, request] = useState(0);
  const [reply, set] = useState<{
    key: string;
    report?: Report;
    token: number;
    error: boolean;
    clock: number;
  }>();
  const [tick, setTick] = useState(0);
  const key = focus
    ? medium +
      "/" +
      focus.lat.toFixed(1) +
      "/" +
      focus.lng.toFixed(1) +
      "/" +
      radius
    : "";
  useEffect(() => {
    if (!key) return;
    const poll = () => {
      if (document.visibilityState === "visible") request((n) => n + 1);
    };
    const clock = setInterval(() => setTick(Date.now()), 60000);
    const interval = setInterval(poll, 600000);
    const wake = () => {
      setTick(Date.now());
      poll();
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(interval);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [key]);
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const [mode, lat, lng, radius] = key.split("/");
    let disposed = false;
    const timeout = setTimeout(() => controller.abort(), 24000);
    void fetch("/api/observations/" + mode, {
      method: "POST",
      body: new URLSearchParams({ lat, lng, radius }),
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const report: Report = await r.json();
        if (
          report.medium !== mode ||
          !Array.isArray(report.stations) ||
          !Number.isFinite(Date.parse(report.checkedAt))
        )
          throw new Error();
        if (!disposed)
          set({ key, report, token: refresh, error: false, clock: Date.now() });
      })
      .catch(() => {
        if (!disposed)
          set((prev) => ({
            key,
            report: prev?.key === key ? prev.report : undefined,
            token: refresh,
            error: true,
            clock: Date.now(),
          }));
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      disposed = true;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [key, refresh]);
  const current = key && reply?.key === key ? reply : undefined;
  return {
    report: current?.report,
    loading: current?.token !== refresh,
    failed: current?.error,
    now: Math.max(tick, current?.clock ?? 0),
    retry: () => request((n) => n + 1),
  };
}

type Inventory = Awaited<ReturnType<typeof loadInventory>>;
function useInventory(air: boolean, water: boolean) {
  const [inventory, putInventory] = useState<Inventory>();
  const [hydro, putHydro] = useState<Hydro>();
  const [token, reload] = useState(0);
  const [fault, fail] = useState<{ mode: Medium; token: number }>();
  useEffect(() => {
    const cancel = new AbortController();
    if (air && !inventory)
      void loadInventory(cancel.signal)
        .then((data) => {
          if (!cancel.signal.aborted) putInventory(data);
        })
        .catch(() => {
          if (!cancel.signal.aborted) fail({ mode: "air", token });
        });
    if (water && !hydro)
      void Promise.all([loadRiverRoutes(), loadReceiving()])
        .then(([routes, receiving]) => {
          if (!cancel.signal.aborted) putHydro({ routes, receiving });
        })
        .catch(() => {
          if (!cancel.signal.aborted) fail({ mode: "water", token });
        });
    return () => cancel.abort();
  }, [air, water, inventory, hydro, token]);
  const pending = air ? !inventory : water ? !hydro : false;
  const failed =
    pending && fault?.token === token && fault.mode === (air ? "air" : "water");
  return {
    inventory,
    hydro,
    pending: pending && !failed,
    failed,
    retry: () => reload((n) => n + 1),
  };
}
function livePin(s: Station, r: Reading, medium: Medium, active: boolean): Pin {
  return {
    id: "obs-" + s.id,
    layer: medium === "air" ? "monitors" : "pfas",
    name: s.name,
    lat: s.lat,
    lng: s.lng,
    location: r.name,
    period: stamp(r.time),
    url: r.url ?? s.url,
    value: units(r),
    compounds: [],
    live: { medium, active, station: s.id },
  };
}
export function useObservations(
  focus: Point | null,
  radius: number,
  sites: Facility[],
  initialMedium: Medium,
) {
  const [medium, choose] = useState<Medium>(initialMedium);
  const feed = useFeed(medium, focus, radius);
  const [filter, setCode] = useState("");
  const [stationId, select] = useState("");
  const [readingCode, setReading] = useState("");
  const [candidate, setCandidate] = useState("");
  const [showAll, expand] = useState(false);
  const clear = () => {
    select("");
    setReading("");
    setCandidate("");
    expand(false);
  };
  const reset = () => {
    clear();
    setCode("");
  };
  const all = useMemo(
    () =>
      focus && feed.report ? range(feed.report.stations, focus, radius) : [],
    [focus, feed.report, radius],
  );
  const options = useMemo(() => {
    const found = new Map<string, Reading>();
    for (const { item } of all)
      for (const r of item.readings) found.set(r.code, r);
    return [...found.values()].sort(
      (a, b) =>
        Number(a.kind === "indicator") - Number(b.kind === "indicator") ||
        a.name.localeCompare(b.name),
    );
  }, [all]);
  const rows = useMemo(
    () =>
      all.flatMap(({ item, miles }) => {
        const readings = item.readings
          .filter((r) =>
            filter === "chemicals"
              ? r.kind === "pollutant"
              : !filter || r.code === filter,
          )
          .sort(
            (a, b) =>
              Number(a.kind === "indicator") - Number(b.kind === "indicator") ||
              Date.parse(b.time) - Date.parse(a.time) ||
              Number((b.value ?? 0) > 0) - Number((a.value ?? 0) > 0) ||
              Number(b.code === "PM25") - Number(a.code === "PM25"),
          );
        return readings.length ? [{ station: item, miles, readings }] : [];
      }),
    [all, filter],
  );
  const current = rows.find((r) => r.station.id === stationId);
  // Keep the inspected series stable across refreshes, including reordering.
  const reading = current?.station.readings.find((r) => r.code === readingCode);
  const station = reading ? current?.station : undefined;
  const missingSeries = !!stationId && !!feed.report && !reading;
  const eligible =
    !!reading &&
    reading.kind === "pollutant" &&
    reading.value !== null &&
    reading.value > 0;
  const tri = eligible && triCategories(medium, reading).length > 0;
  const nei = eligible && medium === "air" && supportsInventory(reading.code);
  const lookup = useInventory(
    nei,
    tri && medium === "water" && isSurfaceWater(station),
  );
  const matches = useMemo(() => {
    if (!eligible || !station || !reading) return [];
    const comparisons =
      tri && (!nei || !lookup.inventory)
        ? compareTri(station, reading, medium, radius, sites, lookup.hydro)
        : [];
    return rankMatches(
      medium === "water"
        ? comparisons
        : compareAir(
            station,
            reading,
            nei && lookup.inventory
              ? inventoryMatches(
                  lookup.inventory,
                  reading.code,
                  station,
                  radius,
                )
              : [],
            comparisons,
          ),
    );
  }, [
    sites,
    medium,
    station,
    reading,
    eligible,
    tri,
    nei,
    radius,
    lookup.inventory,
    lookup.hydro,
  ]);
  const visible = showAll ? matches : matches.slice(0, 6);
  const selected = matches.find((m) => m.id === candidate);
  const pins = useMemo(() => {
    if (!station || !reading)
      return rows.map((row) =>
        livePin(row.station, row.readings[0], medium, false),
      );
    const sources = matches.slice(0, showAll ? 100 : 6);
    if (selected && !sources.includes(selected)) sources.unshift(selected);
    return [
      livePin(station, reading, medium, true),
      ...sources.map(
        (m): Pin => ({
          id: "source-" + m.id,
          name: m.name,
          lat: m.lat,
          lng: m.lng,
          layer: "releases",
          location: m.pollutant,
          period: m.source + " " + m.year,
          value: shortMass(m.pounds),
          url: m.url,
          compounds: [],
          live: {
            medium,
            source: m.id,
            active: m === selected,
            aligned: !!m.evidence,
            route: m === selected ? m.river?.points : undefined,
          },
        }),
      ),
    ];
  }, [station, reading, medium, matches, selected, rows, showAll]);
  return {
    feed,
    missingSeries,
    all,
    rows,
    options,
    medium,
    filter,
    station,
    reading,
    current,
    eligible,
    lookup,
    tri,
    nei,
    matches,
    visible,
    selected,
    showAll,
    pins,
    clear,
    reset,
    expand,
    setCandidate,
    setMedium: (m: Medium) => {
      reset();
      choose(m);
    },
    setFilter: (c: string) => {
      clear();
      setCode(c);
    },
    inspect: (s: Station, code?: string) => {
      clear();
      select(s.id);
      setReading(
        code ??
          rows.find((row) => row.station.id === s.id)?.readings[0]?.code ??
          "",
      );
    },
    changeReading: (c: string) => {
      setCandidate("");
      expand(false);
      setReading(c);
    },
  };
}
export type Observations = ReturnType<typeof useObservations>;
