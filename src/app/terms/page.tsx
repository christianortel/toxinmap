import { SectionIntro } from "@/components/section-intro";

export const metadata = {
  title: "Terms of use",
  description:
    "Terms for interpreting, verifying and using ToxinMap records and illustrations.",
  alternates: { canonical: "/terms" },
};
export default function TermsPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Terms of use"
        title="Using ToxinMap responsibly"
        body="Effective July 17, 2026. The atlas combines records with different dates, geographic precision, evidence classes, and limitations. Always follow the linked primary source before relying on a marker."
      />
      <div className="space-y-5">
        <div className="surface-panel p-6 md:p-8">
          <div className="grid gap-6 md:grid-cols-3">
            <section>
              <h2 className="font-serif text-2xl text-white">
                No medical advice
              </h2>
              <p className="mt-3 body-sm">
                Nothing on ToxinMap diagnoses exposure, disease, fertility
                outcomes, or individual risk. Seek qualified professional
                guidance for health, legal, property, or regulatory decisions.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-white">
                No causal claim
              </h2>
              <p className="mt-3 body-sm">
                Geographic overlap can guide questions. It does not establish
                mechanism, responsibility, wrongdoing, or causation.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-white">
                Verify at source
              </h2>
              <p className="mt-3 body-sm">
                Records can be revised, duplicated, delayed, or incomplete.
                Confirm dates, status, coordinates, units, and interpretation
                with the cited agency or publication.
              </p>
            </section>
          </div>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="surface-panel p-6">
            <h2 className="font-serif text-2xl text-white">
              Availability and corrections
            </h2>
            <p className="mt-3 body-md">
              The service and its datasets may change, pause, or contain errors.
              Check the linked source for revisions. Markers carry no guarantee
              that the underlying records are current or complete.
            </p>
          </section>
          <section className="surface-panel p-6">
            <h2 className="font-serif text-2xl text-white">Acceptable use</h2>
            <p className="mt-3 body-md">
              Do not use ToxinMap to harass people, infer private medical
              status, misrepresent screening context as proven harm, disrupt the
              service, evade access controls, or republish source data in
              violation of an upstream license or term.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
