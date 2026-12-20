import type { CaseStudyRecord } from "@/types/data";
type Study = CaseStudyRecord & {
  action: string;
  href: string;
  references: [string, string][];
};
export const fieldStudies: Study[] = [
  {
    id: "case-cape-fear",
    slug: "cape-fear-pfas-plume",
    title: "Cape Fear PFAS plume",
    location: "Cape Fear River Basin",
    region: "North Carolina",
    coordinates: [-78.8, 34.2],
    dateRangeLabel: "2017–2019",
    category: "PFAS",
    subtitle:
      "How did GenX in a river lead investigators to an industrial site?",
    summary:
      "In June 2017, North Carolina opened an investigation into GenX in the Cape Fear River. Investigators identified the Chemours Fayetteville Works facility as a source.",
    whyItMatters:
      "A river sample answers a question about one place and time. To understand conditions at a tap, look for results from the water system that serves it.",
    methodologyNote:
      "The map opens a separate Cape Fear alligator study. It cannot establish the exposure of any household.",
    evidenceMix: ["Editorial Case Study"],
    confidenceLevel: "Moderate",
    keySignals: ["PFAS", "GenX"],
    keyFindings: [
      "The investigation extended beyond the river. In February 2019, the state, Cape Fear River Watch and Chemours entered into a consent order that addressed air emissions, process wastewater and groundwater contamination.",
    ],
    narrative: [
      "In June 2017, North Carolina opened an investigation into GenX in the Cape Fear River. Investigators identified the Chemours Fayetteville Works facility as a source.",
      "The investigation extended beyond the river. In February 2019, the state, Cape Fear River Watch and Chemours entered into a consent order that addressed air emissions, process wastewater and groundwater contamination.",
    ],
    tags: ["PFAS", "GenX", "Chemours", "drinking water"],
    sourceIds: [],
    relatedEntityIds: [],
    hero: {
      eyebrow: "PFAS",
      imageHint: "Dark river basin at dusk with industrial glow on the horizon",
      imageUrl: "/editorial/cape-fear-basin.webp",
      imageAlt:
        "Aerial view of a winding coastal river basin with a distant industrial complex at dusk.",
    },
    action: "Cape Fear wildlife study",
    href: "/?record=cape-fear-alligators",
    references: [
      [
        "North Carolina DEQ · GenX investigation",
        "https://www.deq.nc.gov/news/key-issues/genx-investigation",
      ],
      [
        "North Carolina DEQ · Chemours consent order",
        "https://www.deq.nc.gov/news/key-issues/genx-investigation/chemours-consent-order",
      ],
    ],
  },
  {
    id: "case-great-lakes",
    slug: "great-lakes-sentinel-fish",
    title: "Intersex bass in the Great Lakes",
    location: "Detroit River",
    region: "Great Lakes Basin",
    coordinates: [-83.09, 42.29],
    dateRangeLabel: "2010–2011",
    category: "Wildlife",
    subtitle: "What did researchers see under the microscope?",
    summary:
      "A Great Lakes survey found egg cells in testicular tissue of some male smallmouth and largemouth bass. The team did not observe this finding in the white suckers or brown bullheads they examined.",
    whyItMatters:
      "Species, sampling season and study size matter. This observation describes reproductive tissue. It does not measure sexual orientation or establish a single chemical cause.",
    methodologyNote:
      "The map opens a separate study of tree swallows in the Great Lakes region. Results for one species cannot establish effects in another.",
    evidenceMix: ["Editorial Case Study", "Literature Evidence"],
    confidenceLevel: "Moderate",
    keySignals: ["fish", "bass"],
    keyFindings: [
      "In the Detroit River spring sample, researchers found this tissue in two of eight male largemouth bass. The small sample tells us about the fish examined at that site. It cannot give a basin-wide rate.",
    ],
    narrative: [
      "A Great Lakes survey found egg cells in testicular tissue of some male smallmouth and largemouth bass. The team did not observe this finding in the white suckers or brown bullheads they examined.",
      "In the Detroit River spring sample, researchers found this tissue in two of eight male largemouth bass. The small sample tells us about the fish examined at that site. It cannot give a basin-wide rate.",
    ],
    tags: ["fish", "bass", "wildlife", "intersex", "Great Lakes"],
    sourceIds: ["literature-sentinel"],
    relatedEntityIds: [],
    hero: {
      eyebrow: "Wildlife",
      imageHint: "Cold freshwater shoreline and research sampling scene",
      imageUrl: "/editorial/great-lakes-field-research.webp",
      imageAlt:
        "Environmental field researchers collecting water samples from a cold freshwater shoreline.",
    },
    action: "Saginaw tree swallow study",
    href: "/?record=saginaw-tree-swallows",
    references: [
      [
        "USGS · Great Lakes fish survey (PDF)",
        "https://pubs.usgs.gov/of/2014/1027/pdf/of2014-1027.pdf#page=28",
      ],
    ],
  },
  {
    id: "case-gulf-corridor",
    slug: "gulf-coast-petrochemical-corridor",
    title: "Benzene in Baton Rouge",
    location: "Baton Rouge",
    region: "Louisiana",
    coordinates: [-91.18, 30.49],
    dateRangeLabel: "2024",
    category: "Industrial air releases",
    subtitle:
      "How much benzene did one refinery report releasing into the air?",
    summary:
      "The ExxonMobil Baton Rouge Refinery (Part) reported 15,300 pounds of benzene released to air in 2024. Its EPA Toxics Release Inventory facility ID is 70805XXNBT4050S.",
    whyItMatters:
      "Fenceline monitors measure concentrations at a boundary. An annual mass in pounds cannot tell you the concentration at a particular home or the amount a person inhaled.",
    methodologyNote:
      "Use the wind view to test a direction. Today’s forecast cannot reconstruct where emissions went in 2024.",
    evidenceMix: ["Editorial Case Study"],
    confidenceLevel: "Moderate",
    keySignals: ["benzene", "refinery"],
    keyFindings: [
      "That total includes 4,300 pounds from stacks or vents and 11,000 pounds of fugitive emissions. Looking at both categories gives a fuller picture of the annual release.",
    ],
    narrative: [
      "The ExxonMobil Baton Rouge Refinery (Part) reported 15,300 pounds of benzene released to air in 2024. Its EPA Toxics Release Inventory facility ID is 70805XXNBT4050S.",
      "That total includes 4,300 pounds from stacks or vents and 11,000 pounds of fugitive emissions. Looking at both categories gives a fuller picture of the annual release.",
    ],
    tags: ["benzene", "refinery", "Louisiana", "Gulf Coast"],
    sourceIds: ["epa-tri"],
    relatedEntityIds: [],
    hero: {
      eyebrow: "Industrial air releases",
      imageHint:
        "Night industrial corridor with river and stacks under low cloud",
      imageUrl: "/editorial/gulf-industrial-corridor.webp",
      imageAlt:
        "Wide nighttime view of a river running through a dense industrial corridor.",
    },
    action: "Refinery benzene report",
    href: "/?facility=70805XXNBT4050S&substance=benzene",
    references: [
      [
        "EPA · TRI annual files",
        "https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-data-files-calendar-years-1987-present",
      ],
      [
        "EPA · How refinery fenceline monitoring works",
        "https://www.epa.gov/enforcement/enforcement-alert-benzene-fenceline-monitoring-petroleum-refineries",
      ],
    ],
  },
  {
    id: "case-midwest-biosolids",
    slug: "midwest-biosolids-and-farms",
    title: "PFAS in Michigan biosolids",
    location: "Michigan",
    region: "United States",
    coordinates: [-84.55, 42.73],
    dateRangeLabel: "2021–2024",
    category: "Biosolids",
    subtitle: "What does Michigan test before treated solids go to farmland?",
    summary:
      "Michigan launched a PFAS strategy for land application of biosolids in 2021. The state reviewed its approach in 2022 and again in 2024.",
    whyItMatters:
      "A test of treated solids and a test of drinking water answer different questions. To investigate a particular farm, look for application records and samples from that location.",
    methodologyNote:
      "The map opens a Michigan wastewater permit as an example. A permit alone cannot confirm a PFAS detection or identify where a facility’s solids went.",
    evidenceMix: ["Editorial Case Study"],
    confidenceLevel: "Moderate",
    keySignals: ["biosolids", "agriculture"],
    keyFindings: [
      "In 2024, 173 facilities reported biosolids sampling results. The state summarizes findings for PFOS and PFOA, two compounds within the larger PFAS family.",
    ],
    narrative: [
      "Michigan launched a PFAS strategy for land application of biosolids in 2021. The state reviewed its approach in 2022 and again in 2024.",
      "In 2024, 173 facilities reported biosolids sampling results. The state summarizes findings for PFOS and PFOA, two compounds within the larger PFAS family.",
    ],
    tags: ["biosolids", "agriculture", "Michigan", "PFAS", "farms"],
    sourceIds: [],
    relatedEntityIds: [],
    hero: {
      eyebrow: "Biosolids",
      imageHint:
        "Agricultural fields, drainage ditches, and overcast rural horizon",
      imageUrl: "/editorial/midwest-biosolids-farmland.webp",
      imageAlt:
        "Aerial view of Upper Midwest farmland and a drainage channel beneath an overcast sky.",
    },
    action: "Michigan permit example",
    href: "/?record=wastewater-MI0022322",
    references: [
      [
        "Michigan EGLE · PFAS in biosolids",
        "https://www.michigan.gov/egle/about/Organization/Water-Resources/biosolids/pfas-related",
      ],
    ],
  },
  {
    id: "case-delaware-pharma",
    slug: "delaware-pharmaceutical-estuary",
    title: "Pharmaceuticals in the Delaware Estuary",
    location: "Delaware Estuary",
    region: "Mid-Atlantic",
    coordinates: [-75.2, 39.4],
    dateRangeLabel: "2013 report",
    category: "Water sampling",
    subtitle: "How do researchers decide which compounds to track?",
    summary:
      "The Delaware River Basin Commission reviewed pharmaceutical and personal care products in the estuary. Its report describes concentrations in nanograms per liter.",
    whyItMatters:
      "A sampling priority gives investigators a starting point. It cannot identify which facility contributed a compound to a particular sample.",
    methodologyNote:
      "The map shows a separate Camden wastewater permit. Its location alone cannot connect it to the study findings. A downstream line also misses tidal reversals in the estuary.",
    evidenceMix: ["Editorial Case Study", "Literature Evidence"],
    confidenceLevel: "Moderate",
    keySignals: ["pharmaceuticals", "wastewater"],
    keyFindings: [
      "The commission prioritized 15 compounds for further work. It considered their occurrence, possible effects on people and aquatic life, and whether available analytical methods could measure them.",
    ],
    narrative: [
      "The Delaware River Basin Commission reviewed pharmaceutical and personal care products in the estuary. Its report describes concentrations in nanograms per liter.",
      "The commission prioritized 15 compounds for further work. It considered their occurrence, possible effects on people and aquatic life, and whether available analytical methods could measure them.",
    ],
    tags: ["pharmaceuticals", "wastewater", "Delaware", "estuary"],
    sourceIds: [],
    relatedEntityIds: [],
    hero: {
      eyebrow: "Water sampling",
      imageHint: "Tidal industrial estuary with muted city glow and dark water",
      imageUrl: "/editorial/delaware-estuary-research.webp",
      imageAlt:
        "Tidal estuary at blue hour with marsh, a monitoring buoy, a research skiff, and distant infrastructure.",
    },
    action: "Camden permit example",
    href: "/?record=wastewater-NJ0026182",
    references: [
      [
        "Delaware River Basin Commission · Emerging contaminants (PDF)",
        "https://www.nj.gov/drbc/library/documents/contaminants-of-emerging-concernAug2013rev.pdf#page=44",
      ],
    ],
  },
  {
    id: "case-ohio-legal",
    slug: "ohio-river-consent-decree",
    title: "Pittsburgh’s three rivers and its sewers",
    location: "Pittsburgh",
    region: "Pennsylvania",
    coordinates: [-79.997, 40.44],
    dateRangeLabel: "2008–2019",
    category: "Sewer overflows",
    subtitle: "What can a consent decree tell us about a river?",
    summary:
      "A 2008 consent decree addressed sewage overflows in the Allegheny County Sanitary Authority system. The waterways involved include the Allegheny, Monongahela and Ohio rivers.",
    whyItMatters:
      "A legal document can describe the obligations of a particular operator. For water quality on a given day, look for sampling dates, locations and results.",
    methodologyNote:
      "The water view traces routes for reported industrial releases. It does not reconstruct historical sewer overflows or show whether those events are happening today.",
    evidenceMix: ["Editorial Case Study"],
    confidenceLevel: "Moderate",
    keySignals: ["Ohio River", "Pittsburgh"],
    keyFindings: [
      "In 2019 the EPA announced a proposed modification that included a role for green infrastructure in reducing the amount of stormwater entering the system.",
    ],
    narrative: [
      "A 2008 consent decree addressed sewage overflows in the Allegheny County Sanitary Authority system. The waterways involved include the Allegheny, Monongahela and Ohio rivers.",
      "In 2019 the EPA announced a proposed modification that included a role for green infrastructure in reducing the amount of stormwater entering the system.",
    ],
    tags: ["Ohio River", "Pittsburgh", "consent decree", "ALCOSAN", "sewage"],
    sourceIds: [],
    relatedEntityIds: [],
    hero: {
      eyebrow: "Sewer overflows",
      imageHint: "Industrial river valley with archive-paper editorial mood",
      imageUrl: "/editorial/ohio-river-watershed.webp",
      imageAlt:
        "Elevated dusk view of a wooded Ohio River valley with bridges and industrial infrastructure.",
    },
    action: "Pittsburgh river routes",
    href: "/?example=pittsburgh&flow=water",
    references: [
      [
        "EPA · 2019 ALCOSAN settlement announcement",
        "https://www.epa.gov/newsreleases/alcosan-settlement-modified-green-infrastructure-it-improves-water-quality-allegheny",
      ],
    ],
  },
];
export const mockCaseStudies: CaseStudyRecord[] = fieldStudies;
