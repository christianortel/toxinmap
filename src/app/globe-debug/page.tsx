import { GlobeRendererBoundary } from "@/components/explore/globe-renderer-boundary";

export const metadata = {
  title: "Globe test",
  alternates: { canonical: "/globe-debug" },
  robots: { index: false, follow: false },
};
export default function GlobeDebugPage() {
  return (
    <div className="relative h-[75dvh] min-h-80 overflow-hidden">
      <h1 className="sr-only">Globe rendering test</h1>
      <GlobeRendererBoundary mode="debug" renderer="three" />
    </div>
  );
}
