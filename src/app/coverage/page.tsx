import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionIntro } from "@/components/section-intro";
import { wildlifeStudies } from "@/data/wildlife";
import manifest from "../../../public/data/snapshot/manifest.json";

export const metadata = {
  title: "Data coverage",
  description:
    "Check reporting years, sample counts and geographic limits for the globe and the advanced record explorer.",
  alternates: { canonical: "/coverage" },
};
const layers = [
  [
    "3 hours",
    "Hourly air readings",
    "The map checks the last three completed hours of preliminary AirNow reports. Each pollutant gets its own observation time. A late report may fall outside this window.",
    "Check Detroit air",
    "/?live=air&example=detroit",
  ],
  [
    "7 days",
    "Water station readings",
    "The map shows the latest available USGS reading per site and parameter within the past week. Look for the sample time and any provisional flag. Coverage varies by season.",
    "Check Des Moines water",
    "/?live=water&example=desmoines",
  ],
  [
    "93,311",
    "Air emissions sites",
    "The 2023 EPA National Emissions Inventory provides 716,925 positive annual estimates across 12 selected categories at sites with mapped coordinates. Some sites also appear in other inventories.",
    "Compare nearby sources",
    "/?live=air",
  ],
  [
    "15,942",
    "Reporting facilities",
    "U.S. sites with positive reported releases in 2024. There are 54,666 facility and chemical combinations across 518 chemicals and categories.",
    "Open a facility",
    "/?facility=70805XXNBT4050S&substance=benzene",
  ],
  [
    "2015–2024",
    "County release totals",
    "Annual reports grouped by county. Select a year to compare totals. A change in reports alone cannot establish a change in exposure.",
    "See Harris County",
    "/?record=tx-harris",
  ],
  [
    "2,054",
    "Downstream routes",
    "Named waterway matches at 1,981 of 3,122 facilities reporting water releases. Sites without a reliable match can still have reported releases.",
    "Follow a river",
    "/?example=pittsburgh&flow=water",
  ],
  [
    "236",
    "PFAS tap water records",
    "Tap water samples with detected PFAS. The dots represent selected samples and cannot describe every home in a water system.",
    "Inspect a sample",
    "/?record=pfas-107",
  ],
  [
    "92",
    "Pharmaceutical samples",
    "Selected Great Lakes basin stream samples. Each record describes the study site and sampling date. Coverage outside the study area is limited.",
    "Inspect a stream sample",
    "/?record=pharma-4040020-20190604-1530",
  ],
  [
    "1,054",
    "Wastewater permits",
    "Selected permit locations. A treatment system may handle many substances. Its permit alone cannot show that a particular compound was present.",
    "Open a permit",
    "/?record=wastewater-NJ0026182",
  ],
  [
    String(wildlifeStudies.length),
    "Wildlife studies",
    "Field observations and experiments from selected research teams. Each study has its own species, time period and geographic limits.",
    "Read a study",
    "/?record=saginaw-tree-swallows",
  ],
  [
    "1,925",
    "Air stations with annual data",
    "EPA AirData provides 5,712 annual summaries for 26 pollutants across these stations in 2024. Coverage differs by pollutant and location.",
    "Find a monitor",
    "/?air=1",
  ],
  [
    "473",
    "Human health summaries",
    "Chemical profiles include human health information for 473 chemicals or categories and wildlife information for 288. Missing notes mean evidence has yet to be summarized here.",
    "Explore a profile",
    "/?compound=benzene",
  ],
];
const labels: Record<keyof typeof manifest.counts, string> = {
  "industrial-sites": "Industrial registry sites",
  "power-plants": "Power plants",
  "pfas-sites": "PFAS records",
  "wastewater-sites": "Wastewater records",
  "hazardous-sites": "Hazardous sites",
  "legal-markers": "Legal records",
};
export default function CoveragePage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Data coverage"
        title="What’s on the globe?"
        body="The globe focuses on U.S. records. Recent readings refresh every 10 minutes while the view is open. Stations report on their own schedules. A blank spot can mean no monitor, a delayed report or a gap in coverage."
      />
      <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {layers.map(([count, title, detail, label, href]) => (
          <li
            key={title}
            className="surface-panel flex flex-col items-start p-6"
          >
            <span className="mb-2 text-3xl font-medium tracking-tight text-orange-300 tabular-nums">
              {count}
            </span>
            <h2 className="text-2xl text-white">{title}</h2>
            <p className="body-sm mt-3 mb-5">{detail}</p>
            <Link prefetch={false} className="guide-action mt-auto" href={href}>
              {label}
              <ArrowRight size={16} />
            </Link>
          </li>
        ))}
      </ul>
      <section className="surface-panel mt-10 grid gap-8 p-6 lg:grid-cols-2 lg:p-8">
        <div>
          <p className="eyebrow mb-3">Advanced explorer</p>
          <h2 className="text-3xl text-white">
            {Object.values(manifest.counts)
              .reduce((a, b) => a + b, 0)
              .toLocaleString("en-US")}{" "}
            indexed records
          </h2>
          <p className="body-md my-4">
            This separate snapshot includes facility registries, permits and
            legal records. The same site can appear in several datasets. Some
            also overlap with the globe.
          </p>
          <p className="body-sm mb-6">
            National and regional views show a sample of the index. In dense
            areas even a local view may show only some records. Zoom in to
            narrow your search.
          </p>
          <Link href="/explore" prefetch={false} className="guide-action">
            Open advanced explorer <ArrowRight size={16} />
          </Link>
        </div>
        <dl className="divide-y divide-white/10">
          {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
            <div key={key} className="flex justify-between gap-3 py-3">
              <dt className="text-slate-300">{labels[key]}</dt>
              <dd className="font-medium text-white tabular-nums">
                {manifest.counts[key].toLocaleString("en-US")}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="mt-8 flex flex-wrap gap-5">
        <Link className="guide-link" href="/sources">
          Source directory
        </Link>
        <Link className="guide-link" href="/methodology">
          How to interpret the data
        </Link>
      </div>
    </div>
  );
}
