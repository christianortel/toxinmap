export type WildlifeStudy = {
  id: string;
  name: string;
  location: string;
  lng: number;
  lat: number;
  kind: "Field survey" | "Laboratory" | "Lake experiment";
  /** Publication year. Use period for sampling dates or the exposure window. */
  year: number;
  period: string;
  substance: string;
  finding: string;
  limitation: string;
  source: string;
  url: string;
  secondaryLabel?: string;
  secondaryUrl?: string;
};

// Locations anchor study summaries. Lab markers identify the institution and
// regional markers represent the survey area. Exclude these from site rankings.
export const wildlifeStudies: WildlifeStudy[] = [
  {
    id: "boulder-white-suckers",
    name: "White suckers",
    location: "Boulder Creek, CO",
    // Approximate reach near the 75th Street outfall (USGS 400306105104000).
    lng: -105.178,
    lat: 40.052,
    kind: "Field survey",
    year: 2008,
    period: "2003–2004",
    substance: "Estrogens and bisphenol A",
    finding:
      "Downstream of a wastewater outlet, 18–22% of white suckers had both ovarian and testicular tissue. Researchers found no intersex fish at the upstream site.",
    limitation:
      "The wastewater contained several chemicals that affect hormones. The survey could not isolate the effect of any one compound.",
    source: "Environmental Science & Technology, 2008",
    url: "https://pubmed.ncbi.nlm.nih.gov/18522126/",
  },
  {
    id: "connecticut-green-frogs",
    name: "Green frogs",
    location: "16 Connecticut ponds",
    // Statewide locator for the dispersed ponds in supplemental figure S2.
    lng: -72.7,
    lat: 41.6,
    kind: "Field survey",
    year: 2019,
    period: "April–July 2016",
    substance: "Cause unknown",
    finding:
      "Researchers found immature egg cells in the testes of 23 of 246 male green frogs examined. This intersex trait occurred in both forested and suburban ponds.",
    limitation:
      "The study found no clear link to suburban development. The pin represents all 16 ponds and the survey identified no specific pollutant as the cause.",
    source: "PeerJ, 2019",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6369831/",
  },
  {
    id: "berkeley-clawed-frogs",
    name: "African clawed frogs",
    location: "UC Berkeley, CA",
    lng: -122.26,
    lat: 37.87,
    kind: "Laboratory",
    year: 2010,
    period: "Published 2010",
    substance: "Atrazine",
    finding:
      "Of 40 genetically male frogs exposed to the herbicide atrazine, four developed ovaries. Two went on to produce viable eggs.",
    limitation:
      "The pin marks the research institution. The study examined sexual development and fertility. It drew no conclusions about sexual orientation.",
    source: "PNAS, 2010",
    url: "https://pubmed.ncbi.nlm.nih.gov/20194757/",
    secondaryLabel: "A separate larval study found no sex ratio effect",
    secondaryUrl: "https://pubmed.ncbi.nlm.nih.gov/19008211/",
  },
  {
    id: "portsmouth-amphipods",
    name: "Marine amphipods",
    location: "University of Portsmouth, UK",
    lng: -1.04,
    lat: 50.79,
    kind: "Laboratory",
    year: 2010,
    period: "Published 2010",
    substance: "Fluoxetine",
    finding:
      "These shrimp-like crustaceans swam higher in the water and spent more time in the light after exposure to the antidepressant fluoxetine.",
    limitation:
      "The experiment measured swimming behavior in a lab. Whether predators caught more of the animals in the wild remains an open question.",
    source: "Aquatic Toxicology, 2010",
    url: "https://pubmed.ncbi.nlm.nih.gov/20591511/",
  },
  {
    id: "lake-260-minnows",
    name: "Fathead minnows",
    location: "Lake 260, Ontario",
    // Lake coordinates from https://pmc.ncbi.nlm.nih.gov/articles/PMC11068069/
    lng: -93.76738,
    lat: 49.69887,
    kind: "Lake experiment",
    year: 2007,
    period: "2001–2003 exposure",
    substance: "Synthetic estrogen (EE2)",
    finding:
      "Scientists added a synthetic estrogen used in birth control pills to a research lake for three summers. By the second fall, they found almost no young minnows and the population had collapsed.",
    limitation:
      "Scientists controlled the exposure. By the fourth spring after dosing ended, adult numbers had returned to their earlier levels.",
    source: "PNAS, 2007",
    url: "https://doi.org/10.1073/pnas.0609568104",
    secondaryLabel: "Follow-up on the population’s recovery",
    secondaryUrl: "https://pubmed.ncbi.nlm.nih.gov/25658019/",
  },
  {
    id: "shenandoah-smallmouth-bass",
    name: "Smallmouth bass",
    location: "North Fork Shenandoah, VA",
    // Approximate reach near Strasburg (USGS 01634000). Figure 3a, March 2006.
    lng: -78.336,
    lat: 38.977,
    kind: "Field survey",
    year: 2012,
    period: "2006–2007",
    substance: "Mixed or unknown",
    finding:
      "In March 2006, researchers found immature egg cells in the testes of 80% of male smallmouth bass sampled near Strasburg. The share fell in July and rose again in October.",
    limitation:
      "The percentage describes one sample from this stretch of river. Multiple sources of hormone-disrupting compounds may have contributed.",
    source: "Environmental Monitoring and Assessment, 2012",
    url: "https://link.springer.com/article/10.1007/s10661-011-2266-5",
  },
  {
    id: "puyallup-chinook-salmon",
    name: "Chinook salmon",
    location: "Puyallup estuary, WA",
    // Table 1, Puyallup collection site. Section 3.3 reports pooled tissue data.
    lng: -122.41611,
    lat: 47.2765,
    kind: "Field survey",
    year: 2016,
    period: "June 2014",
    substance: "Fluoxetine and sertraline",
    finding:
      "Researchers detected 25 compounds in pooled samples of young Chinook salmon from this estuary, including the antidepressants fluoxetine and sertraline.",
    limitation:
      "These measurements show exposure. They cannot tell us whether the drugs changed how the salmon behaved or how many survived.",
    source: "Environmental Pollution, 2016",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5509463/",
    secondaryLabel: "NOAA’s Puget Sound overview",
    secondaryUrl:
      "https://www.fisheries.noaa.gov/feature-story/puget-sound-wastewater-carries-emerging-contaminants",
  },
  {
    id: "cape-fear-alligators",
    name: "American alligators",
    location: "Lower Cape Fear River, NC",
    // Greenfield Lake is one of the four sites in the Cape Fear sample.
    lng: -77.93676,
    lat: 34.21036,
    kind: "Field survey",
    year: 2022,
    period: "2018–2019",
    substance: "PFAS",
    finding:
      "Cape Fear alligators had higher blood levels of PFAS than those at Lake Waccamaw. Researchers saw infected, unhealed wounds in 7 of 49 Cape Fear animals.",
    limitation:
      "The pin marks Greenfield Lake, one of four Cape Fear sites. The comparison cannot establish whether PFAS caused the wounds.",
    source: "Frontiers in Toxicology, 2022",
    url: "https://www.frontiersin.org/journals/toxicology/articles/10.3389/ftox.2022.1010185/full",
  },
  {
    id: "barataria-bay-dolphins",
    name: "Bottlenose dolphins",
    location: "Barataria Bay, LA",
    lng: -89.95,
    lat: 29.35,
    kind: "Field survey",
    year: 2015,
    period: "2011–2015",
    substance: "Crude oil",
    finding:
      "After the Deepwater Horizon spill, only 2 of 10 pregnant dolphins tracked in Barataria Bay produced viable calves. An earlier survey in Sarasota Bay recorded an 83% success rate.",
    limitation:
      "The sample was small. The pin represents the bay where researchers followed these animals. Other populations may have fared differently.",
    source: "Proceedings of the Royal Society B, 2015",
    url: "https://pubmed.ncbi.nlm.nih.gov/26538595/",
    secondaryLabel: "NOAA’s dolphin monitoring results",
    secondaryUrl:
      "https://darrp.noaa.gov/oil-spills/barataria-bay-la-dolphin-reproduction-and-survival-decreased-due-deepwater-horizon-oil",
  },
  {
    id: "louisiana-shelf-shrimp",
    name: "Brown and white shrimp",
    location: "Louisiana continental shelf",
    lng: -92.4,
    lat: 29.15,
    kind: "Field survey",
    year: 2025,
    period: "1987–2017",
    substance: "Low dissolved oxygen",
    finding:
      "In years with severe oxygen depletion, shrimp clustered near shore and farther out in deep water. Excess nutrients from the Mississippi can fuel algae that use up oxygen as they decay.",
    limitation:
      "Researchers modeled the region from three decades of trawl surveys. The marker represents the shelf. The low-oxygen zone shifts each summer.",
    source: "Marine and Coastal Fisheries, 2025",
    url: "https://doi.org/10.1093/mcfafs/vtaf038",
    secondaryLabel: "NOAA maps of shrimp distribution",
    secondaryUrl:
      "https://coastalscience.noaa.gov/news/study-uncovers-multidecadal-drivers-of-louisianas-shrimp-distributions/",
  },
  {
    id: "saginaw-tree-swallows",
    name: "Tree swallows",
    location: "Saginaw River and Bay, MI",
    // Regional locator at Bay City (USGS 04157059).
    lng: -83.894,
    lat: 43.596,
    kind: "Field survey",
    year: 2016,
    period: "2010–2015",
    substance: "Dioxins and furans",
    finding:
      "At one site in the Saginaw River and Bay area, the average level of dioxins and furans in eggs exceeded a benchmark linked to hatching problems. Only one other site out of 69 exceeded it.",
    limitation:
      "The marker represents the study area. Egg chemistry alone cannot tell us how many chicks hatched.",
    source: "USGS, 2016",
    url: "https://www.usgs.gov/publications/concentrations-and-spatial-patterns-organic-contaminants-tree-swallow-tachycineta",
    secondaryLabel: "Great Lakes egg sampling results",
    secondaryUrl:
      "https://www.usgs.gov/news/state-news-release/low-levels-contaminants-found-great-lakes-tree-swallow-eggs",
  },
  {
    id: "kesterson-waterbirds",
    name: "Waterbirds",
    location: "Kesterson Reservoir, CA",
    // Former reservoir ponds (USGS 371444120534101).
    lng: -120.896,
    lat: 37.245,
    kind: "Field survey",
    year: 1988,
    period: "1984",
    substance: "Selenium",
    finding:
      "Selenium from farm drainage built up in the food chain. Researchers documented liver damage in adult waterbirds and developmental abnormalities in embryos.",
    limitation:
      "The survey describes the former drainage ponds. Crews blocked the drains feeding the reservoir in 1986 and filled low areas in 1988.",
    source: "Journal of Toxicology and Environmental Health, 1988",
    url: "https://www.usgs.gov/publications/selenium-toxicosis-wild-aquatic-birds",
    secondaryLabel: "Bureau of Reclamation site history (PDF)",
    secondaryUrl:
      "https://www.usbr.gov/mp/cvpia/3408h/docs/mgmt-plan-ag-sub-drain-09-1990.pdf#page=29",
  },
];
