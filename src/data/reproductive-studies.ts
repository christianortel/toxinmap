// Pins mark study areas or recruitment centers. Year is the publication year.
// Each finding retains its own endpoint and units. These are not a pooled series.
export const reproductiveStudies: Array<{
  id: string;
  name: string;
  location: string;
  lat: number;
  lng: number;
  year: number;
  topic: "Semen quality" | "Ovarian reserve";
  period: string;
  finding: string;
  summary: string;
  limit: string;
  source: string;
  url: string;
}> = [
  {
    id: "columbia-semen",
    name: "Sperm concentration across four US cities",
    location: "Columbia, Missouri, USA",
    lat: 38.95,
    lng: -92.33,
    year: 2003,
    topic: "Semen quality",
    period: "1999–2001",
    finding: "58.7 million sperm/mL in Columbia",
    summary:
      "Four centers used the same methods to study partners of 512 pregnant women. Mean concentrations in the other cities were 80.8 million/mL in Los Angeles, 98.6 in Minneapolis and 102.9 in New York City.",
    limit:
      "This comparison covers one period. It cannot show a change over time or explain why the cities differed.",
    source: "Swan et al. · Environmental Health Perspectives",
    url: "https://pubmed.ncbi.nlm.nih.gov/12676592/",
  },
  {
    id: "paris-semen",
    name: "Two decades at a Paris sperm bank",
    location: "Paris, France",
    lat: 48.86,
    lng: 2.35,
    year: 1995,
    topic: "Semen quality",
    period: "1973–1992",
    finding: "89 to 60 million sperm/mL",
    summary:
      "Researchers studied 1,351 healthy men with proven fertility at one sperm bank. Mean sperm concentration fell from 89 million/mL in 1973 to 60 million/mL in 1992.",
    limit:
      "Different men contributed samples over time. The results cannot establish a cause or describe all men in France.",
    source: "Auger et al. · New England Journal of Medicine",
    url: "https://pubmed.ncbi.nlm.nih.gov/7816062/",
  },
  {
    id: "turku-semen",
    name: "Total sperm count by birth year",
    location: "Turku area, Finland",
    lat: 60.45,
    lng: 22.27,
    year: 2011,
    topic: "Semen quality",
    period: "1998–2006",
    finding: "227 to 165 million sperm per sample",
    summary:
      "Among 858 young men, adjusted median total counts were 227 million for those born in 1979–81, 202 million for 1982–83 and 165 million for 1987.",
    limit:
      "Only 13.4% of invited men took part. These groups differ by birth year, so the results cannot show how an individual’s count changed with age.",
    source: "Jørgensen et al. · International Journal of Andrology",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3170483/",
  },
  {
    id: "hunan-semen",
    name: "Sperm bank applicants in Hunan",
    location: "Changsha, Hunan, China",
    lat: 28.23,
    lng: 112.94,
    year: 2017,
    topic: "Semen quality",
    period: "2001–2015",
    finding: "68 to 47 million sperm/mL",
    summary:
      "The Hunan Province Human Sperm Bank studied 30,636 young men who applied to donate. Sperm concentration fell from 68 million/mL in 2001 to 47 million/mL in 2015.",
    limit:
      "Applicants at one sperm bank may differ from the wider population. The study did not identify an environmental cause.",
    source: "Huang et al. · Fertility and Sterility",
    url: "https://pubmed.ncbi.nlm.nih.gov/27793371/",
  },
  {
    id: "copenhagen-semen",
    name: "Annual surveys of young Danish men",
    location: "Copenhagen, Denmark",
    lat: 55.68,
    lng: 12.57,
    year: 2026,
    topic: "Semen quality",
    period: "1996–2022",
    finding: "44 to 49 million sperm/mL",
    summary:
      "Among 8,320 young men recruited during military service assessments, semen quality stayed broadly stable. Median sperm concentration rose modestly from 44 million/mL in 1996–2000 to 49 million/mL in 2017–22.",
    limit:
      "Each survey sampled different young men. These results describe Copenhagen participants and may differ elsewhere.",
    source: "Priskorn, Baslund-Storch et al. · Andrology",
    url: "https://pubmed.ncbi.nlm.nih.gov/42730477/",
  },
  {
    id: "boston-follicles",
    name: "Fine particles and ovarian follicles",
    location: "Boston, Massachusetts, USA",
    lat: 42.36,
    lng: -71.06,
    year: 2019,
    topic: "Ovarian reserve",
    period: "2004–2015",
    finding: "7.2% lower follicle count per 2 µg/m³ of PM2.5",
    summary:
      "Ultrasound scans of 632 fertility clinic patients showed a median of 12 small ovarian follicles. Each 2 µg/m³ increase in estimated residential PM2.5 over the prior three months was associated with 7.2% fewer follicles (95% confidence interval, 3.8–10.4% fewer).",
    limit:
      "The association cannot establish cause. An ultrasound counts visible follicles and does not measure egg production.",
    source: "Gaskins et al. · Epidemiology",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6550330/",
  },
  {
    id: "doetinchem-amh",
    name: "Ovarian reserve over 20 years",
    location: "Doetinchem, Netherlands",
    lat: 51.96,
    lng: 6.29,
    year: 2016,
    topic: "Ovarian reserve",
    period: "1987–2012",
    finding: "Median AMH at 30 and 40 was 2.84 and 0.93 ng/mL",
    summary:
      "Researchers measured anti-Müllerian hormone (AMH) in 12,929 samples from 3,326 women. AMH declined with age but stayed relatively stable over calendar time when comparing women of similar ages.",
    limit:
      "Individual patterns varied. AMH is a marker of ovarian reserve and cannot measure egg quality or production.",
    source: "de Kat et al. · BMC Medicine",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5046975/",
  },
  {
    id: "avon-pfas",
    name: "Prenatal PFAS and adolescent hormones",
    location: "Avon, England, UK",
    lat: 51.45,
    lng: -2.59,
    year: 2019,
    topic: "Ovarian reserve",
    period: "1991–1992 enrollment, follow-up at age 15",
    finding: "Geometric mean AMH of 3.9 ng/mL",
    summary:
      "In 446 mother–daughter pairs, researchers found no clear association between four PFAS measured during pregnancy and daughters’ anti-Müllerian hormone (AMH) levels around age 15.",
    limit:
      "Researchers estimated missing AMH values for 61.2% of the sample. Uncertainty remains about effects at other ages and exposure levels.",
    source: "Donley et al. · Environmental Research",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8919509/",
  },
  {
    id: "raleigh-amh",
    name: "Ovarian reserve and time to pregnancy",
    location: "Raleigh–Durham, North Carolina, USA",
    lat: 35.88,
    lng: -78.79,
    year: 2017,
    topic: "Ovarian reserve",
    period: "2008–2016",
    finding: "65% vs. 62% chance of conception by six cycles",
    summary:
      "Researchers analyzed 750 women aged 30–44 with no history of infertility. The estimated probability of conception was similar for those with low anti-Müllerian hormone (AMH) below 0.7 ng/mL and those with levels in the normal range.",
    limit:
      "The difference was statistically inconclusive. A single reserve marker cannot predict an individual’s chance of pregnancy.",
    source: "Steiner et al. · JAMA",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5744252/",
  },
];
