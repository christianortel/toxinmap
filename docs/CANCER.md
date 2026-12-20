# Cancer incidence history

## Source and scope

U.S. Cancer Statistics Working Group. [U.S. Cancer Statistics Data Visualizations](https://www.cdc.gov/united-states-cancer-statistics/dataviz/index.html). U.S. Department of Health and Human Services, Centers for Disease Control and Prevention and National Cancer Institute. June 2026 release, diagnosis years 1999–2023.

These are public [statistical tables](https://www.cdc.gov/united-states-cancer-statistics/dataviz/data-tables.html) from CDC's National Program of Cancer Registries and NCI's Surveillance, Epidemiology, and End Results Program. Use them for statistical reporting and analysis. Never attempt to identify individuals, including by linking these figures to other information.

Incidence measures new diagnoses. The values use the [2000 U.S. standard population](https://www.cdc.gov/united-states-cancer-statistics/technical-notes/incidence-death-rates.html) and describe annual rates per 100,000 people. The published 95% confidence intervals indicate statistical uncertainty. The selected groups cover all ages, both sexes and all races combined. Nineteen site categories include the combined total and selected individual cancer types with comparable population definitions. The all-cancer figure already includes individual categories.

| Geography | Diagnosis years | File | Published rates |
| --- | --- | --- | ---: |
| U.S., 50 states and D.C. | Each year from 1999 to 2023 | `src/data/cancer-history.json` | 24,248 |
| 3,142 counties and equivalents | Combined period from 2019 to 2023 | `public/data/county-cancer.json` | 33,947 |

## Interpretation

- The county rate pools five diagnosis years. It describes an annual rate over that period. Comparing it to a single state or national year mixes time periods.
- [COVID-19 disrupted screening and diagnosis in 2020](https://www.cdc.gov/united-states-cancer-statistics/technical-notes/incidence-data-sources.html). A dip in reported diagnoses that year may reflect missed or delayed care. The tables keep the published 2020 values.
- State registry participation varies by year. Mississippi lacks all-cancer estimates for 1999–2002 and South Dakota for 1999–2000. National rates are CDC's published aggregates for qualifying registries each year.
- [CDC suppresses cells with fewer than 16 cases](https://www.cdc.gov/united-states-cancer-statistics/technical-notes/suppression.html) and may withhold additional results for statistical or confidentiality reasons. The export keeps unavailable rates and their intervals as null. All-cancer county rates are available in 3,131 areas. An absent value provides no evidence about an area's risk.
- The county file retains the registry geographic definitions in this edition, including Connecticut's legacy counties. Unknown locations and zero-population records are excluded. The current CDC online suppression guidance and public extract include published Kansas county rates. An older statement on page 37 of the [June technical notes](https://www.cdc.gov/united-states-cancer-statistics/technical-notes/pdf/uscs-data-visualizations-tool-technical-notes-2023-june-508-final.pdf#page=37) described Kansas county data as unavailable. The extract uses published cells only and never reconstructs missing values.
- Age adjustment addresses differences in the age distributions of populations. Other differences in screening, registration, migration and risk factors remain. These figures cannot establish a cancer cluster, identify a source, estimate a resident's exposure or attribute a diagnosis to nearby facilities. Today's environmental readings cannot explain registry trends from earlier years.

## Rebuild and checks

```sh
python scripts/etl/build_cancer.py
python scripts/etl/build_cancer.py --check
```

The script uses the [1999–2023 ASCII release](https://www.cdc.gov/cancer/uscs/USCS-1999-2023-ASCII.zip). It verifies a pinned archive digest in `.local/cancer`. It reads annual state data from `BYAREA.TXT`, annual U.S. data from `BYSITE.TXT`, and pooled county results from `BYAREA_COUNTY.TXT`. It retains published age-adjusted rates directly, along with their lower and upper confidence limits. The U.S. and state files also include observed counts. The county file omits counts.

Each state has a name and three dictionaries keyed by cancer category. Their `rates`, `ci` and `count` arrays align with the shared `years` array. The U.S. entry uses `US`. The separate county file groups rows by postal abbreviation. Each row carries its published area name, a five-digit geographic code, and one rate and interval per category. The generator checks the category sets, positive population geography, interval bounds, duplicate rows, and specific Pennsylvania and national examples.
