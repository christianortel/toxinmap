import { EditorialContentBlock } from "@/components/editorial-content-block";
import { SectionIntro } from "@/components/section-intro";
import { editorialBlocks } from "@/content/mock-data";

export default function AboutPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="About"
        title="Make the systems around us visible—without turning proximity into proof."
        body="Today, ToxinMap connects U.S. environmental and accountability records with carefully labeled reproductive-health literature context. It is being built toward first-class reproductive observations and verified global context so people can ask what is nearby, what may move through air and water, what changed over time, and where evidence remains incomplete."
      />
      <div className="mb-8 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="surface-panel p-6 md:p-8">
          <p className="eyebrow mb-4">Why this project exists</p>
          <p className="body-md">
            Environmental concern rarely arrives as one coherent story. A facility report may sit
            in one database, a water detection in another, a legal action years later, and a
            reproductive-health study at a much broader geography. Communities are often left to
            assemble those fragments themselves.
          </p>
          <p className="mt-4 body-md">
            ToxinMap connects the fragments while preserving their differences. It treats
            reproductive decline, cancer history, ecological warning, and industrial burden as
            urgent questions to investigate—not conclusions that a map can make.
          </p>
        </div>
        <div className="surface-panel-soft p-6">
          <p className="eyebrow mb-4">Core caution</p>
          <p className="font-serif text-3xl tracking-[-0.05em] text-white">
            A map can reveal overlap, sequence, and gaps. It cannot establish a person&apos;s
            exposure or what caused a health outcome.
          </p>
          <p className="mt-4 body-sm">
            Every relevant surface distinguishes direct measurement, proxy, screening signal,
            literature evidence, and editorial case study.
          </p>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {editorialBlocks.map((block) => (
          <EditorialContentBlock
            key={block.title}
            eyebrow={block.eyebrow}
            title={block.title}
            body={block.body}
          />
        ))}
      </div>
    </div>
  );
}
