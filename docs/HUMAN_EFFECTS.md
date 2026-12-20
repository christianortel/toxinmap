# Human health notes for the 2024 release map

The notes in `src/data/human-effects.ts` describe possible hazards under particular exposure conditions. A county release total cannot tell us what anyone breathed, swallowed or absorbed. Chemical form, concentration, route, duration, timing and individual susceptibility all matter. The same limitation applies to county markers, rankings and daily averages. [EPA explains the distinction between reported releases and potential risk](https://www.epa.gov/toxics-release-inventory-tri-program/tri-and-estimating-potential-risk).

## Coverage

The lookup contains 473 of 518 reporting categories, including 13 of the 36 PFAS categories. It covers 33,485 of 33,646 county and category combinations and 99.989% of the mass in the 2024 snapshot. Mass coverage measures the reach of the notes. It says nothing about the share of toxicity, exposure or risk represented.

The top 100 categories by mass and the top 100 by number of reporting facilities all have notes. To check the latter, count distinct TRIFD facility IDs in the pinned 2024 national basic file for each original chemical label with a positive on-site release total. This check included 15,942 distinct facilities.

Each lookup key is an exact `id` from `chemical-index.json`. Each value has a short `text`, a `source` label and a public `url`. Some source links open PDFs. The 45 unmatched categories include trade-secret reports, unspecified mixtures and forms without a verified match. Leave those entries absent. A missing note does not establish safety. A few entries, such as phenanthrene, explain a specific evidence gap in a dated review.

## How the sources were used

1. **167 substance-specific entries** take precedence. Sources include the [NIOSH Pocket Guide](https://www.cdc.gov/niosh/npg/npgdcas.html), [international chemical safety cards](https://www.inchem.org/pages/icsc.html), [EPA drinking water health effects](https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations), [ATSDR’s PFAS review](https://www.atsdr.cdc.gov/pfas/about/health-effects.html), [EPA IRIS](https://iris.epa.gov/) and [WHO’s dioxin review](https://www.who.int/news-room/fact-sheets/detail/dioxins-and-their-effects-on-human-health). Workplace hazards, drinking water exposures, animal studies and human associations have different meanings. The notes identify relevant conditions and cite individual sources. Metal groups retain separate keys for elemental, compound-only and combined reports. An example involving a particular form, such as hexavalent chromium, does not establish that this form was released. PFAS findings are limited to the reviewed substances and specified salts.
2. **233 EPA summaries** use the [archived Chemicals by Health Effects spreadsheet](https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html) dated December 7, 2017. Its columns represent [TRI-CHIP](https://www.epa.gov/toxics-release-inventory-tri-program/tri-chemical-hazard-information-profiles-tri-chip) associations and may include animal evidence. They are historical screening flags. The script matches exact CAS numbers or TRI category codes, translates up to three specific body-system flags in a fixed display order, and omits nonspecific systemic flags. The order has no severity meaning. It ignores the historical OSHA cancer field and the exposure-duration columns, which cannot be assigned to individual effects from this table. The duplicate 1-bromopropane row with no body-system flags is skipped.
3. **73 California listings** use the [OEHHA Proposition 65 list](https://oehha.ca.gov/proposition-65/proposition-65-list) dated July 31, 2026. Only active cancer listings with exact numerical CAS matches are used. The script excludes withdrawn rows and retains names with grade restrictions. A regulatory hazard listing does not establish an individual cancer probability.

## Refresh and checks

Use Python 3.10 or newer and openpyxl 3.1. Download the [EPA workbook](https://19january2021snapshot.epa.gov/sites/static/files/2018-01/chemicals_by_health_effects.xlsx) and [California Excel workbook](https://oehha.ca.gov/sites/default/files/media/downloads/proposition-65/p65chemicalslist.xlsx) into a working directory outside the source tree. These workbooks are only needed for regeneration. Run from the project root with the two downloaded paths.

```sh
python scripts/etl/build-human-effects.py /path/to/chemicals_by_health_effects.xlsx /path/to/p65chemicalslist.xlsx --check
```

Omit `--check` to regenerate the screening tables while retaining the reviewed entries above the divider. The script checks both workbook digests, category IDs, duplicate assignments and coverage. The California link may be updated in place. Review any changed edition and its withdrawn entries before changing a digest. Avoid CSV for that workbook because it loses strikethrough formatting.

For new manual entries, verify the specific chemical identity, form, evidence population and exposure route in the cited source. Recheck the final TypeScript lookup against the map IDs and run ESLint on it. The shipped lookup requires no network access unless a reader opens a source link.
