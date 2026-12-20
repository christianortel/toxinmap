"""Build the static water layer from local USGS/EPA extracts (standard library).

Run ingest_usgs_pfas.py, ingest_usgs_pharma.py and ingest_npdes_wastewater.py
first if their ignored inputs are absent. Re-run this script after refreshing
them. The raw national NPDES archive is required even if the database import
was limited to a state. The archive member date labels the permit snapshot.
"""

import csv
import io
import json
import math
import re
import zipfile
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path

ETL = Path(__file__).resolve().parent
OUTPUT = ETL.parents[1] / "src/data/water-atlas.json"
PFAS_URL = "https://www.usgs.gov/tools/pfas-us-tapwater-interactive-dashboard"
PHARMA_URL = "https://www.usgs.gov/data/pesticides-pharmaceuticals-and-wastewater-indicator-compounds-water-and-bottom-sediment"
EPA_REPORT = "https://echo.epa.gov/trends/loading-tool/reports/dmr-pollutant-loading?permit_id="


def read_csv(path, encoding="utf-8-sig"):
    with path.open(encoding=encoding, newline="") as stream:
        yield from csv.DictReader(stream)


# Field aliases from USGS ArcGIS item f9356d7603154063b9f3a3e53f4a14e6, layer 0.
PFAS_FIELDS = {
    "PFPrS": "PFPrS", "PFPeS": "PFPeS", "PFPeA": "PFPeA", "PFOS": "PFOS",
    "PFOA": "PFOA", "PFHxS": "PFHxS", "PFHxA": "PFHxA", "PFHpS": "PFHpS",
    "PFHpA": "PFHpA", "PFDS_num": "PFDS", "PFDA_num": "PFDA", "PFBS": "PFBS",
    "PFBA": "PFBA", "PF": "PFNA", "GENX_num": "GenX", "FOSA": "FOSA", "F6_2FTS": "6:2 FTS",
}
STUDY_AREAS = {
    "Cape Cod": "Cape Cod, MA", "French Island": "French Island, WI",
    "MDH": "Twin Cities area, MN", "NEIA": "Northeast Iowa, IA",
    "CA TAP": "California", "Puerto Rico": "Puerto Rico", "Strongheart": "South Dakota",
}


def tap_area(row):
    # Use broad study areas and state codes only. Station names can be identifying.
    station = row["Station_name"].strip()
    if row["Study"] == "Chicago":
        return "Chicago area, IN" if "9W" in station else "Chicago area, IL"
    if row["Study"] in STUDY_AREAS:
        return STUDY_AREAS[row["Study"]]
    if row["Study"] == "PFAS recon":
        return f"USGS survey, {station.split('_')[0]}"
    if row["Study"] == "TW Recon":
        # Older station IDs vary in format. Use the reported state suffix
        # first, then the state in the station code or the reviewed map area.
        suffix = re.search(r", ([A-Z]{2})$", station)
        if suffix:
            return f"USGS survey, {suffix[1]}"
        regions = {
            "CA": "CA", "IA": "IA", "MI": "MI", "MH4": "CO", "NWQL": "CO",
            "12N-": "OK", "Kansas": "KS", "V059": "VA", "V061": "VA",
            "01.00S": "OR", "016N": "CA", "09N-": "OK",
        }
        for prefix, state in regions.items():
            if station.startswith(prefix):
                return f"USGS survey, {state}"
    return "USGS tap water survey"


def tap_samples():
    for row in read_csv(ETL / "cleaned/usgs-pfas/usgs_pfas_tapwater_points.csv"):
        count = int(float(row["DETECTS"] or 0))
        if not count or "blank" in row["Station_name"].lower():
            continue
        total = float(row["SUM_PFAS"])
        concentrations = {
            name: float(row[key]) for key, name in PFAS_FIELDS.items() if float(row[key] or 0) > 0
        }
        # In 23 records PFPrS is populated but excluded from BOTH USGS summary
        # fields. Only include the analytes which reconcile to those summaries.
        if len(concentrations) == count + 1:
            concentrations.pop("PFPrS", None)
        if len(concentrations) != count or not math.isclose(
            sum(concentrations.values()), total, abs_tol=1e-6
        ):
            raise ValueError(f"Unreconciled USGS PFAS record {row['OBJECTID']}")
        private = row["Site_type"] == "Private supply"
        precision = 1 if private else 2
        names = sorted(concentrations, key=lambda key: -concentrations[key])
        results = ", ".join(f"{key} {concentrations[key]:.3g}" for key in names)
        yield {
            "id": f"pfas-{row['OBJECTID']}", "layer": "pfas",
            "name": "Private tap water" if private else "Public tap water",
            "location": tap_area(row), "lat": round(float(row["latitude"]), precision),
            "lng": round(float(row["longitude"]), precision), "period": row["SampleYear"],
            "value": f"{count} PFAS detected", "compounds": names,
            "detail": f"USGS reported {total:.3g} ng/L in this sample. "
                      f"Results in ng/L include {results}. The location is approximate.",
            "url": PFAS_URL,
        }


# Limit the USGS Pharm panel to a named subset of medicines. This removes
# transformation products, caffeine, nicotine, industrial tracers and other
# ambiguous markers. Each combined test counts as one analyte.
MEDICINES = {
    "Acetaminophen", "Acyclovir", "Atenolol", "Bupropion", "Carbamazepine",
    "Cimetidine", "Citalopram", "Desvenlafaxine", "Dextromethorphan", "Diltiazem",
    "Diphenhydramine", "Famotidine", "Fexofenadine", "Fluconazole", "Gabapentin",
    "Lidocaine", "Meprobamate", "Metformin", "Methocarbamol", "Metoprolol",
    "Propranolol", "Pseudoephedrine + Ephedrine", "Ranitidine", "Sitagliptin",
    "Sulfadimethoxine", "Sulfamethoxazole", "Theophylline", "Tramadol",
    "Triamterene", "Trimethoprim", "Venlafaxine",
}


def surface_samples():
    source = ETL / "raw/usgs-pharma"
    sites = {
        int(r["siteID"]): r for r in read_csv(source / "great_lakes_site_info.csv", "latin-1")
        if r["latitude"] not in ("NA", "") and r["longitude"] not in ("NA", "")
    }
    tests = {
        (r["pcode"], r["pname"]) for r in read_csv(source / "great_lakes_data_dictionary.csv", "latin-1")
        if r["chemclass"].strip().lower() == "pharm" and r["pname"] in MEDICINES
    }
    observations = defaultdict(dict)
    for r in read_csv(source / "great_lakes_water_sediment_data.csv", "latin-1"):
        # Regular surface water only. Exclude sediment, QC replicates, blank
        # samples, censored results and potential contamination flags.
        if r["medcd"] != "WS" or r["samptype"] != "9" or r["remark"] not in ("E", "NA", ""):
            continue
        if (r["pcode"], r["pname"]) not in tests or "v" in (r["qcd1"], r["qcd2"], r["qcd3"]):
            continue
        site_id = int(r["siteID"])
        if site_id not in sites or r["units"].lower() != "ng/l" or float(r["value"]) <= 0:
            continue
        sample = observations[(site_id, r["sampdt"], r["samptm"])]
        sample[r["pname"]] = (float(r["value"]), r["remark"] == "E")

    for (site_id, sampled, time), results in sorted(observations.items()):
        site = sites[site_id]
        day = datetime.strptime(sampled, "%Y%m%d")
        code = site["fieldnm"]
        state = re.search(r"\b(MI|NY|WI|PA|OH|IN)\b", site["sitenm"])
        # Station names for several New York creek sites omit the state code.
        region = state[1] if state else "NY" if code.startswith(("TON-", "JHS-", "OAK-")) else ""
        names = sorted(results, key=lambda key: -results[key][0])
        count = len(names)
        top = names[0]
        level, estimated = results[top]
        estimate = "an estimated " if estimated else ""
        note = " USGS flagged some readings as estimates." if not estimated and any(
            est for _, est in results.values()
        ) else ""
        yield {
            "id": f"pharma-{site_id}-{sampled}-{time}", "layer": "pharma",
            "name": f"{site['river']} · {code}",
            "location": f"Great Lakes, {region}" if region else "Great Lakes",
            "lat": float(site["latitude"]), "lng": float(site["longitude"]),
            "period": day.strftime("%b %Y"),
            "value": f"{count} drug{'s' if count != 1 else ''} detected", "compounds": names,
            "detail": f"USGS measured {top.lower()} at {estimate}{level:g} ng/L in surface water "
                      f"on {day:%B} {day.day}, {day.year}.{note}",
            "url": PHARMA_URL,
        }


def title(text):
    words = " ".join(text.split()).title()
    return re.sub(r"\b(Wwtp|Wwtf|Wpcp|Stp|Wrf|Mud|Wtp|Wrwtp|Wwt|Potw|Mua|Llc)\b",
                  lambda m: m[0].upper(), words)


def permits():
    # EPA's outfalls file substitutes facility coordinates when it lacks
    # feature coordinates. Never present an outfall as a facility or infer a
    # chemical detection from a permit. Coverage varies considerably by state.
    components = {
        "POTW": "public wastewater treatment", "CSO": "combined sewer overflows",
        "Biosolids": "biosolids", "Pretreatment": "pretreatment",
    }
    with zipfile.ZipFile(ETL / "raw/epa-npdes/npdes_outfalls_layer.zip") as archive:
        entry = next(m for m in archive.infolist() if m.filename.lower() == "npdes_outfalls_layer.csv")
        month = date(*entry.date_time[:3]).strftime("%b %Y")
        with io.TextIOWrapper(archive.open(entry), newline="", encoding="utf-8-sig") as stream:
            for r in csv.DictReader(stream):
                if (r["LATLONG_TYPE"] != "Facility" or r["MAJOR_MINOR_FLAG"] != "Major"
                        or r["PERMIT_TYPE_DESC"] != "NPDES Individual Permit"
                        or r["PERMIT_STATUS_DESC"] != "Effective"):
                    continue
                tags = {tag.strip() for tag in r["PERMIT_COMPONENTS"].split(",")}
                types = [v for k, v in components.items() if k in tags]
                if not types or not r["LATITUDE83"] or not r["LONGITUDE83"]:
                    continue
                number = r["EXTERNAL_PERMIT_NMBR"]
                coverage = " and ".join(types) if len(types) < 3 else ", ".join(types[:-1]) + ", and " + types[-1]
                start = datetime.strptime(r["PERMIT_EFFECTIVE_DATE"], "%m/%d/%Y")
                yield {
                    "id": f"wastewater-{number}", "layer": "wastewater",
                    "name": title(r["FACILITY_NAME"]), "location": f"{title(r['CITY'])}, {r['STATE_CODE']}",
                    "lat": float(r["LATITUDE83"]), "lng": float(r["LONGITUDE83"]), "period": month,
                    "value": f"Permit {number}", "compounds": [],
                    "detail": f"This major NPDES permit covers {coverage}. "
                              f"It took effect on {start:%B} {start.day}, {start.year}. "
                              "The facility record includes no water sample.",
                    "url": EPA_REPORT + number,
                }


if __name__ == "__main__":
    records = [*tap_samples(), *surface_samples(), *permits()]
    counts = Counter(r["layer"] for r in records)
    if len(counts) != 3 or len({r["id"] for r in records}) != len(records):
        raise ValueError("Missing water layer or duplicate record ID")
    for row in records:
        if not (-90 <= row["lat"] <= 90 and -180 <= row["lng"] <= 180):
            raise ValueError(f"Invalid location for {row['id']}")
    lines = (json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in records)
    OUTPUT.write_text("[\n" + ",\n".join(lines) + "\n]\n", encoding="utf-8", newline="\n")
    print(f"{OUTPUT.name}: {dict(counts)}")
