"use client";

import { useId } from "react";
import { CalendarRange, RefreshCcw, X } from "lucide-react";
import { explorerGroupCategories } from "@/content/explorer-data";
import { FilterChip } from "@/components/filter-chip";
import {
  hasCustomizedLayerOpacity,
  MAX_LAYER_OPACITY,
  MIN_LAYER_OPACITY,
  LAYER_OPACITY_STEP,
  resolveLayerOpacity,
} from "@/lib/map/layer-time-controls";
import { getLayersForGroup, layerRegistry } from "@/lib/map/layer-registry";
import { cn } from "@/lib/utils";
import type { ExplorerVisibleEntity } from "@/types/explorer";
import { useExplorerStore } from "@/store/explorer-store";

export type LayerSummary = {
  id: string;
  entityCount: number;
  coverageRange: string;
  sourceIds: string[];
  preferredSource: "database" | "etl-file" | "mock" | "none";
  sourceTruthNote: string | null;
  countBasis: "indexed" | "view-derived";
};

export type LayerMetadataState = "loading" | "ready" | "stale" | "error";

export type LayerControlShellProps = {
  visibleEntities: ExplorerVisibleEntity[];
  layerSummaries: LayerSummary[];
  sourceCount: number | null;
  metadataState: LayerMetadataState;
  onRetryMetadata: () => void;
  onOpenTimeline?: () => void;
  onClose?: () => void;
  panelId?: string;
};

const defaultGroups = ["official", "emerging", "legal"] as const;

function getSourceBadgeLabel(source: LayerSummary["preferredSource"]) {
  switch (source) {
    case "database":
      return "DB";
    case "etl-file":
      return "Snapshot";
    case "mock":
      return "Mock";
    default:
      return "None";
  }
}

export function LayerControlShell({
  visibleEntities,
  layerSummaries,
  sourceCount,
  metadataState,
  onRetryMetadata,
  onOpenTimeline,
  onClose,
  panelId,
}: LayerControlShellProps) {
  const generatedId = useId();
  const activeGroups = useExplorerStore((state) => state.activeGroups);
  const activeLayerIds = useExplorerStore((state) => state.activeLayerIds);
  const layerOpacities = useExplorerStore((state) => state.layerOpacities);
  const activeFilterChips = useExplorerStore((state) => state.activeFilterChips);
  const activeYear = useExplorerStore((state) => state.activeYear);
  const comparisonYear = useExplorerStore((state) => state.comparisonYear);
  const timelineRange = useExplorerStore((state) => state.timelineRange);
  const toggleGroup = useExplorerStore((state) => state.toggleGroup);
  const toggleLayer = useExplorerStore((state) => state.toggleLayer);
  const setLayerOpacity = useExplorerStore((state) => state.setLayerOpacity);
  const resetLayerOpacities = useExplorerStore((state) => state.resetLayerOpacities);
  const resetExplorerFilters = useExplorerStore((state) => state.resetExplorerFilters);

  const layerSummaryMap = new Map(layerSummaries.map((summary) => [summary.id, summary]));
  const visibleEntityCount = visibleEntities.reduce(
    (sum, entity) => sum + (entity.aggregateCount ?? 1),
    0,
  );
  const defaultVisibleLayerCount = layerRegistry.filter((layer) => layer.visibleByDefault).length;
  const usingDefaultGroups =
    activeGroups.length === defaultGroups.length &&
    defaultGroups.every((group) => activeGroups.includes(group));
  const yearLabel = activeYear === timelineRange[1] ? "Current view" : `${activeYear}`;
  const hasCustomOpacity = hasCustomizedLayerOpacity(layerOpacities);
  const hasNonDefaultState =
    !usingDefaultGroups ||
    activeLayerIds.length !== defaultVisibleLayerCount ||
    activeFilterChips.length > 0 ||
    activeYear !== timelineRange[1] ||
    comparisonYear !== null ||
    hasCustomOpacity;
  const metadataAvailable = metadataState === "ready" || metadataState === "stale";
  const controlScopeId = panelId ?? generatedId;
  const panelTitleId = `${controlScopeId}-title`;

  return (
    <div
      id={panelId}
      role="region"
      aria-labelledby={panelTitleId}
      className={cn(
        "hud-panel-slim space-y-4 border-[rgba(106,138,158,0.14)] bg-[rgba(10,14,20,0.76)] p-4",
        onClose ? "h-full overflow-y-auto" : "xl:max-h-[720px] xl:overflow-y-auto",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id={panelTitleId} className="status-rail mb-2 text-white">
            Layers
          </h2>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white">
              {visibleEntityCount.toLocaleString()} onscreen
            </span>
            <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-[var(--foreground-muted)]">
              {activeLayerIds.length}/{layerRegistry.length} layers
            </span>
            <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-[var(--foreground-muted)]">
              {yearLabel}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {explorerGroupCategories.map((category) => (
              <FilterChip
                key={category.key}
                label={category.title.replace(" And ", " ")}
                active={activeGroups.includes(category.key)}
                onClick={() => toggleGroup(category.key)}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => resetExplorerFilters()}
            className="rounded-full px-2 py-1 text-xs uppercase tracking-[0.22em] text-[var(--foreground-soft)] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            Reset
          </button>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              autoFocus
              aria-label="Close layers"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/6 text-[var(--foreground-muted)] transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="space-y-3">
        {metadataState !== "ready" ? (
          <div
            role={metadataState === "loading" ? "status" : "alert"}
            aria-live="polite"
            className={cn(
              "flex items-start justify-between gap-3 rounded-[18px] border px-4 py-3 text-sm",
              metadataState === "loading"
                ? "border-white/8 bg-white/4 text-[var(--foreground-muted)]"
                : "border-[rgba(199,148,88,0.28)] bg-[rgba(199,148,88,0.09)] text-white",
            )}
          >
            <div>
              <p className="text-sm text-white">
                {metadataState === "loading"
                  ? "Loading layer totals"
                  : metadataState === "stale"
                    ? "Layer totals may be out of date"
                    : "Layer totals unavailable"}
              </p>
              <p className="mt-1 text-xs leading-5 text-[var(--foreground-soft)]">
                {metadataState === "loading"
                  ? "Onscreen markers remain available while source and national totals load."
                  : metadataState === "stale"
                    ? "The map is showing the last loaded totals while the metadata request is retried."
                    : "Onscreen markers remain available, but national totals could not be loaded."}
              </p>
            </div>
            {metadataState !== "loading" ? (
              <button
                type="button"
                onClick={onRetryMetadata}
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3 text-xs text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                Retry
              </button>
            ) : null}
          </div>
        ) : null}

        {hasNonDefaultState ? (
          <div className="rounded-[18px] border border-[rgba(186,127,92,0.18)] bg-[rgba(186,127,92,0.08)] px-4 py-3 text-sm text-[var(--foreground-muted)]">
            Narrowed view / {activeGroups.length} groups / {activeLayerIds.length} layers
            {activeFilterChips.length > 0 ? `, and ${activeFilterChips.length} active filters` : ""}
            {hasCustomOpacity ? ", with custom opacity" : ""}
          </div>
        ) : (
          <div className="rounded-[18px] border border-white/8 bg-white/4 px-4 py-3 text-sm text-[var(--foreground-muted)]">
            Default stack /{" "}
            {sourceCount === null
              ? metadataState === "loading"
                ? "source totals loading"
                : "source totals unavailable"
              : `${sourceCount.toLocaleString()} mapped sources`}
          </div>
        )}

        {onOpenTimeline ? (
          <button
            type="button"
            onClick={onOpenTimeline}
            className="flex min-h-12 w-full items-center justify-between gap-4 rounded-[18px] border border-[rgba(135,160,176,0.16)] bg-[rgba(135,160,176,0.07)] px-4 py-3 text-left transition hover:border-[rgba(135,160,176,0.26)] hover:bg-[rgba(135,160,176,0.11)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span className="flex items-center gap-3">
              <CalendarRange className="h-4 w-4 text-[#a9c1cd]" />
              <span>
                <span className="block text-sm text-white">Time lens</span>
                <span className="mt-0.5 block text-[11px] text-[var(--foreground-soft)]">
                  {comparisonYear === null
                    ? "Choose a historical frame"
                    : `${comparisonYear} baseline / ${activeYear} focus`}
                </span>
              </span>
            </span>
            <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-white/70">
              {yearLabel}
            </span>
          </button>
        ) : null}

        {hasCustomOpacity ? (
          <div className="flex items-center justify-between gap-3 rounded-[16px] border border-white/8 bg-white/[0.025] px-3.5 py-2.5">
            <p className="text-xs text-[var(--foreground-soft)]">
              Layer transparency is customized for this view.
            </p>
            <button
              type="button"
              onClick={resetLayerOpacities}
              className="shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-white/70 transition hover:bg-white/7 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              Reset opacity
            </button>
          </div>
        ) : null}

        {explorerGroupCategories.map((category) => {
          const groupLayers = getLayersForGroup(category.key);
          const enabledLayers = groupLayers.filter((layer) => activeLayerIds.includes(layer.id));
          const groupVisibleCount = visibleEntities
            .filter((entity) => entity.layerGroup === category.key)
            .reduce((sum, entity) => sum + (entity.aggregateCount ?? 1), 0);
          const hasAllGroupSummaries = groupLayers.every((layer) =>
            layerSummaryMap.has(layer.id),
          );
          const hasViewDerivedLayer = groupLayers.some(
            (layer) => layerSummaryMap.get(layer.id)?.countBasis === "view-derived",
          );
          const groupTotalCount = metadataAvailable && hasAllGroupSummaries
            ? groupLayers.reduce(
                (sum, layer) => sum + layerSummaryMap.get(layer.id)!.entityCount,
                0,
              )
            : null;

          return (
            <section
              key={category.key}
              className="space-y-2.5 rounded-[20px] border border-white/8 bg-[rgba(255,255,255,0.025)] p-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-white">{category.title}</p>
                  <p className="mt-1 text-[11px] text-[var(--foreground-soft)]">
                    {enabledLayers.length}/{groupLayers.length} active /{" "}
                    {groupVisibleCount.toLocaleString()} onscreen /{" "}
                    {groupTotalCount === null
                      ? metadataState === "loading"
                        ? "total loading"
                        : "total unavailable"
                      : hasViewDerivedLayer
                        ? `${groupTotalCount.toLocaleString()} indexed + generated context`
                        : `${groupTotalCount.toLocaleString()} mapped`}
                  </p>
                </div>
                <FilterChip
                  label={activeGroups.includes(category.key) ? "Visible" : "Hidden"}
                  active={activeGroups.includes(category.key)}
                  onClick={() => toggleGroup(category.key)}
                />
              </div>

              <div className="space-y-2">
                {groupLayers.map((layer) => {
                  const summary = layerSummaryMap.get(layer.id);
                  const count = visibleEntities
                    .filter((entity) => entity.layerId === layer.id)
                    .reduce((sum, entity) => sum + (entity.aggregateCount ?? 1), 0);
                  const isActive = activeLayerIds.includes(layer.id);
                  const opacity = resolveLayerOpacity(layerOpacities, layer.id);
                  const opacityPercent = Math.round(opacity * 100);
                  const opacityControlId = `${controlScopeId}-${layer.id}-opacity`;
                  const layerLabelId = `${controlScopeId}-${layer.id}-label`;

                  return (
                    <div
                      key={layer.id}
                      role="group"
                      aria-labelledby={layerLabelId}
                      className={`overflow-hidden rounded-[18px] border border-white/8 bg-[rgba(255,255,255,0.03)] transition ${
                        isActive ? "border-white/16" : "border-white/6"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleLayer(layer.id)}
                        aria-pressed={isActive}
                        className={`flex w-full items-start justify-between gap-4 px-3.5 py-3 text-left transition hover:bg-[rgba(255,255,255,0.045)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)] ${
                          isActive ? "" : "opacity-65"
                        }`}
                      >
                        <div>
                          <div className="mb-1.5 flex items-center gap-3">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: layer.accent }}
                            />
                            <p id={layerLabelId} className="text-sm text-white">
                              {layer.label}
                            </p>
                            {summary ? (
                              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
                                {getSourceBadgeLabel(summary.preferredSource)}
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
                            <span>{layer.shortLabel}</span>
                            {summary?.coverageRange ? <span>{summary.coverageRange}</span> : null}
                            {summary?.sourceIds.length && summary.sourceIds.length < 4 ? (
                              <span>
                                {summary.sourceIds.length} source
                                {summary.sourceIds.length === 1 ? "" : "s"}
                              </span>
                            ) : null}
                          </div>
                          {summary?.sourceTruthNote ? (
                            <p className="mt-2 max-w-[22rem] text-[11px] leading-5 text-[var(--foreground-soft)]">
                              {summary.sourceTruthNote}
                            </p>
                          ) : null}
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm text-white">{count.toLocaleString()}</p>
                          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
                            onscreen
                          </p>
                          {summary ? (
                            <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
                              {summary.countBasis === "view-derived"
                                ? "Generated per view"
                                : `${summary.entityCount.toLocaleString()} total`}
                            </p>
                          ) : (
                            <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
                              {metadataState === "loading" ? "Total loading" : "Total unavailable"}
                            </p>
                          )}
                        </div>
                      </button>

                      <div className="border-t border-white/7 px-3.5 py-2.5">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <label
                            htmlFor={opacityControlId}
                            className="text-[10px] uppercase tracking-[0.14em] text-[var(--foreground-soft)]"
                          >
                            Opacity
                          </label>
                          <output
                            htmlFor={opacityControlId}
                            className="text-xs tabular-nums text-white/80"
                          >
                            {opacityPercent}%
                          </output>
                        </div>
                        <input
                          id={opacityControlId}
                          type="range"
                          min={MIN_LAYER_OPACITY * 100}
                          max={MAX_LAYER_OPACITY * 100}
                          step={LAYER_OPACITY_STEP * 100}
                          value={opacityPercent}
                          onChange={(event) =>
                            setLayerOpacity(layer.id, Number(event.target.value) / 100)
                          }
                          aria-label={`${layer.label} opacity`}
                          aria-valuetext={`${opacityPercent}% opacity`}
                          className="h-1.5 w-full cursor-pointer appearance-none rounded-full"
                          style={{
                            background: `linear-gradient(90deg, ${layer.accent} 0%, ${layer.accent} ${opacityPercent}%, rgba(255,255,255,0.1) ${opacityPercent}%, rgba(255,255,255,0.1) 100%)`,
                          }}
                        />
                        {!isActive ? (
                          <p className="mt-2 text-[10px] text-[var(--foreground-soft)]">
                            Applies when this layer is visible.
                          </p>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
