import type {
  ExplorerCameraTarget,
  ExplorerFilterChip,
  ExplorerNearbyFocus,
  ExplorerLayerGroup,
  ExplorerLayerId,
  ExplorerLayerOpacityMap,
} from "@/types/explorer";
import { normalizeLayerOpacity } from "@/lib/map/layer-time-controls";

export const EXPLORER_URL_CAMERA_BOUNDS = {
  minLongitude: -180,
  maxLongitude: 180,
  minLatitude: -90,
  maxLatitude: 90,
  minHeight: 220_000,
  maxHeight: 6_200_000,
} as const;

export const EXPLORER_URL_YEAR_BOUNDS = {
  minYear: 1800,
  maxYear: new Date().getUTCFullYear(),
} as const;

export type ExplorerUrlTimeRange = {
  startYear: number;
  endYear: number;
};

type ExplorerUrlState = {
  activeGroups: ExplorerLayerGroup[];
  activeLayerIds: ExplorerLayerId[];
  activeYear: number;
  activeFilterChips: ExplorerFilterChip[];
  searchQuery: string;
  nearbyFocus: ExplorerNearbyFocus | null;
};

type ExplorerUrlDefaults = ExplorerUrlState & {
  availableGroups: ExplorerLayerGroup[];
  availableLayerIds: ExplorerLayerId[];
  availableFilterChips: ExplorerFilterChip[];
  layerOpacities?: ExplorerLayerOpacityMap;
  comparisonYear?: number | null;
  minYear?: number;
  maxYear?: number;
};

export type ParsedExplorerUrlState = ExplorerUrlState & {
  selectedEntityId: string | null;
  cameraTarget: ExplorerCameraTarget | null;
  timeRange: ExplorerUrlTimeRange;
  comparisonYear: number | null;
  layerOpacities: ExplorerLayerOpacityMap;
};

export type BuildExplorerUrlState = ExplorerUrlState & {
  selectedEntityId: string | null;
  cameraTarget?: ExplorerCameraTarget | null;
  timeRange?: ExplorerUrlTimeRange | null;
  comparisonYear?: number | null;
  layerOpacities?: ExplorerLayerOpacityMap;
};

function splitValues(value: string | null) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function uniqueValues<T>(values: T[]) {
  return Array.from(new Set(values));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function parseFiniteParam(searchParams: URLSearchParams, key: string) {
  const rawValue = searchParams.get(key)?.trim();
  if (!rawValue) {
    return null;
  }

  const value = Number(rawValue);
  return Number.isFinite(value) ? value : null;
}

function normalizeYear(value: number) {
  return Math.trunc(value);
}

function normalizeCoordinate(value: number, min: number, max: number) {
  return Number(clamp(value, min, max).toFixed(5));
}

function normalizeCameraHeight(value: number) {
  return Math.round(
    clamp(
      value,
      EXPLORER_URL_CAMERA_BOUNDS.minHeight,
      EXPLORER_URL_CAMERA_BOUNDS.maxHeight,
    ),
  );
}

function isLegacyNearbyCameraTarget(params: BuildExplorerUrlState) {
  const cameraTarget = params.cameraTarget;
  const nearbyFocus = params.nearbyFocus;
  if (!cameraTarget || !nearbyFocus || !Number.isFinite(cameraTarget.height)) {
    return false;
  }

  return (
    normalizeCoordinate(
      cameraTarget.coordinates[0],
      EXPLORER_URL_CAMERA_BOUNDS.minLongitude,
      EXPLORER_URL_CAMERA_BOUNDS.maxLongitude,
    ) ===
      normalizeCoordinate(
        nearbyFocus.coordinates[0],
        EXPLORER_URL_CAMERA_BOUNDS.minLongitude,
        EXPLORER_URL_CAMERA_BOUNDS.maxLongitude,
      ) &&
    normalizeCoordinate(
      cameraTarget.coordinates[1],
      EXPLORER_URL_CAMERA_BOUNDS.minLatitude,
      EXPLORER_URL_CAMERA_BOUNDS.maxLatitude,
    ) ===
      normalizeCoordinate(
        nearbyFocus.coordinates[1],
        EXPLORER_URL_CAMERA_BOUNDS.minLatitude,
        EXPLORER_URL_CAMERA_BOUNDS.maxLatitude,
      ) &&
    normalizeCameraHeight(cameraTarget.height as number) === 1_600_000
  );
}

function resolveYearBounds(
  defaults: ExplorerUrlDefaults,
): ExplorerUrlTimeRange {
  const requestedMin = Number.isFinite(defaults.minYear)
    ? normalizeYear(defaults.minYear as number)
    : EXPLORER_URL_YEAR_BOUNDS.minYear;
  const requestedMax = Number.isFinite(defaults.maxYear)
    ? normalizeYear(defaults.maxYear as number)
    : EXPLORER_URL_YEAR_BOUNDS.maxYear;
  const boundedMin = clamp(
    requestedMin,
    EXPLORER_URL_YEAR_BOUNDS.minYear,
    EXPLORER_URL_YEAR_BOUNDS.maxYear,
  );
  const boundedMax = clamp(
    requestedMax,
    EXPLORER_URL_YEAR_BOUNDS.minYear,
    EXPLORER_URL_YEAR_BOUNDS.maxYear,
  );

  return {
    startYear: Math.min(boundedMin, boundedMax),
    endYear: Math.max(boundedMin, boundedMax),
  };
}

function resolveTimeState(
  searchParams: URLSearchParams,
  defaults: ExplorerUrlDefaults,
) {
  const bounds = resolveYearBounds(defaults);
  const requestedStartYear = parseFiniteParam(searchParams, "startYear");
  const requestedEndYear = parseFiniteParam(searchParams, "endYear");
  const boundedStartYear = clamp(
    requestedStartYear === null
      ? bounds.startYear
      : normalizeYear(requestedStartYear),
    bounds.startYear,
    bounds.endYear,
  );
  const boundedEndYear = clamp(
    requestedEndYear === null
      ? bounds.endYear
      : normalizeYear(requestedEndYear),
    bounds.startYear,
    bounds.endYear,
  );
  const timeRange = {
    startYear: Math.min(boundedStartYear, boundedEndYear),
    endYear: Math.max(boundedStartYear, boundedEndYear),
  };
  const requestedActiveYear = parseFiniteParam(searchParams, "year");
  const activeYear = clamp(
    normalizeYear(
      requestedActiveYear ??
        (Number.isFinite(defaults.activeYear)
          ? defaults.activeYear
          : timeRange.endYear),
    ),
    timeRange.startYear,
    timeRange.endYear,
  );

  return {
    activeYear,
    timeRange,
  };
}

function resolveCameraTarget(
  searchParams: URLSearchParams,
  fallbackTarget: ExplorerCameraTarget | null,
) {
  const requestedLongitude = parseFiniteParam(searchParams, "cameraLng");
  const requestedLatitude = parseFiniteParam(searchParams, "cameraLat");
  const requestedHeight = parseFiniteParam(searchParams, "cameraHeight");

  if (
    requestedLongitude === null ||
    requestedLatitude === null ||
    requestedHeight === null
  ) {
    return fallbackTarget;
  }

  return {
    label: "Shared map view",
    coordinates: [
      normalizeCoordinate(
        requestedLongitude,
        EXPLORER_URL_CAMERA_BOUNDS.minLongitude,
        EXPLORER_URL_CAMERA_BOUNDS.maxLongitude,
      ),
      normalizeCoordinate(
        requestedLatitude,
        EXPLORER_URL_CAMERA_BOUNDS.minLatitude,
        EXPLORER_URL_CAMERA_BOUNDS.maxLatitude,
      ),
    ] satisfies [number, number],
    height: normalizeCameraHeight(requestedHeight),
  };
}

function resolveComparisonYear(
  searchParams: URLSearchParams,
  activeYear: number,
  timeRange: ExplorerUrlTimeRange,
  fallback: number | null = null,
) {
  const requestedComparisonYear =
    parseFiniteParam(searchParams, "compareYear") ?? fallback;

  if (
    requestedComparisonYear === null ||
    !Number.isFinite(requestedComparisonYear) ||
    activeYear <= timeRange.startYear
  ) {
    return null;
  }

  return clamp(
    normalizeYear(requestedComparisonYear),
    timeRange.startYear,
    activeYear - 1,
  );
}

function resolveLayerOpacities(
  searchParams: URLSearchParams,
  defaults: ExplorerUrlDefaults,
): ExplorerLayerOpacityMap {
  const resolved: ExplorerLayerOpacityMap = {
    ...(defaults.layerOpacities ?? {}),
  };
  const encodedOpacities = splitValues(searchParams.get("opacity"));

  for (const encodedOpacity of encodedOpacities) {
    const separatorIndex = encodedOpacity.lastIndexOf(":");
    if (separatorIndex <= 0) {
      continue;
    }

    const layerId = encodedOpacity.slice(0, separatorIndex) as ExplorerLayerId;
    const requestedOpacity = Number(encodedOpacity.slice(separatorIndex + 1));
    if (
      !defaults.availableLayerIds.includes(layerId) ||
      !Number.isFinite(requestedOpacity)
    ) {
      continue;
    }

    resolved[layerId] = normalizeLayerOpacity(requestedOpacity);
  }

  return resolved;
}

function normalizeBuildTimeState(params: BuildExplorerUrlState) {
  const requestedStart = params.timeRange?.startYear;
  const requestedEnd = params.timeRange?.endYear;

  if (!Number.isFinite(requestedStart) || !Number.isFinite(requestedEnd)) {
    return {
      activeYear: clamp(
        normalizeYear(
          Number.isFinite(params.activeYear)
            ? params.activeYear
            : EXPLORER_URL_YEAR_BOUNDS.maxYear,
        ),
        EXPLORER_URL_YEAR_BOUNDS.minYear,
        EXPLORER_URL_YEAR_BOUNDS.maxYear,
      ),
      timeRange: null,
    };
  }

  const boundedStart = clamp(
    normalizeYear(requestedStart as number),
    EXPLORER_URL_YEAR_BOUNDS.minYear,
    EXPLORER_URL_YEAR_BOUNDS.maxYear,
  );
  const boundedEnd = clamp(
    normalizeYear(requestedEnd as number),
    EXPLORER_URL_YEAR_BOUNDS.minYear,
    EXPLORER_URL_YEAR_BOUNDS.maxYear,
  );
  const timeRange = {
    startYear: Math.min(boundedStart, boundedEnd),
    endYear: Math.max(boundedStart, boundedEnd),
  };

  return {
    activeYear: clamp(
      normalizeYear(
        Number.isFinite(params.activeYear)
          ? params.activeYear
          : timeRange.endYear,
      ),
      timeRange.startYear,
      timeRange.endYear,
    ),
    timeRange,
  };
}

export function parseExplorerUrlState(
  searchParams: URLSearchParams,
  defaults: ExplorerUrlDefaults,
): ParsedExplorerUrlState {
  const requestedGroups = splitValues(searchParams.get("groups")).filter(
    (value) => defaults.availableGroups.includes(value as ExplorerLayerGroup),
  ) as ExplorerLayerGroup[];

  const requestedLayers = splitValues(searchParams.get("layers")).filter(
    (value) => defaults.availableLayerIds.includes(value as ExplorerLayerId),
  ) as ExplorerLayerId[];

  const requestedChips = splitValues(searchParams.get("chips")).filter(
    (value) =>
      defaults.availableFilterChips.includes(value as ExplorerFilterChip),
  ) as ExplorerFilterChip[];

  const requestedEntityId = searchParams.get("entity")?.trim() ?? null;
  const requestedSearchQuery = searchParams.get("q")?.trim() ?? "";
  const requestedLat = parseFiniteParam(searchParams, "lat");
  const requestedLng = parseFiniteParam(searchParams, "lng");
  const requestedRadius = parseFiniteParam(searchParams, "radius");
  const requestedPlace = searchParams.get("place")?.trim();

  const hasNearbyFocus =
    requestedLat !== null && requestedLng !== null && Boolean(requestedPlace);
  const nearbyFocus = hasNearbyFocus
    ? {
        label: requestedPlace as string,
        coordinates: [
          normalizeCoordinate(
            requestedLng,
            EXPLORER_URL_CAMERA_BOUNDS.minLongitude,
            EXPLORER_URL_CAMERA_BOUNDS.maxLongitude,
          ),
          normalizeCoordinate(
            requestedLat,
            EXPLORER_URL_CAMERA_BOUNDS.minLatitude,
            EXPLORER_URL_CAMERA_BOUNDS.maxLatitude,
          ),
        ] satisfies [number, number],
        radiusMiles: requestedRadius ?? 50,
      }
    : defaults.nearbyFocus;
  const legacyNearbyCameraTarget =
    hasNearbyFocus && nearbyFocus
      ? {
          label: nearbyFocus.label,
          coordinates: nearbyFocus.coordinates,
          height: 1_600_000,
        }
      : null;
  const timeState = resolveTimeState(searchParams, defaults);

  return {
    activeGroups: requestedGroups.length
      ? uniqueValues(requestedGroups)
      : defaults.activeGroups,
    activeLayerIds: requestedLayers.length
      ? uniqueValues(requestedLayers)
      : defaults.activeLayerIds,
    activeFilterChips: requestedChips.length
      ? uniqueValues(requestedChips)
      : defaults.activeFilterChips,
    activeYear: timeState.activeYear,
    timeRange: timeState.timeRange,
    comparisonYear: resolveComparisonYear(
      searchParams,
      timeState.activeYear,
      timeState.timeRange,
      defaults.comparisonYear,
    ),
    layerOpacities: resolveLayerOpacities(searchParams, defaults),
    searchQuery: requestedSearchQuery || defaults.searchQuery,
    selectedEntityId: requestedEntityId || null,
    nearbyFocus,
    cameraTarget: resolveCameraTarget(searchParams, legacyNearbyCameraTarget),
  };
}

export function buildExplorerUrlState(params: BuildExplorerUrlState) {
  const searchParams = new URLSearchParams();
  const timeState = normalizeBuildTimeState(params);

  if (params.selectedEntityId) {
    searchParams.set("entity", params.selectedEntityId);
  }

  if (params.activeGroups.length) {
    searchParams.set("groups", uniqueValues(params.activeGroups).join(","));
  }

  if (params.activeLayerIds.length) {
    searchParams.set("layers", uniqueValues(params.activeLayerIds).join(","));
  }

  if (params.activeFilterChips.length) {
    searchParams.set("chips", uniqueValues(params.activeFilterChips).join(","));
  }

  if (params.searchQuery.trim()) {
    searchParams.set("q", params.searchQuery.trim());
  }

  if (params.nearbyFocus) {
    searchParams.set("place", params.nearbyFocus.label);
    searchParams.set(
      "lng",
      normalizeCoordinate(
        params.nearbyFocus.coordinates[0],
        EXPLORER_URL_CAMERA_BOUNDS.minLongitude,
        EXPLORER_URL_CAMERA_BOUNDS.maxLongitude,
      ).toFixed(5),
    );
    searchParams.set(
      "lat",
      normalizeCoordinate(
        params.nearbyFocus.coordinates[1],
        EXPLORER_URL_CAMERA_BOUNDS.minLatitude,
        EXPLORER_URL_CAMERA_BOUNDS.maxLatitude,
      ).toFixed(5),
    );
    searchParams.set(
      "radius",
      String(
        Number.isFinite(params.nearbyFocus.radiusMiles)
          ? params.nearbyFocus.radiusMiles
          : 50,
      ),
    );
  }

  const cameraLongitude = params.cameraTarget?.coordinates[0];
  const cameraLatitude = params.cameraTarget?.coordinates[1];
  const cameraHeight = params.cameraTarget?.height;
  if (
    !isLegacyNearbyCameraTarget(params) &&
    Number.isFinite(cameraLongitude) &&
    Number.isFinite(cameraLatitude) &&
    Number.isFinite(cameraHeight)
  ) {
    searchParams.set(
      "cameraLng",
      normalizeCoordinate(
        cameraLongitude as number,
        EXPLORER_URL_CAMERA_BOUNDS.minLongitude,
        EXPLORER_URL_CAMERA_BOUNDS.maxLongitude,
      ).toFixed(5),
    );
    searchParams.set(
      "cameraLat",
      normalizeCoordinate(
        cameraLatitude as number,
        EXPLORER_URL_CAMERA_BOUNDS.minLatitude,
        EXPLORER_URL_CAMERA_BOUNDS.maxLatitude,
      ).toFixed(5),
    );
    searchParams.set(
      "cameraHeight",
      String(normalizeCameraHeight(cameraHeight as number)),
    );
  }

  if (timeState.timeRange) {
    searchParams.set("startYear", String(timeState.timeRange.startYear));
    searchParams.set("endYear", String(timeState.timeRange.endYear));
  }

  searchParams.set("year", String(timeState.activeYear));

  if (
    params.comparisonYear !== null &&
    params.comparisonYear !== undefined &&
    Number.isFinite(params.comparisonYear) &&
    params.comparisonYear < timeState.activeYear
  ) {
    const minimumComparisonYear =
      timeState.timeRange?.startYear ?? EXPLORER_URL_YEAR_BOUNDS.minYear;
    searchParams.set(
      "compareYear",
      String(
        clamp(
          normalizeYear(params.comparisonYear),
          minimumComparisonYear,
          timeState.activeYear - 1,
        ),
      ),
    );
  }

  const opacityEntries = Object.entries(params.layerOpacities ?? {})
    .filter((entry): entry is [ExplorerLayerId, number] => {
      const [, value] = entry;
      return Number.isFinite(value) && normalizeLayerOpacity(value) < 1;
    })
    .sort(([left], [right]) => left.localeCompare(right))
    .map(
      ([layerId, opacity]) =>
        `${layerId}:${normalizeLayerOpacity(opacity).toFixed(2)}`,
    );
  if (opacityEntries.length > 0) {
    searchParams.set("opacity", opacityEntries.join(","));
  }

  return searchParams;
}
