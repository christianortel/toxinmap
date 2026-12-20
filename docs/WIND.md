# Wind forecasts for the facility map

The map asks where an air parcel starting at a reporting facility might travel if the same local wind forecast applied along the entire path. A path near a pin is a reason to investigate. It cannot tell us that the facility is emitting today or that a chemical reached a person.

## What the weather data represent

The [National Weather Service digital forecast](https://digital.weather.gov/staticpages/definitions.php) describes sustained wind at 10 m above ground. The [gridpoint API](https://weather-gov.github.io/api/gridpoints) supplies forecast intervals for that wind speed and direction. The source is a forecast for a single grid cell near the selected point. Wind can vary with altitude, terrain, buildings and distance from the cell. The map uses the surface forecast even for facilities with tall stacks.

[NWS wind directions](https://forecast.weather.gov/glossary.php?word=wind) refer to where the wind comes **from**. A west wind of 270° carries an illustrative parcel east. Calm hours contribute zero distance. The same wind applies to all chemicals. These paths omit release height, emission timing, vertical mixing, dispersion, deposition and chemical reactions. Annual [EPA TRI reports](https://www.epa.gov/toxics-release-inventory-tri-program/tri-and-estimating-potential-risk) supply historical release totals. ToxinMap cannot infer concentration, exposure, health risk, or a safe distance from those totals and these paths.

## Data handling

- The browser rounds both coordinates to 0.1° before making the weather request to ToxinMap. The URL contains that approximate location. Server logs can therefore contain the general area. The browser omits cookies and referrer for this request.
- The server requests the corresponding grid from [the NWS API](https://www.weather.gov/documentation/services-web-api). NWS receives the rounded coordinates and a grid lookup from the ToxinMap host. Rounding can move the point outside coverage near borders.
- If ToxinMap returns HTTP 503 with the `X-Wind-Fallback` header set to `nws`, the browser retries directly against api.weather.gov. NWS then receives browser network details such as the user's IP address, the site origin and the same rounded coordinates. The retry omits cookies and referrer. A generic outage or a location outside coverage does not trigger a direct weather request.
- Both routes expand the independent speed and direction intervals using the same checks. Each interval must cover the full hour. The 24 UTC hours begin at the start of the hour containing the request. ToxinMap converts km/h to mph by dividing by 1.609344 and preserves the source update time. A forecast link uses the same rounded coordinates.
- A browser can cache the ToxinMap forecast for up to five minutes, bounded by the next hour. The server allows five seconds for weather requests. The client allows ten seconds including any retry. Missing or invalid values, unsupported units, updates more than a day old and persistent network errors leave the forecast unavailable. No missing wind is filled in.

## Checks

Run `node scripts/local/run-ts.mjs scripts/qa/validate-wind-source.ts` for deterministic checks of privacy, grid lookup, interval decoding, wind convention, units, retry behavior, error states and cancellation. Add `--live` to query the NWS grid near Paulsboro, New Jersey, through the route handler and test a direct retry near Pittsburgh, Pennsylvania, with a cross-origin request.

On a 503 from the weather route, check the `X-Wind-Diagnostic` response header. The values `point` and `grid` identify failed requests. The suffix `-http-<status>` identifies an upstream HTTP error, and `-data` identifies a decoding or validation error. The other possible values are `timeout` and `proxy`. This header excludes coordinates, exception details and response text.
