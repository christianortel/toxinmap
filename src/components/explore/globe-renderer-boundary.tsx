"use client";

import nextDynamic from "next/dynamic";
import type { ExplorerCameraBand, ExplorerVisibleEntity } from "@/types/explorer";

export type GlobeRendererKind = "three" | "cesium";

type GlobeRendererBoundaryProps = {
  mode?: "main" | "debug";
  entities?: ExplorerVisibleEntity[];
  homeSignal?: number;
  renderer?: GlobeRendererKind;
  cameraBand?: ExplorerCameraBand;
};

function GlobeLoadingState() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#05070a]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(87,142,166,0.19),transparent_34%)]" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex flex-col items-center gap-5 text-center">
          <div className="relative h-24 w-24">
            <div className="absolute inset-0 animate-ping rounded-full border border-[#9fc6d5]/20" />
            <div className="absolute inset-2 rounded-full border border-[#9fc6d5]/35 bg-[radial-gradient(circle_at_35%_30%,#416372,#11191f_55%,#05070a)] shadow-[0_0_70px_rgba(99,166,190,0.24)]" />
            <div className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-[#d3e8ef]/70" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#b8d4df]">
              toxinmap atlas
            </p>
            <p className="mt-2 text-sm text-white/60">Preparing the live environmental field view…</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const CesiumSafeGlobe = nextDynamic(
  () => import("@/components/explore/cesium-safe-globe").then((mod) => mod.CesiumSafeGlobe),
  {
    ssr: false,
    loading: () => <GlobeLoadingState />,
  },
);

const ThreeSafeGlobe = nextDynamic(
  () => import("@/components/explore/three-safe-globe").then((mod) => mod.ThreeSafeGlobe),
  {
    ssr: false,
    loading: () => <GlobeLoadingState />,
  },
);

export function GlobeRendererBoundary({
  mode = "main",
  entities = [],
  homeSignal = 0,
  renderer = mode === "debug" ? "cesium" : "three",
  cameraBand = "national",
}: GlobeRendererBoundaryProps) {
  switch (renderer) {
    case "three":
      return (
        <ThreeSafeGlobe
          mode={mode}
          entities={entities}
          homeSignal={homeSignal}
          cameraBand={cameraBand}
        />
      );
    case "cesium":
    default:
      return <CesiumSafeGlobe mode={mode} entities={entities} homeSignal={homeSignal} />;
  }
}
