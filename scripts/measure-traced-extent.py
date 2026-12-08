"""Measure candidate geometry from a built atlas against its present-day production areas."""

import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path

from pyproj import Transformer
from shapely import transform, union_all
from shapely.geometry import shape

ROOT = Path(__file__).resolve().parents[1]
to_metres = Transformer.from_crs(4326, 32633, always_xy=True).transform


def projected(feature):
    geometry = transform(shape(feature["geometry"]), to_metres, interleaved=False)
    if geometry.is_empty or not geometry.is_valid:
        raise ValueError(f"Invalid polygon {feature['properties']}")
    return geometry


def measure(collection):
    districts = json.loads((ROOT / "research/data/production-areas.geojson").read_text())
    areas = {}
    for feature in districts["features"]:
        areas.setdefault(feature["properties"]["areaId"], []).append(projected(feature))
    areas = {area: union_all(parts) for area, parts in areas.items()}
    archive = collection / "district-tracings"
    inventory = json.loads((archive / "coverage.json").read_text())
    features = {}
    rows = []
    for row in inventory["rows"]:
        area = row["areaId"]
        filename = row["traceGeometry"]
        if filename and filename not in features:
            records = json.loads((archive / filename).read_text())["features"]
            features[filename] = {item["properties"]["id"]: (item["properties"]["kind"], projected(item))
                                  for item in records}
        ids = row["tracedFeatures"]
        active = [features[filename][id_] for id_ in ids]
        counts = Counter(kind for kind, _ in active)
        traced = union_all([geometry for _, geometry in active])
        extent = areas[area]
        overlap = extent.intersection(traced).area
        rows.append({
            "area": area, "edition": row["eraId"], "candidates": len(ids),
            "buildingCandidates": counts["building"], "blockCandidates": counts["block"],
            "tracedM2": round(traced.area), "modernAreaM2": round(extent.area),
            "tracedInsideModernAreaM2": round(overlap),
            "modernAreaWithoutTracingsM2": round(extent.area - overlap),
            "tracedOutsideModernAreaM2": round(traced.area - overlap),
        })
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("collection", type=Path, help="Built atlas directory, e.g. dist")
    args = parser.parse_args()
    rows = measure(args.collection)
    archive = args.collection / "district-tracings"
    digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
    report = {
        "crs": "EPSG:32633",
        "productionAreasSHA256": digest(ROOT / "research/data/production-areas.geojson"),
        "geometrySHA256": {p.name: digest(p) for p in sorted(archive.glob("*.geojson"))},
        "rows": rows,
    }
    print(json.dumps(report, indent=2))
