import Link from "next/link";
import { SectionIntro } from "@/components/section-intro";
import { SourcesRegistry } from "@/components/sources-registry";
export const metadata = {
  title: "Data sources",
  description:
    "Find the agency files, monitoring programs and scientific references used to investigate pollution on ToxinMap.",
  alternates: { canonical: "/sources" },
};
export default function SourcesPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Sources"
        title="Where the data comes from"
        body="Look up the original files behind a map layer, find the methods for a study or compare other research tools. Agencies can revise their records after ToxinMap takes a snapshot."
      />
      <SourcesRegistry />
      <p className="body-md mt-10 max-w-3xl">
        For individual papers and agency documents, follow the citations in each
        wildlife record or{" "}
        <Link className="guide-link" href="/case-studies">
          case study
        </Link>
        . See{" "}
        <Link className="guide-link" href="/coverage">
          data coverage
        </Link>{" "}
        for counts and reporting periods.
      </p>
    </div>
  );
}
