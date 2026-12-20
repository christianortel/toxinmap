# Downstream routes

The map asks whether a mapped downstream path passes near the point a visitor chose. A short distance to the path cannot identify the source of a contaminant, prove exposure or establish that a river supplies anyone's tap. Distances to the chosen point are calculated in the browser.

## 2024 coverage

The snapshot contains 2,054 routes for 1,981 of the 3,122 facilities reporting a positive surface-water release. The corresponding reported amounts total approximately 140.4 million of the 188.7 million pounds of surface-water releases in the atlas. This fraction describes inventory coverage only. It does not estimate how much traveled downstream.

Of the 3,301 facility and receiving-water pairs in the local EPA snapshot, 596 lacked a usable name, 649 had no matching nearby flowline and two had no usable downstream length. One traced path stopped at a feature outside the supported types and another at a gap between reaches.

## Source and method

The [USGS CONUS river network, version 3.0](https://doi.org/10.5066/P13IRYTB) combines NHDPlusV2, E2NHDPlusV2 and NWMv2.1. [USGS marks the data CC0](https://www.usgs.gov/data/updated-conus-river-network-attributes-and-geometry-based-nhdplusv2-e2nhdplusv2-and-nwmv21). The [NHDPlusV2 guide](https://www.epa.gov/system/files/documents/2023-04/NHDPlusV2_User_Guide.pdf) describes flowline geometry and direction.

1. Read the [2024 EPA TRI Basic Plus](https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-plus-data-files-calendar-years-1987-present) receivers in public/data/receiving.json. Keep the facility ID and exact reported water name so that the map can use the specific chemicals and amounts reported to that water.
2. Look for a named USGS flowline within three straight-line miles of the facility with the same normalized name. Normalize case, spacing, selected punctuation, common stream abbreviations, and numeric reach suffixes. Exclude unnamed waters and references to tributaries. Do not substitute the nearest unrelated river when a name is missing or fails to match.
3. Start at the nearest point on the matching line. The EPA coordinate represents a facility. The actual outfall can be elsewhere. The three-mile cutoff limits ambiguous matches and is a map design choice. Shared names, alternate names, missing names and incomplete network coverage can cause wrong or missing matches. The network covers the contiguous US.
4. Follow the digitized direction and the USGS tocomid field for the main downstream branch, stopping at 100 river miles, the end of the mapped path, an unsupported feature, a repeated reach, or a join gap over 0.01 mile. Include streams, connectors, canals and artificial paths through waterbodies. Exclude coastline and pipelines. Omit paths shorter than approximately 20 meters. The length cap bounds the map display and has no physical significance for a chemical.
5. Simplify each path with a 0.00016-degree tolerance and encode latitudes and longitudes with five decimal places. The map measures the closest point on each simplified segment and sums spherical segment distances to that point. Distances are approximate.

## Limits

Water can reverse with tides. Reservoir releases, changing flow, diversions, local drainage, lake circulation, flooding, groundwater, water-treatment systems and drinking-water intakes are outside this map. The lines show one static network direction. Animation does not represent speed. No calculation predicts a chemical's persistence, dilution, travel time or concentration. A missing line means the available records did not produce a supported path. It says nothing about safety or the absence of discharges.

## Rebuild and check

Start with the matching local 2024 facility and receiving-water files. Download the USGS [enhd_nhdplusatts.gpkg](https://prod-is-usgs-sb-prod-publish.s3.amazonaws.com/65cbbb98d34ef4b119cb37c9/enhd_nhdplusatts.gpkg) into .local/river/ and provide Python 3.12 with Shapely 2.2 and SQLite RTree support. The large original file remains outside the public site. Only the clipped route snapshot is needed at runtime.

The original 2,210,623,488-byte GeoPackage used for this build has SHA-256 `c58315039ab54f165e15c54f3bb902cd8a27c937a115faae072d6781a4dd3a1f`.

    python scripts/etl/build_river_routes.py
    python scripts/etl/build_river_routes.py --check
    node scripts/local/run-ts.mjs scripts/qa/validate-river-routes.ts

The second command checks the on-disk output against a fresh calculation. The last checks the snapshot against the local EPA records and tests endpoint, nearest segment and downstream-distance behavior without any network requests.
