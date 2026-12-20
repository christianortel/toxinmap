# Hourly outdoor air observations

The map uses public [EPA AirNow hourly files](https://files.airnowtech.org/?prefix=airnow/) and the [monitoring station directory](https://files.airnowtech.org/airnow/today/monitoring_site_locations.dat). Each agency retains ownership of its observations. Give the reporting agency and EPA AirNow credit wherever a reading appears. Values are preliminary and can change. Consult [AirNow](https://www.airnow.gov/) and the local agency for current advisories. Use [EPA AQS](https://www.epa.gov/aqs) for validated regulatory data.

## What the readings mean

- Each observation covers one hour. The timestamp marks its start in UTC. Publication can lag by several hours, and agencies can revise files. A blank location means no qualifying report was available within that radius during the three completed UTC hours checked.
- The service matches the original nine- or twelve-character site identifier to the [current monitoring directory](https://docs.airnowapi.org/docs/MonitoringSiteFactSheet.pdf). Only active US stations with valid coordinates appear. It keeps each pollutant's newest available reading separately, so times can differ even at one station.
- Concentrations preserve AirNow's numeric value and reported units. The [file specification](https://docs.airnowapi.org/docs/HourlyDataFactSheet.pdf) explains measurement methods, including calculated nitrogen dioxide. Negative instrument readings can occur in clean air. A reading of zero or less does not confirm detection. The UV-AETH optical channel is an indicator. No exposure, health threshold or AQI is calculated here.
- Wind uses a direction and speed reported at the same site during the same hour. The service prefers [resultant wind](https://www3.epa.gov/ttnairs1/airsaqsORIG/memos/wind%20speed%20and%20wind%20direction%20parameter%20name%20changes.html) and otherwise uses a complete scalar pair. The direction is where the wind [came from](https://forecast.weather.gov/glossary.php?word=wind). The service converts knots or meters per second to miles per hour. Use only with a matching sample time. A nearby emitter or aligned bearing cannot identify the cause of a reading.
- A station usually measures only some pollutants. Many industrial compounds have no hourly public monitor. Annual facility inventories offer context for follow-up and do not establish operation, emissions or exposure during the measurement hour.

## Operation and verification

No API key is used. A cold lookup reads one national directory and three dated hourly files. AirNow receives no user coordinates or query terms. Only completed national data are retained in server memory, up to 15 minutes for the directory and 5 minutes per hourly file. An unavailable newest file is common near the hour boundary. Missing older files or malformed responses trigger a partial result if other valid reports exist. A missing directory or no usable domestic reports triggers an error.

Run the local fixture checks or make one explicit national feed check.

```sh
node scripts/local/run-ts.mjs scripts/qa/validate-live-air.ts
node scripts/local/run-ts.mjs scripts/qa/validate-live-air.ts --live
```

## Publisher notification

The [AirNow Data Exchange Guidelines](https://docs.airnowapi.org/docs/DataUseGuidelines.pdf) ask distributors to notify the AirNow program and relevant reporting agencies about their product, keep contact details current and return their completed form to dmc@airnowtech.org. See the [partners directory](https://www.airnow.gov/partners/). The site operator should review the guidelines and complete the form personally. The following is a draft notice for use with it.

> Hello,
>
> ToxinMap (https://toxinmap.com) displays preliminary hourly outdoor pollutant concentrations and available station wind readings supplied by participating agencies through EPA AirNow. We use the HourlyData and monitoring site location files. The display identifies the reporting agency, units and observation time and links to the source. Separate annual inventories provide context for nearby facilities. We do not attribute a measured value to an individual source.
>
> Please let us know if you need further information about the display or any future feed changes.
>
> [Operator name, title, organization, email and phone]
