"use client";

import { useId } from "react";
import {
  ArrowRight,
  GitCompareArrows,
  LoaderCircle,
  RefreshCcw,
  X,
} from "lucide-react";
import { timelineStops } from "@/data/mock/methodology";
import {
  getSuggestedComparisonYear,
  resolveTimelineStopForYear,
} from "@/lib/map/layer-time-controls";
import { cn } from "@/lib/utils";
import { useExplorerStore } from "@/store/explorer-store";

export type TimelineComparisonState =
  | "idle"
  | "loading"
  | "ready"
  | "error";

export type QueriedTimelineSnapshot = {
  year: number;
  visibleCount: number;
};

export type TimelineShellProps = {
  visibleCount: number;
  comparisonState?: TimelineComparisonState;
  queriedComparisonSnapshot?: QueriedTimelineSnapshot | null;
  onRetryComparison?: () => void;
  onClose?: () => void;
  panelId?: string;
};

function formatSignedCount(value: number) {
  if (value === 0) {
    return "No difference";
  }

  return `${value > 0 ? "+" : ""}${value.toLocaleString()}`;
}

export function TimelineShell({
  visibleCount,
  comparisonState = "idle",
  queriedComparisonSnapshot = null,
  onRetryComparison,
  onClose,
  panelId,
}: TimelineShellProps) {
  const generatedId = useId();
  const activeYear = useExplorerStore((state) => state.activeYear);
  const comparisonYear = useExplorerStore((state) => state.comparisonYear);
  const timelineRange = useExplorerStore((state) => state.timelineRange);
  const setActiveYear = useExplorerStore((state) => state.setActiveYear);
  const setComparisonYear = useExplorerStore(
    (state) => state.setComparisonYear,
  );
  const controlScopeId = panelId ?? generatedId;
  const panelTitleId = `${controlScopeId}-title`;
  const frameDescriptionId = `${controlScopeId}-frame-description`;
  const activeYearControlId = `${controlScopeId}-active-year`;
  const comparisonYearControlId = `${controlScopeId}-comparison-year`;
  const activeStop = resolveTimelineStopForYear(activeYear);
  const comparisonStop =
    comparisonYear === null
      ? null
      : resolveTimelineStopForYear(comparisonYear);
  const comparisonEnabled = comparisonYear !== null;
  const canCompare = activeYear > timelineRange[0];
  const isCurrentSnapshot = activeYear === timelineRange[1];
  const hasMatchingQueriedSnapshot =
    comparisonState === "ready" &&
    comparisonYear !== null &&
    queriedComparisonSnapshot?.year === comparisonYear;
  const comparisonDifference = hasMatchingQueriedSnapshot
    ? visibleCount - queriedComparisonSnapshot.visibleCount
    : null;
  const activeProgress =
    ((activeYear - timelineRange[0]) /
      Math.max(1, timelineRange[1] - timelineRange[0])) *
    100;
  const comparisonProgress =
    comparisonYear === null
      ? 0
      : ((comparisonYear - timelineRange[0]) /
          Math.max(1, activeYear - 1 - timelineRange[0])) *
        100;

  function toggleComparison() {
    if (comparisonEnabled) {
      setComparisonYear(null);
      return;
    }

    setComparisonYear(
      getSuggestedComparisonYear(activeYear, timelineRange),
    );
  }

  return (
    <div
      id={panelId}
      role="region"
      aria-labelledby={panelTitleId}
      className={cn(
        "hud-panel space-y-4 border-[rgba(106,138,158,0.16)] bg-[rgba(10,14,20,0.84)] p-4 sm:p-5",
        onClose ? "h-full overflow-y-auto" : "max-h-[min(760px,calc(100svh-2rem))] overflow-y-auto",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="status-rail mb-2">Time lens</p>
          <h2 id={panelTitleId} className="text-lg text-white">
            {activeStop?.label ?? "Historical frame"}
          </h2>
          <p className="mt-1 text-sm text-[var(--foreground-muted)]">
            {isCurrentSnapshot
              ? `Viewing records indexed through ${activeYear}`
              : `Viewing records documented for ${activeYear}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs tabular-nums text-white">
            {visibleCount.toLocaleString()} visible
          </span>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              autoFocus
              aria-label="Close time lens"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/6 text-[var(--foreground-muted)] transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>

      <p
        id={frameDescriptionId}
        className="rounded-[18px] border border-white/8 bg-white/[0.035] px-4 py-3 text-xs leading-5 text-[var(--foreground-soft)]"
      >
        {isCurrentSnapshot
          ? "The current snapshot includes source-backed records indexed through the selected year."
          : "Historical focus years filter records by their documented date range."}{" "}
        The time lens does not estimate unreported conditions between reporting
        periods.
      </p>

      <section
        aria-labelledby={`${controlScopeId}-focus-heading`}
        className="rounded-[20px] border border-white/8 bg-[rgba(255,255,255,0.025)] p-4"
      >
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h3
              id={`${controlScopeId}-focus-heading`}
              className="text-sm text-white"
            >
              Focus year
            </h3>
            <p className="mt-1 text-[11px] text-[var(--foreground-soft)]">
              {activeStop?.summary ?? "Historical map frame"}
            </p>
          </div>
          <output
            htmlFor={activeYearControlId}
            className="text-xl tabular-nums text-white"
          >
            {activeYear}
          </output>
        </div>
        <input
          id={activeYearControlId}
          type="range"
          min={timelineRange[0]}
          max={timelineRange[1]}
          step={1}
          value={activeYear}
          onChange={(event) => setActiveYear(Number(event.target.value))}
          aria-describedby={frameDescriptionId}
          aria-label="Focus year"
          aria-valuetext={
            isCurrentSnapshot
              ? `Viewing records indexed through ${activeYear}`
              : `Viewing records documented for ${activeYear}`
          }
          className="h-2 w-full cursor-pointer appearance-none rounded-full"
          style={{
            background: `linear-gradient(90deg, #87a0b0 0%, #87a0b0 ${activeProgress}%, rgba(255,255,255,0.1) ${activeProgress}%, rgba(255,255,255,0.1) 100%)`,
          }}
        />
        <div className="mt-2 flex justify-between text-[10px] tabular-nums text-[var(--foreground-soft)]">
          <span>{timelineRange[0]}</span>
          <span>{timelineRange[1]}</span>
        </div>
      </section>

      <div
        aria-label="Historical milestones"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        {timelineStops.map((stop) => {
          const active = stop.year === activeYear;

          return (
            <button
              key={stop.year}
              type="button"
              onClick={() => setActiveYear(stop.year)}
              aria-pressed={active}
              className={cn(
                "min-h-14 rounded-[16px] border px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]",
                active
                  ? "border-[rgba(135,160,176,0.32)] bg-[rgba(135,160,176,0.14)]"
                  : "border-white/8 bg-white/[0.025] hover:bg-white/6",
              )}
            >
              <span className="block text-xs tabular-nums text-white">
                {stop.year}
              </span>
              <span className="mt-1 block text-[10px] leading-4 text-[var(--foreground-soft)]">
                {stop.label}
              </span>
            </button>
          );
        })}
      </div>

      <section
        aria-labelledby={`${controlScopeId}-comparison-heading`}
        className="rounded-[20px] border border-[rgba(135,160,176,0.16)] bg-[rgba(135,160,176,0.065)] p-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#aec3ce]">
              <GitCompareArrows className="h-4 w-4" />
            </span>
            <div>
              <h3
                id={`${controlScopeId}-comparison-heading`}
                className="text-sm text-white"
              >
                Compare year frames
              </h3>
              <p className="mt-1 text-[11px] leading-5 text-[var(--foreground-soft)]">
                Choose a baseline before the focus year. This frames two
                source-date queries; it does not infer environmental change.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={comparisonEnabled}
            disabled={!canCompare}
            onClick={toggleComparison}
            className={cn(
              "relative mt-1 h-7 w-12 shrink-0 rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-40",
              comparisonEnabled
                ? "border-[rgba(135,160,176,0.42)] bg-[rgba(135,160,176,0.35)]"
                : "border-white/12 bg-white/7",
            )}
          >
            <span className="sr-only">
              {comparisonEnabled
                ? "Disable year comparison"
                : "Enable year comparison"}
            </span>
            <span
              className={cn(
                "absolute top-1 h-[18px] w-[18px] rounded-full bg-white shadow-sm transition",
                comparisonEnabled ? "left-[25px]" : "left-1",
              )}
            />
          </button>
        </div>

        {comparisonYear !== null ? (
          <div className="mt-4 space-y-4 border-t border-white/8 pt-4">
            <div className="flex items-center gap-2 text-xs text-white/80">
              <span className="rounded-full border border-white/10 bg-black/10 px-3 py-1.5 tabular-nums">
                {comparisonYear} baseline
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--foreground-soft)]" />
              <span className="rounded-full border border-white/10 bg-black/10 px-3 py-1.5 tabular-nums">
                {activeYear} focus
              </span>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor={comparisonYearControlId}
                  className="text-[10px] uppercase tracking-[0.14em] text-[var(--foreground-soft)]"
                >
                  Baseline year
                </label>
                <output
                  htmlFor={comparisonYearControlId}
                  className="text-sm tabular-nums text-white"
                >
                  {comparisonYear}
                </output>
              </div>
              <input
                id={comparisonYearControlId}
                type="range"
                min={timelineRange[0]}
                max={activeYear - 1}
                step={1}
                value={comparisonYear}
                onChange={(event) =>
                  setComparisonYear(Number(event.target.value))
                }
                aria-label="Comparison baseline year"
                aria-valuetext={`Comparing ${comparisonYear} baseline with ${activeYear} focus year`}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full"
                style={{
                  background: `linear-gradient(90deg, #708469 0%, #708469 ${comparisonProgress}%, rgba(255,255,255,0.1) ${comparisonProgress}%, rgba(255,255,255,0.1) 100%)`,
                }}
              />
              <p className="mt-2 text-[10px] text-[var(--foreground-soft)]">
                {comparisonStop?.label ?? "Historical baseline"} frame
              </p>
            </div>

            <div aria-live="polite">
              {comparisonState === "loading" ? (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-[16px] border border-white/8 bg-black/10 px-3 py-2.5 text-xs text-[var(--foreground-muted)]"
                >
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  Loading the {comparisonYear} mapped-record snapshot
                </div>
              ) : null}

              {comparisonState === "error" ? (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-3 rounded-[16px] border border-[rgba(199,148,88,0.28)] bg-[rgba(199,148,88,0.09)] px-3 py-2.5"
                >
                  <p className="text-xs text-white">
                    The baseline query could not be loaded.
                  </p>
                  {onRetryComparison ? (
                    <button
                      type="button"
                      onClick={onRetryComparison}
                      className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border border-white/10 px-3 text-[10px] uppercase tracking-[0.12em] text-white transition hover:bg-white/7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                    >
                      <RefreshCcw className="h-3 w-3" />
                      Retry
                    </button>
                  ) : null}
                </div>
              ) : null}

              {hasMatchingQueriedSnapshot ? (
                <div className="rounded-[16px] border border-white/8 bg-black/10 p-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-base tabular-nums text-white">
                        {queriedComparisonSnapshot.visibleCount.toLocaleString()}
                      </p>
                      <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-[var(--foreground-soft)]">
                        Baseline
                      </p>
                    </div>
                    <div>
                      <p className="text-base tabular-nums text-white">
                        {visibleCount.toLocaleString()}
                      </p>
                      <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-[var(--foreground-soft)]">
                        Focus
                      </p>
                    </div>
                    <div>
                      <p className="text-base tabular-nums text-white">
                        {formatSignedCount(comparisonDifference ?? 0)}
                      </p>
                      <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-[var(--foreground-soft)]">
                        Returned
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 border-t border-white/7 pt-3 text-[10px] leading-4 text-[var(--foreground-soft)]">
                    Difference in mapped records returned for the same view and
                    filters—not a measured change in contamination, exposure,
                    or health.
                  </p>
                </div>
              ) : null}

              {comparisonState === "idle" ||
              (comparisonState === "ready" &&
                !hasMatchingQueriedSnapshot) ? (
                <p className="rounded-[16px] border border-white/8 bg-black/10 px-3 py-2.5 text-[11px] leading-5 text-[var(--foreground-soft)]">
                  Baseline and focus years are selected. A year-matched
                  historical query is required before record counts can be
                  compared.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
