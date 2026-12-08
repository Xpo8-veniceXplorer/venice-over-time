"""Measure the 1808 parcel vectors against ARPAV building outlines today, by production area.

Each check compares one EPFL 1808 building polygon with the ARPAV (CTRN) building
units it still matches. The offset is the translation that best overlays the two
outlines. Only matches with intersection-over-union of at least 0.8, and no second
solution as good elsewhere, count as unchanged. The match must also fit the 1808
outline better than any other 1808 building nearby. Each held-out house must agree
within 1.5 m with a registration of the other 1808 buildings within 25 m of it against
the other ARPAV buildings there, which rules out a similar neighbour standing in for a
rebuilt house. The search starts from offsets up to 8 m on each axis and can follow a
larger one, but it can also miss a large offset. Ordinary houses,
drawn in a fixed hash order, are the held-out checks. Churches and campanili are
measured separately: the EPFL alignment used unchanged landmarks, so they may be
among its controls.

    uv run --with 'shapely==2.2.0' --with 'pyproj==3.8.0' --with numpy \\
      python scripts/measure-1808-residuals.py --cache <dir> [--epfl-dir <dir>]

It prints the `parcels1808` entries recorded in research/data/survey-residuals.json.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import re
import sys
import time
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlencode
from urllib.error import URLError
from urllib.request import Request, urlopen

import numpy as np
from pyproj import Transformer
from shapely import contains_xy, transform, unary_union
from shapely.affinity import translate
from shapely.geometry import MultiPolygon, Polygon, box, shape
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parents[1]
RELEASE = "https://raw.githubusercontent.com/epfl-timemachine/venice-1808-landregister/15dafe2f9d72bbcc4b6bec59f54ea1b95fa5c717/"
FILES = {
    "venice_1808_landregister_geometries.geojson": "144775c748b0bac22b7388ad603f8c5d0dc9513f31e99f2b46a4215fb5aacc8d",
    "venice_1808_landregister_textual_entries.json": "94573eeb1715d895cc425f854b4570fa74a14bfa2ea8d5c604a6212c7d735f2e",
}
WMS = "https://gaia.arpa.veneto.it/geoserver/wms"
KML = "{http://www.opengis.net/kml/2.2}"
LANDMARK = {"CHIESA", "CAMPANILE"}
NOT_ORDINARY = LANDMARK | {"SCUOLA", "PALAZZO", "MONASTERO", "CONVENTO", "ORATORIO", "SACRESTIA",
                           "TEATRO", "SINAGOGA", "OSPIZIO", "CASERMA", "FABBRICA"}
MIN_IOU, CHECKS, ATTEMPTS = 0.8, 20, 200
FABRIC, SEARCH, CELL, AGREE, COVER = 25.0, 10.0, 0.25, 1.5, 500.0
STARTS = [(dx, dy) for dx in (-8, -4, 0, 4, 8) for dy in (-8, -4, 0, 4, 8)]
TO_UTM = Transformer.from_crs(4326, 32633, always_xy=True)
TO_LONLAT = Transformer.from_crs(32633, 4326, always_xy=True)


def utm(geometry):
    return transform(shape(geometry), lambda a: np.column_stack(TO_UTM.transform(a[:, 0], a[:, 1]))).buffer(0)


def release_file(name, directory):
    path = directory / name if directory else None
    raw = path.read_bytes() if path and path.exists() else urlopen(RELEASE + name, timeout=120).read()
    if hashlib.sha256(raw).hexdigest() != FILES[name]:
        raise ValueError(f"Unexpected EPFL file {name}")
    return json.loads(raw)


def ctrn_units(point, radius, cache):
    """ARPAV building units in a square around a point, from the WMS KML output at about 0.25 m per pixel."""
    lon, lat = TO_LONLAT.transform(point.x, point.y)
    west, south = TO_LONLAT.transform(point.x - radius, point.y - radius)
    east, north = TO_LONLAT.transform(point.x + radius, point.y + radius)
    size = min(2048, max(256, int(2 * radius / 0.25)))
    query = urlencode(dict(service="WMS", version="1.1.1", request="GetMap", layers="geonode:v_edifici", styles="",
                           srs="EPSG:4326", bbox=",".join(f"{v:.7f}" for v in (west, south, east, north)),
                           width=size, height=size, format="application/vnd.google-earth.kml+xml"))
    url = f"{WMS}?{query}"
    path = cache / (hashlib.sha1(url.encode()).hexdigest() + ".kml")
    if not path.exists():
        request = Request(url, headers={"User-Agent": "VeniceOverTime/1.0"})
        for attempt in range(3):
            try:
                path.write_bytes(urlopen(request, timeout=120).read())
                break
            except (URLError, TimeoutError):
                if attempt == 2:
                    raise
        time.sleep(0.2)
    units = {}
    for placemark in ET.parse(path).getroot().iter(KML + "Placemark"):
        identifier = int(re.search(r"idedi</span>:</strong> <span class=\"atr-value\">(\d+)<", placemark.find(KML + "description").text)[1])
        rings = lambda polygon, tag: [[tuple(map(float, c.split(",")[:2])) for c in r.text.split()]
                                      for r in polygon.iterfind(f"{KML}{tag}/{KML}LinearRing/{KML}coordinates")]
        parts = [Polygon(rings(p, "outerBoundaryIs")[0], rings(p, "innerBoundaryIs")) for p in placemark.iter(KML + "Polygon")]
        if parts:
            units[identifier] = utm(MultiPolygon(parts).__geo_interface__)
    if not units:
        raise ValueError(f"No ARPAV units returned near {lon:.6f}, {lat:.6f}")
    return units


def iou(a, b):
    return a.intersection(b).area / a.union(b).area


def solve(polygon, units, start):
    """Translate the 1808 outline onto the ARPAV units it covers, then refine the overlap."""
    sx, sy = start
    chosen = ()
    for _ in range(8):
        moved = translate(polygon, sx, sy)
        chosen = tuple(sorted(k for k, unit in units.items() if unit.intersection(moved).area >= 0.6 * unit.area))
        if not chosen:
            return None
        union = unary_union([units[k] for k in chosen])
        nx, ny = union.centroid.x - polygon.centroid.x, union.centroid.y - polygon.centroid.y
        if abs(nx - sx) < 0.01 and abs(ny - sy) < 0.01:
            break
        sx, sy = nx, ny
    best = (iou(translate(polygon, sx, sy), union), sx, sy)
    for step in (1.0, 0.5, 0.25, 0.1):
        improved = True
        while improved:
            improved = False
            for dx, dy in ((step, 0), (-step, 0), (0, step), (0, -step)):
                value = iou(translate(polygon, best[1] + dx, best[2] + dy), union)
                if value > best[0] + 1e-9:
                    best, improved = (value, best[1] + dx, best[2] + dy), True
    return best[0], best[1], best[2], chosen


def radius(polygon):
    half = max(polygon.bounds[2] - polygon.bounds[0], polygon.bounds[3] - polygon.bounds[1]) / 2
    return max(half + 25, FABRIC + SEARCH + 5)


def overlay(polygon, target):
    """Best intersection-over-union of a polygon moved onto a target, starting from centroid alignment."""
    best = (0.0, target.centroid.x - polygon.centroid.x, target.centroid.y - polygon.centroid.y)
    best = (iou(translate(polygon, best[1], best[2]), target), best[1], best[2])
    for step in (1.0, 0.5, 0.25):
        improved = True
        while improved:
            improved = False
            for dx, dy in ((step, 0), (-step, 0), (0, step), (0, -step)):
                value = iou(translate(polygon, best[1] + dx, best[2] + dy), target)
                if value > best[0] + 1e-9:
                    best, improved = (value, best[1] + dx, best[2] + dy), True
    return best[0]


def raster(geometries, x0, y0, size):
    centers = (np.arange(size) + 0.5) * CELL
    x, y = np.meshgrid(x0 + centers, y0 + centers)
    return contains_xy(unary_union(geometries), x, y).astype(float) if geometries else np.zeros((size, size))


def fabric_shift(point, buildings, units, feature_id, matched):
    """Translation that best overlays the other 1808 buildings within FABRIC m of a point on the other ARPAV units.

    The candidate and its matched units are left out so that they cannot corroborate themselves.
    Returns None when the other 1808 buildings in the window, or the other ARPAV units inside the
    window at the chosen shift, cover less than COVER square metres."""
    size, margin = int(2 * FABRIC / CELL), int(SEARCH / CELL)
    wide = size + 2 * margin
    x0, y0 = point.x - FABRIC, point.y - FABRIC
    window = box(x0, y0, x0 + 2 * FABRIC, y0 + 2 * FABRIC)
    outer = window.buffer(SEARCH, join_style="mitre")
    old = raster([buildings.items[i][1].intersection(window) for i in buildings.query(window)
                  if buildings.items[i][0] != feature_id], x0, y0, size)
    new = raster([u.intersection(outer) for k, u in units.items() if k not in matched and u.intersects(outer)],
                 x0 - SEARCH, y0 - SEARCH, wide)
    if old.sum() * CELL * CELL < COVER:
        return None
    overlap = np.fft.irfft2(np.fft.rfft2(new) * np.fft.rfft2(old[::-1, ::-1], s=new.shape), s=new.shape)[size - 1:, size - 1:]
    sums = np.pad(new.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    covered = sums[size:, size:] - sums[:-size, size:] - sums[size:, :-size] + sums[:-size, :-size]
    score = overlap / (old.sum() + covered - overlap)
    row, column = np.unravel_index(np.argmax(score), score.shape)
    if covered[row, column] * CELL * CELL < COVER:
        return None
    return (column - margin) * CELL, (row - margin) * CELL


def measure(feature_id, polygon, units, buildings, fabric=False):
    solutions = [s for s in (solve(polygon, units, start) for start in STARTS) if s]
    if not solutions:
        return None
    best = max(solutions, key=lambda s: s[0])
    rival = any(s[0] >= best[0] - 0.1 and np.hypot(s[1] - best[1], s[2] - best[2]) > 2 for s in solutions)
    if best[0] < MIN_IOU or rival:
        return None
    target = unary_union([units[k] for k in best[3]])
    # Mutual check: no other 1808 building nearby may fit the matched ARPAV outline as well.
    for index in buildings.query(target.centroid.buffer(25)):
        other_id, other = buildings.items[index]
        if other_id != feature_id and other.area > 0.5 * target.area and overlay(other, target) >= best[0]:
            return None
    # A held-out house must agree with the registration of the surrounding fabric.
    if fabric:
        shift = fabric_shift(polygon.centroid, buildings, units, feature_id, best[3])
        if shift is None or np.hypot(*np.subtract(shift, best[1:3])) > AGREE:
            return None
    # The residual is the 1808 position minus the ARPAV position.
    return {"id": feature_id, "ctrnUnits": list(best[3]), "iou": round(best[0], 3),
            "eastMeters": round(-best[1], 2), "northMeters": round(-best[2], 2)}


class Buildings:
    """Every 1808 building polygon, for the mutual check and the fabric registration."""

    def __init__(self, items):
        self.items = items
        self.tree = STRtree([polygon for _, polygon in items])

    def query(self, geometry):
        return self.tree.query(geometry)


def measure_batch(items, cache, buildings, fabric=False):
    """Fetch the ARPAV responses four at a time, then measure in order."""
    with ThreadPoolExecutor(max_workers=4) as pool:
        fetched = list(pool.map(lambda item: ctrn_units(item[1].centroid, radius(item[1]), cache), items))
    return [measure(identifier, polygon, units, buildings, fabric) for (identifier, polygon), units in zip(items, fetched)]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cache", type=Path, required=True, help="Folder for ARPAV responses")
    parser.add_argument("--epfl-dir", type=Path, help="Folder holding local copies of the pinned EPFL files")
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    geometries = release_file("venice_1808_landregister_geometries.geojson", args.epfl_dir)["features"]
    qualities = defaultdict(set)
    for entry in release_file("venice_1808_landregister_textual_entries.json", args.epfl_dir):
        if entry["geometry_id"] is not None:
            qualities[entry["geometry_id"]].update(entry.get("qualities") or [])
    areas = [(f["properties"]["areaId"], utm(f["geometry"]))
             for f in json.loads((ROOT / "research/data/production-areas.geojson").read_text())["features"]]

    landmarks, ordinary, every = defaultdict(list), defaultdict(list), []
    for feature in geometries:
        props = feature["properties"]
        if props["geometry_type"] != "building":
            continue
        polygon = utm(feature["geometry"])
        every.append((props["id"], polygon))
        if props["geometry_id"] is None:
            continue
        found = qualities.get(int(props["geometry_id"]), set())
        area = next((a for a, outline in areas if outline.contains(polygon.centroid)), None)
        if area is None:
            continue
        if found & LANDMARK and polygon.area >= 50:
            landmarks[area].append((props["id"], polygon))
        elif "CASA" in found and not found & NOT_ORDINARY and polygon.area >= 80:
            ordinary[area].append((props["id"], polygon))

    buildings = Buildings(every)
    entries = []
    for area in sorted(set(landmarks) | set(ordinary)):
        presumed = [m for m in measure_batch(landmarks[area], args.cache, buildings) if m]
        draw = sorted(ordinary[area], key=lambda item: hashlib.sha256(f"{area}|{item[0]}".encode()).hexdigest())
        checks, tried = [], 0
        while len(checks) < CHECKS and tried < min(ATTEMPTS, len(draw)):
            batch = draw[tried:tried + 40]
            for result in measure_batch(batch, args.cache, buildings, fabric=True):
                tried += 1
                if result:
                    checks.append(result)
                if len(checks) == CHECKS:
                    break
        entries.append({"sheetId": f"epfl-1808/{area}", "area": area, "reference": "arpav-ctrn",
                        "fitIds": sorted(i for i, _ in landmarks[area]), "checkPoints": checks,
                        "drawn": tried, "population": len(ordinary[area]), "landmarkPoints": presumed,
                        "p90Meters": p90(checks), "landmarkP90Meters": p90(presumed)})
        print(area, Counter(landmarks=len(presumed), checks=len(checks), tried=tried), file=sys.stderr)
    print(json.dumps(entries, indent=1))


def p90(points):
    ranked = sorted(float(np.hypot(p["eastMeters"], p["northMeters"])) for p in points)
    return round(ranked[int(np.ceil(len(ranked) * 0.9)) - 1], 2) if ranked else None


if __name__ == "__main__":
    main()
