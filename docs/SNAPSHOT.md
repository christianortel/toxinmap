# Explorer snapshot

The public explorer at `/explore` and its map APIs use a published copy of the federal records imported into this project when no PostGIS connection is configured. Local PostgreSQL and the optional Hyperdrive binding retain their existing database paths. The main globe has its own facility and county datasets. Counts across the two views overlap.

## Inventory

`public/data/snapshot/manifest.json` records the release inventory. It includes 299,641 indexed points.

| Layer | Entries |
| --- | ---: |
| Industrial registry | 277,609 |
| Power plants | 179 |
| Hazardous sites | 1,418 |
| PFAS sites | 749 |
| Wastewater sites | 3,223 |
| Legal markers | 16,463 |

Each entry represents a source record. One facility can occur in multiple layers. The snapshot contains 54,601 linked TRI release entries for 21,445 industrial sites. Industrial detail includes up to five entries per site in descending order by reporting year, then by reported kilograms. Zero quantities remain zero. Reporting years and coverage vary. Registry inclusion alone says nothing about release amounts or exposure.

The national map and general entity list sample records across regions and layers. Regional and local views load additional records near the center. Search uses title, location and chemical prefixes plus matches within the overview. Exact record lookups use a separate ID index. Nearby queries use great-circle distances and return a partial-results note when dense areas exceed the partition budget. Derived screening layers use the loaded records and carry no fixed inventory count.

## Refresh and verify

From the repository root with a populated local database, run the export and integrity checks.

```sh
node scripts/local/run-ts.mjs scripts/etl/snapshot-explorer.ts
node --import tsx scripts/qa/validate-snapshot.ts
```

The exporter writes only mapped public fields, geocoded points, source links, and associated release details. It excludes raw database metadata and connection settings. Review the inventory changes and publish the whole snapshot together. The validator checks spatial bounds, every record ID and search offset, linked releases, all six detail types, nearby results, all map scales, search, and health without a database.

## Hosting

Serve `public/data/snapshot/` as static files through the Worker’s `ASSETS` binding. Each `.bin` file is a gzip-compressed JSON payload. Preserve the binary bytes and let the reader decompress them. The `c` files hold spatial partitions, `i` files route record IDs, and `s` files route search terms. The server reads a bounded set of files per request. No browser needs to download the full inventory. Local Node servers read the same assets from disk.

`/api/health` reports the selected data mode, actual database state and inventory separately. In snapshot mode it checks the manifest and overview. The full partition audit runs during release verification.

## Request limits and location handling

Regional views read at most eight spatial partitions plus the overview. Local and nearby views read at most sixteen partitions. A selected derived region from another part of the country can require a second local read. Concurrent partition reads run in batches of four. The cache retains the manifest, the overview and up to eight completed partitions. Every partition request uses a fixed internal path through the asset binding.

The explorer sends searches, geocoder input and nearby coordinates in POST bodies. The original GET routes remain available for compatible clients. These endpoints use private responses with caching disabled. Browser location and geocoded addresses are excluded from automatically generated map links. Nearby calculations run on the server. The Census Geocoder receives the address only for an explicit location lookup.
