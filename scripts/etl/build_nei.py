"""Compact EPA's facility-level 2023 NEI into an on-demand browser lookup."""

import argparse
import csv
import hashlib
import io
import json
import math
from collections import Counter
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / ".local/nei/facility.zip"
URL = ("https://gaftp.epa.gov/air/nei/2023/data_summaries/"
       "eis_report_38234_2023NEI_facility_summary_21jul2026.zip")
SHA256 = "b938b10ecb83acfac37ebefc1a4d86b383144ee6f473cd0902d6b0343d6cffcd"
OUTPUT = ROOT / "public/data/nei/2023.json"
CODES = ["PM25-PRI", "PM10-PRI", "CO", "SO2", "NOX", "VOC", "NH3", "7783064", "NO3", "SO4", "EC", "OC"]
INDEX = {code: i + 4 for i, code in enumerate(CODES)}


def get_input():
    if not SOURCE.is_file():
        SOURCE.parent.mkdir(parents=True, exist_ok=True)
        with urlopen(URL, timeout=120) as download:
            raw = download.read()
        if hashlib.sha256(raw).hexdigest() != SHA256:
            raise ValueError("Unexpected 2023 facility summary. Check the edition before updating")
        SOURCE.write_bytes(raw)
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != SHA256:
        raise ValueError("Expected EPA report 38234, July 2026 edition")


def site_name(raw):
    # Preserve source spelling, removing padding and control characters.
    text = raw.encode("latin-1")
    try:
        name = text.decode("utf-8")
    except UnicodeDecodeError:
        name = text.decode("cp1252", errors="replace")
    return " ".join(name.split())


def collect():
    sites = {}
    flags = {}
    skipped = Counter()
    totals = Counter()
    with ZipFile(SOURCE) as archive, archive.open("emis_sum_fac_38234.csv") as stream:
        records = csv.reader(io.TextIOWrapper(stream, encoding="latin-1", newline=""))
        header = next(records)
        if [header[i] for i in (6, 11, 15, 16, 23, 27, 28)] != [
            "eis facility id", "site name", "site latitude", "site longitude",
            "pollutant code", "total emissions", "emissions uom",
        ]:
            raise ValueError("Unexpected EPA column layout")
        for row in records:
            code = row[23]
            if code not in INDEX:
                continue
            if (row[21], row[22], row[29]) != ("A", "R", "2023NEI"):
                raise ValueError("Expected routine annual 2023 NEI emissions")
            if row[28] != ("LB" if code == "7783064" else "TON"):
                raise ValueError(f"Unexpected {code} unit {row[28]}")
            pounds = float(row[27]) * (2000 if row[28] == "TON" else 1)
            if pounds <= 0:
                skipped["nonpositive"] += 1
                continue
            if not math.isfinite(pounds):
                raise ValueError("Nonfinite emissions")
            if not row[15] or not row[16] or not row[11].strip():
                skipped["missing_location_or_site"] += 1
                continue
            site_id = int(row[6])
            lat, lng = float(row[15]), float(row[16])
            if not (-90 <= lat <= 90 and -180 <= lng <= 180) or (lat == 0 and lng == 0):
                skipped["invalid_location"] += 1
                continue
            if site_id not in sites:
                sites[site_id] = [site_id, site_name(row[11]), lat, lng] + [0] * len(CODES)
            site = sites[site_id]
            if site[2] != lat or site[3] != lng or site[INDEX[code]]:
                raise ValueError(f"Duplicate or inconsistent facility {site_id}, {code}")
            value = float(f"{pounds:.6g}")
            site[INDEX[code]] = int(value) if value.is_integer() else value
            if row[33] != "No":
                if row[33] not in ("Low", "High", "National"):
                    raise ValueError(f"Unknown EPA outlier flag {row[33]}")
                flags[f"{site_id}-{code}"] = row[33]
            totals[code] += 1
    print("Excluded rows", dict(skipped))
    if len(sites) < 90000 or set(totals) != set(CODES):
        raise ValueError("Incomplete NEI export")
    print(len(sites), "sites,", sum(totals.values()), "positive facility-pollutant estimates", dict(totals))
    rows = sorted(sites.values(), key=lambda site: (site[2], site[0]))
    for row in rows:
        while not row[-1]:
            row.pop()
    print(len(flags), "EPA outlier flags retained")
    return {"schema": 1, "year": 2023, "codes": CODES, "flags": flags, "rows": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    get_input()
    payload = json.dumps(collect(), allow_nan=False, ensure_ascii=False, separators=(",", ":")).encode() + b"\n"
    if len(payload) >= 24_000_000:
        raise ValueError("File too large for a single asset")
    if args.check:
        if OUTPUT.read_bytes() != payload:
            raise ValueError("NEI index differs from source")
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_bytes(payload)
    print(f"{len(payload):,} bytes")


if __name__ == "__main__":
    main()
