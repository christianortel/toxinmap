"""Build offline, named-receiver-only 2024 routes. Reproduction notes in docs/RIVERS.md."""
import argparse
from collections import Counter
from functools import lru_cache
from hashlib import sha256
from itertools import pairwise
import json
import math
from pathlib import Path
import re
import sqlite3

from shapely import LineString, from_wkb, line_merge

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "public" / "data"
DEFAULT_DB = ROOT / ".local" / "river" / "enhd_nhdplusatts.gpkg"
DOI = "https://doi.org/10.5066/P13IRYTB"
EARTH_MI = 3958.76
MAX_SNAP_MI = 3
MAX_ROUTE_MI = 100
MAX_JOIN_MI = 0.01
TOLERANCE = 0.00016  # less than 18 m north/south
TABLE = "enhd_nhdplusatts"
ALLOWED = {334, 336, 460, 558}  # connector, canal/ditch, stream/river, artificial path


@lru_cache(maxsize=None)
def normalized(name):
    """Conservative equality. Never promote a tributary or unnamed outlet to its parent."""
    if not name:
        return ""
    name = name.upper().strip().replace("'", "").replace(".", "")
    name = re.sub(r"\s*-\s*\d{8,14}(?:-\d+)*$", "", name)
    name = re.sub(r"^ST ", "SAINT ", name)
    name = re.sub(r" (CR|CRK|CK)$", " CREEK", name)
    name = re.sub(r" (R|RIV)$", " RIVER", name)
    if re.search(r"\b(UN-?NAMED|UNKNOWN|UNIDENTIFIED|TRIBUTARY|POND|OCEAN|SEA)\b", name):
        return ""
    return " ".join(name.split())


def miles(a, b):
    x1, y1 = a
    x2, y2 = b
    h = (math.sin(math.radians(y2 - y1) / 2) ** 2
         + math.cos(math.radians(y1)) * math.cos(math.radians(y2))
         * math.sin(math.radians(x2 - x1) / 2) ** 2)
    return 2 * EARTH_MI * math.asin(math.sqrt(h))


def encode(points):
    """1e-5 degree polyline signed delta encoding, latitude then longitude."""
    result = []
    prev = [0, 0]
    for x, y in points:
        for i, n in enumerate((round(y * 1e5), round(x * 1e5))):
            delta = n - prev[i]
            prev[i] = n
            bits = (delta << 1) ^ (delta >> 31)
            while bits >= 32:
                result.append(chr((bits & 31 | 32) + 63))
                bits >>= 5
            result.append(chr(bits + 63))
    return "".join(result)


def nearest(site, coords):
    """Project to a local tangent plane, minimizing the gap to the actual line."""
    x, y = site
    scale = math.cos(math.radians(y))
    best = (math.inf, None)
    for i, ((ax, ay), (bx, by)) in enumerate(pairwise(coords)):
        dx, dy = (bx - ax) * scale, by - ay
        norm = dx * dx + dy * dy
        if not norm:
            continue
        t = max(0, min(1, ((x - ax) * scale * dx + (y - ay) * dy) / norm))
        p = ax + t * (bx - ax), ay + t * dy
        gap = miles(site, p)
        if gap < best[0]:
            best = gap, [p] + coords[i + 1:]
    return best


def coordinates(geom):
    # OGC GeoPackage binary header length varies with its optional envelope.
    if geom[:2] != b"GP":
        raise ValueError("Unknown geometry format")
    envelope = (geom[3] >> 1) & 7
    line = from_wkb(geom[8 + (0, 32, 48, 48, 64)[envelope]:])
    if line.geom_type == "MultiLineString":
        line = line_merge(line, directed=True)
    if line.geom_type != "LineString":
        return []
    return list(line.coords)


def limited(points):
    """Clip by actual along-river distance, before display simplification."""
    length = 0
    for i, (a, b) in enumerate(pairwise(points)):
        step = miles(a, b)
        if step and length + step >= MAX_ROUTE_MI:
            frac = (MAX_ROUTE_MI - length) / step
            return points[:i+1] + [tuple(v + (w-v) * frac for v, w in zip(a, b))]
        length += step
    return points


def make_routes(db, locations, reports):
    stats = Counter()
    rows = []
    # The national distribution has a spatial index and no index on COMID.
    fids = dict(db.execute(f"SELECT CAST(comid AS INTEGER), fid FROM {TABLE}"))

    @lru_cache(maxsize=25000)
    def feature(comid):
        fid = fids.get(comid)
        if fid is None:
            return None
        downstream, fcode, geom = db.execute(
            f"SELECT tocomid, fcode, geom FROM {TABLE} WHERE fid=?", [fid]
        ).fetchone()
        if not fcode or int(fcode) // 100 not in ALLOWED or not geom:
            return None
        coords = coordinates(geom)
        if len(coords) < 2:
            return None
        return downstream, coords

    def trace(start, path):
        seen = {start}
        to_id = feature(start)[0]
        length = sum(miles(a, b) for a, b in pairwise(path))
        while to_id and length < MAX_ROUTE_MI:
            if to_id in seen:
                stats["cycle"] += 1
                break
            seen.add(to_id)
            link = feature(to_id)
            if not link:
                stats["unsupported link"] += 1
                break
            to_id, coords = link
            gap = miles(path[-1], coords[0])
            if gap > MAX_JOIN_MI:
                stats["disconnected"] += 1
                break
            length += gap + sum(miles(a, b) for a, b in pairwise(coords))
            path.extend(coords if gap else coords[1:])
        return limited(path)

    for site, discharges in sorted(reports.items()):
        x, y = locations[site]
        dy = math.degrees(MAX_SNAP_MI / EARTH_MI) + 0.0001
        dx = dy / math.cos(math.radians(y + dy))
        candidates = list(db.execute(
            f"""SELECT f.comid, f.gnis_name FROM rtree_{TABLE}_geom r
                CROSS JOIN {TABLE} f ON r.id=f.fid
                WHERE r.maxx>=? AND r.minx<=? AND r.maxy>=? AND r.miny<=?
                AND f.gnis_name IS NOT NULL ORDER BY f.comid""",
            (x - dx, x + dx, y - dy, y + dy),
        ))
        for discharge in sorted(discharges, key=lambda row: row["name"]):
            receiving = discharge["name"]
            key = normalized(receiving)
            if not key:
                stats["no usable name"] += 1
                continue
            best = None
            for comid, name in candidates:
                if normalized(name) != key:
                    continue
                match = feature(comid)
                if not match:
                    continue
                gap, path = nearest((x, y), match[1])
                if gap <= MAX_SNAP_MI and (best is None or gap < best[0]):
                    best = gap, comid, name, path
            if best is None:
                stats["no nearby name match"] += 1
                continue
            gap, start, name, path = best
            downstream = trace(start, path)
            if len(downstream) < 2:
                stats["at terminal"] += 1
                continue
            route = LineString(downstream).simplify(TOLERANCE, preserve_topology=False)
            if route.length < 0.0002:
                stats["at terminal"] += 1
                continue
            rows.append([site, receiving, name, round(gap, 5), encode(route.coords)])
    print(dict(stats))
    return rows


def read(filename):
    return json.loads((DATA / filename).read_bytes())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", default=DEFAULT_DB, type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    reports = read("receiving.json")["sites"]
    locations = {row[0]: (row[8], row[7]) for row in read("tri-facilities.json")["rows"]}
    with sqlite3.connect(args.db.resolve().as_uri() + "?mode=ro&immutable=1", uri=True) as db:
        if db.execute("SELECT srs_id FROM gpkg_geometry_columns WHERE table_name=?", [TABLE]).fetchone()[0] not in (4269, 4326):
            raise ValueError("Expected NAD83 or WGS84 geographic coordinates")
        rows = make_routes(db, locations, reports)
    meta = dict(schema=1, year=2024, source=DOI, maxSnapMiles=MAX_SNAP_MI, maxRouteMiles=MAX_ROUTE_MI,
                routes=len(rows), facilities=len({r[0] for r in rows}))
    result = json.dumps(dict(meta=meta, rows=rows), separators=(",", ":")).encode("utf-8") + b"\n"
    print(meta, len(result), "bytes", sha256(result).hexdigest())
    target = DATA / "river-routes.json"
    if args.check:
        if result != target.read_bytes():
            raise SystemExit("The river snapshot differs from the generated data")
    else:
        target.write_bytes(result)


if __name__ == "__main__":
    main()
