"""Derive the Rivoalto islands and channels before 900 from the waterways of the c. 1200 city.

The town of c. 1200 grew over an archipelago of marsh islands, and its rii are read as the
channels between them. The islands are the c. 1200 edges of built ground, reaching a little
beyond them as marsh, and split by the c. 1200 canals and the Grand Canal. Each channel is
drawn wider than its c. 1200 reach, before its banks were embanked. Run from the repository root:

    uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/archipelago.py
"""

import gzip
import json
import math
from pathlib import Path

from shapely import affinity, set_precision
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

DATA = Path(__file__).resolve().parents[1]
OUTPUT = Path(__file__).with_name("rivoalto-archipelago.json")
METRES_PER_DEGREE = math.pi * 6371008.8 / 180
METRES_PER_LONGITUDE = METRES_PER_DEGREE * math.cos(math.radians(45.445))

# Metres. The marsh reaches past the c. 1200 edge; each channel widens on both banks.
MARSH_REACH = 18
CANAL_WIDENING = 7
GRAND_CANAL_WIDENING = 18
# Gaps between c. 1200 edges narrower than twice this close up.
CLOSE_GAPS = 25
# Islands narrower than twice this, or smaller than MIN_ISLAND_M2, are dropped.
MIN_HALF_WIDTH = 8
MIN_ISLAND_M2 = 1_500
SIMPLIFY_M = 4


def metres(geometry):
    return affinity.scale(geometry, METRES_PER_LONGITUDE, METRES_PER_DEGREE, origin=(0, 0))


def degrees(geometry):
    return affinity.scale(geometry, 1 / METRES_PER_LONGITUDE, 1 / METRES_PER_DEGREE, origin=(0, 0))


def parts(geometry):
    return [part for part in getattr(geometry, "geoms", [geometry]) if part.geom_type == "Polygon" and not part.is_empty]


def multipolygon(geometry):
    geometry = set_precision(degrees(geometry), 0.000001)
    return {"type": "MultiPolygon", "coordinates": [mapping(part)["coordinates"] for part in sorted(parts(geometry), key=lambda p: p.bounds)]}


def main():
    edges = json.loads((DATA / "period-city" / "medieval-edges.json").read_text(encoding="utf-8"))
    canals = json.loads(gzip.decompress((DATA / "period-city" / "canals-c1200.geojson.gz").read_bytes()))
    packet = json.loads((DATA / "early-medieval.json").read_text(encoding="utf-8"))
    town = unary_union([metres(shape(edges["edges"][area]["c1200"]["geometry"]))
                        for area in edges["areas"] if area != "giudecca"])
    town = town.buffer(CLOSE_GAPS, quad_segs=4).buffer(-CLOSE_GAPS, quad_segs=4).buffer(MARSH_REACH, quad_segs=4)
    grand_canal = metres(shape(next(feature["geometry"] for feature in packet["features"]
                                    if feature["properties"]["id"] == "medieval-grand-canal"))).buffer(GRAND_CANAL_WIDENING, quad_segs=4)
    rii = unary_union([metres(shape(feature["geometry"])) for feature in canals["features"]]).buffer(CANAL_WIDENING, quad_segs=4)
    channels = rii.intersection(town).difference(grand_canal)
    islands = town.difference(rii).difference(grand_canal)
    islands = islands.buffer(-MIN_HALF_WIDTH, quad_segs=4).buffer(MIN_HALF_WIDTH, quad_segs=4).simplify(SIMPLIFY_M)
    islands = unary_union([part for part in parts(islands) if part.area >= MIN_ISLAND_M2])
    OUTPUT.write_text(json.dumps({
        "method": {
            "inputs": ["research/data/period-city/medieval-edges.json c1200", "research/data/period-city/canals-c1200.geojson.gz",
                       "research/data/early-medieval.json medieval-grand-canal"],
            "marshReachM": MARSH_REACH, "canalWideningM": CANAL_WIDENING, "grandCanalWideningM": GRAND_CANAL_WIDENING,
            "closeGapsM": CLOSE_GAPS, "minHalfWidthM": MIN_HALF_WIDTH, "minIslandM2": MIN_ISLAND_M2, "simplifyM": SIMPLIFY_M,
        },
        "islands": multipolygon(islands),
        "channels": multipolygon(channels.simplify(SIMPLIFY_M)),
        "grandCanal": multipolygon(grand_canal.simplify(SIMPLIFY_M)),
    }, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
