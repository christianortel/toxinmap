# Air monitoring and possible sources

The comparison uses the [2023 EPA National Emissions Inventory](https://www.epa.gov/air-emissions-inventories/2023-national-emissions-inventory-nei). Each facility record represents an annual estimate for routine operations. A current reading says what a monitor measured at a particular hour. An annual inventory cannot establish whether a facility was operating then, how much it released during that hour or how much reached that monitor.

The facility comparison uses [EPA's facility summary by pollutant](https://www.epa.gov/air-emissions-inventories/2023-nei-supporting-data-and-summaries) ([July 2026 report 38234, ZIP](https://gaftp.epa.gov/air/nei/2023/data_summaries/eis_report_38234_2023NEI_facility_summary_21jul2026.zip)). The [NEI search tool](https://enviro.epa.gov/envirofacts/nei/search) provides a separate facility lookup. Choose the 2023 inventory and facility summaries.

## How the categories correspond

| Hourly observation | Annual inventory comparison |
| --- | --- |
| PM2.5 or PM10 | Primary particulate emissions of that size class, including filterable and condensable material. [Some airborne particles form after release](https://www.epa.gov/pm-pollution/particulate-matter-pm-basics). |
| CO, SO₂, ammonia, hydrogen sulfide, NOₓ | Same pollutant or pollutant class. The trace and standard instruments use the same inventory category. |
| NO or NO₂ | Related nitrogen oxides. [NO₂ belongs to the NOₓ family](https://www.epa.gov/no2-pollution/basic-information-about-no2). Annual NOₓ mass does not specify the NO₂ share. |
| Ozone | Separate NOₓ and volatile organic compound estimates. These gases can react in sunlight to [form ground-level ozone](https://www.epa.gov/ozone-pollution-and-your-patients-health/what-ozone). A facility may appear for both precursors. |
| Nitrate, sulfate, elemental or organic carbon | Related portion of primary PM2.5. Secondary formation and measurement methods can produce differences. |

The lookup leaves unsupported channels unmatched. Coarse particles, black carbon, total reactive nitrogen and UV absorption have no direct equivalent in this extract. Do not add PM2.5 to PM10, add component masses to their parent category, or combine inventory totals with TRI releases. The datasets overlap.

The search radius is a straight-line distance from the monitoring station. The browser fetches one static national file, caches it in memory and checks distances locally. The inventory download receives no user coordinates. A wind direction at one station can differ from the wind near a stack or earlier along a path. Traffic, equipment, wildfire smoke, dust, agricultural activity and distant sources may also affect a reading, including through regional ozone formation. A facility-only list cannot account for those contributions.

## Inventory and verification

The browser file contains 93,311 named facilities and 716,925 positive facility-pollutant estimates. The extract retains 832 EPA outlier flags. A flag calls for review and does not establish a reporting error or a violation. The export omits 13,310 positive records without site coordinates and 77,343 nonpositive records across the 12 selected categories. A missing match conveys no assurance of clean air.

The source uses short tons for the selected criteria and particulate categories. The export multiplies each by 2,000 to obtain pounds, retains the original pounds for hydrogen sulfide, and stores up to six significant digits. Each row starts with EIS facility ID, name, latitude and longitude, followed by annual pounds in the file's code order. Zero placeholders and omitted trailing cells mean no positive value is shown. Latitude ordering narrows the search before an exact great-circle distance check.

Run these commands from the project root.

```sh
python scripts/etl/build_nei.py --check
node scripts/local/run-ts.mjs scripts/qa/validate-nei.ts
```

The Python script checks the archive's SHA-256 digest, downloading the pinned file to `.local/nei/facility.zip` if absent. Omit `--check` to regenerate `public/data/nei/2023.json`. A new EPA edition requires review of the source file, code definitions, units, outlier flags and fixture counts.
