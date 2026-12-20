"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Layers3, RefreshCcw } from "lucide-react";
import { explorerFilterChips, explorerTimelineRange } from "@/content/explorer-data";
import { DetailDrawerShell } from "@/components/explore/detail-drawer-shell";
import { GlobeRendererBoundary } from "@/components/explore/globe-renderer-boundary";
import { LayerControlShell } from "@/components/explore/layer-control-shell";
import { MapLegendShell } from "@/components/explore/map-legend-shell";
import { SearchControlShell } from "@/components/explore/search-control-shell";
import { TimelineShell } from "@/components/explore/timeline-shell";
import { ViewerControlsShell } from "@/components/explore/viewer-controls-shell";
import { fetchJson } from "@/lib/api";
import { buildLegendItems } from "@/lib/map/legend";
import { layerRegistry } from "@/lib/map/layer-registry";
import {
  buildSelectionSurfaceContext,
  resolveSelectionContextActionState,
} from "@/lib/map/selection-context";
import {
  classifyCameraHeight,
  getCameraPointResolution,
  getZoomScaledPointMultiplier,
} from "@/lib/map/camera";
import { resolveExplorerEntityActivation } from "@/lib/map/entity-activation";
import { resolveExplorerMobileSurface } from "@/lib/map/mobile-surface";
import { getQuantizedMapCenterSearchParams } from "@/lib/map/spatial-query";
import { PUBLIC_GLOBE_TILE_PROVIDER } from "@/lib/map/globe-surface";
import { buildExplorerUrlState, parseExplorerUrlState } from "@/lib/map/url-state";
import { useExplorerStore } from "@/store/explorer-store";
import type {
  ExplorerLocationMatch,
  ExplorerNearbyResponse,
  ExplorerSearchResult,
  ExplorerVisibleEntity,
} from "@/types/explorer";

type LayerSummary = {
  id: string;
  entityCount: number;
  coverageRange: string;
  sourceIds: string[];
  preferredSource: "database" | "etl-file" | "mock" | "none";
  sourceTruthNote: string | null;
  countBasis: "indexed" | "view-derived";
};

type GlobeShellSupportedProps = {
  initialHomeAtlas?: {
    query: string;
    entities: ExplorerVisibleEntity[];
  };
};

export function GlobeShellSupported({ initialHomeAtlas }: GlobeShellSupportedProps) {
  const [homeSignal, setHomeSignal] = useState(0);
  const [isUrlHydrated, setIsUrlHydrated] = useState(false);
  const [isResolvingLocation, setIsResolvingLocation] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationFeedback, setLocationFeedback] = useState<{
    tone: "neutral" | "success" | "error";
    message: string;
  } | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlHydratedRef = useRef(false);
  const skipInitialUrlSyncRef = useRef(true);
  const e2eModeRef = useRef(searchParams.get("e2e") === "1");
  const browserE2EAutoRef = useRef(
    searchParams.get("e2e") === "1" && searchParams.get("e2eAuto") === "browser",
  );
  const browserE2ERunIdRef = useRef(searchParams.get("e2eRunId"));
  const browserE2EAutoCloseRef = useRef(searchParams.get("e2eAutoClose") === "1");
  const browserE2EStartedRef = useRef(false);
  const desktopLayerButtonRef = useRef<HTMLButtonElement>(null);
  const mobileLayerButtonRef = useRef<HTMLButtonElement>(null);
  const activeGroups = useExplorerStore((state) => state.activeGroups);
  const activeLayerIds = useExplorerStore((state) => state.activeLayerIds);
  const layerOpacities = useExplorerStore((state) => state.layerOpacities);
  const activeYear = useExplorerStore((state) => state.activeYear);
  const comparisonYear = useExplorerStore((state) => state.comparisonYear);
  const timelineRange = useExplorerStore((state) => state.timelineRange);
  const activeFilterChips = useExplorerStore((state) => state.activeFilterChips);
  const searchQuery = useExplorerStore((state) => state.searchQuery);
  const isSearchOpen = useExplorerStore((state) => state.isSearchOpen);
  const isLayerPanelOpen = useExplorerStore((state) => state.isLayerPanelOpen);
  const isTimelinePanelOpen = useExplorerStore((state) => state.isTimelinePanelOpen);
  const cameraHeight = useExplorerStore((state) => state.cameraHeight);
  const cameraCenter = useExplorerStore((state) => state.cameraCenter);
  const isCameraAtHome = useExplorerStore((state) => state.isCameraAtHome);
  const selectedEntityId = useExplorerStore((state) => state.selectedEntityId);
  const isDrawerOpen = useExplorerStore((state) => state.isDrawerOpen);
  const nearbyFocus = useExplorerStore((state) => state.nearbyFocus);
  const [privateLocation, setPrivateLocation] = useState(false);
  const cameraTarget = useExplorerStore((state) => state.cameraTarget);
  const resetCameraState = useExplorerStore((state) => state.resetCameraState);
  const replaceExplorerState = useExplorerStore((state) => state.replaceExplorerState);
  const applyExplorerSurfaceState = useExplorerStore((state) => state.applyExplorerSurfaceState);
  const setSelectedEntityId = useExplorerStore((state) => state.setSelectedEntityId);
  const setNearbyFocus = useExplorerStore((state) => state.setNearbyFocus);
  const setCameraTarget = useExplorerStore((state) => state.setCameraTarget);
  const setCameraView = useExplorerStore((state) => state.setCameraView);
  const setCameraAtHome = useExplorerStore((state) => state.setCameraAtHome);
  const setSearchQuery = useExplorerStore((state) => state.setSearchQuery);
  const setLayerPanelOpen = useExplorerStore((state) => state.setLayerPanelOpen);
  const setTimelinePanelOpen = useExplorerStore((state) => state.setTimelinePanelOpen);
  const resetExplorerFilters = useExplorerStore((state) => state.resetExplorerFilters);
  const deferredSearchQuery = useDeferredValue(searchQuery);
  if (searchParams.get("e2e") === "1") {
    e2eModeRef.current = true;
  }
  const isE2EMode = e2eModeRef.current;
  const isBrowserAutoE2E = browserE2EAutoRef.current;
  const browserE2ERunId = browserE2ERunIdRef.current;
  const shouldAutoCloseBrowserE2E = browserE2EAutoCloseRef.current;
  const [browserE2EResult, setBrowserE2EResult] = useState<{
    status: "idle" | "running" | "pass" | "fail";
    step: string;
    message: string;
    payload: string;
  }>({
    status: isBrowserAutoE2E ? "running" : "idle",
    step: isBrowserAutoE2E ? "initializing" : "idle",
    message: isBrowserAutoE2E ? "Starting browser self-test." : "",
    payload: "",
  });
  const cameraBand = classifyCameraHeight(cameraHeight);
  const pointResolution = getCameraPointResolution(cameraHeight, cameraBand);
  const zoomPointScale = getZoomScaledPointMultiplier(cameraHeight);
  const mapEntitiesQuery = useMemo(() => {
    const params = new URLSearchParams({
      year: activeYear.toString(),
      cameraBand,
      ...getQuantizedMapCenterSearchParams({
        cameraBand,
        centerLat: cameraCenter[1],
        centerLng: cameraCenter[0],
      }),
    });

    if (activeGroups.length) {
      params.set("groups", activeGroups.join(","));
    }

    if (activeLayerIds.length) {
      params.set("layers", activeLayerIds.join(","));
    }

    if (activeFilterChips.length) {
      params.set("chips", activeFilterChips.join(","));
    }

    if (selectedEntityId) {
      params.set("selectedEntityId", selectedEntityId);
    }

    return params.toString();
  }, [activeFilterChips, activeGroups, activeLayerIds, activeYear, cameraBand, cameraCenter, selectedEntityId]);
  const {
    data: visibleEntities = [],
    error: mapEntitiesError,
    isFetching: isMapEntitiesFetching,
    refetch: refetchMapEntities,
  } = useQuery({
    enabled: isUrlHydrated,
    queryKey: ["explorer", "map-entities", mapEntitiesQuery],
    queryFn: ({ signal }) =>
      fetchJson<ExplorerVisibleEntity[]>(`/api/map-entities?${mapEntitiesQuery}`, { signal }),
    initialData:
      initialHomeAtlas?.query === mapEntitiesQuery ? initialHomeAtlas.entities : undefined,
    placeholderData: (previousData) => previousData,
    staleTime: 60_000,
  });
  const comparisonMapEntitiesQuery = useMemo(() => {
    if (comparisonYear === null) {
      return null;
    }

    const params = new URLSearchParams({
      year: comparisonYear.toString(),
      cameraBand,
      ...getQuantizedMapCenterSearchParams({
        cameraBand,
        centerLat: cameraCenter[1],
        centerLng: cameraCenter[0],
      }),
    });

    if (activeGroups.length) {
      params.set("groups", activeGroups.join(","));
    }

    if (activeLayerIds.length) {
      params.set("layers", activeLayerIds.join(","));
    }

    if (activeFilterChips.length) {
      params.set("chips", activeFilterChips.join(","));
    }

    return params.toString();
  }, [
    activeFilterChips,
    activeGroups,
    activeLayerIds,
    cameraBand,
    cameraCenter,
    comparisonYear,
  ]);
  const {
    data: comparisonVisibleEntities,
    error: comparisonMapEntitiesError,
    isFetching: isComparisonMapEntitiesFetching,
    refetch: refetchComparisonMapEntities,
  } = useQuery({
    enabled: isUrlHydrated && comparisonMapEntitiesQuery !== null,
    queryKey: ["explorer", "map-entities", "comparison", comparisonMapEntitiesQuery],
    queryFn: ({ signal }) =>
      comparisonMapEntitiesQuery
        ? fetchJson<ExplorerVisibleEntity[]>(
            `/api/map-entities?${comparisonMapEntitiesQuery}`,
            { signal },
          )
        : Promise.resolve([]),
    staleTime: 60_000,
  });
  const {
    data: layerSummaries,
    error: layerSummariesError,
    refetch: refetchLayerSummaries,
  } = useQuery({
    queryKey: ["explorer", "layers"],
    queryFn: ({ signal }) => fetchJson<LayerSummary[]>("/api/layers", { signal }),
  });
  const {
    data: searchResults = [],
    error: searchError,
    isFetching: isSearchFetching,
    refetch: refetchSearch,
  } = useQuery({
    enabled: deferredSearchQuery.trim().length > 0,
    queryKey: ["explorer", "search", deferredSearchQuery],
    queryFn: ({ signal }) =>
      fetchJson<ExplorerSearchResult[]>(
        "/api/search",
        { signal, method: "POST", body: new URLSearchParams({ q: deferredSearchQuery.trim() }) },
      ),
    staleTime: 60_000,
  });

  const nearbyQuery = useMemo(() => {
    if (!nearbyFocus) return null;

    const params = new URLSearchParams({
      lat: nearbyFocus.coordinates[1].toString(),
      lng: nearbyFocus.coordinates[0].toString(),
      radius: nearbyFocus.radiusMiles.toString(),
      year: activeYear.toString(),
      groups: activeGroups.join(","),
      layers: activeLayerIds.join(","),
      chips: activeFilterChips.join(","),
    });

    return params.toString();
  }, [activeFilterChips, activeGroups, activeLayerIds, activeYear, nearbyFocus]);

  const {
    data: nearbySummary,
    error: nearbyError,
    isFetching: isNearbyFetching,
  } = useQuery({
    enabled: Boolean(nearbyQuery),
    queryKey: ["explorer", "nearby", nearbyQuery],
    queryFn: ({ signal }) =>
      fetchJson<ExplorerNearbyResponse>("/api/nearby", {
        signal, method: "POST", body: new URLSearchParams(nearbyQuery ?? ""),
      }),
    select: (summary) => ({
      ...summary,
      center: { ...summary.center, label: nearbyFocus?.label ?? summary.center.label },
    }),
  });

  const sourceCount = useMemo(() => {
    if (!layerSummaries) {
      return null;
    }

    const uniqueSourceIds = new Set<string>();
    for (const summary of layerSummaries) {
      for (const sourceId of summary.sourceIds) {
        uniqueSourceIds.add(sourceId);
      }
    }
    return uniqueSourceIds.size;
  }, [layerSummaries]);
  const layerMetadataState =
    layerSummaries !== undefined
      ? layerSummariesError
        ? "stale"
        : "ready"
      : layerSummariesError
        ? "error"
        : "loading";
  const closeLayerPanel = useCallback(() => {
    setLayerPanelOpen(false);

    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        const focusTarget = [
          desktopLayerButtonRef.current,
          mobileLayerButtonRef.current,
        ].find((element) => element && element.getClientRects().length > 0);
        focusTarget?.focus();
      });
    }
  }, [setLayerPanelOpen]);
  const closeTimelinePanel = useCallback(() => {
    setTimelinePanelOpen(false);

    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        const focusTarget = [
          desktopLayerButtonRef.current,
          mobileLayerButtonRef.current,
        ].find((element) => element && element.getClientRects().length > 0);
        focusTarget?.focus();
      });
    }
  }, [setTimelinePanelOpen]);

  useEffect(() => {
    if (!isLayerPanelOpen && !isTimelinePanelOpen) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      if (isTimelinePanelOpen) {
        closeTimelinePanel();
      } else {
        closeLayerPanel();
      }
    }

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [
    closeLayerPanel,
    closeTimelinePanel,
    isLayerPanelOpen,
    isTimelinePanelOpen,
  ]);

  useEffect(() => {
    if (urlHydratedRef.current) return;

    const parsedState = parseExplorerUrlState(searchParams, {
      availableGroups: ["official", "emerging", "wildlife", "reproductive", "legal"],
      availableLayerIds: layerRegistry.map((layer) => layer.id),
      availableFilterChips: explorerFilterChips.map((chip) => chip.id),
      activeGroups: ["official", "emerging", "legal"],
      activeLayerIds: layerRegistry.filter((layer) => layer.visibleByDefault).map((layer) => layer.id),
      activeFilterChips: [],
      activeYear: explorerTimelineRange.activeYear,
      comparisonYear: null,
      layerOpacities,
      minYear: explorerTimelineRange.startYear,
      maxYear: explorerTimelineRange.endYear,
      searchQuery: "",
      nearbyFocus: null,
    });

    replaceExplorerState(parsedState);
    if (
      parsedState.cameraTarget?.height !== undefined &&
      Number.isFinite(parsedState.cameraTarget.height)
    ) {
      setCameraView({
        coordinates: parsedState.cameraTarget.coordinates,
        height: parsedState.cameraTarget.height,
      });
      setCameraAtHome(false);
    }
    urlHydratedRef.current = true;
    setIsUrlHydrated(true);
  }, [
    layerOpacities,
    replaceExplorerState,
    searchParams,
    setCameraAtHome,
    setCameraView,
  ]);

  useEffect(() => {
    if (!urlHydratedRef.current) return;

    if (skipInitialUrlSyncRef.current) {
      skipInitialUrlSyncRef.current = false;
      return;
    }

    const nextParams = buildExplorerUrlState({
      selectedEntityId,
      activeGroups,
      activeLayerIds,
      activeYear,
      comparisonYear,
      activeFilterChips,
      // Preserve public map links without putting typed addresses or a
      // device location in browser history, referrers or shared links.
      searchQuery: privateLocation || !selectedEntityId || /[\d,#]/.test(searchQuery) ? "" : searchQuery,
      nearbyFocus: privateLocation ? null : nearbyFocus,
      cameraTarget: privateLocation ? null : {
        label: "Current map view",
        coordinates: cameraCenter,
        height: cameraHeight,
      },
      timeRange: {
        startYear: timelineRange[0],
        endYear: timelineRange[1],
      },
      layerOpacities,
    });
    const next = nextParams.toString();
    const timeoutId = window.setTimeout(() => {
      const current = new URLSearchParams(window.location.search).toString();
      if (current === next) return;

      router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
    }, 240);

    return () => window.clearTimeout(timeoutId);
  }, [
    activeFilterChips,
    activeGroups,
    activeLayerIds,
    activeYear,
    cameraCenter,
    cameraHeight,
    comparisonYear,
    layerOpacities,
    nearbyFocus,
    pathname,
    privateLocation,
    router,
    searchQuery,
    selectedEntityId,
    timelineRange,
  ]);

  const globeEntities = visibleEntities;
  const selectedVisibleEntity =
    globeEntities.find((entity) => entity.id === selectedEntityId) ?? null;
  const selectedEntity = selectedVisibleEntity;
  const renderedSignalCount = visibleEntities.length;
  const representedRecordCount = useMemo(
    () =>
      visibleEntities.reduce(
        (total, entity) => total + (entity.isAggregate ? (entity.aggregateCount ?? 1) : 1),
        0,
      ),
    [visibleEntities],
  );
  const comparisonRepresentedRecordCount = useMemo(
    () =>
      (comparisonVisibleEntities ?? []).reduce(
        (total, entity) =>
          total + (entity.isAggregate ? (entity.aggregateCount ?? 1) : 1),
        0,
      ),
    [comparisonVisibleEntities],
  );
  const legendItems = useMemo(
    () => buildLegendItems(visibleEntities as ExplorerVisibleEntity[]),
    [visibleEntities],
  );
  const cameraBandLabel =
    cameraBand === "national" ? "National" : cameraBand === "regional" ? "Regional" : "Local";
  const legendViewSummary = `${renderedSignalCount.toLocaleString()} markers / ${representedRecordCount.toLocaleString()} records / ${activeLayerIds.length}/${layerRegistry.length} layers`;
  const hasDetailSurface = Boolean(selectedEntityId || nearbySummary || isNearbyFetching || nearbyError);
  const activeMobileSurface = resolveExplorerMobileSurface({
    isSearchOpen,
    searchQuery,
    isLayerPanelOpen,
    isTimelinePanelOpen,
    hasDetailSurface,
  });
  const hasMobileDetailSurface = activeMobileSurface === "detail";
  const topLayerLabels = legendItems.slice(0, 3).map((item) => item.label);
  const commandScopeLabel = nearbyFocus?.label ?? `${cameraBandLabel} scope`;
  const selectionContext = useMemo(
    () =>
      buildSelectionSurfaceContext({
        selectedEntity,
        selectedEntityId,
        nearbyFocus,
        nearbySummary: nearbySummary ?? null,
        searchQuery,
        cameraBandLabel,
      }),
    [cameraBandLabel, nearbyFocus, nearbySummary, searchQuery, selectedEntity, selectedEntityId],
  );
  const handleSelectionContextAction = useCallback(
    (actionId: ReturnType<typeof buildSelectionSurfaceContext>["actions"][number]["id"]) => {
      const nextState = resolveSelectionContextActionState(actionId, {
        selectedEntityId,
        nearbyFocus,
        isDrawerOpen,
        searchQuery,
        isSearchOpen,
        cameraTarget,
        isCameraAtHome,
      });

      applyExplorerSurfaceState(nextState);
    },
    [
      applyExplorerSurfaceState,
      cameraTarget,
      isCameraAtHome,
      isDrawerOpen,
      isSearchOpen,
      nearbyFocus,
      searchQuery,
      selectedEntityId,
    ],
  );
  const e2eVisiblePfasEntity =
    visibleEntities.find((entity) => entity.layerId === "pfas-sites" && !entity.isAggregate) ??
    visibleEntities.find((entity) => entity.layerId === "pfas-sites") ??
    null;
  const e2eVisibleEntitiesRef = useRef(visibleEntities);
  const e2eCameraBandRef = useRef(cameraBand);
  const e2eSelectedEntityIdRef = useRef(selectedEntityId);
  const e2eRenderedSignalCountRef = useRef(renderedSignalCount);
  const e2ePointResolutionRef = useRef(pointResolution);
  const e2eMapEntitiesStateRef = useRef<{
    visibleEntitiesCount: number;
    renderedSignalCount: number;
    isFetching: boolean;
    errorMessage: string | null;
  }>({
    visibleEntitiesCount: visibleEntities.length,
    renderedSignalCount,
    isFetching: isMapEntitiesFetching,
    errorMessage: mapEntitiesError instanceof Error ? mapEntitiesError.message : null,
  });

  useEffect(() => {
    e2eVisibleEntitiesRef.current = visibleEntities;
    e2eCameraBandRef.current = cameraBand;
    e2eSelectedEntityIdRef.current = selectedEntityId;
    e2eRenderedSignalCountRef.current = renderedSignalCount;
    e2ePointResolutionRef.current = pointResolution;
    e2eMapEntitiesStateRef.current = {
      visibleEntitiesCount: visibleEntities.length,
      renderedSignalCount,
      isFetching: isMapEntitiesFetching,
      errorMessage: mapEntitiesError instanceof Error ? mapEntitiesError.message : null,
    };
  }, [
    cameraBand,
    isMapEntitiesFetching,
    mapEntitiesError,
    pointResolution,
    renderedSignalCount,
    selectedEntityId,
    visibleEntities,
  ]);
  async function handleResolveLocation(query: string) {
    setIsResolvingLocation(true);
    setLocationFeedback({
      tone: "neutral",
      message: "Searching official U.S. location records...",
    });

    try {
      const match = await fetchJson<ExplorerLocationMatch>(
        "/api/geocode",
        { method: "POST", body: new URLSearchParams({ q: query }) },
      );

      setPrivateLocation(true);
      setSearchQuery(match.label);
      setNearbyFocus({
        label: match.label,
        coordinates: match.coordinates,
        radiusMiles: 50,
      });
      setCameraTarget({
        label: match.label,
        coordinates: match.coordinates,
        height: 1_500_000,
      });
      setLocationFeedback({
        tone: "success",
        message: `Centered on ${match.label}. Nearby signals use a 50-mile radius.`,
      });
    } catch (error) {
      setLocationFeedback({
        tone: "error",
        message:
          error instanceof Error && error.message
            ? error.message
            : "No U.S. place match found for that search.",
      });
      throw error;
    } finally {
      setIsResolvingLocation(false);
    }
  }

  async function handleLocateMe() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      const error = new Error("This browser does not expose geolocation.");
      setLocationFeedback({ tone: "error", message: error.message });
      throw error;
    }

    setIsLocating(true);
    setLocationFeedback({
      tone: "neutral",
      message: "Requesting your current location...",
    });

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          maximumAge: 60_000,
          timeout: 10_000,
        }),
      );

      const coordinates: [number, number] = [
        position.coords.longitude,
        position.coords.latitude,
      ];

      setPrivateLocation(true);
      setSearchQuery("Near you");
      setNearbyFocus({
        label: "Near you",
        coordinates,
        radiusMiles: 50,
      });
      setCameraTarget({
        label: "Near you",
        coordinates,
        height: 1_250_000,
      });
      setLocationFeedback({
        tone: "success",
        message: "Centered on your current area with a 50-mile nearby scan.",
      });
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "The browser did not return a usable location.";
      setLocationFeedback({
        tone: "error",
        message,
      });
      throw new Error(message);
    } finally {
      setIsLocating(false);
    }
  }

  const handleEntityActivation = useCallback((entity: ExplorerVisibleEntity) => {
    const activation = resolveExplorerEntityActivation({
      entity,
      visibleEntities: globeEntities,
      cameraBand,
    });

    if (activation.type === "drilldown") {
      setSelectedEntityId(null);
      setCameraView({
        coordinates: activation.coordinates,
        height: activation.height,
      });
      setCameraAtHome(false);
      setCameraTarget({
        label: activation.label,
        coordinates: activation.coordinates,
        height: activation.height,
      });
      return;
    }

    setSelectedEntityId(activation.entityId);
  }, [cameraBand, globeEntities, setCameraAtHome, setCameraTarget, setCameraView, setSelectedEntityId]);

  const focusCapeFear = useCallback((height: number, label: string) => {
    const capeFearCoordinates: [number, number] = [-78.88, 34.98];
    setSelectedEntityId(null);
    setPrivateLocation(false);
    setNearbyFocus(null);
    setSearchQuery(label);
    setCameraView({
      coordinates: capeFearCoordinates,
      height,
    });
    setCameraAtHome(false);
    setCameraTarget({
      label,
      coordinates: capeFearCoordinates,
      height,
    });
  }, [setCameraAtHome, setCameraTarget, setCameraView, setNearbyFocus, setSearchQuery, setSelectedEntityId]);

  const openE2EEntity = useCallback((entityId: string, label: string) => {
    focusCapeFear(850_000, label);
    setSelectedEntityId(entityId);
  }, [focusCapeFear, setSelectedEntityId]);

  useEffect(() => {
    if (!isBrowserAutoE2E || browserE2EStartedRef.current) {
      return;
    }

    browserE2EStartedRef.current = true;
    let cancelled = false;

    async function waitForCondition(
      step: string,
      predicate: () => boolean,
      timeoutMs = 60_000,
      message = step,
      getHeartbeatPayload?: () => string,
    ) {
      const deadline = Date.now() + timeoutMs;
      let lastHeartbeatPayload = "";
      while (Date.now() < deadline) {
        if (predicate()) {
          return;
        }

        if (getHeartbeatPayload) {
          const heartbeatPayload = getHeartbeatPayload();
          if (heartbeatPayload !== lastHeartbeatPayload) {
            lastHeartbeatPayload = heartbeatPayload;
            const heartbeatResult = {
              status: "running",
              step,
              message,
              payload: heartbeatPayload,
            } as const;
            setBrowserE2EResult(heartbeatResult);
            await postBrowserE2EResult(heartbeatResult);
          }
        }

        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      throw new Error(message);
    }

    async function postBrowserE2EResult(result: {
      status: "running" | "pass" | "fail";
      step: string;
      message: string;
      payload: string;
    }) {
      if (!browserE2ERunId) {
        return;
      }

      try {
        await fetch("/api/e2e/browser-result", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            runId: browserE2ERunId,
            ...result,
          }),
        });
      } catch {
        // Browser-side reporting is best-effort; the rendered result node remains the fallback truth source.
      } finally {
        if (
          shouldAutoCloseBrowserE2E &&
          result.status !== "running" &&
          typeof window !== "undefined"
        ) {
          window.setTimeout(() => {
            window.close();
          }, 500);
        }
      }
    }

    async function runBrowserE2ESequence() {
      try {
        const initialResult = {
          status: "running",
          step: "waiting-for-atlas",
          message: "Waiting for visible atlas entities.",
          payload: "",
        } as const;
        setBrowserE2EResult(initialResult);
        await postBrowserE2EResult(initialResult);

        await waitForCondition(
          "waiting-for-atlas",
          () => e2eRenderedSignalCountRef.current > 0 && e2eVisibleEntitiesRef.current.length > 0,
          90_000,
          "Timed out waiting for initial visible atlas entities.",
          () =>
            JSON.stringify({
              visibleEntitiesCount: e2eMapEntitiesStateRef.current.visibleEntitiesCount,
              renderedSignalCount: e2eMapEntitiesStateRef.current.renderedSignalCount,
              isFetching: e2eMapEntitiesStateRef.current.isFetching,
              errorMessage: e2eMapEntitiesStateRef.current.errorMessage,
              cameraBand: e2eCameraBandRef.current,
            }),
        );

        const regionalResult = {
          status: "running",
          step: "focusing-regional",
          message: "Focusing Cape Fear regional view.",
          payload: "",
        } as const;
        setBrowserE2EResult(regionalResult);
        await postBrowserE2EResult(regionalResult);

        focusCapeFear(3_900_000, "Cape Fear regional focus");
        await waitForCondition(
          "focusing-regional",
          () =>
            e2eCameraBandRef.current === "regional" &&
            e2eRenderedSignalCountRef.current > 0 &&
            e2eVisibleEntitiesRef.current.some((entity) => entity.layerId === "pfas-sites"),
          60_000,
          "Timed out waiting for Cape Fear regional PFAS visibility.",
        );

        const visiblePfasEntity =
          e2eVisibleEntitiesRef.current.find((entity) => entity.layerId === "pfas-sites" && !entity.isAggregate) ??
          e2eVisibleEntitiesRef.current.find((entity) => entity.layerId === "pfas-sites") ??
          null;

        if (!visiblePfasEntity) {
          throw new Error("Regional Cape Fear view did not expose a visible PFAS entity.");
        }

        const pfasResult = {
          status: "running",
          step: "selecting-pfas",
          message: `Selecting visible PFAS entity ${visiblePfasEntity.id}.`,
          payload: "",
        } as const;
        setBrowserE2EResult(pfasResult);
        await postBrowserE2EResult(pfasResult);

        handleEntityActivation(visiblePfasEntity);
        await waitForCondition(
          "selecting-pfas",
          () => useExplorerStore.getState().selectedEntityId === visiblePfasEntity.id,
          30_000,
          `Timed out waiting for PFAS selection ${visiblePfasEntity.id}.`,
          () =>
            JSON.stringify({
              expectedSelectedEntityId: visiblePfasEntity.id,
              selectedEntityId: useExplorerStore.getState().selectedEntityId,
              cameraBand: classifyCameraHeight(useExplorerStore.getState().cameraHeight),
              renderedSignalCount: e2eRenderedSignalCountRef.current,
            }),
        );

        const localResult = {
          status: "running",
          step: "drilling-local",
          message: "Drilling into local Cape Fear view.",
          payload: "",
        } as const;
        setBrowserE2EResult(localResult);
        await postBrowserE2EResult(localResult);

        focusCapeFear(850_000, "Cape Fear local focus");
        await waitForCondition(
          "drilling-local",
          () =>
            e2eCameraBandRef.current === "local" &&
            e2eRenderedSignalCountRef.current > 0 &&
            e2ePointResolutionRef.current >= 10,
          60_000,
          "Timed out waiting for local Cape Fear inspection view.",
        );

        const southCaryResult = {
          status: "running",
          step: "selecting-south-cary",
          message: "Selecting South Cary wastewater record.",
          payload: "",
        } as const;
        setBrowserE2EResult(southCaryResult);
        await postBrowserE2EResult(southCaryResult);

        openE2EEntity("npdes-nc0065102-001", "South Cary wastewater focus");
        await waitForCondition(
          "selecting-south-cary",
          () => useExplorerStore.getState().selectedEntityId === "npdes-nc0065102-001",
          30_000,
          "Timed out waiting for South Cary wastewater selection.",
        );

        const briarwoodResult = {
          status: "running",
          step: "selecting-briarwood",
          message: "Selecting Briarwood wastewater record.",
          payload: "",
        } as const;
        setBrowserE2EResult(briarwoodResult);
        await postBrowserE2EResult(briarwoodResult);

        openE2EEntity("npdes-nc0062740-001", "Briarwood wastewater focus");
        await waitForCondition(
          "selecting-briarwood",
          () => useExplorerStore.getState().selectedEntityId === "npdes-nc0062740-001",
          30_000,
          "Timed out waiting for Briarwood wastewater selection.",
        );

        const payload = JSON.stringify({
          finalSelectedEntityId: e2eSelectedEntityIdRef.current,
          finalCameraBand: e2eCameraBandRef.current,
          finalRenderedSignalCount: e2eRenderedSignalCountRef.current,
          finalPointResolution: e2ePointResolutionRef.current,
          visiblePfasEntityId: visiblePfasEntity.id,
        });

        if (!cancelled) {
          const result = {
            status: "pass",
            step: "complete",
            message: "Browser self-test passed.",
            payload,
          } as const;
          setBrowserE2EResult(result);
          await postBrowserE2EResult(result);
        }
      } catch (error) {
        if (!cancelled) {
          const result = {
            status: "fail",
            step: "failed",
            message: error instanceof Error ? error.message : "Unknown browser self-test failure.",
            payload: "",
          } as const;
          setBrowserE2EResult(result);
          await postBrowserE2EResult(result);
        }
      }
    }

    void runBrowserE2ESequence();

    return () => {
      cancelled = true;
    };
  }, [
    browserE2ERunId,
    focusCapeFear,
    handleEntityActivation,
    isBrowserAutoE2E,
    openE2EEntity,
    shouldAutoCloseBrowserE2E,
  ]);

  return (
    <section
      data-testid="explorer-shell"
      role="region"
      aria-labelledby="toxinmap-explorer-title"
      data-camera-band={cameraBand}
      data-camera-height={Math.round(cameraHeight)}
      data-point-resolution={pointResolution}
      data-zoom-point-scale={zoomPointScale.toFixed(2)}
      data-rendered-signal-count={renderedSignalCount}
      data-selected-entity-id={selectedEntityId ?? ""}
      data-nearby-label={nearbyFocus?.label ?? ""}
      data-mobile-surface={activeMobileSurface}
      data-active-year={activeYear}
      data-comparison-year={comparisonYear ?? ""}
      data-layer-opacity-overrides={Object.values(layerOpacities).filter(
        (opacity) => opacity !== undefined && opacity < 1,
      ).length}
      className="relative h-[100svh] overflow-hidden bg-[#05070a]"
    >
      <h1 id="toxinmap-explorer-title" className="sr-only">
        Explore environmental records, pathways, reproductive-health research, and legal history
        across the United States
      </h1>
      <GlobeRendererBoundary
        mode="main"
        entities={globeEntities}
        homeSignal={homeSignal}
        cameraBand={cameraBand}
      />

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_16%,rgba(57,116,150,0.1),transparent_22%),radial-gradient(circle_at_78%_14%,rgba(194,137,79,0.1),transparent_18%),linear-gradient(180deg,rgba(3,6,8,0.01),rgba(3,6,8,0.08)_42%,rgba(3,6,8,0.24))]" />
      <div className="command-grid pointer-events-none absolute inset-0 opacity-45" />
      <div className="command-frame" />

      {isMapEntitiesFetching && visibleEntities.length === 0 ? (
        <div aria-live="polite" className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 rounded-full border border-[#9fc6d5]/20 bg-[rgba(5,9,12,0.76)] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c7e0e8] backdrop-blur-xl">
          Indexing live regional records…
        </div>
      ) : null}
      {mapEntitiesError ? (
        <div
          role="alert"
          className="pointer-events-auto absolute bottom-16 left-1/2 z-30 flex w-[calc(100%_-_2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#d08b5c]/30 bg-[rgba(25,12,8,0.9)] px-4 py-3 text-sm text-white shadow-2xl backdrop-blur-xl"
        >
          <span>
            {visibleEntities.length > 0
              ? "Map update failed. Showing the previous records."
              : "The live atlas request failed."}
          </span>
          <button
            type="button"
            onClick={() => void refetchMapEntities()}
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3 text-xs text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : null}

      <div className="sr-only" aria-live="polite">
        {renderedSignalCount.toLocaleString()} map markers representing {representedRecordCount.toLocaleString()} records in the current {cameraBandLabel.toLowerCase()} view.
      </div>

      <nav
        aria-label="Map navigation"
        className="pointer-events-auto absolute left-1/2 top-4 z-30 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-[rgba(5,9,12,0.72)] p-1.5 shadow-[0_16px_50px_rgba(0,0,0,0.28)] backdrop-blur-xl lg:flex"
      >
        <Link href="/" className="rounded-full bg-white/8 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white">
          toxinmap
        </Link>
        <Link href="/sources" className="rounded-full px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-white/60 transition hover:bg-white/7 hover:text-white">
          Sources
        </Link>
        <Link href="/coverage" className="rounded-full px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-white/60 transition hover:bg-white/7 hover:text-white">
          Coverage
        </Link>
        <Link href="/methodology" className="rounded-full px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-white/60 transition hover:bg-white/7 hover:text-white">
          How to read
        </Link>
        <Link href="/case-studies" className="rounded-full px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-white/60 transition hover:bg-white/7 hover:text-white">
          Field files
        </Link>
      </nav>

      <div className="explorer-safe-padding pointer-events-none absolute inset-0 flex flex-col justify-between gap-4">
        <div className="pointer-events-auto flex items-start justify-between gap-4">
          <div
            className={`w-full max-w-[440px] flex-col gap-3 ${
              activeMobileSurface === "layers" ||
              activeMobileSurface === "timeline"
                ? "hidden xl:flex"
                : "flex"
            }`}
          >
            <SearchControlShell
              results={searchResults}
              isSearchLoading={isSearchFetching}
              searchErrorMessage={
                searchError ? "Mapped-record search could not be refreshed." : null
              }
              onRetrySearch={() => void refetchSearch()}
              nearbySummary={nearbySummary ?? null}
              locationFeedback={locationFeedback}
              nearbyErrorMessage={nearbyError instanceof Error ? nearbyError.message : null}
              onResolveLocation={handleResolveLocation}
              onLocateMe={handleLocateMe}
              isResolvingLocation={isResolvingLocation}
              isLocating={isLocating}
              isNearbyLoading={Boolean(nearbyFocus && isNearbyFetching)}
              scopeLabel={commandScopeLabel}
              cameraBandLabel={cameraBandLabel}
              renderedSignalCount={renderedSignalCount}
              topLayerLabels={topLayerLabels}
              selectionContext={selectionContext}
              onSelectionContextAction={handleSelectionContextAction}
            />
          </div>

          <div className="flex items-start gap-3">
            <button
              ref={desktopLayerButtonRef}
              type="button"
              onClick={() => setLayerPanelOpen(!isLayerPanelOpen)}
              className="hud-panel-slim hidden items-center gap-2 border-[rgba(87,132,154,0.1)] bg-[rgba(8,12,18,0.44)] px-3 py-2 text-[var(--foreground-muted)] transition hover:text-white md:inline-flex"
              aria-label="Toggle layers"
              aria-expanded={isLayerPanelOpen}
              aria-controls="toxinmap-desktop-layers toxinmap-mobile-layers"
            >
              <Layers3 className="h-4.5 w-4.5" />
              <span className="status-rail text-white">Layers</span>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-[var(--foreground-soft)]">
                {renderedSignalCount.toLocaleString()}
              </span>
            </button>
            <div className="hidden md:block">
              <ViewerControlsShell
                onHome={() => {
                  setPrivateLocation(false);
                  resetCameraState();
                  resetExplorerFilters();
                  setSearchQuery("");
                  setHomeSignal((value) => value + 1);
                }}
              />
            </div>
          </div>
        </div>

      <div
        className={`pointer-events-none flex justify-end ${
          hasDetailSurface ? "xl:mr-[336px] 2xl:mr-[366px]" : ""
        }`}
      >
          {isLayerPanelOpen || isTimelinePanelOpen ? (
            <motion.div
              key={isTimelinePanelOpen ? "timeline" : "layers"}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="pointer-events-auto hidden w-[340px] xl:block"
            >
              {isTimelinePanelOpen ? (
                <TimelineShell
                  visibleCount={representedRecordCount}
                  comparisonState={
                    isComparisonMapEntitiesFetching
                      ? "loading"
                      : comparisonMapEntitiesError
                        ? "error"
                        : comparisonVisibleEntities
                          ? "ready"
                          : "idle"
                  }
                  queriedComparisonSnapshot={
                    comparisonYear !== null && comparisonVisibleEntities
                      ? {
                          year: comparisonYear,
                          visibleCount: comparisonRepresentedRecordCount,
                        }
                      : null
                  }
                  onRetryComparison={() =>
                    void refetchComparisonMapEntities()
                  }
                  onClose={closeTimelinePanel}
                  panelId="toxinmap-desktop-timeline"
                />
              ) : (
                <LayerControlShell
                  visibleEntities={visibleEntities as ExplorerVisibleEntity[]}
                  layerSummaries={layerSummaries ?? []}
                  sourceCount={sourceCount}
                  metadataState={layerMetadataState}
                  onRetryMetadata={() => void refetchLayerSummaries()}
                  onOpenTimeline={() => setTimelinePanelOpen(true)}
                  panelId="toxinmap-desktop-layers"
                />
              )}
            </motion.div>
          ) : null}
        </div>
      </div>

      {activeMobileSurface === "layers" ? (
        <div className="explorer-safe-inset pointer-events-none absolute z-50 xl:hidden">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="pointer-events-auto h-full overflow-hidden"
          >
            <LayerControlShell
              visibleEntities={visibleEntities as ExplorerVisibleEntity[]}
              layerSummaries={layerSummaries ?? []}
              sourceCount={sourceCount}
              metadataState={layerMetadataState}
              onRetryMetadata={() => void refetchLayerSummaries()}
              onOpenTimeline={() => setTimelinePanelOpen(true)}
              onClose={closeLayerPanel}
              panelId="toxinmap-mobile-layers"
            />
          </motion.div>
        </div>
      ) : null}

      {activeMobileSurface === "timeline" ? (
        <div className="explorer-safe-inset pointer-events-none absolute z-50 xl:hidden">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="pointer-events-auto h-full overflow-hidden"
          >
            <TimelineShell
              visibleCount={representedRecordCount}
              comparisonState={
                isComparisonMapEntitiesFetching
                  ? "loading"
                  : comparisonMapEntitiesError
                    ? "error"
                    : comparisonVisibleEntities
                      ? "ready"
                      : "idle"
              }
              queriedComparisonSnapshot={
                comparisonYear !== null && comparisonVisibleEntities
                  ? {
                      year: comparisonYear,
                      visibleCount: comparisonRepresentedRecordCount,
                    }
                  : null
              }
              onRetryComparison={() => void refetchComparisonMapEntities()}
              onClose={closeTimelinePanel}
              panelId="toxinmap-mobile-timeline"
            />
          </motion.div>
        </div>
      ) : null}

      <div className="pointer-events-none absolute bottom-4 left-4 hidden max-w-[224px] lg:block">
        <div className="pointer-events-auto">
          <MapLegendShell
            items={legendItems}
            entities={visibleEntities as ExplorerVisibleEntity[]}
            cameraBand={cameraBandLabel}
            viewSummary={legendViewSummary}
            onSelectEntity={handleEntityActivation}
          />
        </div>
      </div>

      {activeMobileSurface === "none" ? (
        <div className="explorer-safe-mobile-rail pointer-events-none absolute lg:hidden">
          <div className="hud-panel-slim pointer-events-auto w-full max-w-[360px] border-[rgba(87,132,154,0.1)] bg-[rgba(8,12,18,0.44)] px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="status-rail">{cameraBandLabel}</p>
                <p className="mt-1 text-sm text-white">{renderedSignalCount.toLocaleString()} markers</p>
                <p className="mt-1 text-[11px] text-[var(--foreground-soft)]">
                  {representedRecordCount.toLocaleString()} records represented
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <details className="group relative">
                  <summary className="cursor-pointer list-none rounded-full border border-white/10 bg-white/4 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.16em] text-white/70">
                    Records
                  </summary>
                  <div className="absolute bottom-[calc(100%+0.6rem)] right-0 z-50 max-h-[46vh] w-72 overflow-y-auto rounded-2xl border border-white/10 bg-[rgba(8,12,18,0.96)] p-2 shadow-2xl backdrop-blur-xl">
                    <p className="px-2 py-2 text-[10px] uppercase tracking-[0.18em] text-white/70">
                      Records in this view
                    </p>
                    {visibleEntities.slice(0, 12).map((entity) => (
                      <button
                        key={entity.id}
                        type="button"
                        onClick={() => handleEntityActivation(entity)}
                        className="w-full rounded-xl px-2 py-2 text-left transition hover:bg-white/7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                      >
                        <span className="block truncate text-xs text-white">{entity.title}</span>
                        <span className="mt-1 block truncate text-[10px] text-[var(--foreground-soft)]">
                          {entity.locationLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </details>
                <Link
                  href="/methodology"
                  className="rounded-full border border-white/10 bg-white/4 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.16em] text-white/70"
                >
                  Guide
                </Link>
                <button
                  ref={mobileLayerButtonRef}
                  type="button"
                  onClick={() => setLayerPanelOpen(true)}
                  aria-expanded={isLayerPanelOpen}
                  aria-controls="toxinmap-mobile-layers"
                  className="rounded-full border border-white/10 bg-white/6 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.16em] text-white"
                >
                  Layers
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {hasDetailSurface ? (
        <div className="pointer-events-none absolute right-4 top-24 bottom-4 hidden w-[320px] xl:block 2xl:w-[350px]">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="pointer-events-auto h-full"
          >
            <DetailDrawerShell
              entity={selectedEntity}
              selectedEntityId={selectedEntityId}
              nearbySummary={nearbySummary ?? null}
              isNearbyLoading={Boolean(nearbyFocus && isNearbyFetching)}
              nearbyErrorMessage={nearbyError instanceof Error ? nearbyError.message : null}
            />
          </motion.div>
        </div>
      ) : null}

      {hasMobileDetailSurface ? (
        <div className="explorer-safe-mobile-detail pointer-events-none absolute z-40 xl:hidden">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="pointer-events-auto max-h-[72vh] overflow-hidden"
          >
            <DetailDrawerShell
              entity={selectedEntity}
              selectedEntityId={selectedEntityId}
              nearbySummary={nearbySummary ?? null}
              isNearbyLoading={Boolean(nearbyFocus && isNearbyFetching)}
              nearbyErrorMessage={nearbyError instanceof Error ? nearbyError.message : null}
            />
          </motion.div>
        </div>
      ) : null}

      {isE2EMode ? (
        <div hidden data-testid="e2e-controls">
          <div
            data-testid="e2e-browser-result"
            data-status={browserE2EResult.status}
            data-step={browserE2EResult.step}
            data-message={browserE2EResult.message}
            data-payload={browserE2EResult.payload}
          >
            {browserE2EResult.message}
          </div>
          <button
            type="button"
            data-testid="e2e-focus-cape-fear-regional"
            onClick={() => focusCapeFear(3_900_000, "Cape Fear regional focus")}
          >
            Focus Cape Fear regional
          </button>
          <button
            type="button"
            data-testid="e2e-focus-cape-fear-local"
            onClick={() => focusCapeFear(850_000, "Cape Fear local focus")}
          >
            Focus Cape Fear local
          </button>
          <button
            type="button"
            data-testid="e2e-drilldown-cape-fear-local"
            onClick={() => focusCapeFear(850_000, "Cape Fear local focus")}
          >
            Drill into Cape Fear local
          </button>
          <button
            type="button"
            data-testid="e2e-select-fayetteville-pfas"
            data-entity-id={e2eVisiblePfasEntity?.id ?? ""}
            onClick={() => {
              if (e2eVisiblePfasEntity) {
                handleEntityActivation(e2eVisiblePfasEntity);
              }
            }}
          >
            Select visible PFAS
          </button>
          <button
            type="button"
            data-testid="e2e-select-south-cary"
            onClick={() => openE2EEntity("npdes-nc0065102-001", "South Cary wastewater focus")}
          >
            Select South Cary
          </button>
          <button
            type="button"
            data-testid="e2e-select-briarwood"
            onClick={() => openE2EEntity("npdes-nc0062740-001", "Briarwood wastewater focus")}
          >
            Select Briarwood
          </button>
          {visibleEntities.map((entity) => (
            <button
              key={entity.id}
              type="button"
              data-testid={`e2e-entity-${entity.id}`}
              data-entity-id={entity.id}
              data-entity-title={entity.title}
              data-layer-id={entity.layerId}
              data-is-aggregate={entity.isAggregate ? "true" : "false"}
              onClick={() => handleEntityActivation(entity)}
            >
              {entity.title}
            </button>
          ))}
        </div>
      ) : null}

      <div
        className={`explorer-safe-attribution pointer-events-auto absolute bottom-[7.25rem] z-20 rounded-full border border-white/8 bg-black/45 px-2.5 py-1 text-[9px] text-white/45 backdrop-blur-md lg:bottom-2 ${
          activeMobileSurface === "none" ? "" : "hidden xl:block"
        }`}
      >
        Map tiles © <a className="underline underline-offset-2 hover:text-white" href={PUBLIC_GLOBE_TILE_PROVIDER.attributionUrl} target="_blank" rel="noreferrer">{PUBLIC_GLOBE_TILE_PROVIDER.attributionLabel}</a>
        <span className="mx-1.5">·</span>
        <Link className="underline underline-offset-2 hover:text-white" href="/sources">Data provenance</Link>
      </div>
    </section>
  );
}
