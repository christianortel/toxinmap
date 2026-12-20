// The year identifies the legal milestone described here. Coordinates are
// representative map anchors, never boundaries of contamination or exposure.
export const landmarkCases: Array<{
  id: string;
  name: string;
  location: string;
  lat: number;
  lng: number;
  year: number;
  substance: string;
  outcome: string;
  summary: string;
  limit: string;
  source: string;
  url: string;
}> = [
  {
    id: "anniston-pcbs",
    name: "Monsanto and Solutia in Anniston",
    location: "Anniston, AL",
    lat: 33.656066,
    lng: -85.852441,
    year: 2003,
    substance: "Polychlorinated biphenyls (PCBs)",
    outcome: "Settlements approved",
    summary:
      "In September 2003, state and federal judges approved settlements in the Abernathy and Tolbert PCB cases. Solutia reported $600 million in cash, including about $390 million from Monsanto, plus community health programs.",
    limit:
      "The pin marks the former PCB plant. The settlement cannot establish any one resident’s exposure.",
    source: "Solutia filing with the SEC",
    url: "https://www.sec.gov/Archives/edgar/data/1043382/000106880003000555/exh99.txt",
  },
  {
    id: "oregon-monsanto",
    name: "Oregon v. Monsanto",
    location: "Multnomah County court, Portland, OR",
    lat: 45.513,
    lng: -122.673,
    year: 2022,
    substance: "Polychlorinated biphenyls (PCBs)",
    outcome: "Consent judgment",
    summary:
      "In December 2022, Oregon resolved statewide PCB claims against Monsanto, Solutia and Pharmacia for $698 million. The companies made no admission of liability.",
    limit:
      "The pin marks the court venue in Portland. This statewide judgment cannot identify a local discharge.",
    source: "Oregon court judgment (PDF)",
    url: "https://www.doj.state.or.us/wp-content/uploads/2022/12/2022-12-15-Consent-General-Judgment.pdf#page=5",
  },
  {
    id: "flint-water",
    name: "Flint water crisis",
    location: "Flint, MI",
    lat: 43.0125,
    lng: -83.6875,
    year: 2021,
    substance: "Lead and other drinking water contaminants",
    outcome: "Partial settlement approved",
    summary:
      "On November 10, 2021, a federal judge approved a $626.25 million partial settlement of claims over exposure to Flint’s municipal water, including claims involving lead and Legionella.",
    limit:
      "The amount covers several defendants and many claims. The city marker cannot tell you the lead level at an individual tap.",
    source: "Federal approval order (PDF)",
    url: "https://www.michigan.gov/-/media/Project/Websites/AG/releases/2011/November/FWC_Final_Approval_Order_741122_7.pdf#page=1",
  },
  {
    id: "minnesota-3m",
    name: "Minnesota v. 3M",
    location: "Cottage Grove, MN",
    lat: 44.791245,
    lng: -92.914041,
    year: 2018,
    substance: "PFAS",
    outcome: "State settlement",
    summary:
      "Minnesota alleged that 3M’s production of PFAS damaged water and other natural resources. On February 20, 2018, 3M agreed to an $850 million grant. About $720 million remained for drinking water and natural resource projects after expenses.",
    limit:
      "Cottage Grove is one site in the Twin Cities’ east metro region. Water quality at a specific well requires local testing.",
    source: "State of Minnesota",
    url: "https://3msettlement.state.mn.us/",
  },
  {
    id: "love-canal",
    name: "Love Canal cleanup",
    location: "Niagara Falls, NY",
    lat: 43.07971,
    lng: -78.94945,
    year: 1996,
    substance: "Buried chemical waste",
    outcome: "Cleanup costs settled",
    summary:
      "In March 1996, EPA secured an agreement with Occidental Chemical to recover $129 million plus interest in government response costs at the former Love Canal disposal site.",
    limit:
      "The amount covers government cleanup costs. It cannot tell you about current soil or groundwater conditions.",
    source: "EPA site review (PDF)",
    url: "https://semspub.epa.gov/work/02/704674.pdf#page=28",
  },
  {
    id: "montrose-ddt",
    name: "Montrose offshore contamination",
    location: "Palos Verdes Shelf, CA",
    lat: 33.7,
    lng: -118.36,
    year: 2001,
    substance: "DDT pesticide",
    outcome: "Consent decree entered",
    summary:
      "In 2001, a federal court approved a $73 million settlement with four companies, including Montrose Chemical, for cleanup and restoration after DDT contaminated marine sediments off Southern California.",
    limit:
      "The marker represents part of the offshore shelf. The payment covers one settlement in a larger cleanup.",
    source: "EPA enforcement history",
    url: "https://www.epa.gov/archive/epapages/newsroom_archive/newsreleases/f77ac1e9424b6c75852570d8005e14a4.html",
  },
  {
    id: "chemours-genx",
    name: "Chemours Fayetteville Works",
    location: "Bladen County, NC",
    lat: 34.835139,
    lng: -78.856375,
    year: 2019,
    substance: "PFAS, including GenX",
    outcome: "Consent order entered",
    summary:
      "In February 2019, a state court entered an order requiring Chemours to test private wells, provide replacement drinking water to qualifying households and reduce GenX air emissions at Fayetteville Works.",
    limit:
      "The pin marks the plant. Individual well results and the order’s eligibility rules determine which households qualify.",
    source: "North Carolina DEQ",
    url: "https://www.deq.nc.gov/news/key-issues/genx-investigation/chemours-consent-order",
  },
  {
    id: "exxon-valdez",
    name: "Exxon Valdez oil spill",
    location: "Bligh Reef, Prince William Sound, AK",
    lat: 60.83883,
    lng: -146.883,
    year: 1991,
    substance: "Crude oil",
    outcome: "Civil settlement approved",
    summary:
      "After the tanker ran aground in March 1989, Exxon agreed to pay $900 million over ten years for damage to natural resources. A court approved the settlement with Alaska and the United States in October 1991.",
    limit:
      "The amount covers government civil claims. Criminal penalties and private claims were separate.",
    source: "Exxon Valdez Trustee Council",
    url: "https://evostc.state.ak.us/oil-spill-facts/settlement/",
  },
  {
    id: "deepwater-horizon",
    name: "BP Deepwater Horizon spill",
    location: "Offshore Louisiana",
    lat: 28.73667,
    lng: -88.38717,
    year: 2016,
    substance: "Crude oil",
    outcome: "Settlement approved",
    summary:
      "On April 4, 2016, a federal court approved a settlement with BP that provided up to $8.8 billion to restore natural resources injured by the 2010 oil spill.",
    limit:
      "The figure covers restoration alone. The pin marks the well area, while oil affected a much wider region.",
    source: "NOAA spill restoration",
    url: "https://darrp.noaa.gov/oil-spills/deepwater-horizon",
  },
  {
    id: "tonawanda-coke",
    name: "Tonawanda Coke air pollution",
    location: "Tonawanda, NY",
    lat: 42.984,
    lng: -78.878,
    year: 2016,
    substance: "Benzene and particulates",
    outcome: "Convictions upheld",
    summary:
      "In January 2016, federal prosecutors announced that an appeals court had upheld Tonawanda Coke’s air and hazardous waste convictions. The case involved benzene in coke oven gas vented through an unreported valve. The sentence included a $12.5 million fine.",
    limit:
      "The marker represents the town. The convictions cannot establish how much benzene a particular resident inhaled.",
    source: "U.S. Attorney, Western New York",
    url: "https://www.justice.gov/usao-wdny/pr/court-appeals-affirms-tonawanda-coke-convictions",
  },
];
