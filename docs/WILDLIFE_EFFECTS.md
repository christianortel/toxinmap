# Wildlife evidence for the 2024 chemical index

The atlas includes 288 of 518 categories. Of these, 154 use individual EPA ECOTOX results, 49 use EPA Duluth fish tests and 85 use directly cited summaries. Together the categories cover 97.99% of on-site mass and 93.26% of county–category pairs. These percentages describe index coverage only. Missing evidence does not imply safety.

The targeted review includes Galaxolide (HHCB, CAS 1222-05-5), triglycidyl isocyanurate (TGIC, CAS 2451-62-9), isodrin and short-chain chlorinated paraffins. For mixed dichlorobenzene isomers, the entry describes separate tests of the three constituent isomers. The mixture composition is unknown. No chemical-specific effects are assigned to unidentified mixtures or trade secrets.

Each entry illustrates one effect, environmental process or exposure observation. Studies of grouped chemicals name the individual form where possible. A release report cannot identify which compound, concentration, route, duration or species was involved at the reporting site. Annual pounds cannot be compared directly with laboratory concentrations in water. A median lethal concentration estimates mortality in half of the test animals under specific conditions. It is neither a safety threshold nor a prediction about nearby wildlife.

## Reproduction

Download these public sources and extract locally. Do not add the raw archives to the site.

- [EPA ECOTOX archive](https://gaftp.epa.gov/Ecotox/ecotox_ascii_12_15_2026.zip), December 15, 2026. Place `tests.txt`, `results.txt`, `references.txt` and `species.txt` directly in `.local/ecotox/`. SHA-256 `0238505bf116514b944c1a9b14e57069179e27060e2c8a3474f79735ae4af268`.
- [EPA Duluth fathead minnow database](https://archive.epa.gov/med/med_archive_03/web/html/fathead_minnow.html). Extract [FATHEAD.ZIP](https://archive.epa.gov/med/med_archive_03/web/zip/fathead.zip) to `.local/ecotox/fathead/`. SHA-256 `36f25eaf776f0f5252454dac9ef8526b535a67daf6864dfae32f876a21f51614`.

Run `node scripts/etl/build-wildlife-effects.mjs` from the project root. This regenerates `src/data/wildlife-tests.json`. The app reads this snapshot locally. The manually reviewed examples in `src/data/wildlife-effects.ts` override individual lab tests. For the glycol ether example see [EPA’s category definition and list](https://ofmpub.epa.gov/apex/guideme_ext/guideme_ext/guideme/file/tri%20guidance%20for%20certain%20glycol%20ethers%20-%20revised%20march%202019.pdf#page=7).

## Selection

The importer joins individual chemicals by exact CAS number after removing hyphens. The EPA group codes are excluded. It retains lab tests in fresh or salt water with static, renewed or flowing water and recorded controls. Selected endpoints are mortality LC50 and immobilization EC50 at 24, 48, 72, 96 or 120 hours. It excludes censored estimates, specified ionic bases and titles flagging mixtures or other confounders. Test selection favors measured concentrations, paper links, standard species and common observation periods. Values never determine rank. A nominal concentration is a study target. Actual exposure can differ.

The JSON retains EPA reference, test and result numbers for ECOTOX. Where available, the link uses the source paper DOI supplied by EPA. Otherwise search the reference number at [EPA ECOTOX](https://cfpub.epa.gov/ecotox/). See the [EPA user guide](https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=P10164D9.txt) for field definitions. The renderer converts values at or above 1,000 µg/L to mg/L. EPA Duluth’s 96-hour LC50 geometric mean in mg/L is preferred where no paper DOI is available, excluding entries with remarks or nonpositive sentinel values.

These are examples from published records. The selection does not pool studies, grade their reliability or identify the most sensitive species.
