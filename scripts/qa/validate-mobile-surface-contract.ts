export {};

import { resolveExplorerEntityFocusState } from "@/lib/map/entity-activation";
import { resolveExplorerMobileSurface } from "@/lib/map/mobile-surface";
import { useExplorerStore } from "@/store/explorer-store";

function resetStore() {
  useExplorerStore.setState({
    selectedEntityId: null,
    nearbyFocus: null,
    isDrawerOpen: false,
    searchQuery: "",
    isSearchOpen: false,
    isLayerPanelOpen: false,
    cameraTarget: null,
    isCameraAtHome: true,
  });
}

async function main() {
  const noSurface = resolveExplorerMobileSurface({
    isSearchOpen: false,
    searchQuery: "",
    isLayerPanelOpen: false,
    hasDetailSurface: false,
  });
  if (noSurface !== "none") {
    throw new Error(`Expected empty mobile surface to resolve to none, received ${noSurface}.`);
  }

  const detailSurface = resolveExplorerMobileSurface({
    isSearchOpen: false,
    searchQuery: "",
    isLayerPanelOpen: false,
    hasDetailSurface: true,
  });
  if (detailSurface !== "detail") {
    throw new Error(`Expected detail mobile surface to resolve to detail, received ${detailSurface}.`);
  }

  const layerSurface = resolveExplorerMobileSurface({
    isSearchOpen: false,
    searchQuery: "",
    isLayerPanelOpen: true,
    hasDetailSurface: true,
  });
  if (layerSurface !== "layers") {
    throw new Error(`Expected layer sheet to outrank detail on mobile, received ${layerSurface}.`);
  }

  const searchSurface = resolveExplorerMobileSurface({
    isSearchOpen: true,
    searchQuery: "GenX",
    isLayerPanelOpen: true,
    hasDetailSurface: true,
  });
  if (searchSurface !== "search") {
    throw new Error(`Expected search surface to outrank layers/detail on mobile, received ${searchSurface}.`);
  }

  const emptyQuerySearchSurface = resolveExplorerMobileSurface({
    isSearchOpen: true,
    searchQuery: "   ",
    isLayerPanelOpen: true,
    hasDetailSurface: true,
  });
  if (emptyQuerySearchSurface !== "layers") {
    throw new Error(
      `Expected empty-query search-open state to fall back to the layer sheet, received ${emptyQuerySearchSurface}.`,
    );
  }

  resetStore();
  useExplorerStore.getState().setLayerPanelOpen(true);
  let state = useExplorerStore.getState();
  if (!state.isLayerPanelOpen || state.isSearchOpen) {
    throw new Error("Expected opening the layer panel to keep the sheet open and search closed.");
  }

  useExplorerStore.getState().setSearchOpen(true);
  state = useExplorerStore.getState();
  if (!state.isSearchOpen) {
    throw new Error("Expected opening search to mark search as open.");
  }
  if (state.isLayerPanelOpen) {
    throw new Error("Expected opening search to close the layer sheet.");
  }

  resetStore();
  useExplorerStore.setState({
    isLayerPanelOpen: true,
    searchQuery: "SOUTH CARY WRF",
    isSearchOpen: true,
    isDrawerOpen: false,
    isCameraAtHome: false,
    cameraTarget: {
      label: "Nearby focus",
      coordinates: [-78.88, 34.98],
      height: 1_250_000,
    },
  });
  const focusedState = resolveExplorerEntityFocusState(
    {
      entityId: "npdes-nc0065102-001",
      label: "SOUTH CARY WRF",
      coordinates: [-78.4528, 35.3848],
    },
    useExplorerStore.getState(),
  );
  useExplorerStore.getState().applyExplorerSurfaceState(focusedState);
  state = useExplorerStore.getState();
  if (state.selectedEntityId !== "npdes-nc0065102-001" || !state.isDrawerOpen) {
    throw new Error("Expected focused entity surface application to preserve selection and open the drawer.");
  }
  if (state.isSearchOpen) {
    throw new Error("Expected focused entity surface application to close search.");
  }
  if (state.isLayerPanelOpen) {
    throw new Error("Expected focused entity surface application to close the layer sheet.");
  }

  resetStore();
  useExplorerStore.setState({
    isLayerPanelOpen: true,
  });
  useExplorerStore.getState().setSelectedEntityId("npdes-nc0065102-001");
  state = useExplorerStore.getState();
  if (state.isLayerPanelOpen) {
    throw new Error("Expected direct entity selection to close the layer sheet.");
  }
  if (state.selectedEntityId !== "npdes-nc0065102-001" || !state.isDrawerOpen) {
    throw new Error("Expected direct entity selection to open the detail drawer.");
  }

  console.log("PASS mobile surface contract");
  console.log(
    JSON.stringify(
      {
        resolvedSurfaces: {
          none: noSurface,
          detail: detailSurface,
          layers: layerSurface,
          search: searchSurface,
          emptyQuerySearch: emptyQuerySearchSurface,
        },
        finalState: {
          selectedEntityId: state.selectedEntityId,
          isDrawerOpen: state.isDrawerOpen,
          isSearchOpen: state.isSearchOpen,
          isLayerPanelOpen: state.isLayerPanelOpen,
        },
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error("FAIL mobile surface contract");
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
