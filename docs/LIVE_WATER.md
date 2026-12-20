# Recent water measurements

The map reads the [USGS Latest Continuous collection](https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous?f=html). Each record describes the latest observation of one sensor series. USGS [describes how telemetry and reporting delays vary by site](https://api.waterdata.usgs.gov/docs/ogcapi/migration/). The displayed observation time comes from the series. Polling time and the time of the latest revision cannot establish when a sample was observed. Provisional values can change.

## Interpreting the numbers

- The water view is limited to observations from the last seven days. A station can represent a stream, lake, estuary, well or another water body. A measurement applies at its monitoring location. It cannot establish conditions in a household water supply.
- The [USGS parameter dictionary](https://api.waterdata.usgs.gov/ogcapi/v1/collections/parameter-codes?f=html) describes each analyte and unit. For example, 99133 combines nitrate and nitrite as nitrogen. It cannot tell how much of each ion was present. 99137 reports nitrate as nitrogen. A release inventory may classify substances differently.
- The chemical list also supports phosphate, orthophosphate, phosphorus, ammonia and ammonium, chloride and selected metals when USGS supplies them. Availability varies widely. Some parameters are rarely present in continuous data. A missing station or chemical does not establish that the water is clean.
- Separate indicators include temperature, pH, oxygen, conductance, salinity, turbidity, suspended sediment and optical fluorescence. Pigment and organic matter fluorescence are indirect signals. They cannot establish the presence of a toxin. The chemical list excludes regression-derived concentrations and loads.
- Censored observations preserve the reported bound in the qualifier with a null numeric value. Missing, out-of-service, dry, seasonal and equipment-status entries are omitted. Where multiple series share a site and parameter, the display chooses the newest valid series and flags this choice. Ties use a stable record identifier, independent of the reading. Sensor depth can vary.
- The station link opens USGS Water Data for the Nation. Each parameter link opens the current USGS records at that station. Those records may have updated by the time a link is opened.

## Request limits and privacy

The map API supplies a public cell center rounded to tenths of a degree and a search radius padded by five miles. The USGS request uses an outward-rounded bounding box and a seven-day time window. The adapter filters by distance and timestamp. The browser then applies the user's chosen radius around the original pin.

A lookup uses one observation request and at most one [station-name request](https://api.waterdata.usgs.gov/ogcapi/v1/collections/monitoring-locations?f=html). A station name lookup failure leaves its official identifier and observations available. The adapter requests at most 2,000 series and returns at most 100 stations, ordered by distance from the public cell center. It flags a partial response if the service provides a next page or the station cap is exceeded. A dense or incomplete result can omit a nearer station. USGS [rate limits](https://api.waterdata.usgs.gov/docs/ogcapi/keys/) and outages are handled as feed failures. This integration uses public access without a key.

## Verification

Run `node --import tsx scripts/qa/validate-live-water.ts` to test data interpretation, geographic filtering, age limits and service failures using fixtures. For a public example, compare [the latest readings for parameter 99133 at Des Moines](https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?monitoring_location_id=USGS-05482000&parameter_code=99133&f=html) with the map, allowing for changes during the refresh interval.
