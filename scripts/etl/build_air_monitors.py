"""Rebuild the outdoor monitoring layer from EPA AirData annual summaries."""
import csv
import io
import json
import re
import sys
import zipfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / ".local" / "airdata" / "annual_conc_by_monitor_2024.zip"
OUT = ROOT / "src" / "data" / "air-monitors.json"
STANDARDS = {
    "88101": "PM25 Annual 2024", "81102": "PM10 24-hour 2006",
    "44201": "Ozone 8-hour 2015", "42602": "NO2 Annual 1971",
    "42401": "SO2 Annual 2024", "42101": "CO 1-hour 1971",
    "14129": "Lead 3-Month 2009",
}
for code in ("45201 45202 45203 45220 43218 43502 43503 43804 43803 43824 "
             "43860 43601 45850 88103 88112 88114 88128 88132 88136").split():
    STANDARDS[code] = ""

def read():
    with zipfile.ZipFile(SOURCE) as archive:
        with archive.open("annual_conc_by_monitor_2024.csv") as raw:
            yield from csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig"))

def main():
    rows = {}
    for r in read():
        key = r["Parameter Code"]
        if (STANDARDS.get(key) != r["Pollutant Standard"] or r["Year"] != "2024"
                or r["Event Type"] not in ("Events Included", "No Events")
                or r["Completeness Indicator"] != "Y"
                or r["Certification Indicator"] not in ("Certified", "Certification not required")
                or not r["Arithmetic Mean"] or int(r["Observation Count"]) < 1
                or not r["Latitude"] or not r["Longitude"]):
            continue
        site = "-".join(r[c] for c in ["State Code", "County Code", "Site Num"])
        if not re.fullmatch(r"\d{2}-\d{3}-\d{4}", site) or int(r["State Code"])>78:
            continue
        # Co-located instruments are not separate stations. Keep one summary
        # per site and pollutant, preferring coverage, never the highest value.
        score = (-int(r["Observation Count"]), int(r["POC"]), r["Sample Duration"])
        if (site,key) not in rows or score < rows[site,key][0]:
            rows[site,key] = score, r
    dictionary, sites = {}, {}
    for (site, key), (_, r) in sorted(rows.items()):
        name = {"88101":"PM2.5", "81102":"PM10", "14129":"Lead (TSP)"}.get(key,r["Parameter Name"].strip())
        series = [name, r["Units of Measure"], r["Metric Used"].replace("Obseved","Observed")]
        if series != dictionary.setdefault(key,series):
            raise ValueError(f"Inconsistent series {key}: {series} vs {dictionary[key]}")
        label = r["Local Site Name"].strip()
        location = r["City Name"]
        if location.lower().startswith("not in") or not location:
            location = r["County Name"] + " County"
        current = sites.setdefault(site, [site, label or site, location + ", " + r["State Name"], float(r["Latitude"]), float(r["Longitude"]), []])
        if abs(current[3]-float(r["Latitude"]))>0.01 or abs(current[4]-float(r["Longitude"]))>0.01:
            raise ValueError("Conflicting locations for "+site)
        current[5].append([key, float(r["Arithmetic Mean"]), int(r["Observation Count"]), int(r["POC"]), r["Sample Duration"]])
    data = {"year":2024, "parameters":dictionary, "sites":list(sites.values())}
    text = json.dumps(data, ensure_ascii=False, separators=(",",":"),allow_nan=False)+"\n"
    if "--check" in sys.argv:
        if text!=OUT.read_text(encoding="utf-8"):
            raise ValueError("AirData snapshot does not match the input")
    else:
        OUT.write_text(text, encoding="utf-8")
    print(len(sites), "sites,",len(rows),"summaries,",len(dictionary),"pollutants")
    print(Counter(x[1] for x in rows))

if __name__=="__main__":
    main()
