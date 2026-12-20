"use client";

import { create } from "zustand";
import { explorerTimelineRange } from "@/content/explorer-data";
import { HOME_VIEW } from "@/lib/map/camera";
import {
  buildDefaultLayerOpacities,
  clampTimelineYear,
  normalizeLayerOpacity,
  normalizeLayerOpacityMap,
  resolveComparisonYear,
} from "@/lib/map/layer-time-controls";
import { getDefaultLayerIds } from "@/lib/map/layer-registry";
import type {
  ExplorerCameraTarget,
  ExplorerCameraView,
  ExplorerFilterChip,
  ExplorerHoverState,
  ExplorerNearbyFocus,
  ExplorerLayerGroup,
  ExplorerLayerId,
  ExplorerLayerOpacityMap,
} from "@/types/explorer";

type ExplorerState = {
  activeGroups: ExplorerLayerGroup[];
  activeLayerIds: ExplorerLayerId[];
  layerOpacities: ExplorerLayerOpacityMap;
  selectedEntityId: string | null;
  hoveredEntityId: string | null;
  hoverState: ExplorerHoverState | null;
  activeYear: number;
  comparisonYear: number | null;
  timelineRange: [number, number];
  isLegendExpanded: boolean;
  isDrawerOpen: boolean;
  searchQuery: string;
  isSearchOpen: boolean;
  isLayerPanelOpen: boolean;
  isTimelinePanelOpen: boolean;
  activeFilterChips: ExplorerFilterChip[];
  cameraHeight: number;
  cameraCenter: [number, number];
  isCameraAtHome: boolean;
  nearbyFocus: ExplorerNearbyFocus | null;
  cameraTarget: ExplorerCameraTarget | null;
  applyExplorerSurfaceState: (
    nextState: Pick<
      ExplorerState,
      | "selectedEntityId"
      | "nearbyFocus"
      | "isDrawerOpen"
      | "searchQuery"
      | "isSearchOpen"
      | "cameraTarget"
      | "isCameraAtHome"
    > & {
      isLayerPanelOpen?: boolean;
      isTimelinePanelOpen?: boolean;
    },
  ) => void;
  replaceExplorerState: (
    nextState: Partial<
      Pick<
        ExplorerState,
        | "activeGroups"
        | "activeLayerIds"
        | "layerOpacities"
        | "selectedEntityId"
        | "activeYear"
        | "comparisonYear"
        | "activeFilterChips"
        | "searchQuery"
        | "nearbyFocus"
        | "cameraTarget"
      >
    >,
  ) => void;
  toggleGroup: (group: ExplorerLayerGroup) => void;
  toggleLayer: (layerId: ExplorerLayerId) => void;
  setLayerOpacity: (layerId: ExplorerLayerId, opacity: number) => void;
  resetLayerOpacities: () => void;
  setSelectedEntityId: (entityId: string | null) => void;
  setHoveredEntity: (entityId: string | null, hoverState?: ExplorerHoverState | null) => void;
  setActiveYear: (year: number) => void;
  setComparisonYear: (year: number | null) => void;
  setLegendExpanded: (expanded: boolean) => void;
  setDrawerOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setSearchOpen: (open: boolean) => void;
  setLayerPanelOpen: (open: boolean) => void;
  setTimelinePanelOpen: (open: boolean) => void;
  toggleFilterChip: (chip: ExplorerFilterChip) => void;
  clearFilterChips: () => void;
  setCameraHeight: (height: number) => void;
  setCameraView: (view: ExplorerCameraView) => void;
  setCameraAtHome: (atHome: boolean) => void;
  setNearbyFocus: (focus: ExplorerNearbyFocus | null) => void;
  setCameraTarget: (target: ExplorerCameraTarget | null) => void;
  resetCameraState: () => void;
  resetExplorerFilters: () => void;
};

const defaultGroups: ExplorerLayerGroup[] = ["official", "emerging", "legal"];
const defaultLayerOpacities = buildDefaultLayerOpacities();

export const useExplorerStore = create<ExplorerState>((set) => ({
  activeGroups: defaultGroups,
  activeLayerIds: getDefaultLayerIds(),
  layerOpacities: { ...defaultLayerOpacities },
  selectedEntityId: null,
  hoveredEntityId: null,
  hoverState: null,
  activeYear: explorerTimelineRange.activeYear,
  comparisonYear: null,
  timelineRange: [explorerTimelineRange.startYear, explorerTimelineRange.endYear],
  isLegendExpanded: false,
  isDrawerOpen: true,
  searchQuery: "",
  isSearchOpen: false,
  isLayerPanelOpen: false,
  isTimelinePanelOpen: false,
  activeFilterChips: [],
  cameraHeight: HOME_VIEW.height,
  cameraCenter: [HOME_VIEW.lng, HOME_VIEW.lat],
  isCameraAtHome: true,
  nearbyFocus: null,
  cameraTarget: null,
  applyExplorerSurfaceState: (nextState) =>
    set((state) => {
      const shouldCloseMajorPanels = Boolean(
        nextState.selectedEntityId || nextState.nearbyFocus || nextState.isSearchOpen,
      );

      return {
        selectedEntityId: nextState.selectedEntityId,
        nearbyFocus: nextState.nearbyFocus,
        isDrawerOpen: nextState.isDrawerOpen,
        searchQuery: nextState.searchQuery,
        isSearchOpen: nextState.isSearchOpen,
        isLayerPanelOpen: shouldCloseMajorPanels
          ? false
          : (nextState.isLayerPanelOpen ?? state.isLayerPanelOpen),
        isTimelinePanelOpen: shouldCloseMajorPanels
          ? false
          : (nextState.isTimelinePanelOpen ?? state.isTimelinePanelOpen),
        cameraTarget: nextState.cameraTarget,
        isCameraAtHome: nextState.isCameraAtHome,
        hoveredEntityId: null,
        hoverState: null,
      };
    }),
  replaceExplorerState: (nextState) =>
    set((state) => {
      const activeYear =
        nextState.activeYear === undefined
          ? state.activeYear
          : clampTimelineYear(nextState.activeYear, state.timelineRange);
      const comparisonYear = resolveComparisonYear(
        nextState.comparisonYear === undefined
          ? state.comparisonYear
          : nextState.comparisonYear,
        activeYear,
        state.timelineRange,
      );

      return {
        ...nextState,
        activeYear,
        comparisonYear,
        layerOpacities:
          nextState.layerOpacities === undefined
            ? state.layerOpacities
            : normalizeLayerOpacityMap(nextState.layerOpacities),
        isDrawerOpen:
          nextState.selectedEntityId !== undefined
            ? Boolean(nextState.selectedEntityId)
            : state.isDrawerOpen,
        isSearchOpen: false,
        isLayerPanelOpen: false,
        isTimelinePanelOpen: false,
        hoveredEntityId: null,
        hoverState: null,
      };
    }),
  toggleGroup: (group) =>
    set((state) => ({
      activeGroups: state.activeGroups.includes(group)
        ? state.activeGroups.filter((item) => item !== group)
        : [...state.activeGroups, group],
    })),
  toggleLayer: (layerId) =>
    set((state) => ({
      activeLayerIds: state.activeLayerIds.includes(layerId)
        ? state.activeLayerIds.filter((item) => item !== layerId)
        : [...state.activeLayerIds, layerId],
    })),
  setLayerOpacity: (layerId, opacity) =>
    set((state) => ({
      layerOpacities: {
        ...state.layerOpacities,
        [layerId]: normalizeLayerOpacity(opacity),
      },
    })),
  resetLayerOpacities: () =>
    set({ layerOpacities: { ...defaultLayerOpacities } }),
  setSelectedEntityId: (entityId) =>
    set((state) => ({
      selectedEntityId: entityId,
      isDrawerOpen: !!entityId,
      cameraTarget: null,
      isLayerPanelOpen: entityId ? false : state.isLayerPanelOpen,
      isTimelinePanelOpen: entityId ? false : state.isTimelinePanelOpen,
      isSearchOpen: entityId ? false : state.isSearchOpen,
    })),
  setHoveredEntity: (entityId, hoverState) =>
    set({ hoveredEntityId: entityId, hoverState: hoverState ?? null }),
  setActiveYear: (year) =>
    set((state) => {
      const activeYear = clampTimelineYear(year, state.timelineRange);

      return {
        activeYear,
        comparisonYear: resolveComparisonYear(
          state.comparisonYear,
          activeYear,
          state.timelineRange,
        ),
      };
    }),
  setComparisonYear: (year) =>
    set((state) => ({
      comparisonYear: resolveComparisonYear(
        year,
        state.activeYear,
        state.timelineRange,
      ),
    })),
  setLegendExpanded: (expanded) => set({ isLegendExpanded: expanded }),
  setDrawerOpen: (open) =>
    set((state) => ({
      isDrawerOpen: open,
      isSearchOpen: open ? false : state.isSearchOpen,
      isLayerPanelOpen: open ? false : state.isLayerPanelOpen,
      isTimelinePanelOpen: open ? false : state.isTimelinePanelOpen,
    })),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSearchOpen: (open) =>
    set((state) => ({
      isSearchOpen: open,
      isLayerPanelOpen: open ? false : state.isLayerPanelOpen,
      isTimelinePanelOpen: open ? false : state.isTimelinePanelOpen,
    })),
  setLayerPanelOpen: (open) =>
    set((state) => ({
      isLayerPanelOpen: open,
      isSearchOpen: open ? false : state.isSearchOpen,
      isTimelinePanelOpen: open ? false : state.isTimelinePanelOpen,
    })),
  setTimelinePanelOpen: (open) =>
    set((state) => ({
      isTimelinePanelOpen: open,
      isSearchOpen: open ? false : state.isSearchOpen,
      isLayerPanelOpen: open ? false : state.isLayerPanelOpen,
    })),
  toggleFilterChip: (chip) =>
    set((state) => ({
      activeFilterChips: state.activeFilterChips.includes(chip)
        ? state.activeFilterChips.filter((item) => item !== chip)
        : [...state.activeFilterChips, chip],
    })),
  clearFilterChips: () => set({ activeFilterChips: [] }),
  setCameraHeight: (height) => set({ cameraHeight: height }),
  setCameraView: (view) =>
    set({
      cameraHeight: view.height,
      cameraCenter: view.coordinates,
    }),
  setCameraAtHome: (atHome) => set({ isCameraAtHome: atHome }),
  setNearbyFocus: (focus) =>
    set({
      nearbyFocus: focus,
      selectedEntityId: null,
      isDrawerOpen: false,
      isLayerPanelOpen: false,
      isTimelinePanelOpen: false,
      isSearchOpen: false,
    }),
  setCameraTarget: (target) =>
    set({
      cameraTarget: target,
      selectedEntityId: null,
      isDrawerOpen: false,
      isLayerPanelOpen: false,
      isTimelinePanelOpen: false,
      isSearchOpen: false,
    }),
  resetCameraState: () =>
    set({
      cameraHeight: HOME_VIEW.height,
      cameraCenter: [HOME_VIEW.lng, HOME_VIEW.lat],
      isCameraAtHome: true,
      selectedEntityId: null,
      hoveredEntityId: null,
      hoverState: null,
      isDrawerOpen: false,
      isLayerPanelOpen: false,
      isTimelinePanelOpen: false,
      cameraTarget: null,
      nearbyFocus: null,
    }),
  resetExplorerFilters: () =>
    set({
      activeGroups: defaultGroups,
      activeLayerIds: getDefaultLayerIds(),
      layerOpacities: { ...defaultLayerOpacities },
      activeYear: explorerTimelineRange.activeYear,
      comparisonYear: null,
      searchQuery: "",
      activeFilterChips: [],
      isSearchOpen: false,
      isLayerPanelOpen: false,
      isTimelinePanelOpen: false,
      nearbyFocus: null,
      cameraTarget: null,
    }),
}));
