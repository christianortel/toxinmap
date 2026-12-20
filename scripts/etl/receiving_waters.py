"""Join the 2024 TRI Basic Plus Form R stream disclosures to ToxinMap filings."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import urllib.request
import zipfile
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path

SOURCE = "https://www.epa.gov/toxics-release-inventory-tri-program/tri-basic-plus-data-files-calendar-years-1987-present"
DOWNLOAD = "https://www.epa.gov/system/files/other-files/2026-12/us_2024_1.zip"
DIGEST = "04b1e19daa7e4844ae6bdaf6de2d198024037db25c28e949f5ff2f909bd97e97"
FOLDER = Path("scripts/etl/raw/epa-tri")
BASIC = FOLDER / "tri_basic_2024_US.csv"
PLUS = FOLDER / "receiving_2024_US.zip"
OUTPUT = Path("public/data/receiving.json")
GRAMS_PER_POUND = Decimal("453.59237")
TOLERANCE = Decimal("0.0005")  # Basic rounds its filing totals to thousandths.


def read_filings():
    atlas = json.loads(Path("src/data/chemical-index.json").read_text(encoding="utf8"))
    digest = hashlib.sha256(BASIC.read_bytes()).hexdigest()
    assert digest == atlas["meta"]["sourceSha256"] and atlas["meta"]["year"] == 2024
    categories = {c["fullName"]: c for c in atlas["dictionary"]}
    docs = {}
    with BASIC.open(encoding="utf8", newline="") as source:
        rows = csv.reader(source)
        header = next(rows)
        assert header[35] == "36. DOC_CTRL_NUM" and header[52] == "53. 5.3 - WATER"
        for row in rows:
            amount = Decimal(row[52])
            if not amount:
                continue
            site, doc, tri, cas, unit = row[1], row[35], row[38], row[39], row[49]
            chemical = categories[row[36]]
            assert row[0] == "2024" and amount > 0 and doc not in docs
            assert unit == chemical["unit"] and unit in ("Grams", "Pounds")
            docs[doc] = (site, tri, cas, unit, chemical["id"], amount)
    return digest, docs


def join_streams(docs):
    # Positive filing records only. Never infer a receiving stream from another
    # chemical, facility proximity or an unmatched revision of a submission.
    unmatched = docs.copy()
    totals = defaultdict(lambda: defaultdict(Counter))
    stats = Counter()
    with zipfile.ZipFile(PLUS) as archive, archive.open("US_1a_2024.txt") as source:
        header = source.readline().decode().split("\t")
        assert header[77] == "78. DOCUMENT CONTROL NUMBER"
        assert header[180] == "181. TOTAL SURFACE WATER DISCHARGE"
        for pos, letter in enumerate("ABCDEFGHI"):
            i = 125 + 6 * pos
            assert header[i].endswith(f"DISCHARGES TO STREAM {letter} - STREAM NAME")
            assert header[i + 3].endswith(f"TOTAL DISCHARGES TO STREAM {letter}")
        for line in source:
            # Basic Plus uses tab separators, with literal quote characters.
            row = line.rstrip(b"\r\n").split(b"\t")
            assert len(row) > 180 and row[1] == b"2024"
            doc = row[77].decode()
            if doc not in docs:
                continue
            site, tri, cas, unit, slug, basic_total = unmatched.pop(doc)
            assert (row[8].decode(), row[79].decode(), row[78].decode()) == (site, tri, cas)
            plus_total = Decimal(row[180].decode())
            assert abs(plus_total - basic_total) <= TOLERANCE and int(row[179]) <= 9
            # Use EPA's stream totals, which already resolve range codes.
            parts = Decimal(0)
            for i in range(125, 179, 6):
                value = Decimal((row[i + 3] or b"0").decode())
                if not value:
                    continue
                assert value > 0
                parts += value
                name = " ".join(row[i].decode("cp1252").upper().split())
                if name in {"", "UNKNOWN", "NA", "N/A", "-"}:
                    stats["unknownRows"] += 1
                    continue
                totals[site][name][slug] += value / GRAMS_PER_POUND if unit == "Grams" else value
                stats["retainedRows"] += 1
                stats["rangeEstimates"] += bool(row[i + 2])
            assert parts == plus_total, f"Truncated or inconsistent filing {doc}"
    stats["unmatchedFilings"] = len(unmatched)
    stats["matchedFilings"] = len(docs) - len(unmatched)
    return totals, stats


def validate_sites(sites):
    """Check displayed amounts against positive site/chemical pairs in the globe."""
    snapshot = json.loads(Path("public/data/tri-facilities.json").read_text(encoding="utf8"))
    expected = {}
    for row in snapshot["rows"]:
        for i in range(11, len(row), 7):
            if row[i + 4] > 0:
                chemical = snapshot["dictionary"][row[i]]
                divisor = 453592.37 if chemical["unit"] == "Grams" else 1000
                expected[(row[0], chemical["id"])] = row[i + 4] / divisor
    matched = Counter()
    for site, descriptions in sites.items():
        for entry in descriptions:
            for slug, pounds in entry["chemicals"].items():
                assert pounds > 0
                matched[site, slug] += pounds
    assert len(expected) == 9883 and len(matched) == 9748
    # Basic rounds each filing separately, with some pairs having two filings.
    for pair, amount in matched.items():
        assert abs(amount - expected[pair]) <= 0.001001, (pair, amount, expected[pair])
    return {"waterPairs": len(expected), "matchedPairs": len(matched)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    basic_hash, docs = read_filings()
    if not PLUS.exists():
        urllib.request.urlretrieve(DOWNLOAD, PLUS)
    assert hashlib.sha256(PLUS.read_bytes()).hexdigest() == DIGEST, "Unexpected Basic Plus revision"
    totals, stats = join_streams(docs)
    sites = {
        site: [
            {"name": name, "chemicals": {slug: float(amount) for slug, amount in amounts.items()}}
            for name, amounts in sorted(streams.items())
        ] for site, streams in totals.items()
    }
    assert len(docs) == 9912 and stats["matchedFilings"] == 9786
    assert totals["04694GRGPCMILLA"]["SAINT CROIX RIVER"]["methanol"] == 17660
    assert "DELAWARE RIVER" in totals["08066MBLLCBILLI"]
    assert totals["06108PRTTW400MA"]["PEWTERPOT BROOK"]["nickel"] == 6
    assert totals["06108PRTTW400MA"]["WILLOW BROOK"]["nickel"] == 7
    meta = {
        "schema": 1, "year": 2024, "sourceUrl": SOURCE, "downloadUrl": DOWNLOAD,
        "sourceSha256": DIGEST, "basicSha256": basic_hash, **stats, **validate_sites(sites),
        "waterFacilities": len({doc[0] for doc in docs.values()}),
        "sites": len(sites), "siteStreams": sum(map(len, sites.values())),
    }
    data = json.dumps({"meta": meta, "sites": sites}, sort_keys=True, separators=(",", ":"))
    if args.check:
        assert OUTPUT.read_text() == data, "Receiving stream snapshot has changed"
    else:
        OUTPUT.parent.mkdir(exist_ok=True, parents=True)
        OUTPUT.write_text(data, encoding="ascii")
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
