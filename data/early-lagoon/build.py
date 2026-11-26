"""Partition authored proxies into non-overlapping polygons for each edition."""

import json
import math
from pathlib import Path

from shapely import affinity, line_merge, set_precision
from shapely.geometry import LineString, Polygon, box, mapping, shape
from shapely.ops import polygonize, unary_union
from shapely.geometry.polygon import orient

from landforms import BOUNDS, CASTELLO_EAST_SECTOR, CHANNELS, LAND_FORMS, LEVELS
from reference_1500 import REFERENCE_CHANNELS, REFERENCE_LANDFORMS, REFERENCE_REPLACEMENTS

EARTH_RADIUS_M = 6371008.8
METRES_PER_DEGREE = math.pi * EARTH_RADIUS_M / 180
METRES_PER_LONGITUDE = METRES_PER_DEGREE * math.cos(math.radians(45.445))
PRECISION = 0.000001
EXTENT = set_precision(box(*BOUNDS), PRECISION)
OUTPUT = Path(__file__).with_name("geometry.json")


def channel_polygon(points, width):
    line = affinity.scale(LineString(points), METRES_PER_LONGITUDE, METRES_PER_DEGREE, origin=(0, 0))
    return affinity.scale(
        line.buffer(width / 2, quad_segs=2),
        1 / METRES_PER_LONGITUDE,
        1 / METRES_PER_DEGREE,
        origin=(0, 0),
    )


def polygons(geometry):
    if geometry.is_empty:
        return
    if geometry.geom_type == "Polygon":
        yield orient(geometry, sign=1)
    elif hasattr(geometry, "geoms"):
        for part in geometry.geoms:
            yield from polygons(part)


def classify(surface, water):
    relative = round(surface - water, 4)
    if relative >= 0.3:
        return "land"
    if relative >= 0:
        return "marsh"
    if relative >= -0.5:
        return "mudflat"
    return "channel"


def edition(era, index, levels):
    low, working, high = levels
    zones = []
    reference = era == "1500"
    landforms = LAND_FORMS + REFERENCE_LANDFORMS if reference else LAND_FORMS
    for zone, en, it, refs, elevations, points in landforms:
        if reference and zone in REFERENCE_REPLACEMENTS:
            continue
        height = elevations[min(index, len(elevations) - 1)] if isinstance(elevations, tuple) else elevations
        if height is not None:
            zones.append((zone, en, it, refs, height, Polygon(points)))
    if era == "c1346":
        olivolo = next(zone[-1] for zone in zones if zone[0] == "olivolo")
        zones.append((
            "olivolo-east-flats", "Uncertain ground beyond the medieval yard",
            "Terreni incerti oltre il cantiere medievale",
            "central2017 central1999 woodcut1500 menichelli-arsenale", -.23,
            olivolo.intersection(Polygon(CASTELLO_EAST_SECTOR)),
        ))
    zones.extend(
        (zone, en, it, refs, -1.35, channel_polygon(points, width))
        for zone, en, it, refs, dates, width, points in CHANNELS + REFERENCE_CHANNELS
        if era in dates.split()
    )
    clipped = []
    for zone, en, it, refs, elevation, geometry in reversed(zones):
        if not geometry.is_valid:
            raise ValueError(f"Invalid input polygon for {zone}")
        geometry = set_precision(geometry, PRECISION).intersection(EXTENT)
        clipped.append((zone, en, it, refs, elevation, geometry))

    # Node all boundaries together so adjacent polygons share identical edges.
    boundaries = unary_union([zone[-1].boundary for zone in clipped])
    cells = list(polygonize(boundaries))
    if not unary_union(cells).equals(EXTENT):
        raise ValueError(f"Unmodelled area in {era}")
    assigned = {zone[0]: [] for zone in clipped}
    for cell in cells:
        point = cell.representative_point()
        owner = next(zone[0] for zone in clipped if zone[-1].covers(point))
        assigned[owner].append(cell)

    features = []
    uncertainty_area = 0
    for zone, en, it, refs, elevation, _ in clipped:
        pieces = sorted(polygons(unary_union(assigned[zone])), key=lambda piece: piece.bounds)
        surface = round(working + elevation, 4)
        classifications = [classify(surface, water) for water in levels]
        uncertain = classifications[0] != classifications[-1]
        if uncertain:
            uncertainty_area += sum(piece.area for piece in pieces) * METRES_PER_LONGITUDE * METRES_PER_DEGREE
        for part, piece in enumerate(pieces):
            features.append({
                "id": f"{era}-{zone}-{part + 1}",
                "zone": "olivolo" if zone == "olivolo-east-flats" else zone,
                "label": {"en": en, "it": it},
                "sourceIds": refs.split(),
                "surfaceM": surface,
                "classes": classifications,
                "geometry": mapping(piece),
            })
    return {
        "levels": {"low": low, "working": working, "high": high, "uncertaintyAreaM2": round(uncertainty_area)},
        "features": sorted(features, key=lambda feature: feature["id"]),
    }


def waterway_banks(terrain, giudecca, cannaregio=None):
    zones = {
        zone: unary_union([shape(feature["geometry"]) for feature in terrain if feature["zone"] == zone])
        for zone in ("san-marco-basin", "medieval-grand-canal")
    }
    basin = zones["san-marco-basin"]
    # Draw a single shoreline around the joined waters. The Giudecca overlay
    # has its own banks, which end where that channel enters the basin.
    joined = basin.union(zones["medieval-grand-canal"])
    banks = {
        "channel": joined.boundary,
        "water": line_merge(giudecca.boundary.difference(basin)),
    }
    if cannaregio is not None:
        # Keep only the exposed banks at the c. 1200 Cannaregio junction.
        banks["channel"] = line_merge(banks["channel"].difference(cannaregio))
        banks["water"] = unary_union([banks["water"], cannaregio.boundary.difference(joined)])
    return {
        "type": "FeatureCollection",
        "features": [
            {"type": "Feature", "geometry": mapping(geometry), "properties": {"kind": kind}}
            for kind, geometry in banks.items()
        ],
    }


if __name__ == "__main__":
    result = {
        era: edition(era, index, levels)
        for index, (era, levels) in enumerate(LEVELS.items())
    }
    OUTPUT.write_text(json.dumps({"bounds": BOUNDS, "editions": result}, separators=(",", ":")) + "\n")
    medieval = json.loads((OUTPUT.parent.parent / "early-medieval.json").read_text())
    giudecca = next(shape(feature["geometry"]) for feature in medieval["features"]
                   if feature["properties"]["id"] == "medieval-giudecca-channel")
    cannaregio = shape(medieval["c1200SiteGeometry"]["medieval-cannaregio-channel"])
    banks = {
        "c1200": waterway_banks(result["c1200"]["features"], giudecca, cannaregio),
        "c1346": waterway_banks(result["c1346"]["features"], giudecca),
    }
    OUTPUT.with_name("waterway-banks.json").write_text(json.dumps(banks, separators=(",", ":")) + "\n")
