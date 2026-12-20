import type { ExplorerMobileSurface } from "@/types/explorer";

type ResolveExplorerMobileSurfaceOptions = {
  isSearchOpen: boolean;
  searchQuery: string;
  isLayerPanelOpen: boolean;
  isTimelinePanelOpen?: boolean;
  hasDetailSurface: boolean;
};

export function resolveExplorerMobileSurface({
  isSearchOpen,
  searchQuery,
  isLayerPanelOpen,
  isTimelinePanelOpen = false,
  hasDetailSurface,
}: ResolveExplorerMobileSurfaceOptions): ExplorerMobileSurface {
  if (isSearchOpen && searchQuery.trim().length > 0) {
    return "search";
  }

  if (isLayerPanelOpen) {
    return "layers";
  }

  if (isTimelinePanelOpen) {
    return "timeline";
  }

  if (hasDetailSurface) {
    return "detail";
  }

  return "none";
}
