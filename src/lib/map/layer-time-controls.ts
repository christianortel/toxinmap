import { timelineStops } from "@/data/mock/methodology";
import { layerRegistry } from "@/lib/map/layer-registry";
import type { TimelineStop } from "@/types/data";
import type {
  ExplorerLayerId,
  ExplorerLayerOpacityMap,
} from "@/types/explorer";

export const DEFAULT_LAYER_OPACITY = 1;
export const MIN_LAYER_OPACITY = 0.1;
export const MAX_LAYER_OPACITY = 1;
export const LAYER_OPACITY_STEP = 0.05;

export function normalizeLayerOpacity(
  requestedOpacity: number,
  fallback = DEFAULT_LAYER_OPACITY,
) {
  const finiteFallback = Number.isFinite(fallback)
    ? fallback
    : DEFAULT_LAYER_OPACITY;
  const value = Number.isFinite(requestedOpacity)
    ? requestedOpacity
    : finiteFallback;
  const clamped = Math.min(
    MAX_LAYER_OPACITY,
    Math.max(MIN_LAYER_OPACITY, value),
  );

  return Math.round(clamped * 100) / 100;
}

export function buildDefaultLayerOpacities(): ExplorerLayerOpacityMap {
  return Object.fromEntries(
    layerRegistry.map((layer) => [layer.id, DEFAULT_LAYER_OPACITY]),
  ) as ExplorerLayerOpacityMap;
}

export function normalizeLayerOpacityMap(
  layerOpacities: ExplorerLayerOpacityMap,
): ExplorerLayerOpacityMap {
  return Object.fromEntries(
    layerRegistry.map((layer) => [
      layer.id,
      normalizeLayerOpacity(
        layerOpacities[layer.id] ?? DEFAULT_LAYER_OPACITY,
      ),
    ]),
  ) as ExplorerLayerOpacityMap;
}

export function resolveLayerOpacity(
  layerOpacities: ExplorerLayerOpacityMap,
  layerId: ExplorerLayerId,
) {
  return normalizeLayerOpacity(
    layerOpacities[layerId] ?? DEFAULT_LAYER_OPACITY,
  );
}

export function hasCustomizedLayerOpacity(
  layerOpacities: ExplorerLayerOpacityMap,
) {
  return layerRegistry.some(
    (layer) =>
      resolveLayerOpacity(layerOpacities, layer.id) !==
      DEFAULT_LAYER_OPACITY,
  );
}

export function clampTimelineYear(
  requestedYear: number,
  range: readonly [number, number],
) {
  const [minimumYear, maximumYear] = range;
  const fallbackYear = maximumYear;
  const finiteYear = Number.isFinite(requestedYear)
    ? Math.round(requestedYear)
    : fallbackYear;

  return Math.min(maximumYear, Math.max(minimumYear, finiteYear));
}

export function resolveComparisonYear(
  requestedYear: number | null,
  activeYear: number,
  range: readonly [number, number],
) {
  const normalizedActiveYear = clampTimelineYear(activeYear, range);

  if (
    requestedYear === null ||
    !Number.isFinite(requestedYear) ||
    normalizedActiveYear <= range[0]
  ) {
    return null;
  }

  return Math.min(
    normalizedActiveYear - 1,
    Math.max(range[0], Math.round(requestedYear)),
  );
}

export function getSuggestedComparisonYear(
  activeYear: number,
  range: readonly [number, number],
  stops: TimelineStop[] = timelineStops,
) {
  const normalizedActiveYear = clampTimelineYear(activeYear, range);
  const priorStops = stops
    .filter(
      (stop) =>
        stop.year >= range[0] &&
        stop.year <= range[1] &&
        stop.year < normalizedActiveYear,
    )
    .sort((left, right) => left.year - right.year);

  return (
    priorStops[priorStops.length - 1]?.year ??
    resolveComparisonYear(normalizedActiveYear - 1, normalizedActiveYear, range)
  );
}

export function resolveTimelineStopForYear(
  year: number,
  stops: TimelineStop[] = timelineStops,
) {
  const sortedStops = [...stops].sort(
    (left, right) => left.year - right.year,
  );

  if (sortedStops.length === 0) {
    return null;
  }

  return (
    sortedStops
      .filter((stop) => stop.year <= year)
      .at(-1) ?? sortedStops[0]
  );
}
