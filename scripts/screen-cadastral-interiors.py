"""Screen predicted EPFL parcel interiors against the San Marco II overview."""

import argparse
from collections import Counter
import hashlib
from io import BytesIO
import json
from pathlib import Path
import runpy
from urllib.request import urlopen

import numpy as np
from PIL import Image
from shapely import MultiPoint, contains_xy, transform
from shapely.geometry import shape

ROOT = Path(__file__).resolve().parents[1]
SHEET_ID = "san-marco-ii"
PINK_CUTOFF = 18
MIN_PIXELS = 25
MIN_PINK_FRACTION = 0.85

# Visual checks of pink fill, open street/pavement, and nearby unfilled water.
# Only the color controls labeled canal are outside the fit's convex hull.
COLOR_CONTROLS = {
    "pink": [(505, 614), (445, 705), (429, 735), (502, 702)],
    "open-ground": [(480, 625), (450, 665), (486, 790)],
    "canal": [(413, 650), (367, 715)],
}


def verified_bytes(path, url, checksum):
    if path:
        raw = path.read_bytes()
    else:
        with urlopen(url, timeout=60) as response:
            raw = response.read()
    if hashlib.sha256(raw).hexdigest() != checksum:
        raise ValueError(f"Unexpected bytes for {url}")
    return raw


def score_controls(scores):
    report = {}
    for group, positions in COLOR_CONTROLS.items():
        values = np.concatenate([scores[y-2:y+3, x-2:x+3].ravel() for x, y in positions])
        report[group] = {
            "patches": len(positions),
            "pixels": len(values),
            "medianPinkScore": float(np.median(values)),
            "pinkPixels": int(np.count_nonzero(values >= PINK_CUTOFF)),
        }
        pink = report[group]["pinkPixels"]
        if (group == "pink" and pink / len(values) < MIN_PINK_FRACTION) or (group != "pink" and pink):
            raise ValueError(f"Color threshold failed on {group} reference patches")
    return report


def sample_interiors(scores, geometry, matrix, guard_meters):
    interior = geometry.buffer(-guard_meters)
    if interior.is_empty:
        return {"status": "unresolved", "reason": "no-interior-beyond-guard", "pixels": 0}
    inv = np.linalg.inv(matrix[:2])
    # Pixel centres are selected in the buffered UTM polygon. Bounds only
    # constrain the temporary sampling window. No raster mask is published.
    pixels = transform(interior, lambda coords: (coords - matrix[2]) @ inv)
    xmin, ymin, xmax, ymax = pixels.bounds
    x, y = np.meshgrid(np.arange(np.ceil(xmin), np.floor(xmax) + 1, dtype=int),
                       np.arange(np.ceil(ymin), np.floor(ymax) + 1, dtype=int))
    inside = contains_xy(pixels, x, y)
    measured = scores[y[inside], x[inside]]
    total = len(measured)
    if total < MIN_PIXELS:
        return {"status": "unresolved", "reason": "too-few-interior-pixels", "pixels": total}
    pink = int(np.count_nonzero(measured >= PINK_CUTOFF))
    fraction = pink / total
    return {
        "status": "pink-consistent" if fraction >= MIN_PINK_FRACTION else "unresolved",
        "reason": None if fraction >= MIN_PINK_FRACTION else "mixed-or-low-pink-signal",
        "pixels": total,
        "pinkPixels": pink,
        "pinkFraction": round(fraction, 4),
    }


def screen(features, scores, sheet, project, matrix, guard_meters):
    fit_pixels = np.array([[*point["pixel"], 1] for point in sheet["fit"]])
    hull = MultiPoint(fit_pixels @ matrix).convex_hull
    observations = []
    for identifier, feature in sorted(features.items()):
        properties = feature["properties"]
        if properties["geometry_type"] != "building":
            continue
        geometry = transform(shape(feature["geometry"]), project.transform, interleaved=False)
        if not geometry.intersects(hull):
            continue
        record = {"id": identifier, "parcel": properties["parcel_number"]}
        if not geometry.is_valid:
            result = {"status": "unresolved", "reason": "invalid-source-geometry", "pixels": 0}
        elif geometry.intersection(hull).area <= 0:
            continue
        elif not hull.covers(geometry):
            result = {"status": "unresolved", "reason": "straddles-fit-hull", "pixels": 0}
        else:
            result = sample_interiors(scores, geometry, matrix, guard_meters)
        observations.append({**record, **result})
    return round(hull.area, 2), observations


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--epfl-file", type=Path, help="Use a local copy of the pinned parcel release")
    parser.add_argument("--sheet-file", type=Path, help="Use the pinned 1273-pixel overview")
    args = parser.parse_args()

    epfl = json.loads((ROOT / "public/cadastre/source.json").read_text())
    data = json.loads((ROOT / "research/data/parcel-reconciliation/rialto-accademia.json").read_text())
    sheet = data["sheets"][SHEET_ID]
    features = {feature["properties"]["id"]: feature for feature in json.loads(
        verified_bytes(args.epfl_file, epfl["source"], epfl["sha256"]))["features"]}
    raw_image = verified_bytes(args.sheet_file, sheet["image"], sheet["sha256"])
    with Image.open(BytesIO(raw_image)) as image:
        rgb = np.asarray(image.convert("RGB"), dtype=np.int16)
    scores = rgb[:, :, 0] + rgb[:, :, 2] - 2 * rgb[:, :, 1]
    controls = score_controls(scores)

    reconciliation = runpy.run_path(str(ROOT / "scripts/reconcile-austrian-parcels.py"))
    matrix, registration = reconciliation["fit_sheet"](sheet, features)
    guard = registration["p90Meters"]
    area, observations = screen(features, scores, sheet, reconciliation["PROJECT"], matrix, guard)
    print(json.dumps({
        "sheet": sheet["archiveId"],
        "imageSHA256": sheet["sha256"],
        "epflSHA256": epfl["sha256"],
        "fitHullAreaSqM": area,
        "guardMeters": guard,
        "thresholds": {"pinkScore": PINK_CUTOFF, "minPixels": MIN_PIXELS, "minPinkFraction": MIN_PINK_FRACTION},
        "controls": controls,
        "counts": dict(Counter(record["status"] for record in observations)),
        "unresolvedReasons": dict(Counter(record["reason"] for record in observations if record["reason"])),
        "observations": observations,
    }, indent=2))


if __name__ == "__main__":
    main()
