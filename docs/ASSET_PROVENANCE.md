# Asset provenance

The six 1600 x 900 editorial images below were generated specifically for
toxinmap with OpenAI image generation in production passes on 2026-07-12 and
2026-07-17. They are presentation imagery, not documentary evidence and not
depictions of a specific mapped facility or event. The case-study interface
discloses that boundary wherever the images are shown.

| Public asset | Created | Generation mode | Prompt summary |
| --- | --- | --- | --- |
| `/editorial/cape-fear-basin.webp` | 2026-07-12 | Generated | Premium documentary aerial of a southeastern U.S. river basin, monitoring activity, subdued environmental editorial palette, no text or logos. |
| `/editorial/great-lakes-field-research.webp` | 2026-07-12 | Generated | Premium environmental field research on a Great Lakes shoreline, sampling equipment and researchers, no text or logos. |
| `/editorial/gulf-industrial-corridor.webp` | 2026-07-12 | Generated | Premium aerial editorial view of a Gulf Coast industrial and wetland corridor, no sensationalism, no text or logos. |
| `/editorial/midwest-biosolids-farmland.webp` | 2026-07-17 | Generated | Upper Midwest agricultural fields, drainage pathway, and restrained overcast documentary framing, no text or logos. |
| `/editorial/delaware-estuary-research.webp` | 2026-07-17 | Generated | Delaware Estuary research and monitoring context at blue hour, marsh and working waterfront, no text or logos. |
| `/editorial/ohio-river-watershed.webp` | 2026-07-17 | Generated | Upper Ohio River valley, bridges, and legacy industrial infrastructure at dusk, no text or logos. |

The optimized WebP files in `public/editorial/` are the shipping assets.

## Satellite atlas at /

The Three.js shader samples a global raster plus a U.S. crop of
[NASA Blue Marble Next Generation, July 2004, with topography and bathymetry](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/).
Credit Reto Stöckli, NASA Earth Observatory. The imagery is a historical
composite. It does not show pollution or current weather.

The following inputs for `node scripts/assets/build-atlas.mjs` live in the
ignored `.local/` directory. Only the processed textures, boundaries and
city index are needed to run the app.

| Input | Source |
| --- | --- |
| bmng-july.jpg | [NASA 21,600 × 10,800 JPEG](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x10800.jpg) |
| state-lines.json | [Natural Earth provinces and states](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces_lines.geojson) |
| borders.json | [Natural Earth land borders](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_boundary_lines_land.geojson) |
| cities.json | [Natural Earth populated places](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places_simple.geojson) |

The atmosphere uses a static [cloud composite by Matt Eason](https://github.com/matteason/live-cloud-maps)
from [the 4,096 × 2,048 raster](https://clouds.matteason.co.uk/images/4096x2048/clouds.jpg).
Contains modified EUMETSAT data. Night mode reuses the project's existing
`earth-night.jpg`. Deep zoom over the contiguous United States uses
[USDA, USGS The National Map orthoimagery](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer).
Tile dates and coverage vary. If the service is unavailable, the bundled
satellite layer remains underneath. Geographic boundaries and city labels are
generalized. Several samples can share one approximate location.

## Legacy record explorer at /explore

`/textures/earth-natural-day.jpg` is a deterministic 2048 x 1024
equirectangular texture assembled from the NaturalEarthII level-two geographic
tiles bundled under `public/cesium/Assets/Textures/NaturalEarthII/2/`. The
generator, `scripts/assets/build-natural-earth-texture.mjs`, stitches the 8 x 4
tile grid and reverses Cesium's south-to-north Y order for top-to-bottom raster
composition. Rebuild it with `npm run assets:build-globe-texture`.

The texture is geographic basemap imagery, not toxin evidence. The national
camera band intentionally renders it without a tile engine. Regional and local
detail overlays OpenStreetMap Web Mercator tiles through
`src/lib/map/globe-surface.ts`, with visible attribution in the map interface.
