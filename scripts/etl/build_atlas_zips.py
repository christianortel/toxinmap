"""Build a local ZIP-area point index for ToxinMap. No user query is sent out."""
from __future__ import annotations

import argparse
import csv
import io
import json
import re
import urllib.request
import zipfile
from pathlib import Path

SOURCE = "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_zcta_national.zip"
CACHE = Path(".local/2024_Gaz_zcta_national.zip")
OUTPUT = Path("public/data/zip-points.json")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not CACHE.is_file():
        CACHE.parent.mkdir(exist_ok=True, parents=True)
        urllib.request.urlretrieve(SOURCE, CACHE)
    points = {}
    with zipfile.ZipFile(CACHE) as archive:
        with archive.open("2024_Gaz_zcta_national.txt") as src:
            rows = csv.reader(io.TextIOWrapper(src, encoding="utf-8"), delimiter="\t")
            header = [value.strip() for value in next(rows)]
            assert header[0] == "GEOID" and header[-2:] == ["INTPTLAT", "INTPTLONG"]
            for row in rows:
                code = row[0]
                lat, lng = map(float, row[-2:])
                assert code.isdigit() and len(code) == 5 and code not in points
                assert -90 <= lat <= 90 and -180 <= lng <= 180
                points[code] = [lat, lng]
    assert len(points) > 33000 and "00601" in points and "77002" in points
    serialized = json.dumps(points, separators=(",", ":"), sort_keys=True)
    if args.check:
        assert OUTPUT.read_text() == serialized
    else:
        OUTPUT.parent.mkdir(exist_ok=True, parents=True)
        OUTPUT.write_text(serialized)
    print(f"Verified {len(points):,} Census ZCTA representative points.")
    town_source = SOURCE.replace("_zcta_", "_place_")
    town_cache = CACHE.with_name("2024_Gaz_place_national.zip")
    if not town_cache.is_file():
        urllib.request.urlretrieve(town_source, town_cache)
    places = []
    with zipfile.ZipFile(town_cache) as archive:
        raw = archive.read("2024_Gaz_place_national.txt")
        try:
            contents = raw.decode("utf-8")
        except UnicodeDecodeError:
            contents = raw.decode("latin-1")
        rows = csv.reader(io.StringIO(contents), delimiter="\t")
        header = [value.strip() for value in next(rows)]
        assert header[3] == "NAME" and header[-2:] == ["INTPTLAT", "INTPTLONG"]
        for row in rows:
            name = re.sub(r" (city|town|village|CDP|borough|comunidad|zona urbana)$", "", row[3])
            lat, lng = map(float, row[-2:])
            assert -90 <= lat <= 90 and -180 <= lng <= 180
            places.append([name, row[0], lat, lng])
    assert len(places) > 32000
    town_file = OUTPUT.with_name("us-places.json")
    serialized = json.dumps(places, separators=(",", ":"))
    if args.check:
        assert town_file.read_text() == serialized
    else:
        town_file.write_text(serialized)
    print(f"Verified {len(places):,} Census places.")


if __name__ == "__main__":
    main()
