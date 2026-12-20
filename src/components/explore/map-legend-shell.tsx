"use client";

import type {
  ExplorerLegendItem,
  ExplorerVisibleEntity,
} from "@/types/explorer";
import { useExplorerStore } from "@/store/explorer-store";

type MapLegendShellProps = {
  items: ExplorerLegendItem[];
  entities: ExplorerVisibleEntity[];
  cameraBand: string;
  viewSummary: string;
  onSelectEntity: (entity: ExplorerVisibleEntity) => void;
};

export function MapLegendShell({
  items,
  entities,
  cameraBand,
  viewSummary,
  onSelectEntity,
}: MapLegendShellProps) {
  const isLegendExpanded = useExplorerStore((state) => state.isLegendExpanded);
  const setLegendExpanded = useExplorerStore((state) => state.setLegendExpanded);

  return (
    <div className="hud-panel-slim w-[224px] border-[rgba(106,138,158,0.1)] bg-[rgba(10,14,20,0.5)] p-3">
      <div className="mb-3 flex items-center justify-between gap-4">
        <p className="status-rail text-white">Legend</p>
        <button
          type="button"
          onClick={() => setLegendExpanded(!isLegendExpanded)}
          aria-expanded={isLegendExpanded}
          className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-[var(--foreground-soft)] transition hover:text-white"
        >
          {isLegendExpanded ? "Close" : "Open"}
        </button>
      </div>
      <div className="rounded-2xl border border-[rgba(87,132,154,0.08)] bg-[rgba(5,9,14,0.44)] p-3">
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/75">
          Categorical map key
        </p>
        <p className="mt-2 text-[11px] leading-5 text-[var(--foreground-soft)]">
          Color identifies the data layer. Larger circles represent clustered records or the
          current selection—not a universal low-to-high exposure scale.
        </p>
      </div>
      <div className="mt-3 rounded-2xl border border-[rgba(87,132,154,0.08)] bg-[rgba(5,9,14,0.44)] px-3 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-white">
            {cameraBand}
          </span>
          <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[var(--foreground-soft)]">
            {items.length} layers
          </span>
        </div>
        <p className="mt-2 text-sm leading-6 text-[var(--foreground-muted)]">{viewSummary}</p>
      </div>
      {isLegendExpanded ? (
        <div className="mt-4 grid gap-2">
          {items.slice(0, 6).map((item) => (
            <div key={item.id} className="rounded-2xl border border-[rgba(87,132,154,0.08)] bg-[rgba(5,9,14,0.44)] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm text-[var(--foreground-muted)]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.accent }}
                  />
                  {item.label}
                </div>
                <span className="text-sm text-white">{item.count}</span>
              </div>
            </div>
          ))}
          {items.length > 6 ? (
            <div className="rounded-2xl border border-[rgba(87,132,154,0.08)] bg-[rgba(5,9,14,0.44)] px-4 py-3 text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
              +{items.length - 6} more
            </div>
          ) : null}
          <div className="rounded-2xl border border-[rgba(87,132,154,0.08)] bg-[rgba(5,9,14,0.44)] p-2">
            <p className="px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-white/75">
              Records in this view
            </p>
            <div className="mt-1 max-h-48 space-y-1 overflow-y-auto">
              {entities.slice(0, 20).map((entity) => (
                <button
                  key={entity.id}
                  type="button"
                  onClick={() => onSelectEntity(entity)}
                  className="w-full rounded-xl px-2 py-2 text-left transition hover:bg-white/7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <span className="block truncate text-xs text-white">{entity.title}</span>
                  <span className="mt-1 block truncate text-[10px] text-[var(--foreground-soft)]">
                    {entity.locationLabel}
                  </span>
                </button>
              ))}
            </div>
            {entities.length > 20 ? (
              <p className="px-2 pt-2 text-[10px] text-[var(--foreground-soft)]">
                Showing the first 20 of {entities.length.toLocaleString()} markers.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
