import { useEffect, useMemo, useState } from "react";
import { facilityPin, type SearchPoint } from "@/lib/map/local-search";
import { distanceMiles } from "@/lib/map/atlas-projection";
import type { Facility } from "@/lib/map/tri-facilities";
import { loadWind, type WindForecast } from "@/lib/map/wind-source";
import {
  loadRiverRoutes,
  riverApproach,
  type RiverRoute,
} from "@/lib/map/river-routes";
import {
  loadReceiving,
  receivingWaters,
  type ReceivingData,
} from "@/lib/map/receiving";
import {
  windTrace,
  sortedTraces,
  type FlowScene,
  type Trace,
  type PathMode,
} from "@/lib/map/transport";

type Hydro = { routes: Map<string, RiverRoute[]>; receiving: ReceivingData };
export const routeKey = (t: Trace) =>
  t.pin.id + "|" + (t.river?.receiving ?? "");
export function useTransport(
  mode: PathMode | null,
  focus: SearchPoint | null,
  sites: Facility[],
  radius: number,
) {
  const [from, setFrom] = useState(110),
    [speed, setSpeed] = useState(8);
  const [duration, setDuration] = useState(3),
    [offset, setOffset] = useState(0);
  const [tolerance, setTolerance] = useState(1);
  const [forecast, setForecast] = useState(false);
  const [weather, setWeather] = useState<{
    at: SearchPoint;
    data?: WindForecast;
    error?: string;
    revision: number;
  }>();
  const [hydro, setHydro] = useState<Hydro>();
  const [waterError, setWaterError] = useState(false);
  const [revision, retry] = useState(0);
  const [substance, setSubstance] = useState("");
  const [chosen, choose] = useState("");
  const [paused, pause] = useState(false);
  const [isolate, setIsolate] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => pause(reduce.matches);
    sync();
    reduce.addEventListener("change", sync);
    return () => reduce.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (!focus || !forecast || mode !== "air") return;
    const controller = new AbortController();
    loadWind(focus, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted)
          setWeather({ at: focus, data, revision });
      })
      .catch((e: Error) => {
        if (!controller.signal.aborted)
          setWeather({ at: focus, error: e.message, revision });
      });
    return () => controller.abort();
  }, [mode, focus, forecast, revision]);
  useEffect(() => {
    if (mode !== "water" || hydro) return;
    let ignore = false;
    Promise.all([loadRiverRoutes(), loadReceiving()])
      .then(([routes, receiving]) => {
        if (!ignore) setHydro({ routes, receiving });
      })
      .catch(() => {
        if (!ignore) setWaterError(true);
      });
    return () => {
      ignore = true;
    };
  }, [mode, hydro, revision]);
  const met =
    weather && weather.at === focus && weather.revision === revision
      ? weather
      : undefined;
  const winds = useMemo(
    () =>
      forecast
        ? (met?.data?.hours.slice(offset, offset + duration) ?? [])
        : Array.from({ length: duration }, () => ({
            time: "",
            from,
            mph: speed,
          })),
    [offset, met, from, duration, speed, forecast],
  );
  const local = useMemo(
    () =>
      mode && focus
        ? sites.filter((s) => s[mode] > 0 && distanceMiles(s, focus) <= radius)
        : [],
    [sites, focus, radius, mode],
  );
  const chemicals = useMemo(() => {
    const options = new Map<string, string>();
    if (mode)
      for (const site of local)
        for (const c of site.chemicals)
          if (c[mode] > 0) options.set(c.id, c.name);
    return [...options].sort((a, b) => a[1].localeCompare(b[1]));
  }, [local, mode]);
  const pins = useMemo(
    () =>
      mode
        ? local
            .filter(
              (s) =>
                !substance ||
                s.chemicals.some((c) => c.id === substance && c[mode] > 0),
            )
            .map((s) => facilityPin(s, mode, substance))
        : [],
    [local, substance, mode],
  );
  const traces = useMemo(() => {
    if (!focus || !mode) return [];
    const list: Trace[] = [];
    for (const pin of pins) {
      if (mode === "air") {
        list.push(windTrace(pin, focus, winds, tolerance));
        continue;
      }
      const site = pin.facility!;
      const outlets = hydro
        ? receivingWaters(hydro.receiving, site.id, substance)
        : [];
      const rivers =
        hydro?.routes
          .get(site.id)
          ?.filter((r) => outlets.some((o) => o.name === r.receiving)) ?? [];
      if (!rivers.length) list.push({ pin, points: [], near: false, outlets });
      for (const river of rivers) {
        const approach = riverApproach(river, focus);
        const receiver = hydro?.receiving.sites[site.id]?.find(
          (r) => r.name === river.receiving,
        );
        list.push({
          pin,
          approach,
          near: approach.distanceMiles <= tolerance,
          points: river.points,
          river,
          reportedChemicals: receiver
            ? site.chemicals
                .filter((c) => receiver.chemicals[c.id] > 0)
                .sort(
                  (a, b) => receiver.chemicals[b.id] - receiver.chemicals[a.id],
                )
                .map((c) => c.name)
            : undefined,
          outlets,
        });
      }
    }
    return sortedTraces(list, focus);
  }, [mode, focus, pins, winds, hydro, substance, tolerance]);
  const scene = useMemo<FlowScene | null>(() => {
    if (!mode || !focus) return null;
    const active =
      traces.find((t) => routeKey(t) === chosen) ??
      traces.find((t) => chosen.startsWith(t.pin.id + "|")) ??
      traces[0];
    const tracks = active
      ? [
          active,
          ...(isolate
            ? []
            : traces
                .filter((t) => t !== active && t.points.length > 1)
                .slice(0, 7)),
        ]
      : [];
    return {
      mode,
      active,
      tracks,
      tolerance,
      paused,
      wind: mode === "air" ? winds[0] : undefined,
    };
  }, [mode, traces, focus, chosen, paused, winds, tolerance, isolate]);

  return {
    pins,
    chemicals,
    traces,
    scene,
    from,
    setFrom,
    speed,
    setSpeed,
    duration,
    changeDuration: (n: number) => {
      setOffset(Math.min(offset, 24 - n));
      setDuration(n);
    },
    tolerance,
    setTolerance,
    forecast,
    setForecast,
    met,
    offset,
    setOffset,
    error:
      mode === "water"
        ? waterError
          ? "River data unavailable. Please retry."
          : ""
        : forecast
          ? met?.error
          : undefined,
    loading: mode === "water" ? !hydro && !waterError : forecast && !met,
    reload: () => {
      setWaterError(false);
      retry((r) => r + 1);
    },
    select: (t?: Trace) => choose(t ? routeKey(t) : ""),
    start: (id = "", pinId = "") => {
      setSubstance(id);
      choose(pinId + "|");
      setIsolate(false);
      setForecast(false);
      setOffset(0);
    },
    setChemical: setSubstance,
    substance,
    isolate,
    setIsolate,
    paused,
    pause,
    winds,
  };
}
export type Transport = ReturnType<typeof useTransport>;
