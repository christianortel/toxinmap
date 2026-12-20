"""Reproduce the screening-table portion of human-effects.ts from pinned public workbooks."""

import argparse
import hashlib
import json
from pathlib import Path
import re
from collections import defaultdict

import openpyxl

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "src/data/human-effects.ts"
DIVIDER = "// Generated tables follow. See scripts/etl/build-human-effects.py."
EPA_SHA = "429d6c929d3ee81a99996e92f391146425b27b2ff0c9c8849260fea26206497d"
OEHHA_SHA = "d084c22cda0d1add009a1ab5405007d48468dbf8f4c1f22f7490a524ff3e624a"
EPA_URL = "https://19january2021snapshot.epa.gov/toxics-release-inventory-tri-program/tri-supplemental-documentation_.html"
OEHHA_URL = "https://oehha.ca.gov/proposition-65/proposition-65-list"

# These are broad associations. A body-system flag cannot establish a diagnosis,
# an effect in humans specifically, or the dose at which it occurred.
ENDPOINTS = {
    "NEUROLOGICAL": "the nervous system",
    "RESPIRATORY": "the lungs and airways",
    "DEVELOPMENTAL": "growth and development",
    "REPRODUCTIVE": "reproduction",
    "CARDIOVASCULAR": "the heart and blood vessels",
    "HEMATOLOGICAL": "blood cells or clotting",
    "HEPATIC": "the liver",
    "RENAL": "the kidneys",
    "IMMUNOLOGICAL": "the immune system",
    "ENDOCRINE": "hormone regulation",
    "GASTROINTESTINAL": "the digestive tract",
    "MUSCULOSKELETAL": "muscles and bones",
    "DERMAL": "the skin",
    "OCULAR": "the eyes",
    "METABOLIC": "metabolism",
    "BODY_WEIGHT": "body weight",
}


def workbook(path, expected):
    if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f"Unexpected source edition at {path}. Review before updating.")
    return openpyxl.load_workbook(path, data_only=True).active


def series(items):
    if len(items) == 1:
        return items[0]
    if len(items) == 2:
        return " and ".join(items)
    return ", ".join(items[:-1]) + ", and " + items[-1]


def render(epa, california):
    data = json.loads((ROOT / "src/data/chemical-index.json").read_text("utf8"))
    inventory = {entry["id"]: entry for entry in data["dictionary"]}
    header = OUTPUT.read_text("utf8").split(DIVIDER)[0].rstrip()
    notes = re.findall(r'note\(\s*"([^"]+)"', header)
    matched = [key for ids in notes for key in ids.split()]
    assert len(set(matched)) == len(matched) and set(matched) <= inventory.keys()
    assert len(notes) == header.count('note(\n') and "http://" not in header
    manual = set(matched)

    rows = iter(workbook(epa, EPA_SHA).values)
    columns = next(rows)
    table = {}
    for row in rows:
        if not row[1]:
            continue
        key = str(row[1]).strip()
        # The archive duplicates 1-bromopropane. Its first entry is blank.
        if key in table and not (key == "106-94-5" and row[0] == "1-BROMOPROPANE" and not table[key]):
            raise ValueError(f"Unexpected duplicate TRI ID {key}")
        table[key] = [name for code, name in ENDPOINTS.items() if row[columns.index(code)] == "X"]

    # The downloadable CSV loses strikethrough formatting for withdrawn entries.
    # Check the text and the Excel cell formatting. Only exact cancer flags are used.
    listed = {}
    for row in workbook(california, OEHHA_SHA).iter_rows(min_row=13):
        name, endpoint, _, cas = row[:4]
        if (not cas.value or str(endpoint.value).strip() != "cancer"
                or name.font.strike or endpoint.font.strike or cas.font.strike
                or "delist" in str(name.value).lower()):
            continue
        listed[str(cas.value).strip()] = str(name.value).strip()

    groups = defaultdict(list)
    counts = defaultdict(int)
    for key, chem in sorted(inventory.items()):
        if key in manual:
            continue
        assert not chem["combined"], f"Combined metal requires a reviewed note: {key}"
        cas = chem["cas"]
        effects = table.get(cas)
        if effects:
            scope = " for some forms in this group" if cas.startswith("N") else ""
            summary = "EPA flags possible effects on " + series(effects[:3]) + scope + "."
            summary += " Evidence can vary by dose, exposure route and duration."
            groups[("EPA · TRI-CHIP (2017)", EPA_URL, summary)].append(key)
            counts["EPA"] += 1
        elif cas in listed and re.fullmatch(r"\d+-\d{2}-\d", cas):
            # Preserve grade and form restrictions in the original listing name.
            name = listed[cas]
            summary = f"California lists {name} as a cancer hazard. Individual risk depends on dose, exposure route and duration."
            groups[("California · OEHHA", OEHHA_URL, summary)].append(key)
            counts["OEHHA"] += 1

    result = [header, "", DIVIDER]
    for (source, url, text), ids in sorted(groups.items()):
        result.append("note(")
        for value in (" ".join(ids), source, url, text):
            result.append("  " + json.dumps(value, ensure_ascii=False) + ",")
        result.append(");")
    covered = manual.union(*groups.values())
    assert len(covered) == len(manual) + sum(counts.values())
    mass = sum((row[0] / (453592.37 if chem["unit"] == "Grams" else 1000))
               for row, chem in zip(data["national"], data["dictionary"], strict=True)
               if chem["id"] in covered)
    print(f"{len(manual)} reviewed, {dict(counts)}, {len(covered)}/{len(inventory)} categories")
    print(f"{mass / data['meta']['pounds']:.5%} of 2024 reported mass")
    print("Missing:", " ".join(sorted(inventory.keys() - covered)))
    return "\n".join(result) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("epa", type=Path)
    parser.add_argument("california", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = render(args.epa, args.california)
    if args.check:
        if OUTPUT.read_text("utf8") != output:
            raise SystemExit("Generated screening notes are stale")
    else:
        OUTPUT.write_text(output, encoding="utf8", newline="\n")
