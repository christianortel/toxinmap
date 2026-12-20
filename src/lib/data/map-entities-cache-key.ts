import type { ParsedMapEntitiesQuery } from "@/lib/data/query-params";
import {
  getQuantizedMapCenterSearchParams,
  normalizeMapEntitiesSpatialQuery,
} from "@/lib/map/spatial-query";
import type { ExplorerLayerGroup, ExplorerLayerId } from "@/types/explorer";

export const defaultMapEntitiesGroups: ExplorerLayerGroup[] = [
  "official",
  "emerging",
  "legal",
];

export const defaultHomeMapEntitiesLayerIds: ExplorerLayerId[] = [
  "industrial-sites",
  "air-toxics-regions",
  "power-plants",
  "hazardous-sites",
  "pfas-sites",
  "wastewater-sites",
  "sentinel-species",
  "reproductive-regions",
  "legal-markers",
];

export function getDefaultHomeMapEntitiesSearchParams() {
  const cameraBand = "national";
  return new URLSearchParams({
    year: String(new Date().getUTCFullYear()),
    cameraBand,
    ...getQuantizedMapCenterSearchParams({
      cameraBand,
      centerLat: 37.9,
      centerLng: -96.2,
    }),
    groups: defaultMapEntitiesGroups.join(","),
    layers: defaultHomeMapEntitiesLayerIds.join(","),
  });
}

export function getMapEntitiesCacheKey(
  query: ParsedMapEntitiesQuery,
  defaults: {
    groups: ExplorerLayerGroup[];
    layers: ExplorerLayerId[];
  },
) {
  const normalizedQuery = normalizeMapEntitiesSpatialQuery(query);

  return JSON.stringify({
    year: normalizedQuery.year ?? null,
    groups: normalizedQuery.groups ?? defaults.groups,
    layers: normalizedQuery.layers ?? defaults.layers,
    chips: normalizedQuery.chips ?? [],
    cameraBand: normalizedQuery.cameraBand,
    centerLat: normalizedQuery.centerLat ?? null,
    centerLng: normalizedQuery.centerLng ?? null,
    selectedEntityId: normalizedQuery.selectedEntityId ?? null,
  });
}
