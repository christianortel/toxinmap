import { monitors, type AirSeries } from "./air-monitors";
import cities from "@/data/atlas-cities.json";
import water from "@/data/water-atlas.json";
import { wildlifeStudies, type WildlifeStudy } from "@/data/wildlife";
import { releaseAreas, releaseMeta, type ReleaseArea } from "./release-atlas";
import { getCountyChemicals, type CountyChemical } from "./chemical-index";
import type { Facility } from "./tri-facilities";

export const layers = {
  releases: {
    label: "Industrial releases",
    color: "#ff9f54",
    source: "EPA · Toxics Release Inventory",
    description:
      "On-site releases and disposal, in pounds. Zoom in on 2024 to see individual reporting facilities. County totals use the location of their largest reporter.",
  },
  pfas: {
    label: "PFAS in tap water",
    color: "#4cceff",
    source: "USGS · U.S. tap water",
    description:
      "Tap samples with detections in a national study. Locations are approximate. A sample does not represent an entire water system.",
  },
  pharma: {
    label: "Pharmaceuticals",
    color: "#be98ff",
    source: "USGS · Great Lakes tributaries",
    description:
      "Pharmaceuticals detected at sampled stream sites. A detection cannot identify the source on its own.",
  },
  wastewater: {
    label: "Wastewater permits",
    color: "#f67496",
    source: "EPA · NPDES",
    description:
      "Selected permitted facilities. A permit identifies infrastructure, without establishing a release or violation.",
  },
  monitors: {
    label: "Air monitors",
    color: "#f4d875",
    source: "EPA AirData",
    description:
      "2024 outdoor air measurements at monitoring stations. Annual summaries do not identify which facility contributed to a reading.",
  },
  wildlife: {
    label: "Wildlife studies",
    color: "#63ecac",
    source: "Published research",
    description:
      "Field surveys, laboratory research and a whole-lake experiment. Lab markers identify institutions, and field markers show study areas.",
  },
};
export type Layer = keyof typeof layers;
export const layerIds = Object.keys(layers) as Layer[];
export const media = {
  pounds: "Total",
  air: "Air",
  water: "Water",
  land: "Land",
};
export type Medium = keyof typeof media;
type WaterSample = (typeof water)[number];
export type Pin = {
  id: string;
  layer: Layer;
  name: string;
  location: string;
  lng: number;
  lat: number;
  period: string;
  value: string;
  compounds: string[];
  url: string;
  study?: WildlifeStudy;
  area?: ReleaseArea;
  facility?: Facility;
  chemical?: CountyChemical;
  sample?: WaterSample;
  evidence?: {
    section: "cancer" | "research" | "cases";
    active: boolean;
    color: string;
    tag: string;
    rings?: number[][][];
  };
  monitor?: { id: string; series: AirSeries[] };
  live?: {
    medium: "air" | "water";
    station?: string;
    source?: string;
    aligned?: boolean;
    active: boolean;
    route?: { lat: number; lng: number }[];
  };
};
export const places = cities;
export const shortMass = (n: number) => {
  if (n > 0 && n < 0.01) return "<0.01 lb";
  return (
    n.toLocaleString("en-US", {
      notation: "compact",
      maximumFractionDigits: n < 1 ? 2 : 1,
    }) + " lb"
  );
};
export const fullMass = (n: number) =>
  n < 1
    ? shortMass(n)
    : n.toLocaleString("en-US", { maximumFractionDigits: 1 }) + " lb";
export const massLabel = (medium: Medium) =>
  ({
    pounds: "On-site releases & disposal",
    air: "Air releases",
    water: "Surface water releases",
    land: "Land disposal & injection",
  })[medium];
export const studies: Pin[] = wildlifeStudies.map((study) => ({
  ...study,
  layer: "wildlife",
  study,
  compounds: [study.substance],
  value: study.kind,
}));
const samples: Pin[] = water.map((sample) => ({
  ...sample,
  layer: sample.layer as Layer,
  sample,
}));
export const areaPin = (area: ReleaseArea, year: number): Pin => ({
  id: area.id,
  layer: "releases",
  name: area.county + ", " + area.state,
  location: area.leadingSite.name,
  lng: area.longitude,
  lat: area.latitude,
  period: String(year),
  area,
  value: shortMass(area.pounds),
  compounds: area.chemicals.map((c) => c.name),
  url: releaseMeta.sourceUrl,
});
export const releases: Pin[] = releaseAreas.map((area) => areaPin(area, 2024));
export const records = [...studies, ...samples, ...monitors, ...releases];
export const ranking = (medium: Medium, areas: Pin[] = releases) =>
  areas
    .filter((p) => (p.chemical ?? p.area!)[medium] > 0)
    .sort(
      (a, b) =>
        (b.chemical ?? b.area!)[medium] - (a.chemical ?? a.area!)[medium],
    );

export const categoryPins = (id: string) =>
  releases.flatMap((pin) => {
    const chemical = getCountyChemicals(pin.id).find((c) => c.id === id);
    return chemical
      ? [
          {
            ...pin,
            chemical,
            value: shortMass(chemical.pounds),
            compounds: [chemical.name],
          },
        ]
      : [];
  });

// Screen collisions are resolved in this order. Give every source space
// before adding more, then reveal remaining sites as the user zooms.
export function visiblePins(
  active: Layer[],
  medium: Medium,
  selected: Pin | null,
  filter: string,
  areas: Pin[] = releases,
) {
  const priority = new Map<string, number>();
  ranking(medium, areas).forEach((pin, i) =>
    priority.set(pin.id, 1 / (i + 1) ** 0.67),
  );
  const matches = filter.toLowerCase();
  const included = [...studies, ...samples, ...monitors, ...areas].filter(
    (p) =>
      active.includes(p.layer) &&
      (!p.area || priority.has(p.id)) &&
      (!matches || p.compounds.some((c) => c.toLowerCase().includes(matches))),
  );
  const score = (p: Pin) => {
    if (p === selected) return 10;
    if (p.study) return 2;
    if (p.area) return priority.get(p.id)!;
    if (p.layer === "pfas")
      return 0.067 + Math.min(p.compounds.length, 10) * 0.011;
    if (p.layer === "pharma")
      return 0.08 + Math.min(p.compounds.length, 12) * 0.006;
    return 0.043;
  };
  return included.sort((a, b) => score(b) - score(a));
}

export function recordsHref(place?: { lng: number; lat: number }) {
  if (!place) return "/explore";
  return (
    "/explore?" +
    new URLSearchParams({
      cameraLng: String(place.lng),
      cameraLat: String(place.lat),
      cameraHeight: "410000",
    }).toString()
  );
}
