import { GlobeSupportReport } from "@/components/explore/globe-support-report";

export const metadata = {
  title: "Globe support",
  alternates: { canonical: "/globe-support" },
  robots: { index: false, follow: false },
};
export default function GlobeSupportPage() {
  return <GlobeSupportReport />;
}
