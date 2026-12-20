"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { mockSources } from "@/data/mock/sources";

type Source = { group: string; name: string; description: string; url: string };
const official: Source[] = [
  {
    group: "Health and legal history",
    name: "CDC and NCI U.S. Cancer Statistics",
    description:
      "Annual national and state incidence from 1999 through 2023 and pooled county rates from 2019 through 2023. Registry data cannot establish the cause of local diagnoses.",
    url: "https://www.cdc.gov/united-states-cancer-statistics/dataviz/data-tables.html",
  },
  {
    group: "Health and legal history",
    name: "Reproductive health studies",
    description:
      "Study locations, sample periods, findings and limitations. Each entry links to the original research.",
    url: "/?evidence=research",
  },
  {
    group: "Health and legal history",
    name: "Environmental lawsuits",
    description:
      "Case histories with links to agency, court and company records. Each marker represents a location connected to the case.",
    url: "/?evidence=cases",
  },
  {
    group: "Recent readings",
    name: "EPA AirNow and reporting agencies",
    description:
      "Preliminary hourly air measurements and local wind observations. Each station identifies its reporting agency. Visit AirNow for air quality alerts and the official Air Quality Index.",
    url: "https://www.airnow.gov/",
  },
  {
    group: "Recent readings",
    name: "USGS continuous water data",
    description:
      "The latest sensor readings for each series. Some stations measure nutrients such as nitrate and nitrite. Many only measure conditions such as temperature and pH.",
    url: "https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous?f=html",
  },
  {
    group: "Recent readings",
    name: "EPA National Emissions Inventory (NEI)",
    description:
      "Annual facility estimates from 2023, including primary particles, sulfur dioxide and gases that help form ozone. Check the inventory year and any outlier flag.",
    url: "https://www.epa.gov/air-emissions-inventories/2023-national-emissions-inventory-nei",
  },
  {
    group: "Globe",
    name: "EPA Toxics Release Inventory (TRI)",
    description:
      "Annual facility reports for releases to air, water and land. Includes reported estimates and disposal.",
    url: "https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-data-files-calendar-years-1987-present",
  },
  {
    group: "Globe",
    name: "EPA AirData",
    description:
      "Outdoor monitoring stations and annual summaries for selected pollutants, including fine particles, ozone and benzene. Look for the annual concentrations by monitor file.",
    url: "https://aqs.epa.gov/aqsweb/airdata/download_files.html",
  },
  {
    group: "Globe",
    name: "USGS PFAS in tap water",
    description:
      "Results from selected public and private drinking water supplies. Individual samples cannot describe every tap in an area.",
    url: "https://www.usgs.gov/tools/pfas-us-tapwater-interactive-dashboard",
  },
  {
    group: "Globe",
    name: "USGS Great Lakes tributary samples",
    description:
      "Pharmaceuticals, pesticides and other wastewater indicators in stream and sediment samples collected in 2019.",
    url: "https://www.usgs.gov/data/pesticides-pharmaceuticals-and-wastewater-indicator-compounds-water-and-bottom-sediment",
  },
  {
    group: "Globe",
    name: "EPA wastewater permits (NPDES)",
    description:
      "Permit and discharge records. Check reported dates and units before comparing different facilities.",
    url: "https://echo.epa.gov/tools/data-downloads",
  },
  {
    group: "Globe",
    name: "EPA ECOTOX",
    description:
      "Research on chemical effects in aquatic and terrestrial organisms. Check the species, dose, endpoint and duration of each experiment.",
    url: "https://www.epa.gov/comptox-tools/ecotoxicology-ecotox-knowledgebase-resource-hub",
  },
  {
    group: "Wind and rivers",
    name: "National Weather Service",
    description:
      "Hourly forecast wind speed and direction for an area. The forecast describes weather conditions and cannot identify pollutants in the air.",
    url: "https://www.weather.gov/documentation/services-web-api",
  },
  {
    group: "Wind and rivers",
    name: "EPA TRI Basic Plus",
    description:
      "Names of receiving waters reported by facilities. ToxinMap uses these names to find nearby streams and rivers.",
    url: "https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-plus-data-files-calendar-years-1987-present",
  },
  {
    group: "Wind and rivers",
    name: "USGS river flowlines",
    description:
      "Connected stream segments used to trace a possible downstream route. Real flow can vary with tides, diversions and weather.",
    url: "https://doi.org/10.5066/P13IRYTB",
  },
  {
    group: "Globe",
    name: "U.S. Census Gazetteer",
    description:
      "Reference points for geographic areas. A place or ZIP code search gives an approximate location.",
    url: "https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html",
  },
  {
    group: "Further reading",
    name: "AirNow hourly file guide",
    description:
      "How to read the station identifiers, time stamps, units and methods that appear in hourly air reports.",
    url: "https://docs.airnowapi.org/docs/HourlyDataFactSheet.pdf",
  },
  {
    group: "Further reading",
    name: "USGS water parameter dictionary",
    description:
      "Look up a parameter code to see what was measured, how the sample was prepared and which units apply.",
    url: "https://api.waterdata.usgs.gov/ogcapi/v1/collections/parameter-codes?f=html",
  },
  {
    group: "Further reading",
    name: "EPA guide to interpreting TRI",
    description:
      "How to interpret a reported release when asking about potential health risks, exposure and toxicity.",
    url: "https://www.epa.gov/toxics-release-inventory-tri-program/tri-and-estimating-potential-risk",
  },
];
const explorer: Record<string, string> = {
  "epa-frs":
    "Registry identifiers and addresses help match the same industrial facility across public records.",
  "epa-echo":
    "Search for inspections, compliance records and enforcement history. Check dates for each action.",
  "epa-sems":
    "Federal Superfund sites and cleanup activity. The status of a cleanup can change.",
  "egrid-eia":
    "Electricity generation and plant characteristics. A plant location cannot establish neighborhood air quality.",
  "atsdr-pfas-sites":
    "Community investigations of PFAS. A missing entry may mean the site has yet to be studied.",
};
const reading: Record<string, string> = {
  "literature-sentinel":
    "Fish monitoring and wildlife research in the Great Lakes. Compare findings for the same species and season.",
  "propublica-toxmap":
    "An independent investigation of modeled air pollution from industrial sites.",
  "cdc-ephtracking":
    "Community health indicators and environmental tracking resources.",
  "world-bank-fertility":
    "Country-level demographic statistics for births per woman.",
  "who-infertility":
    "Population estimates of infertility and an explanation of factors that can affect it.",
  "ewg-pfas-map":
    "An independent compilation of PFAS detections and sites of concern.",
  "plastic-health-map-paper":
    "A systematic review of available evidence about plastic-associated chemicals and human health.",
  hydrosheds: "Global maps of river networks, catchments and drainage basins.",
  "wri-gppd":
    "International power plant locations for comparison beyond the U.S. map.",
};
const directory = official.concat(
  mockSources.flatMap(({ id, name, externalUrl }) => {
    const description = explorer[id] || reading[id];
    if (!description) return [];
    return [
      {
        group: explorer[id] ? "Advanced explorer" : "Further reading",
        name,
        description,
        url: externalUrl,
      },
    ];
  }),
);
const groups = ["All sources", ...new Set(directory.map((item) => item.group))];
export function SourcesRegistry() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(groups[0]);
  const terms = query.trim().toLowerCase().split(/\s+/);
  const sources = directory.filter((item) => {
    const haystack = [item.name, item.description, item.group]
      .join(" ")
      .toLowerCase();
    return (
      (group === groups[0] || item.group === group) &&
      terms.every((term) => haystack.includes(term))
    );
  });
  return (
    <>
      <div className="mb-3 flex flex-wrap gap-3">
        <input
          type="search"
          className="min-w-0 grow rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-white placeholder:text-slate-400"
          aria-label="Search sources"
          placeholder="Search by agency or topic"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="min-h-12 w-full rounded-xl border border-white/20 bg-[#121c28] px-4 text-white sm:w-auto"
          aria-label="Filter by source use"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          {groups.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p className="body-sm" role="status">
          {sources.length} of {directory.length} sources
        </p>
        {(query || group !== groups[0]) && (
          <button
            type="button"
            className="guide-action"
            onClick={() => {
              setQuery("");
              setGroup(groups[0]);
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      {sources.length ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sources.map((item) => (
            <li key={item.url} className="surface-panel p-6">
              <p className="eyebrow mb-3">{item.group}</p>
              <h2 className="text-xl leading-snug text-white">
                <a
                  href={item.url}
                  className="flex min-h-11 items-start justify-between gap-3 hover:text-orange-200 hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {item.name}
                  <ArrowUpRight
                    className="mt-1 shrink-0 text-orange-300"
                    size={19}
                  />
                </a>
              </h2>
              <p className="body-sm mt-3">{item.description}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="body-md min-h-36">
          No sources match. Try a broader term such as EPA, water or wildlife.
        </p>
      )}
    </>
  );
}
