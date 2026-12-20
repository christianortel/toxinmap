import { Suspense } from "react";
import { GlobeShell } from "@/components/explore/globe-shell";

export const metadata = {
  title: "Advanced environmental record explorer",
  alternates: { canonical: "/explore" },
};
export default function ExplorePage() {
  return (
    <div>
      <Suspense
        fallback={<div className="min-h-screen animate-pulse bg-[#05070a]" />}
      >
        <GlobeShell />
      </Suspense>
    </div>
  );
}
