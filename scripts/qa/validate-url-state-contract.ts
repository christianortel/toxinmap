import {
  EXPLORER_URL_CAMERA_BOUNDS,
  buildExplorerUrlState,
  parseExplorerUrlState,
  type BuildExplorerUrlState,
} from "../../src/lib/map/url-state";
import type {
  ExplorerFilterChip,
  ExplorerLayerGroup,
  ExplorerLayerId,
} from "../../src/types/explorer";

const availableGroups: ExplorerLayerGroup[] = [
  "official",
  "emerging",
  "wildlife",
  "reproductive",
  "legal",
];
const availableLayerIds: ExplorerLayerId[] = [
  "industrial-sites",
  "pfas-sites",
  "wastewater-sites",
  "legal-markers",
];
const availableFilterChips: ExplorerFilterChip[] = [
  "downstream",
  "drinking-water",
  "litigation",
];

const defaults = {
  availableGroups,
  availableLayerIds,
  availableFilterChips,
  activeGroups: [
    "official",
    "emerging",
    "legal",
  ] satisfies ExplorerLayerGroup[],
  activeLayerIds: [
    "industrial-sites",
    "pfas-sites",
  ] satisfies ExplorerLayerId[],
  activeFilterChips: [] satisfies ExplorerFilterChip[],
  activeYear: 2025,
  minYear: 1974,
  maxYear: 2026,
  searchQuery: "",
  nearbyFocus: null,
  layerOpacities: {
    "pfas-sites": 1,
    "legal-markers": 1,
  },
  comparisonYear: null,
};

function expectEqual<T>(actual: T, expected: T, context: string) {
  if (actual !== expected) {
    throw new Error(
      `${context}: expected ${String(expected)}, received ${String(actual)}.`,
    );
  }
}

function expectJsonEqual(actual: unknown, expected: unknown, context: string) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(
      `${context}: expected ${expectedJson}, received ${actualJson}.`,
    );
  }
}

function requireParam(params: URLSearchParams, key: string, expected: string) {
  expectEqual(params.get(key), expected, `URL parameter ${key}`);
}

function buildBaseState(
  overrides: Partial<BuildExplorerUrlState> = {},
): BuildExplorerUrlState {
  return {
    activeGroups: defaults.activeGroups,
    activeLayerIds: defaults.activeLayerIds,
    activeFilterChips: defaults.activeFilterChips,
    activeYear: defaults.activeYear,
    searchQuery: "",
    nearbyFocus: null,
    selectedEntityId: null,
    ...overrides,
  };
}

function validateDefaultAndLegacyState() {
  const parsedDefault = parseExplorerUrlState(new URLSearchParams(), defaults);
  expectEqual(parsedDefault.activeYear, 2025, "Default active year");
  expectJsonEqual(
    parsedDefault.timeRange,
    { startYear: 1974, endYear: 2026 },
    "Default time range",
  );
  expectEqual(parsedDefault.cameraTarget, null, "Default camera target");

  const legacyParams = new URLSearchParams({
    groups: "official,legal,invalid",
    layers: "pfas-sites,legal-markers,invalid",
    chips: "drinking-water,litigation,invalid",
    entity: "usgs-pfas-example",
    q: "Cape Fear PFAS",
    place: "Cape Fear",
    lng: "-78.8800049",
    lat: "34.9800049",
    radius: "25",
    year: "2024",
  });
  const parsedLegacy = parseExplorerUrlState(legacyParams, defaults);

  expectJsonEqual(
    parsedLegacy.activeGroups,
    ["official", "legal"],
    "Legacy groups",
  );
  expectJsonEqual(
    parsedLegacy.activeLayerIds,
    ["pfas-sites", "legal-markers"],
    "Legacy layers",
  );
  expectJsonEqual(
    parsedLegacy.activeFilterChips,
    ["drinking-water", "litigation"],
    "Legacy filter chips",
  );
  expectEqual(
    parsedLegacy.selectedEntityId,
    "usgs-pfas-example",
    "Legacy selected entity",
  );
  expectEqual(
    parsedLegacy.searchQuery,
    "Cape Fear PFAS",
    "Legacy search query",
  );
  expectJsonEqual(
    parsedLegacy.nearbyFocus,
    {
      label: "Cape Fear",
      coordinates: [-78.88, 34.98],
      radiusMiles: 25,
    },
    "Legacy nearby focus",
  );
  expectJsonEqual(
    parsedLegacy.cameraTarget,
    {
      label: "Cape Fear",
      coordinates: [-78.88, 34.98],
      height: 1_600_000,
    },
    "Legacy nearby camera fallback",
  );

  const rebuiltLegacy = buildExplorerUrlState(parsedLegacy);
  requireParam(rebuiltLegacy, "lng", "-78.88000");
  requireParam(rebuiltLegacy, "lat", "34.98000");
  expectEqual(
    rebuiltLegacy.has("cameraLng"),
    false,
    "Legacy nearby URL remains free of duplicate camera longitude",
  );
  expectEqual(
    rebuiltLegacy.has("cameraLat"),
    false,
    "Legacy nearby URL remains free of duplicate camera latitude",
  );
  expectEqual(
    rebuiltLegacy.has("cameraHeight"),
    false,
    "Legacy nearby URL remains free of duplicate camera height",
  );
  requireParam(rebuiltLegacy, "startYear", "1974");
  requireParam(rebuiltLegacy, "endYear", "2026");
  requireParam(rebuiltLegacy, "year", "2024");

  const legacyWithoutRadius = parseExplorerUrlState(
    new URLSearchParams("place=Cape+Fear&lng=-78.88&lat=34.98"),
    defaults,
  );
  expectEqual(
    legacyWithoutRadius.nearbyFocus?.radiusMiles,
    50,
    "Legacy nearby default radius",
  );
}

function validateExactCameraAndTimeRoundTrip() {
  const exactParams = new URLSearchParams({
    place: "Cape Fear analysis center",
    lng: "-78.88",
    lat: "34.98",
    radius: "25",
    cameraLng: "-122.4194159",
    cameraLat: "37.7749295",
    cameraHeight: "480123.6",
    startYear: "2012",
    endYear: "2024",
    year: "2020",
    compareYear: "2016",
    opacity: "pfas-sites:0.35,legal-markers:0.80,invalid:0.10",
  });
  const parsedExact = parseExplorerUrlState(exactParams, defaults);

  expectJsonEqual(
    parsedExact.nearbyFocus?.coordinates,
    [-78.88, 34.98],
    "Nearby coordinates remain independent from exact camera coordinates",
  );
  expectJsonEqual(
    parsedExact.cameraTarget,
    {
      label: "Shared map view",
      coordinates: [-122.41942, 37.77493],
      height: 480_124,
    },
    "Exact camera target",
  );
  expectJsonEqual(
    parsedExact.timeRange,
    { startYear: 2012, endYear: 2024 },
    "Exact time range",
  );
  expectEqual(parsedExact.activeYear, 2020, "Exact active year");
  expectEqual(parsedExact.comparisonYear, 2016, "Exact comparison year");
  expectJsonEqual(
    parsedExact.layerOpacities,
    {
      "pfas-sites": 0.35,
      "legal-markers": 0.8,
    },
    "Exact layer opacities",
  );

  const rebuiltExact = buildExplorerUrlState(parsedExact);
  requireParam(rebuiltExact, "cameraLng", "-122.41942");
  requireParam(rebuiltExact, "cameraLat", "37.77493");
  requireParam(rebuiltExact, "cameraHeight", "480124");
  requireParam(rebuiltExact, "startYear", "2012");
  requireParam(rebuiltExact, "endYear", "2024");
  requireParam(rebuiltExact, "year", "2020");
  requireParam(rebuiltExact, "compareYear", "2016");
  requireParam(
    rebuiltExact,
    "opacity",
    "legal-markers:0.80,pfas-sites:0.35",
  );

  const reparsedExact = parseExplorerUrlState(rebuiltExact, defaults);
  expectJsonEqual(
    reparsedExact.cameraTarget,
    parsedExact.cameraTarget,
    "Exact camera round trip",
  );
  expectJsonEqual(
    reparsedExact.timeRange,
    parsedExact.timeRange,
    "Exact time range round trip",
  );
  expectEqual(
    reparsedExact.activeYear,
    parsedExact.activeYear,
    "Exact active year round trip",
  );
  expectEqual(
    reparsedExact.comparisonYear,
    parsedExact.comparisonYear,
    "Exact comparison year round trip",
  );
  expectJsonEqual(
    reparsedExact.layerOpacities,
    parsedExact.layerOpacities,
    "Exact opacity round trip",
  );
}

function validateBoundsAndInvalidInput() {
  const bounded = parseExplorerUrlState(
    new URLSearchParams({
      cameraLng: "999",
      cameraLat: "-999",
      cameraHeight: "1",
      startYear: "5000",
      endYear: "1700",
      year: "9999",
    }),
    defaults,
  );
  expectJsonEqual(
    bounded.cameraTarget,
    {
      label: "Shared map view",
      coordinates: [
        EXPLORER_URL_CAMERA_BOUNDS.maxLongitude,
        EXPLORER_URL_CAMERA_BOUNDS.minLatitude,
      ],
      height: EXPLORER_URL_CAMERA_BOUNDS.minHeight,
    },
    "Bounded parsed camera",
  );
  expectJsonEqual(
    bounded.timeRange,
    { startYear: 1974, endYear: 2026 },
    "Bounded and ordered parsed time range",
  );
  expectEqual(bounded.activeYear, 2026, "Bounded parsed active year");

  const invalidCamera = parseExplorerUrlState(
    new URLSearchParams(
      "cameraLng=NaN&cameraLat=Infinity&cameraHeight=-Infinity&year=not-a-year",
    ),
    defaults,
  );
  expectEqual(invalidCamera.cameraTarget, null, "Invalid camera triplet");
  expectEqual(
    invalidCamera.activeYear,
    defaults.activeYear,
    "Invalid active year fallback",
  );

  const partialCameraWithLegacyNearby = parseExplorerUrlState(
    new URLSearchParams(
      "place=Cape+Fear&lng=-78.88&lat=34.98&cameraLng=-122.42&cameraLat=37.77",
    ),
    defaults,
  );
  expectJsonEqual(
    partialCameraWithLegacyNearby.cameraTarget,
    {
      label: "Cape Fear",
      coordinates: [-78.88, 34.98],
      height: 1_600_000,
    },
    "Incomplete exact camera falls back to legacy nearby camera",
  );

  const boundedBuild = buildExplorerUrlState(
    buildBaseState({
      activeYear: 9999,
      cameraTarget: {
        label: "Out-of-bounds view",
        coordinates: [-181.5, 91.5],
        height: 99_000_000,
      },
      timeRange: {
        startYear: 2018.9,
        endYear: 2012.2,
      },
    }),
  );
  requireParam(boundedBuild, "cameraLng", "-180.00000");
  requireParam(boundedBuild, "cameraLat", "90.00000");
  requireParam(boundedBuild, "cameraHeight", "6200000");
  requireParam(boundedBuild, "startYear", "2012");
  requireParam(boundedBuild, "endYear", "2018");
  requireParam(boundedBuild, "year", "2018");

  const nonFiniteBuild = buildExplorerUrlState(
    buildBaseState({
      activeYear: Number.NaN,
      cameraTarget: {
        label: "Invalid view",
        coordinates: [Number.NaN, Number.POSITIVE_INFINITY],
        height: Number.NEGATIVE_INFINITY,
      },
    }),
  );
  expectEqual(
    nonFiniteBuild.has("cameraLng"),
    false,
    "Non-finite build camera longitude",
  );
  expectEqual(
    nonFiniteBuild.has("cameraLat"),
    false,
    "Non-finite build camera latitude",
  );
  expectEqual(
    nonFiniteBuild.has("cameraHeight"),
    false,
    "Non-finite build camera height",
  );
  expectEqual(
    Number.isFinite(Number(nonFiniteBuild.get("year"))),
    true,
    "Non-finite build active year fallback",
  );
}

function main() {
  validateDefaultAndLegacyState();
  validateExactCameraAndTimeRoundTrip();
  validateBoundsAndInvalidInput();

  console.log("PASS URL state contract validation");
  console.log(
    JSON.stringify(
      {
        cameraParams: ["cameraLng", "cameraLat", "cameraHeight"],
        timeParams: ["startYear", "endYear", "year", "compareYear"],
        presentationParams: ["opacity"],
        legacyNearbyParams: ["place", "lng", "lat", "radius"],
        cameraBounds: EXPLORER_URL_CAMERA_BOUNDS,
      },
      null,
      2,
    ),
  );
}

main();
