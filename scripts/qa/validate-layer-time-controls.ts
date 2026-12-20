export {};

import {
  buildDefaultLayerOpacities,
  getSuggestedComparisonYear,
  hasCustomizedLayerOpacity,
  MAX_LAYER_OPACITY,
  MIN_LAYER_OPACITY,
  normalizeLayerOpacity,
  resolveLayerOpacity,
  resolveTimelineStopForYear,
} from "@/lib/map/layer-time-controls";
import { layerRegistry } from "@/lib/map/layer-registry";
import { resolveExplorerMobileSurface } from "@/lib/map/mobile-surface";
import { useExplorerStore } from "@/store/explorer-store";

function resetStore() {
  const state = useExplorerStore.getState();

  useExplorerStore.setState({
    activeYear: state.timelineRange[1],
    comparisonYear: null,
    layerOpacities: buildDefaultLayerOpacities(),
    selectedEntityId: null,
    nearbyFocus: null,
    isDrawerOpen: false,
    searchQuery: "",
    isSearchOpen: false,
    isLayerPanelOpen: false,
    isTimelinePanelOpen: false,
    cameraTarget: null,
    isCameraAtHome: true,
  });
}

async function main() {
  resetStore();

  const defaultOpacities = buildDefaultLayerOpacities();
  for (const layer of layerRegistry) {
    if (resolveLayerOpacity(defaultOpacities, layer.id) !== 1) {
      throw new Error(
        `Expected ${layer.id} to initialize at full opacity.`,
      );
    }
  }

  if (normalizeLayerOpacity(Number.NaN) !== 1) {
    throw new Error("Expected non-finite opacity to use the safe default.");
  }

  if (normalizeLayerOpacity(-5) !== MIN_LAYER_OPACITY) {
    throw new Error("Expected low opacity input to clamp to the supported minimum.");
  }

  if (normalizeLayerOpacity(5) !== MAX_LAYER_OPACITY) {
    throw new Error("Expected high opacity input to clamp to the supported maximum.");
  }

  if (normalizeLayerOpacity(0.333) !== 0.33) {
    throw new Error("Expected opacity state to use stable two-decimal precision.");
  }

  useExplorerStore.getState().setLayerOpacity("pfas-sites", 0.37);
  let state = useExplorerStore.getState();
  if (resolveLayerOpacity(state.layerOpacities, "pfas-sites") !== 0.37) {
    throw new Error("Expected PFAS opacity to remain renderer-ready after update.");
  }

  if (!hasCustomizedLayerOpacity(state.layerOpacities)) {
    throw new Error("Expected customized opacity state to be detectable.");
  }

  useExplorerStore.getState().setLayerOpacity("pfas-sites", -20);
  state = useExplorerStore.getState();
  if (
    resolveLayerOpacity(state.layerOpacities, "pfas-sites") !==
    MIN_LAYER_OPACITY
  ) {
    throw new Error("Expected store opacity updates to clamp low values.");
  }

  useExplorerStore.getState().resetLayerOpacities();
  state = useExplorerStore.getState();
  if (hasCustomizedLayerOpacity(state.layerOpacities)) {
    throw new Error("Expected opacity reset to restore every registered layer.");
  }

  const timelineRange = state.timelineRange;
  const suggestedComparisonYear = getSuggestedComparisonYear(
    timelineRange[1],
    timelineRange,
  );
  if (
    suggestedComparisonYear === null ||
    suggestedComparisonYear >= timelineRange[1]
  ) {
    throw new Error(
      "Expected comparison suggestion to resolve before the focus year.",
    );
  }

  const reportingEra = resolveTimelineStopForYear(2000);
  if (reportingEra?.year !== 1996) {
    throw new Error(
      `Expected 2000 to use the 1996 reporting-era frame, received ${reportingEra?.year ?? "none"}.`,
    );
  }

  useExplorerStore.getState().setActiveYear(timelineRange[1] + 50);
  state = useExplorerStore.getState();
  if (state.activeYear !== timelineRange[1]) {
    throw new Error("Expected focus year to clamp to the supported maximum.");
  }

  useExplorerStore.getState().setComparisonYear(state.activeYear);
  state = useExplorerStore.getState();
  if (state.comparisonYear !== state.activeYear - 1) {
    throw new Error(
      "Expected comparison baseline to remain strictly before the focus year.",
    );
  }

  useExplorerStore.getState().setActiveYear(timelineRange[0]);
  state = useExplorerStore.getState();
  if (
    state.activeYear !== timelineRange[0] ||
    state.comparisonYear !== null
  ) {
    throw new Error(
      "Expected the earliest focus year to disable an impossible baseline.",
    );
  }

  resetStore();
  useExplorerStore.getState().setLayerPanelOpen(true);
  useExplorerStore.getState().setTimelinePanelOpen(true);
  state = useExplorerStore.getState();
  if (
    !state.isTimelinePanelOpen ||
    state.isLayerPanelOpen ||
    state.isSearchOpen
  ) {
    throw new Error(
      "Expected opening the timeline to close layers and search.",
    );
  }

  const timelineSurface = resolveExplorerMobileSurface({
    isSearchOpen: state.isSearchOpen,
    searchQuery: state.searchQuery,
    isLayerPanelOpen: state.isLayerPanelOpen,
    isTimelinePanelOpen: state.isTimelinePanelOpen,
    hasDetailSurface: false,
  });
  if (timelineSurface !== "timeline") {
    throw new Error(
      `Expected timeline mobile surface, received ${timelineSurface}.`,
    );
  }

  useExplorerStore.getState().setSearchOpen(true);
  state = useExplorerStore.getState();
  if (!state.isSearchOpen || state.isTimelinePanelOpen) {
    throw new Error("Expected opening search to close the timeline surface.");
  }

  useExplorerStore.getState().setTimelinePanelOpen(true);
  useExplorerStore
    .getState()
    .setSelectedEntityId("npdes-nc0065102-001");
  state = useExplorerStore.getState();
  if (
    state.isTimelinePanelOpen ||
    state.isSearchOpen ||
    !state.isDrawerOpen
  ) {
    throw new Error(
      "Expected entity selection to close timeline/search and open detail.",
    );
  }

  useExplorerStore.getState().setTimelinePanelOpen(true);
  useExplorerStore.getState().setLayerPanelOpen(true);
  state = useExplorerStore.getState();
  if (!state.isLayerPanelOpen || state.isTimelinePanelOpen) {
    throw new Error("Expected opening layers to close the timeline surface.");
  }

  console.log("PASS layer and time control contract");
  console.log(
    JSON.stringify(
      {
        opacity: {
          minimum: MIN_LAYER_OPACITY,
          maximum: MAX_LAYER_OPACITY,
          registeredLayers: layerRegistry.length,
        },
        timeline: {
          range: timelineRange,
          suggestedComparisonYear,
          reportingEra: reportingEra?.label,
        },
        mobile: {
          resolvedTimelineSurface: timelineSurface,
          finalLayerPanelOpen: state.isLayerPanelOpen,
          finalTimelinePanelOpen: state.isTimelinePanelOpen,
        },
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error("FAIL layer and time control contract");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
