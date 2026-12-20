import { CaseStudiesGrid } from "@/components/case-studies-grid";
import { SectionIntro } from "@/components/section-intro";
export const metadata = {
  title: "Case studies",
  description:
    "Investigate six U.S. environmental stories through agency records, field studies and interactive map examples.",
  alternates: { canonical: "/case-studies" },
};
export default function CaseStudiesPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Field notes"
        title="Case studies"
        body="Follow a river investigation, read a refinery report or look inside a wildlife survey. Each story links to the original evidence and a map you can explore."
      />
      <CaseStudiesGrid />
    </div>
  );
}
