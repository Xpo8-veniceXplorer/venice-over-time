"""Summarize 1740 and test which 1808 export field corresponds to id_napo."""

import csv
import hashlib
import io
import json
import re
from collections import defaultdict
from urllib.request import urlopen

from pyproj import Transformer
from shapely import Point, transform
from shapely.geometry import shape

GITHUB = "https://raw.githubusercontent.com/epfl-timemachine"
CATASTICI = "venice-1740-landregister/6a01d71595738e168c9290b490c4b1bb408067a7/1740_Catastici_2026-05-12.tsv"
NAPOLEONIC = "venice-1808-landregister/15dafe2f9d72bbcc4b6bec59f54ea1b95fa5c717/venice_1808_landregister_geometries.geojson"


def load(path, expected_digest):
    with urlopen(f"{GITHUB}/{path}", timeout=60) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != expected_digest:
        raise ValueError(f"Digest mismatch for {path}")
    return data.decode("utf-8")


def parse_numbers(value):
    if not re.fullmatch(r"\d+(?:\.0+)?(?:[,; ]+\d+(?:\.0+)?)*", value):
        return set()
    return {re.sub(r"\.0+$", "", token) for token in re.split(r"[,; ]+", value)}


def main():
    text = load(CATASTICI, "491ba8e5799114cdde3d3fdde8a89c2a65aafc1e5d55632f026cb06b86f79ff0")
    rows = list(csv.DictReader(io.StringIO(text), delimiter="\t"))
    located = [r for r in rows if r["x"] and r["y"]]
    numbers = [(r, parse_numbers(r["id_napo"].strip())) for r in located if r["id_napo"].strip()]
    print(f"{len(rows)} records, {len(located)} located, {len(numbers)} with nonempty id_napo")
    print(f"{sum(bool(ids) for _, ids in numbers)} located records with parseable numbers")

    geographic = load(NAPOLEONIC, "144775c748b0bac22b7388ad603f8c5d0dc9513f31e99f2b46a4215fb5aacc8d")
    features = json.loads(geographic)["features"]
    project = Transformer.from_crs(4326, 32633, always_xy=True).transform
    indexes = {key: defaultdict(list) for key in ("parcel_number", "geometry_id")}
    for feature in features:
        polygon = transform(shape(feature["geometry"]), project, interleaved=False)
        for key, index in indexes.items():
            if value := feature["properties"][key]:
                index[value].append(polygon)

    for key, index in indexes.items():
        distances = []
        matched = set()
        for row, ids in numbers:
            available = ids & index.keys()
            if available:
                matched.update(available)
                point = Point(float(row["x"]), float(row["y"]))
                distances.append(min(p.distance(point) for value in available for p in index[value]))
        print(
            f"{key}: {len(distances)} records matched, {len(matched)} distinct numbers, "
            f"{sum(d <= 1 for d in distances)} within 1 m, {sum(d <= 10 for d in distances)} within 10 m"
        )


if __name__ == "__main__":
    main()
