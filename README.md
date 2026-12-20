# toxinmap.com

See what is nearby. Follow the evidence. Keep uncertainty visible.

## Open the satellite atlas

Run `npm run dev -- --hostname 127.0.0.1` and open [the globe](http://127.0.0.1:3000/).
The globe works without Postgres. It opens on the 2024 U.S. Toxics Release Inventory and includes ten reporting years. Each light represents a county or equivalent, positioned at its largest reporting facility by total mass. The size and color reflect reported pounds. The glow has no geographical extent and does not describe exposure.
Select a state or territory, filter by release pathway, and play the timeline from 2015 through 2024. Use the bars in a [county record](http://127.0.0.1:3000/?record=tx-harris) to compare its reports. Annual totals include disposal and underground injection. Daily averages divide the selected annual total by the number of days in that year.

Search the [2024 chemical maps](http://127.0.0.1:3000/?compound=benzene) by name or identifier. The index has 518 positive reporting categories, including grouped chemicals. Earlier years show up to five leading categories per area. Changes in reporting requirements and participating facilities can affect comparisons.

### Look up facilities near you

Open the [facility finder](http://127.0.0.1:3000/?nearby=1). Choose device location, search a city or ZIP, enter latitude and longitude, or drop a pin. Zooming into a 2024 release map switches the dots from county totals to EPA reporting sites. Earlier years remain county views. The 2024 snapshot includes 15,942 reporting facilities with positive on-site amounts and 54,666 facility–chemical pairs. At shared coordinates, each facility has its own report.

Choose a radius from 1 to 100 miles. Select a chemical or pathway to update the map and totals. A radius describes straight-line distance. It does not model wind, water flow or exposure. Open a site to see its address, chemical inventory and EPA forms. Select a chemical for precise pounds and links to the [human health](docs/HUMAN_EFFECTS.md) and [wildlife](docs/WILDLIFE_EFFECTS.md) evidence. [This example](http://127.0.0.1:3000/?facility=08066MBLLCBILLI&substance=benzene) opens a New Jersey facility’s benzene report.

The 2024 Census Gazetteer supplies 33,791 ZIP tabulation area reference points and 32,333 places. ZIP and town searches can start miles away from a particular address. Device location requires permission. The finder calculates distances in the browser. Shared facility links omit the device location. USGS can receive tile requests for the viewed area when loading detailed imagery.

### Trace paths near a point

Choose **Trace wind** or **Trace water** in nearby results or on a facility report. Try [wind around Pittsburgh](http://127.0.0.1:3000/?example=pittsburgh&flow=air) and [the Pittsburgh rivers](http://127.0.0.1:3000/?example=pittsburgh&flow=water). The outer radius selects sites. A second adjustable distance identifies paths passing close to your pin. Rows sort by the shortest gap. Select a row or marker to highlight a path and inspect that facility's reported chemicals. The map draws up to eight paths at a time, with an option to isolate one.

The manual wind starts from 110° at 8 mph for three hours. Drag the dial or use arrow keys. The optional [NWS forecast](docs/WIND.md) uses a rounded location and applies each hourly wind uniformly over the area. Air paths must get closer than the source to count. [Reported receiving waters](docs/RECEIVING.md) link to [directed USGS river paths](docs/RIVERS.md) where a nearby name matches. No line is drawn to an unrelated stream. The outfall is unknown.

These comparisons combine 2024 reporting locations with hypothetical travel. The animation indicates direction. It cannot reconstruct a release, estimate concentration, identify drinking water sources or measure exposure. A site can be missing because the TRI program does not cover it, no matching release was reported, a radius or chemical filter excluded it, or no route could be matched.

Use Layers to add historical water samples, permits and wildlife studies. They retain their own dates when the timeline changes.
Hover a point to preview it, click for sources or click between markers for
a radius search. A selected record has a shareable URL, for example
[the Connecticut green frog study](http://127.0.0.1:3000/?record=connecticut-green-frogs).
### Compare measurements with reported releases

Open [Air monitors](https://www.toxinmap.com/?air=1) or choose the air monitor tab in any radius search. Filter the 1,925 stations by place, AQS identifier and pollutant. Each of the 5,712 annual summaries includes the unit, averaging method, observation count and instrument number. Select a station to find facilities within a chosen distance. A nearby facility's reported mass and a station's outdoor concentration have different units and cannot establish source attribution.

The 2024 layer uses 26 parameters from the [EPA AirData annual summary by monitor](https://aqs.epa.gov/aqsweb/airdata/download_files.html). It keeps complete, certified or certification-exempt series with events included or no events. It selects one standard per parameter and one monitor per site and parameter, favoring the most observations. Place `annual_conc_by_monitor_2024.zip` in `.local/airdata` and run `python scripts/etl/build_air_monitors.py --check` to compare against the published file. Omit the flag to regenerate it.

The [advanced explorer](https://www.toxinmap.com/explore) uses a [public snapshot](docs/SNAPSHOT.md) with 299,641 indexed records when no database is configured. Use the managed `npm run local:up` workflow for the database-backed stack. National views show a selection and dense local searches explain when results are limited.

### Verify a release

The Cloudflare build uses `npx opennextjs-cloudflare build` in a clean checkout. Run `npm run qa:validate-release-artifact` and `npx wrangler deploy --dry-run` before uploading a preview. Both custom domains point to the same worker. The canonical address is https://www.toxinmap.com.

- Point `SMOKE_BASE_URL` at the preview or public host. Run `npm run qa:pages` for every route at desktop and two phone widths, `npm run qa:smoke` for web and API checks and `npm run qa:air` for station measurements and nearby reports.
- Run `npm run qa:atlas` against a running instance to test desktop and touch interactions.
- Run `npm run qa:facilities` for the ZIP, GPS, site profile, chemical amounts, shared-coordinate, mobile and direct-link checks.
- Run `npm run qa:transport` for offline trajectory and data checks. Run `npm run qa:paths` against the local app for desktop and phone interactions. The latter supplies a fixed forecast for repeatable timing and error tests.
- Build the local site snapshot with `node scripts/etl/build-tri-facilities.mjs` after building the 2024 chemical index. Run `python scripts/etl/build_atlas_zips.py` for the 2024 Census location indexes. Both support `--check`.
- Rebuild county releases with `node scripts/etl/build-release-atlas.mjs` after fetching the national EPA TRI basic file. Pass `--check` to compare the published snapshot.
- Run `node scripts/etl/build-tri-history.mjs --download` to fetch the earlier [EPA national files](https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-data-files-calendar-years-1987-present) and regenerate the annual series. Rebuild the 2024 chemical index with `node scripts/etl/build-chemical-index.mjs`. Both accept `--check` to verify the snapshots against local inputs.
- Run `node --import tsx scripts/qa/validate-chemical-history.mjs` to verify rankings, totals and county/category joins without needing the source CSVs.
- Rebuild the water records with `python scripts/etl/build_water_atlas.py` after the USGS PFAS, USGS pharmaceuticals and EPA NPDES imports.
- The 12 study summaries in `src/data/wildlife.ts` cite their publications. Markers locate institutions or study areas and are excluded from release rankings. [Animal reference photos and credits](docs/WILDLIFE_CREDITS.md) illustrate the species or group.
- See [imagery credits and rebuild instructions](docs/ASSET_PROVENANCE.md) and the [project charter](docs/MISSION_AND_EDITORIAL_CHARTER.md).

ToxinMap is a global-horizon, U.S.-first reproductive-health and environmental-accountability atlas. It is designed to connect carefully sourced reproductive research with industrial releases, PFAS and wastewater pathways, power infrastructure, ecological warning, public-health context, and legal history across place and time.

The atlas focuses on U.S. data. River paths cover a subset of reported discharges in the contiguous states. Worldwide coverage, measured reproductive outcomes, cancer context and structured lawsuit histories remain open work. The [project charter](docs/MISSION_AND_EDITORIAL_CHARTER.md) describes the scope and editorial standards.

## Concept framing

This project is intentionally not a causation engine.

It is a public-interest map designed to make different evidence classes legible side by side:

- direct measurement
- proxy
- screening signal
- literature evidence
- editorial case study

The core product rule is simple: overlap is a lead, not a verdict.

Reproductive outcomes and environmental context are separate lenses. The current view-derived endocrine pathway layer is not sperm-count, ovarian-reserve, infertility, cancer, or other local health-outcome data.

## Integrated source plan

toxinmap.com combines direct U.S. operational datasets with reference products that shape how the map behaves and how it explains chemical context.

Direct ingest / primary operational sources:

- EPA TRI / EPA Where You Live for reported releases and chemical drilldown
- EPA FRS for facility identity and cross-dataset linking
- EPA ECHO for permits, enforcement, and compliance context
- ATSDR PFAS Sites Map for documented PFAS sites
- USGS PFAS dashboard and geonarrative for PFAS sampling context
- EPA NPDES wastewater and biosolids context for discharge pathways
- USGS pharmaceuticals research context for wastewater-linked sampling

Reference products and methodology inputs:

- ProPublica ToxMap for neighborhood burden framing and point-plus-risk behavior
- EDF CEAM for chemical grouping and class framing
- Clear Collaborative pollution map for cumulative signal framing
- EWG PFAS contamination and suspected-discharge maps for PFAS visibility and QA benchmarks
- IPEN Plastic Map and the Plastic Health Map paper for plastics and microplastics literature taxonomy
- ArcGIS PFAS community resources map for PFAS site and resource cross-checking

The source registry in `/sources` makes explicit whether toxinmap uses each source as `direct-ingest`, `derived-from-methodology`, or `reference-only`.

## Stack

- Next.js App Router
- React 19
- TypeScript
- Tailwind CSS
- shadcn/ui-style primitives
- Framer Motion
- Zustand
- TanStack Query
- d3
- CesiumJS + Resium
- Drizzle ORM
- PostgreSQL + PostGIS
- Python ETL for EPA TRI / FRS / ECHO normalization

## Route overview

- `/`
  Primary U.S. toxin map experience with renderer, search, layer toggles, nearby results, and detail panel
- `/explore`
  Alias of the main toxin map experience
- `/case-studies`
  Editorial index of structured case files
- `/case-studies/[slug]`
  Detailed case-study reading experience
- `/methodology`
  Evidence framework, interpretation guardrails, and causation caution
- `/sources`
  Source registry with cadence, geography, caveats, and methodological use
- `/about`
  Mission and editorial posture

## Project structure

- `src/app`
  Routes and API handlers
- `src/components`
  Shared UI, editorial components, and explorer HUD/globe components
- `src/content`
  Compatibility exports and shared explorer definitions
- `src/data/mock`
  Centralized mock entities, sources, case studies, geographies, and methodology data
- `src/lib/data`
  Evidence helpers, source registry helpers, bootstrap logic, adapters, and repository-style accessors
- `src/lib/map`
  Explorer transforms, search, legend, layer registry, and camera logic
- `src/store`
  Zustand explorer state
- `src/db`
  Drizzle schema and database helper
- `drizzle`
  Generated Drizzle SQL migration artifacts
- `db/sql`
  SQL-first schema notes and supplemental SQL
- `scripts/etl`
  EPA ingestion, normalization, and optional Postgres loaders
- `scripts/db`
  Database seed, status, and U.S. MVP load helpers
- `reports`
  Phase plans, implementation reports, and handoff notes

## Local development

1. Install dependencies:

```bash
npm install
```

2. Duplicate `.env.example` as `.env.local`.

3. Add a Cesium token if you want Ion-backed globe features such as World Terrain.

4. If you want the app to read from Postgres/PostGIS instead of ETL or mock fallback data, start a local PostGIS instance if Docker is available:

```bash
docker compose up -d
```

5. Run the migration and seed the source registry:

```bash
npm run db:migrate
npm run db:seed:sources
```

6. Optional: load the current state-scoped U.S. MVP backbone into the database:

```bash
npm run db:load:us-mvp
```

7. Optional: run the resumable national load workflow:

```bash
npm run db:load:national
```

8. Check current row counts:

```bash
npm run db:status
```

9. Start the managed local stack on the fixed app port:

```bash
npm run local:up -- -AllowDegradedWithoutDb
```

10. Check stack status:

```bash
npm run local:status
```

11. Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

If you only want the app process without the managed local runtime helper, you can still use:

```bash
npm run dev
```

12. Stop the managed local app:

```bash
npm run local:down
```

If browser extensions inject DOM attributes before React hydrates, you may see hydration noise in development. For renderer debugging, use a clean Chrome profile or temporarily disable intrusive extensions first.

## Environment notes

- `NEXT_PUBLIC_CESIUM_ACCESS_TOKEN`
  Optional. Required for Cesium Ion services such as World Terrain.
- `NEXT_PUBLIC_CESIUM_BASE_URL`
  Public Cesium asset base path. The default works for local development in this repo.
- `NEXT_PUBLIC_ENABLE_CESIUM_TERRAIN`
  Set to `true` only when a valid Cesium token is available.
- `DATABASE_URL`
  Required for live Postgres/PostGIS-backed official layers and source registry reads.
- `TOXINMAP_ALLOW_DATABASE_FALLBACK`
  Allows local builds and local runtime to fall back to ETL-backed data when `DATABASE_URL` is configured but the database is not reachable.
- `DOWNSTREAM_DISABLE_DB_BOOTSTRAP`
  Optional. Set to `true` if you want to prevent automatic source-registry seeding in environments with a writable database.

## Scripts

- `npm run dev`
  Start the local development server
- `npm run build`
  Production build
- `npm run start`
  Run the production server after build
- `npm run lint`
  ESLint validation
- `npm run typecheck`
  TypeScript validation
- `npm run format`
  Prettier formatting
- `npm run db:generate`
  Generate Drizzle artifacts
- `npm run db:migrate`
  Apply generated Drizzle migrations
- `npm run db:push`
  Push schema changes to a configured database
- `npm run db:seed:sources`
  Seed the `source_registry` table from the typed source model
- `npm run db:status`
  Print current database row counts for the main live source tables
- `npm run db:doctor`
  Diagnose whether a usable PostgreSQL/PostGIS runtime exists locally and print the remaining blockers / next steps
- `npm run db:install:postgres`
  Attempt a quiet local PostgreSQL 17 install; must be run from an elevated PowerShell session
- `npm run db:bootstrap:portable`
  Prepare or start a repo-local PostgreSQL/PostGIS runtime from official binaries when PostGIS extension files are present under `.local/postgresql-bin/pgsql`
- `npm run db:load:us-mvp`
  Run the current state-scoped U.S. MVP ETL load sequence into a configured database
- `npm run db:load:national`
  Run the resumable national ETL load sequence into a configured database using checkpointed FRS, ECHO, and NPDES batches
- `npm run etl:demo`
  Generate the older demo ETL output
- `npm run etl:frs`
  Download and normalize EPA FRS facilities/linkages
- `npm run etl:tri`
  Download and normalize EPA TRI Basic Data
- `npm run etl:echo`
  Download and normalize EPA ECHO ICIS FE&C data
- `npm run etl:atsdr-pfas`
  Download and normalize ATSDR PFAS site records
- `npm run etl:usgs-pfas`
  Download and normalize USGS PFAS dashboard sample points
- `npm run etl:npdes-wastewater`
  Download and normalize EPA NPDES wastewater and biosolids context
- `npm run etl:usgs-pharma`
  Download and normalize USGS pharmaceutical and wastewater-indicator research context
- `npm run data:validate`
  Validate mock entities, case-study links, layer ids, and active source-lineage metadata
- `npm run qa:smoke`
  Run a lightweight runtime smoke pass against a running local or deployed server
- `npm run qa:validate-home-atlas-cache`
  Verify the persistent public home atlas cache exists and the first live `/api/map-entities` home query returns quickly on a fresh process
- `npm run local:up`
  Build and start one managed app server on `127.0.0.1:3000`, optionally in degraded ETL fallback mode when the DB is unavailable, and seed the persistent public home atlas cache before startup
- `npm run local:seed:home-atlas`
  Seed or reuse the persistent public home atlas cache without starting the app server
- `npm run local:status`
  Report app listener health, DB reachability, API health, and the managed runtime log paths
- `npm run local:down`
  Stop the managed local app process
- `npm run local:verify`
  Run the sequential local release-readiness check against `127.0.0.1:3000`, including smoke, live API validation, and a summary of remaining hard blockers

## Mock data and real-data integration

The project uses a mixed data path:

- official source layers can be served from Postgres/PostGIS when `DATABASE_URL` is configured and the U.S. backbone has been loaded
- when PostGIS is unavailable, toxinmap can still read normalized ETL CSV outputs from `scripts/etl/cleaned` for a partial source-backed U.S. map tier
- secondary and caution-heavy context can continue to use structured content where false precision would be misleading
- fallback U.S. map entities remain available when the database is not configured, so the globe is still usable during local development
- the repo now supports a portable PostgreSQL bootstrap path under `.local`, but the official Windows PostGIS artifact is still an installer bundle; until `postgis.control` and `postgis*.dll` are actually present under `.local/postgresql-bin/pgsql`, `db:bootstrap:portable` will fail fast with the exact blocker instead of starting an incomplete database

The project is organized around planned U.S. source families including:

- EPA TRI
- EPA FRS
- EPA ECHO
- EPA SEMS / Superfund
- power-plant context via eGRID / EIA
- watershed context via USGS hydrography
- ATSDR PFAS sites
- USGS PFAS tap-water sampling context
- PFAS and pharmaceuticals research context
- carefully bounded reproductive-health and public-health context
- editorial case-study records

The first real-data backbone is centered on:

- EPA FRS as the canonical facility identity layer
- EPA TRI as direct reported release context
- EPA ECHO ICIS FE&C as compliance and enforcement context

Those jobs live in [`scripts/etl`](./scripts/etl) and write cleaned outputs plus loader manifests before optional database load.

The repo now also includes a lightweight local database path:

1. `docker compose up -d`
2. `npm run db:migrate`
3. `npm run db:seed:sources`
4. `npm run db:load:us-mvp`
5. `npm run db:status`

## Methodology note

Some public datasets do not exist at the precision people might expect.

That is why the project explicitly avoids fabricating:

- local sperm-count maps
- local egg-production maps
- falsely precise wildlife coverage
- falsely precise nationwide microplastics maps
- direct causation claims unsupported by source material

Where direct measurement does not exist, the interface uses clearly labeled proxy, literature, screening, or editorial framing instead.

## Validation

The preferred validation pass is:

```bash
npm run lint
npm run typecheck
npm run build
npm run data:validate
```

For runtime QA against a running server:

```bash
npm run qa:smoke
```

## Handoff

See the reports in [`reports/`](./reports) for phase plans, implementation summaries, and the final handoff notes.
