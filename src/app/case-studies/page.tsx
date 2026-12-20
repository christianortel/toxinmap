import { CaseStudiesGrid } from "@/components/case-studies-grid";
import { SectionIntro } from "@/components/section-intro";

export default function CaseStudiesPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Case studies"
        title="Geographies where multiple public warning systems begin to converge."
        body="Six source-linked field files connect mapped facilities, sampling records, regulatory history, and research context. Each one is explicit about what is measured, what is inferred, and what remains unknown."
      />
      <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="surface-panel-soft p-5">
          <p className="eyebrow mb-3">Structure</p>
          <p className="body-sm">Every file includes summary, methodology note, signals, findings, and source references.</p>
        </div>
        <div className="surface-panel-soft p-5">
          <p className="eyebrow mb-3">Tone</p>
          <p className="body-sm">The cases are written as restrained editorial synthesis rather than advocacy copy or certainty theater.</p>
        </div>
        <div className="surface-panel-soft p-5">
          <p className="eyebrow mb-3">Evidence</p>
          <p className="body-sm">Wildlife, reproductive context, and legal pressure stay visibly distinct from direct measurement.</p>
        </div>
        <div className="surface-panel-soft p-5">
          <p className="eyebrow mb-3">Map connected</p>
          <p className="body-sm">Every file carries a location, source registry links, evidence classes, and related atlas records for deeper inspection.</p>
        </div>
      </div>
      <CaseStudiesGrid />
    </div>
  );
}
