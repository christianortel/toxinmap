"""Publish annual, all-races registry incidence series from a pinned USCS edition."""
import argparse
import csv
import hashlib
import io
import json
import math
import re
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
FILE = "USCS-1999-2023-ASCII.zip"
SOURCE = ROOT / ".local/cancer" / FILE
URL = "https://www.cdc.gov/cancer/uscs/" + FILE
LANDING = "https://www.cdc.gov/united-states-cancer-statistics/dataviz/data-tables.html"
DIGEST = "291765c997e59cddc7bc9bdd5852ea18f52696a58e2c212f5eb6b72c680b6df7"
OUTPUT = ROOT / "src/data/cancer-history.json"
COUNTIES = ROOT / "public/data/county-cancer.json"
YEARS = list(range(1999, 2024))

# Use stable codes for the UI and require exact matches to the CDC site labels.
# Sex-specific sites (e.g. prostate) have different population denominators.
SITES = {
    "all": "All Cancer Sites Combined",
    "lung": "Lung and Bronchus",
    "leukemia": "Leukemias",
    "bladder": "Urinary Bladder",
    "kidney": "Kidney and Renal Pelvis",
    "liver": "Liver and Intrahepatic Bile Duct",
    "lymphoma": "Non-Hodgkin Lymphoma",
    "brain": "Brain and Other Nervous System",
    "colorectal": "Colon and Rectum",
    "esophagus": "Esophagus",
    "hodgkin": "Hodgkin Lymphoma",
    "larynx": "Larynx",
    "melanoma": "Melanomas of the Skin",
    "mesothelioma": "Mesothelioma",
    "myeloma": "Myeloma",
    "oral": "Oral Cavity and Pharynx",
    "pancreas": "Pancreas",
    "stomach": "Stomach",
    "thyroid": "Thyroid",
}
SITE_IDS = {value: key for key, value in SITES.items()}
# Alphabetical by full name, including DC. Check against the source population.
CODES = """AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN
MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY""".split()
NAMES = """Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming""".split("|")
STATE_IDS = dict(zip(NAMES, CODES, strict=True))
STATE_FIPS = dict(zip(CODES, """01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20
21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48
49 50 51 53 54 55 56""".split(), strict=True))


def archive_path():
    if not SOURCE.is_file():
        SOURCE.parent.mkdir(parents=True, exist_ok=True)
        with urlopen(URL, timeout=120) as response:
            body = response.read()
        if hashlib.sha256(body).hexdigest() != DIGEST:
            raise ValueError("Unexpected CDC download. Check the release before updating.")
        SOURCE.write_bytes(body)
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != DIGEST:
        raise ValueError("Expected the June 2026 release covering diagnosis years 1999–2023.")
    return SOURCE


def rows(archive, filename):
    with archive.open(filename) as stream:
        reader = csv.DictReader(io.TextIOWrapper(stream, encoding="cp1252"), delimiter="|")
        for row in reader:
            if (row["EVENT_TYPE"], row["RACE"], row["SEX"]) != ("Incidence", "All Races", "Male and Female"):
                continue
            if row["SITE"] in SITE_IDS:
                yield row


def extract(row):
    value = row["AGE_ADJUSTED_RATE"]
    if value in {"~", "-", ".", "", "+", "*"}:
        return None, None, None
    rate, count = float(value), int(row["COUNT"])
    lower, upper = float(row["AGE_ADJUSTED_CI_LOWER"]), float(row["AGE_ADJUSTED_CI_UPPER"])
    if not (0 <= lower <= rate <= upper and math.isfinite(upper) and count >= 16):
        raise ValueError(f"Out-of-range incidence row {row}")
    return rate, count, [lower, upper]


def collect(archive):
    states = {}
    for name, code in [("United States", "US"), *STATE_IDS.items()]:
        states[code] = {
            "name": name,
            **{key: {site: [None] * len(YEARS) for site in SITES} for key in ("rates", "count", "ci")},
        }
    seen = set()
    for filename in ("BYAREA.TXT", "BYSITE.TXT"):
        for row in rows(archive, filename):
            year = row["YEAR"]
            if year == "2019-2023":
                continue
            index = YEARS.index(int(year))
            code = STATE_IDS[row["AREA"]] if filename == "BYAREA.TXT" else "US"
            site = SITE_IDS[row["SITE"]]
            key = (code, site, year)
            if key in seen:
                raise ValueError(f"Duplicate {key}")
            seen.add(key)
            data = states[code]
            data["rates"][site][index], data["count"][site][index], data["ci"][site][index] = extract(row)
    if len(states) != 52 or any(s["rates"]["all"][-1] is None for s in states.values()):
        raise ValueError("Incomplete 2023 regional coverage")
    for site in SITES:
        if None in states["US"]["rates"][site]:
            raise ValueError(f"Incomplete national history for {site}")
    if states["PA"]["rates"]["all"][-1] != 461.3 or states["US"]["count"]["all"][-1] != 1941540:
        raise ValueError("Unexpected USCS release values")
    available = sum(r is not None for state in states.values() for series in state["rates"].values() for r in series)
    missing = [(code, YEARS[i]) for code, s in states.items() for i, r in enumerate(s["rates"]["all"]) if r is None]
    expected_gaps = [("MS", year) for year in range(1999, 2003)] + [("SD", 1999), ("SD", 2000)]
    if available != 24248 or missing != expected_gaps:
        raise ValueError("Review the annual incidence coverage before publishing")
    print(available, "published annual estimates across", len(SITES), "categories")
    print("All-site gaps", missing)
    return {
        "source": LANDING,
        "years": YEARS,
        "sites": [{"id": key, "name": value} for key, value in SITES.items()],
        "states": states,
    }


def collect_counties(archive):
    result = {code: {} for code in CODES}
    seen = set()
    published = 0
    for row in rows(archive, "BYAREA_COUNTY.TXT"):
        if row["YEAR"] != "2019-2023":
            raise ValueError("Unexpected county pooling interval")
        state = row["STATE"]
        match = re.fullmatch(r"([A-Z]{2}): (.+?) \(([0-9]{5})\)(?: -.*)?", row["AREA"])
        if not match or match[1] != state:
            raise ValueError(f"Unrecognized county {row['AREA']}")
        _, name, fips = match.groups()
        if fips.endswith("999") or name == "Unknown" or row["POPULATION"] == "0":
            continue
        if fips[:2] != STATE_FIPS[state] or fips[2:] == "000":
            raise ValueError(f"Invalid geographic code for {state} {fips}")
        area = result[state].setdefault(fips, {"name": name, "fips": fips, "rates": {}, "ci": {}})
        site = SITE_IDS[row["SITE"]]
        if (fips, site) in seen or area["name"] != name:
            raise ValueError(f"Duplicate county or cancer type {fips} {site}")
        seen.add((fips, site))
        rate, _, interval = extract(row)
        area["rates"][site] = rate
        area["ci"][site] = interval
        published += rate is not None
    if result["PA"]["42003"]["rates"]["all"] != 466.3:
        raise ValueError("Unexpected Allegheny County rate")
    for code, areas in result.items():
        if not areas or any(set(area["rates"]) != set(SITES) for area in areas.values()):
            raise ValueError(f"Incomplete county records for {code}")
    locations = [row for areas in result.values() for row in areas.values()]
    if len(locations) != 3142 or len({area["fips"] for area in locations}) != len(locations):
        raise ValueError("Unexpected or duplicate county identifiers")
    if published != 33947 or sum(area["rates"]["all"] is not None for area in locations) != 3131:
        raise ValueError("Review the pooled county coverage before publishing")
    print(len(locations), "counties or equivalents,", published,
          "published rates,", len(seen) - published, "suppressed or unavailable")
    return {code: sorted(areas.values(), key=lambda r: r["name"]) for code, areas in result.items()}


def write(path, result, check):
    body = json.dumps(result, allow_nan=False, separators=(",", ":")).encode() + b"\n"
    if check:
        if path.read_bytes() != body:
            raise ValueError(f"{path.name} differs from the CDC source")
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body)
    print(f"{path.name} {len(body):,} bytes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    with ZipFile(archive_path()) as archive:
        write(OUTPUT, collect(archive), args.check)
        write(COUNTIES, collect_counties(archive), args.check)


if __name__ == "__main__":
    main()
