"""Partition authored proxies into non-overlapping polygons for each edition."""

import json
import math
from pathlib import Path

from shapely import affinity, line_merge, remove_repeated_points, set_precision
from shapely.geometry import LineString, Polygon, box, mapping, shape
from shapely.ops import polygonize, unary_union
from shapely.geometry.polygon import orient

from landforms import (
    BOUNDS, BUILT_GROUND, CASTELLO_EAST_SECTOR, CHANNELS, EDGES, EDITION_SITE_GEOMETRY, LAND_FORMS, LEVELS, MEDIEVAL_PACKET,
)
from reference_1500 import REFERENCE_CHANNELS, REFERENCE_LANDFORMS, REFERENCE_REPLACEMENTS

EARTH_RADIUS_M = 6371008.8
METRES_PER_DEGREE = math.pi * EARTH_RADIUS_M / 180
METRES_PER_LONGITUDE = METRES_PER_DEGREE * math.cos(math.radians(45.445))
PRECISION = 0.000001
# About 4 m east–west and 5.5 m north–south: wider than the 3 m simplification of the edges.
EDGE_REACH = 0.00005
EXTENT = set_precision(box(*BOUNDS), PRECISION)
# Terrain zones drawn from the dated waterways of the site packet in both medieval editions (landforms.py).
DATED_WATERWAYS = {"medieval-grand-canal", "giudecca-channel"}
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


def partition(era, clipped):
    """Assign each cell of the noded boundaries to the highest-priority zone covering it."""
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
    return assigned


def built_ground(era, clipped, assigned, working):
    """Dated built ground that the proxies leave wet at working water, minus the dated waterways and marshes.

    One piece per area. Each area takes the ground within EDGE_REACH of its own edge, in file order,
    so the gaps between neighbouring edges join a neighbour instead of staying wet.
    """
    edges = {area: shape(EDGES["edges"][area][era]["geometry"]) for area in EDGES["areas"]}
    outlines = EDITION_SITE_GEOMETRY[era]
    dated = unary_union([shape(outlines.get(feature["properties"]["id"], feature["geometry"]))
                         for feature in MEDIEVAL_PACKET["features"]
                         if feature["properties"]["kind"] in {"water", "marsh"} and era in feature["properties"]["eras"]])
    wet = unary_union([cell for zone in clipped if classify(working + zone[-2], working) != "land"
                       for cell in assigned[zone[0]]])
    town = unary_union(list(edges.values()))
    # Where the edges border the Rivoalto tidal flats, the ground reaches past the 3 m simplification
    # of the edges, so no house of the block groups crosses onto the flats. Quays on open water keep the edge.
    flats = unary_union(assigned["rivoalto-flats"])
    town = town.union(town.buffer(EDGE_REACH).intersection(flats))
    remaining = set_precision(town.difference(dated), PRECISION).intersection(wet)
    # Keep the areas only: the intersection also returns the lines where the outlines touch.
    remaining = unary_union(list(polygons(remaining)))
    pieces = {}
    for area, edge in edges.items():
        piece = set_precision(unary_union(list(polygons(remaining.intersection(edge.buffer(EDGE_REACH))))), PRECISION)
        remaining = remaining.difference(piece)
        if not piece.is_empty:
            pieces[area] = piece
    if remaining.area:
        raise ValueError(f"Built ground of {era} outside every area")
    return pieces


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

    assigned = partition(era, clipped)
    zone, en, it, refs, elevations = BUILT_GROUND
    if elevations[index] is not None:
        # The dated edges of built ground win over the regional proxies, one cell per area.
        built = [(f"{zone}-{area}", en, it, refs, elevations[index], piece)
                 for area, piece in built_ground(era, clipped, assigned, working).items()]
        terrain = clipped
        clipped = built + terrain
        assigned = partition(era, clipped)
        # A dated waterway keeps the slivers along the edge it shares with the built ground.
        for name, *_ in built:
            kept = []
            for cell in assigned[name]:
                point = cell.representative_point()
                below = next(zone[0] for zone in terrain if zone[-1].covers(point))
                (assigned[below] if below in DATED_WATERWAYS else kept).append(cell)
            assigned[name] = kept

    features = []
    uncertainty_area = 0
    for zone, en, it, refs, elevation, _ in clipped:
        # Noding can leave one vertex twice, a rounding error apart; drop the repeat.
        pieces = sorted(polygons(remove_repeated_points(unary_union(assigned[zone]), 1e-9)), key=lambda piece: piece.bounds)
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


def waterway_banks(terrain, cannaregio=None):
    # Draw a single shoreline around the basin and both connected channels.
    joined = unary_union([shape(feature["geometry"]) for feature in terrain
                         if feature["zone"] in ("san-marco-basin", "medieval-grand-canal", "giudecca-channel")])
    banks = {"channel": joined.boundary}
    if cannaregio is not None:
        # Keep only the exposed banks at the c. 1200 Cannaregio junction.
        banks["channel"] = line_merge(banks["channel"].difference(cannaregio))
        banks["water"] = cannaregio.boundary.difference(joined)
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
    cannaregio = shape(MEDIEVAL_PACKET["c1200SiteGeometry"]["medieval-cannaregio-channel"])
    banks = {
        "c1200": waterway_banks(result["c1200"]["features"], cannaregio),
        "c1346": waterway_banks(result["c1346"]["features"]),
    }
    OUTPUT.with_name("waterway-banks.json").write_text(json.dumps(banks, separators=(",", ":")) + "\n")
