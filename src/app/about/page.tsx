import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionIntro } from "@/components/section-intro";
export const metadata = {
  title: "About ToxinMap",
  description:
    "Learn how to investigate nearby releases, compare measurements and explore environmental studies with ToxinMap.",
  alternates: { canonical: "/about" },
};
const steps = [
  [
    "Start with a place",
    "Find a city or ZIP code, or use your location. Adjust the radius to see which facilities reported releases nearby. Open a facility for its chemical breakdown.",
    "Find nearby records",
    "/?nearby=1",
  ],
  [
    "Follow a chemical",
    "Choose a chemical to compare facilities. Check where it went, how much was reported and which effects researchers have studied in people or wildlife.",
    "Explore benzene",
    "/?compound=benzene",
  ],
  [
    "Test a possible route",
    "Try two wind directions or follow a river downstream. A line passing near a home is a reason to check local measurements. It cannot tell you what reached that home.",
    "Trace a river",
    "/?example=pittsburgh&flow=water",
  ],
  [
    "Check recent measurements",
    "Choose air or water, then open a station. Read the time and units for each result. Download a CSV of the filtered readings to keep a dated copy.",
    "Check nearby stations",
    "/?live=air",
  ],
  [
    "Compare air over a year",
    "Use EPA AirData to compare annual averages for the same pollutant at different monitors. Check how each average was calculated.",
    "Find annual averages",
    "/?air=1",
  ],
  [
    "Investigate a water reading",
    "Try the Des Moines River. A nitrate plus nitrite reading combines two forms of nitrogen. Compare nearby annual discharge reports and see which mapped river paths pass near the station.",
    "Explore Des Moines",
    "/?live=water&example=desmoines",
  ],
];
export default function AboutPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="About ToxinMap"
        title="What’s in the environment near you?"
        body="ToxinMap brings public records about industrial releases, air, water and wildlife onto one globe. Start with a place you know, then follow the evidence back to the agency or research team that collected it."
      />
      <ol className="grid gap-5 md:grid-cols-2">
        {steps.map(([title, body, label, href], index) => (
          <li
            key={href}
            className="surface-panel flex flex-col items-start p-6 md:p-8"
          >
            <p className="eyebrow mb-3">0{index + 1}</p>
            <h2 className="text-2xl text-white">{title}</h2>
            <p className="body-md mt-3 mb-6">{body}</p>
            <Link prefetch={false} href={href} className="guide-action mt-auto">
              {label}
              <ArrowRight size={16} />
            </Link>
          </li>
        ))}
      </ol>
      <section className="mt-10 max-w-3xl">
        <h2 className="mb-3 text-3xl text-white">Where the map has gaps</h2>
        <p className="body-md">
          The globe focuses on U.S. records. Some chemicals have no nearby
          monitoring, and many facilities fall outside federal reporting
          requirements. The map compares recent readings with annual inventories
          from 2023 and 2024. A facility may have changed operations since then.
          An empty area cannot establish that the air or water is safe.
        </p>
        <div className="mt-6 flex flex-wrap gap-5">
          <Link href="/coverage" className="guide-link">
            Check coverage
          </Link>
          <Link href="/methodology" className="guide-link">
            How to read the map
          </Link>
          <Link href="/case-studies" className="guide-link">
            Read case studies
          </Link>
        </div>
      </section>
    </div>
  );
}
