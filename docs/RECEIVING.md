# Receiving waters reported in 2024

ToxinMap connects individual surface water filings in its [EPA TRI Basic inventory](https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-data-files-calendar-years-1987-present) to the [2024 national TRI Basic Plus archive](https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-plus-data-files-calendar-years-1987-present). The [EPA file guide, pages 21–31](https://www.epa.gov/system/files/documents/2024-09/file_type_1a_1.pdf#page=21) explains how to read the receiving water descriptions, estimates and totals on Form R. Basic Plus supplies the reported water body descriptions. Its stream fields do not locate a discharge pipe, specify a flowline ID, or document where a chemical traveled.

## Coverage

| Unit                                                  | In ToxinMap's 2024 inventory | With a receiving water description |
| ----------------------------------------------------- | ---------------------------: | ---------------------------------: |
| Facilities reporting positive surface water discharge |                        3,122 |                              3,096 |
| Facility and chemical combinations                    |                        9,883 |                              9,748 |

Of 9,912 positive filings, 9,786 share an exact EPA document control number with the Basic Plus snapshot. The two files can reflect different revisions. We omit the 126 unmatched filings from the stream lookup and exclude nine stream entries labeled unknown. All remain in the facility totals.

The 10,364 retained entries group into 3,301 combinations of facility and reported water description. This includes 478 labeled “UNNAMED WATER BODY” and other entries for unnamed tributaries. Identical descriptions at one facility may refer to more than one discharge point. Only a subset of descriptions can be matched to a geographic river route.

## Method

1. Select positive surface water releases from the Basic file. Keep its chemical category label, since one chemical ID may represent more than one metal reporting category.
2. Join by original document number. Check year, facility ID, TRI chemical ID, CAS entry and annual discharge. Basic rounds to thousandths, so the allowed difference is 0.0005 of the original reporting unit per filing.
3. Read each stream description and EPA total from fields 126–179 in `US_1a_2024.txt`. Check that stream totals sum to field 181. EPA uses range estimates for 590 retained entries. Preserve the additional decimals from Basic Plus. Convert dioxins from grams to pounds using 453.59237 grams per pound.
4. Collapse whitespace and uppercase descriptions. Sum matching entries by facility, description and chemical slug. Verify each retained facility and chemical total against the map's facility snapshot.

For example, facility `06108PRTTW400MA` reported nickel entering two brooks. The lookup preserves 6 lb for Pewterpot Brook and 7 lb for Willow Brook. A trace for one receiver should use only the amount reported to that receiver. Water records cover annual on-site surface discharges and exclude transfers to off-site treatment, underground injection and releases to land. A missing record leaves the pathway unknown.

## Regeneration

Run from the project root with Python 3 and the TRI Basic cache used by the 2024 facility generator. The script downloads the [pinned EPA archive](https://www.epa.gov/system/files/other-files/2026-12/us_2024_1.zip) if it is absent from `scripts/etl/raw/epa-tri`. It verifies SHA-256 checksums for both source files.

```sh
python scripts/etl/receiving_waters.py
python scripts/etl/receiving_waters.py --check
```

The browser loads `public/data/receiving.json` on demand. Matching and filtering run locally. When replacing the source snapshots, review coverage and rerun the river route generator against the new stream descriptions.
