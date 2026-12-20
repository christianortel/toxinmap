import Link from "next/link";
import { MethodologyAccordion } from "@/components/methodology-accordion";
import { SectionIntro } from "@/components/section-intro";
export const metadata = {
  title: "Methodology",
  description:
    "How ToxinMap checks recent air and water readings, compares facility reports and traces possible wind and river paths.",
  alternates: { canonical: "/methodology" },
};
const topics = [
  [
    "Hourly air",
    "What did the station report?",
    "ToxinMap checks the last three completed hours of EPA AirNow files. Each pollutant shows its newest available hour, labeled by its start time. The reporting agency may revise these preliminary values. A zero or negative value does not confirm a detection.",
    "Hourly concentrations and the Air Quality Index use different scales. Check AirNow for the official index and advisories. Many industrial chemicals have no hourly public monitor.",
    "Check Detroit stations",
    "/?live=air&example=detroit",
  ],
  [
    "Water sensors",
    "Which substances were measured?",
    "ToxinMap checks the latest USGS observations from the past seven days. At each site it keeps the newest available series per parameter. A result below a reporting limit preserves the bound. For nitrate plus nitrite, mg/L as N measures the combined nitrogen in both ions.",
    "Provisional readings may change. Turbidity, pH and conductance describe water conditions. They cannot identify a specific chemical or establish the quality of water at a tap.",
    "Check Des Moines stations",
    "/?live=water&example=desmoines",
  ],
  [
    "Air source comparison",
    "Which facilities are upwind?",
    "The comparison uses annual estimates from the 2023 EPA National Emissions Inventory and selected 2024 TRI reports. If the station measured wind of at least 2 mph during the same hour, sites within 30° of the direction it came from appear first. Other matches follow by distance.",
    "For ozone, the list shows gases that can help form it. Traffic, fires and distant sources can also affect a reading. An outlier flag calls for checking the inventory estimate. Wind alignment alone cannot identify a source.",
    "Compare nearby sources",
    "/?live=air",
  ],
  [
    "Water source comparison",
    "Does a reported discharge have a route nearby?",
    "For supported chemicals, the map looks for related 2024 TRI surface water reports within the selected radius of the station. It flags a downstream route if the reported receiving water matches and the mapped route passes within half a mile of the station.",
    "A nearby route can cross a different waterway. Proximity cannot establish a hydrologic connection, travel time, release date or a facility’s share of a reading.",
    "Explore river stations",
    "/?live=water&example=desmoines",
  ],
  [
    "Reported releases",
    "What did a facility report?",
    "The globe uses EPA Toxics Release Inventory reports. At a site, select a chemical and compare the amounts reported to air, water and land. The air figure combines stack and fugitive releases. County totals group reports by year.",
    "Annual pounds describe a mass. They cannot tell you the concentration at your home, when a release happened or the dose anyone received.",
    "Inspect a refinery report",
    "/?facility=70805XXNBT4050S&substance=benzene",
  ],
  [
    "Annual air data",
    "How do yearly averages compare?",
    "For selected pollutants, ToxinMap displays 2024 arithmetic means from EPA AirData. Check the pollutant, units and averaging method. The selection includes complete, certified records or records where certification was unnecessary, with events included.",
    "A site average can hide short peaks. A monitor records conditions at its location and cannot identify which facility contributed to a reading.",
    "Compare air monitors",
    "/?air=1",
  ],
  [
    "Wind paths",
    "Could the wind blow this way?",
    "Set the direction the wind comes from and its speed, or request an hourly National Weather Service forecast. The map moves a hypothetical parcel from each source using wind at one forecast grid point for the area. A change in direction can bend the line.",
    "This scenario omits stack height, terrain, mixing and chemical breakdown. It cannot reconstruct winds during the reporting year or predict concentrations. The distance filter only checks how close a line comes to your point.",
    "Try wind in Pittsburgh",
    "/?example=pittsburgh&flow=air",
  ],
  [
    "River routes",
    "What lies downstream?",
    "ToxinMap compares receiving water names in EPA TRI Basic Plus reports with USGS flowlines. It matches the nearest line with the same standardized name within three miles, then follows one downstream branch for up to 100 river miles.",
    "The start is approximate. Routes omit tides, other branches, dilution and travel time. The map cannot identify a drinking water intake or establish that a particular discharge reaches a tap.",
    "Follow Pittsburgh’s rivers",
    "/?example=pittsburgh&flow=water",
  ],
];
export default function MethodologyPage() {
  return (
    <div className="page-shell py-10 md:py-14">
      <SectionIntro
        eyebrow="Methodology"
        title="How to read the map"
        body="Start with the observation time, location and units. The readings view checks for updates every 10 minutes while open. A station may report less often. Annual facility totals cannot establish what was released during the observation."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        {topics.map(([kind, title, body, limit, label, href]) => (
          <section
            key={kind}
            className="surface-panel flex flex-col items-start p-6 md:p-8"
          >
            <p className="eyebrow mb-3">{kind}</p>
            <h2 className="text-2xl text-white">{title}</h2>
            <p className="body-md mt-3 mb-4">{body}</p>
            <p className="body-sm mb-6 border-l-2 border-orange-300/40 pl-4">
              {limit}
            </p>
            <Link className="guide-action mt-auto" href={href} prefetch={false}>
              {label}
            </Link>
          </section>
        ))}
      </div>
      <section className="mt-10">
        <h2 className="mb-4 text-3xl text-white">
          How the search radius works
        </h2>
        <p className="body-md mb-5 max-w-3xl">
          First, the map finds stations within your chosen distance of the pin.
          When you open a station, it uses the same distance around that station
          to find facilities. Both searches use straight-line miles. The water
          view can return up to 100 stations. If results are partial, try a
          smaller radius.
        </p>
        <p className="body-md max-w-3xl">
          A facility can appear under several pollutants or inventories. Adding
          the inventories can count the same release twice. Fine particles are
          also part of the broader PM10 category. Keep these totals separate.
        </p>
      </section>
      <section className="mt-10">
        <h2 className="mb-4 text-3xl text-white">Types of evidence</h2>
        <p className="body-md mb-5 max-w-3xl">
          Nearby records use straight-line distance to the chosen point. The
          advanced explorer also includes broader indicators such as facility
          density. The “direct measurement” category also includes official
          reports. These can contain estimated releases. For measured air or
          water concentrations, look for monitoring or sampling records.
        </p>
        <MethodologyAccordion />
      </section>
      <section className="mt-10">
        <SectionIntro
          headingLevel={2}
          eyebrow="Reproductive health"
          title="Four measures with different meanings"
          body="Check who took part, where they lived and what researchers measured. National estimates cannot tell you the reproductive health of a neighborhood."
        />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="surface-panel-soft p-5">
            <p className="eyebrow mb-3">Study observation</p>
            <h3 className="font-serif text-2xl tracking-[-0.04em] text-white">
              Semen measures
            </h3>
            <p className="mt-3 body-sm">
              Sperm concentration, total sperm count, and motility are distinct
              study measures. A global review describes the study samples it
              covers. It cannot estimate local sperm counts.
            </p>
            <a
              className="mt-4 inline-flex text-sm text-[var(--foreground-muted)] underline decoration-white/20 underline-offset-4 hover:text-white"
              href="https://academic.oup.com/humupd/article/29/2/157/6824414"
              target="_blank"
              rel="noreferrer"
            >
              Review the global sperm-count study
            </a>
          </div>
          <div className="surface-panel-soft p-5">
            <p className="eyebrow mb-3">Study or clinical cohort</p>
            <h3 className="font-serif text-2xl tracking-[-0.04em] text-white">
              Ovarian reserve
            </h3>
            <p className="mt-3 body-sm">
              Anti-Müllerian hormone and antral follicle count can help
              characterize ovarian reserve in defined settings. They are not a
              regional &quot;egg production&quot; measure and do not
              independently predict an individual&apos;s reproductive outcome.
            </p>
            <a
              className="mt-4 inline-flex text-sm text-[var(--foreground-muted)] underline decoration-white/20 underline-offset-4 hover:text-white"
              href="https://www.asrm.org/practice-guidance/practice-committee-documents/testing-and-interpreting-measures-of-ovarian-reserve-a-committee-opinion-2020/"
              target="_blank"
              rel="noreferrer"
            >
              Read the ASRM interpretation guidance
            </a>
          </div>
          <div className="surface-panel-soft p-5">
            <p className="eyebrow mb-3">Population estimate</p>
            <h3 className="font-serif text-2xl tracking-[-0.04em] text-white">
              Infertility prevalence
            </h3>
            <p className="mt-3 body-sm">
              Infertility prevalence is a population estimate with male, female,
              combined, and unexplained factors. It is not a measurement of
              sperm count, ovarian reserve, or environmental exposure.
            </p>
            <a
              className="mt-4 inline-flex text-sm text-[var(--foreground-muted)] underline decoration-white/20 underline-offset-4 hover:text-white"
              href="https://www.who.int/news-room/fact-sheets/detail/infertility"
              target="_blank"
              rel="noreferrer"
            >
              Read the WHO fact sheet
            </a>
          </div>
          <div className="surface-panel-soft p-5">
            <p className="eyebrow mb-3">Demographic context</p>
            <h3 className="font-serif text-2xl tracking-[-0.04em] text-white">
              Total fertility rate
            </h3>
            <p className="mt-3 body-sm">
              Total fertility rate means births per woman. It is shaped by
              social, economic, behavioral, and policy conditions and is never
              presented as biological fertility, infertility, semen quality, or
              ovarian reserve.
            </p>
            <a
              className="mt-4 inline-flex text-sm text-[var(--foreground-muted)] underline decoration-white/20 underline-offset-4 hover:text-white"
              href="https://data.worldbank.org/indicator/SP.DYN.TFRT.IN"
              target="_blank"
              rel="noreferrer"
            >
              Inspect the World Bank indicator
            </a>
          </div>
        </div>
      </section>
      <div className="mt-8 flex flex-wrap gap-6">
        <Link className="guide-link" href="/sources">
          Browse primary sources
        </Link>
        <Link className="guide-link" href="/coverage">
          Check coverage
        </Link>
      </div>
    </div>
  );
}
