"""Partition authored proxies into non-overlapping polygons for each edition."""

import json
import math
from pathlib import Path

from shapely import affinity, line_merge, remove_repeated_points, set_precision, union_all
from shapely.geometry import LineString, MultiPolygon, Polygon, box, mapping, shape
from shapely.ops import polygonize, unary_union
from shapely.geometry.polygon import orient

from landforms import (
    ARCHIPELAGO, BASIN_FLATS, BASIN_MIN_WIDTH_M, BATHYMETRY, BATHYMETRY_ZONES, BOUNDS, BUILT_GROUND,
    ARCHIPELAGO_C1000, CASTELLO_EAST_SECTOR, CHANNELS, CUT_BY_CHANNELS, EDGES, EDITION_SITE_GEOMETRY, LAND_FORMS, LEVELS, MEDIEVAL_PACKET,
    SAN_MARCO_BASIN_REACH, SITES_BEFORE_900, edition_entry, elevation_in,
)
from reference_1500 import REFERENCE_CHANNELS, REFERENCE_LANDFORMS, REFERENCE_REPLACEMENTS

# Before 900 these channels follow a dated outline rather than a centre line and width.
CHANNEL_OUTLINES = {"rivoalto-channel": ARCHIPELAGO["grandCanal"]}
# At c. 1000 the banks have advanced by fill (archipelago_c1000.py).
CHANNEL_OUTLINES_C1000 = {
    "rivoalto-channel": ARCHIPELAGO_C1000["grandCanal"],
    "olivolo-channel": ARCHIPELAGO_C1000["olivoloChannel"],
}

EARTH_RADIUS_M = 6371008.8
METRES_PER_DEGREE = math.pi * EARTH_RADIUS_M / 180
METRES_PER_LONGITUDE = METRES_PER_DEGREE * math.cos(math.radians(45.445))
PRECISION = 0.000001
# About 1 m. The schematic outlines before 900 need no finer grid, and it halves the download.
PRECISION_BEFORE_900 = 0.00001
# About 4 m east–west and 5.5 m north–south: wider than the 3 m simplification of the edges.
EDGE_REACH = 0.00005
EXTENT = set_precision(box(*BOUNDS), PRECISION)
# Terrain zones drawn from the dated waterways of the site packet in both medieval editions (landforms.py).
DATED_WATERWAYS = {"medieval-grand-canal", "giudecca-channel"}
BEFORE_900 = {"421", "c540", "c700", "c840"}
# The editions drawn on the natural Rivoalto archipelago: those before 900, and c. 1000, c. 1100, c. 1120 and c. 1160,
# which add their made ground.
NATURAL = BEFORE_900 | {"c1000", "c1050", "c1100", "c1120", "c1160"}
# Drawn islands that take the firm ground of the Rivoalto archipelago before 900.
ARCHIPELAGO_ISLANDS = {"rivoalto-north", "rivoalto-south", "olivolo"}
# About 30 m: the bathymetry's channels stop short of the archipelago and the later town, where the archipelago's
# own channels take over.
TOWN_MARGIN = 0.0003
# About 50 m around each site before 900, and about 10 m inside the Rivoalto archipelago.
SITE_MARGIN, TOWN_SITE_MARGIN = 0.0006, 0.0001
SITES = unary_union([shape(geometry) for geometry in SITES_BEFORE_900])
# Outlines kept as drawn before 900: the map extent, and cells shared with the site packets.
EXACT_OUTLINES = {"lagoon", "torcello-occupation", "torcello-port", "san-marco-settlement-ground", "san-marco-tidal-basin"}
OUTPUT = Path(__file__).with_name("geometry.json")
# Editions written to a file of their own, geometry-<edition>.json, so that adding them leaves geometry.json, which the
# settlement outputs of the earlier editions hash, as it was.
SEPARATE = {"c1050", "c1100", "c1120", "c1160"}


def channel_polygon(points, width, smooth=False):
    if smooth:
        points = spline(points, closed=False)
    line = affinity.scale(LineString(points), METRES_PER_LONGITUDE, METRES_PER_DEGREE, origin=(0, 0))
    return affinity.scale(
        line.buffer(width / 2, quad_segs=8 if smooth else 2),
        1 / METRES_PER_LONGITUDE,
        1 / METRES_PER_DEGREE,
        origin=(0, 0),
    )


def on_bounds(point):
    west, south, east, north = BOUNDS
    return point[0] in (west, east) or point[1] in (south, north)


def spline(points, closed=True, samples=5):
    """Draw a smooth outline through every authored vertex (centripetal Catmull-Rom).

    The curve passes through the drawn corners, so ground drawn around a site stays around it.
    An edge between two vertices on the map edge stays straight, and an open line keeps its ends.
    """
    points = list(points[:-1] if closed and points[0] == points[-1] else points)
    # Work in local metres so the parameterisation follows true distances.
    scale = METRES_PER_LONGITUDE / METRES_PER_DEGREE
    metric = [(x * scale, y) for x, y in points]
    count = len(points)
    out = []
    for i in range(count if closed else count - 1):
        start, end = points[i], points[(i + 1) % count]
        out.append(start)
        if closed and on_bounds(start) and on_bounds(end):
            continue
        before = metric[i - 1] if closed or i else metric[i]
        after = metric[(i + 2) % count] if closed or i + 2 < count else metric[i + 1]
        p0, p1, p2, p3 = before, metric[i], metric[(i + 1) % count], after
        knots = [0.0]
        for a, b in ((p0, p1), (p1, p2), (p2, p3)):
            knots.append(knots[-1] + max(math.dist(a, b), 1e-12) ** .5)
        t0, t1, t2, t3 = knots
        for k in range(1, samples):
            t = t1 + (t2 - t1) * k / samples
            lerp = lambda a, b, ta, tb: tuple((tb - t) / (tb - ta) * u + (t - ta) / (tb - ta) * v for u, v in zip(a, b))
            a1, a2, a3 = lerp(p0, p1, t0, t1), lerp(p1, p2, t1, t2), lerp(p2, p3, t2, t3)
            x, y = lerp(lerp(a1, a2, t0, t2), lerp(a2, a3, t1, t3), t1, t2)
            out.append((x / scale, y))
    if not closed:
        out.append(points[-1])
    return out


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


def archipelago(zones):
    """Give each part of the archipelago's firm ground to the drawn island it overlaps most, or else the nearest.

    The drawn islands keep only that ground; the rest of the archipelago is marsh.
    """
    firm = shape(ARCHIPELAGO["firm"])
    drawn = {zone[0]: zone[-1] for zone in zones if zone[0] in ARCHIPELAGO_ISLANDS}
    owned = {zone: [] for zone in drawn}
    for part in polygons(firm):
        owned[max(drawn, key=lambda zone: (part.intersection(drawn[zone]).area, -part.distance(drawn[zone])))].append(part)
    return [(zone, en, it, refs, height,
             unary_union(owned[zone]) if zone in ARCHIPELAGO_ISLANDS
             else geometry.difference(firm) if zone == "rivoalto-marsh-islands"
             # No creek runs over a site.
             else geometry.difference(SITES.buffer(TOWN_SITE_MARGIN, quad_segs=4)) if zone == "rivoalto-creeks" else geometry)
            for zone, en, it, refs, height, geometry in zones]


def with_bathymetry(zones):
    """Lay the 2002 channels and salt marshes under the drawn landforms, cutting the wet regional proxies."""
    city = unary_union([shape(ARCHIPELAGO[key]) for key in ("islands", "channels", "grandCanal", "laterTown")]).buffer(TOWN_MARGIN, quad_segs=2)
    sea = next(zone[-1] for zone in zones if zone[0] == "adriatic")
    layers = {
        "channels": shape(BATHYMETRY["channels"]).difference(city).difference(sea).difference(SITES.buffer(SITE_MARGIN, quad_segs=4)),
        "marshes": shape(BATHYMETRY["marshes"]).difference(sea),
    }
    cut = []
    for zone, en, it, refs, height, geometry in zones:
        if zone in CUT_BY_CHANNELS and height < .3:
            geometry = geometry.difference(layers["channels"])
            if height < 0:
                geometry = geometry.difference(layers["marshes"])
        cut.append((zone, en, it, refs, height, geometry))
    # The basin and the sea stay lowest; the bathymetry lies directly above them.
    assert [zone[0] for zone in cut[:2]] == ["lagoon", "adriatic"]
    return cut[:2] + [(zone, en, it, refs, height, layers[key]) for zone, en, it, refs, height, key in BATHYMETRY_ZONES] + cut[2:]


def partition(era, clipped):
    """Assign each cell of the noded boundaries to the highest-priority zone covering it."""
    # Node all boundaries together so adjacent polygons share identical edges.
    # On the natural archipelago the noding snap-rounds every crossing to the outlines' grid.
    grid = PRECISION_BEFORE_900 if era in NATURAL else None
    boundaries = union_all([zone[-1].boundary for zone in clipped], grid_size=grid)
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


def area_m2(geometry):
    return geometry.area * METRES_PER_LONGITUDE * METRES_PER_DEGREE


def split_basin(era, features, levels):
    """Split the finished cells of the lagoon basin into flats and the channels of the 2002 survey (BASIN_FLATS).

    A patch keeps its id and label for its flats, and its channels take the patch's number under lagoon-channels.
    A patch with no flats wide enough to draw stays whole, as it was. Returns the features and the area in square
    metres whose class changes with the water.
    """
    mask = shape(BATHYMETRY["channels"])
    zone, en, it, refs, elevation, _ = next(entry for entry in BATHYMETRY_ZONES if entry[0] == "lagoon-channels")

    def narrow(piece):
        metric = affinity.scale(piece, METRES_PER_LONGITUDE, METRES_PER_DEGREE, origin=(0, 0))
        return metric.buffer(-BASIN_MIN_WIDTH_M / 2).is_empty

    def record(feature, height, pieces, **fields):
        surface = round(levels[1] + height, 4)
        pieces = sorted(pieces, key=lambda piece: piece.bounds)
        return {**feature, "surfaceM": surface, "classes": [classify(surface, water) for water in levels],
                "geometry": mapping(MultiPolygon(pieces) if len(pieces) > 1 else pieces[0]), **fields}

    out, uncertainty_area = [], 0
    for feature in features:
        if feature["zone"] != "lagoon":
            out.append(feature)
            continue
        cell = shape(feature["geometry"])
        # Node once, unsnapped, so both classes share their vertices and the patch keeps its outline.
        faces = [face for face in polygonize(unary_union([cell.boundary, mask.boundary]))
                 if cell.covers(face.representative_point())]
        channels = unary_union([face for face in faces if mask.covers(face.representative_point())])
        flats = unary_union([face for face in faces if not mask.covers(face.representative_point())])
        # Narrow flats join the channel first, then any channel still too narrow joins the flats.
        channels = unary_union([channels, *filter(narrow, polygons(flats))])
        kept = [piece for piece in polygons(channels) if not narrow(piece)]
        dropped = [piece for piece in polygons(channels) if narrow(piece)]
        flats = list(polygons(unary_union([*(piece for piece in polygons(flats) if not narrow(piece)), *dropped])))
        # If the entire original patch is narrower than the drawing limit, moving
        # the channel pieces back to the flats would otherwise reclassify it.
        if not flats or narrow(cell):
            out.append(feature)
            continue
        out.append(record(feature, BASIN_FLATS[era], flats))
        if out[-1]["classes"][0] != out[-1]["classes"][-1]:
            uncertainty_area += sum(area_m2(piece) for piece in flats)
        if kept:
            part = feature["id"].rsplit("-", 1)[1]
            out.append(record(feature, elevation, kept, id=f"{era}-{zone}-{part}", zone=zone,
                              label={"en": en, "it": it}, sourceIds=refs.split()))
    return out, uncertainty_area


def edition(era, levels):
    low, working, high = levels
    zones = []
    reference = era == "1500"
    # The editions on the natural archipelago draw rounded outlines. The later editions keep their
    # drawn corners, because the medieval block groups are baked against them.
    smooth = era in NATURAL
    landforms = LAND_FORMS + REFERENCE_LANDFORMS if reference else LAND_FORMS
    for zone, en, it, refs, elevations, points in landforms:
        if reference and zone in REFERENCE_REPLACEMENTS:
            continue
        height = elevation_in(elevations, era)
        if height is None:
            continue
        if isinstance(points, dict) and "type" in points:
            geometry = shape(points)
        elif isinstance(points, dict):
            # An outline for each edition: a geometry, or the union of its rings, drawn as authored.
            rings = edition_entry(points, era)
            geometry = shape(rings) if isinstance(rings, dict) else Polygon(rings[0]) if len(rings) == 1 \
                else unary_union([Polygon(ring) for ring in rings])
        else:
            geometry = Polygon(spline(points) if smooth and zone not in EXACT_OUTLINES else points)
        zones.append((zone, en, it, refs, height, geometry))
    if smooth:
        zones = archipelago(zones)
    if smooth:
        zones = with_bathymetry(zones)
    if era == "c1346":
        olivolo = next(zone[-1] for zone in zones if zone[0] == "olivolo")
        zones.append((
            "olivolo-east-flats", "Uncertain ground beyond the medieval yard",
            "Terreni incerti oltre il cantiere medievale",
            "central2017 central1999 woodcut1500 menichelli-arsenale", -.23,
            olivolo.intersection(Polygon(CASTELLO_EAST_SECTOR)),
        ))
    if any(zone[0] == "san-marco-basin" for zone in zones):
        # The basin reaches the dated edges of built ground. The edges and the dated Giudecca Canal keep their own ground.
        town = unary_union([shape(EDGES["edges"][area][era]["geometry"]) for area in EDGES["areas"]])
        giudecca = next(zone[-1] for zone in zones if zone[0] == "giudecca-channel")
        reach = unary_union([Polygon(ring) for ring in SAN_MARCO_BASIN_REACH]).difference(town).difference(giudecca)
        zones = [(*zone[:-1], zone[-1].union(reach)) if zone[0] == "san-marco-basin" else zone for zone in zones]
    outlines = CHANNEL_OUTLINES_C1000 if era in ("c1000", "c1050", "c1100", "c1120", "c1160") else CHANNEL_OUTLINES
    zones.extend(
        (zone, en, it, refs, -1.35, shape(outlines[zone]) if smooth and zone in outlines
         else channel_polygon(points, width, smooth))
        for zone, en, it, refs, dates, width, points in CHANNELS + REFERENCE_CHANNELS
        if era in dates.split()
    )
    clipped = []
    for zone, en, it, refs, elevation, geometry in reversed(zones):
        if not geometry.is_valid:
            raise ValueError(f"Invalid input polygon for {zone}")
        geometry = set_precision(geometry, PRECISION_BEFORE_900 if smooth else PRECISION).intersection(EXTENT)
        if smooth:
            # Snapping can collapse slivers to lines; keep the areas so their outlines reach the noding.
            geometry = unary_union(list(polygons(geometry)))
        clipped.append((zone, en, it, refs, elevation, geometry))

    assigned = partition(era, clipped)
    zone, en, it, refs, elevations = BUILT_GROUND
    if elevation_in(elevations, era) is not None:
        # The dated edges of built ground win over the regional proxies, one cell per area.
        built = [(f"{zone}-{area}", en, it, refs, elevation_in(elevations, era), piece)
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
        # On the natural archipelago the channels split the flats into many parts, so each zone is one record.
        for part, piece in enumerate([MultiPolygon(pieces)] if smooth and pieces else pieces):
            features.append({
                "id": f"{era}-{zone}-{part + 1}",
                "zone": "olivolo" if zone == "olivolo-east-flats" else zone,
                "label": {"en": en, "it": it},
                "sourceIds": refs.split(),
                "surfaceM": surface,
                "classes": classifications,
                "geometry": mapping(piece),
            })
    if era in BASIN_FLATS:
        features, flats_area = split_basin(era, features, levels)
        uncertainty_area += flats_area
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
    result = {era: edition(era, levels) for era, levels in LEVELS.items()}
    OUTPUT.write_text(json.dumps({"bounds": BOUNDS, "editions": {era: terrain for era, terrain in result.items()
                                                                 if era not in SEPARATE}}, separators=(",", ":")) + "\n")
    for era in sorted(SEPARATE):
        OUTPUT.with_name(f"geometry-{era}.json").write_text(
            json.dumps({"bounds": BOUNDS, "editions": {era: result[era]}}, separators=(",", ":")) + "\n")
    cannaregio = shape(MEDIEVAL_PACKET["c1200SiteGeometry"]["medieval-cannaregio-channel"])
    banks = {
        "c1200": waterway_banks(result["c1200"]["features"], cannaregio),
        "c1346": waterway_banks(result["c1346"]["features"]),
    }
    OUTPUT.with_name("waterway-banks.json").write_text(json.dumps(banks, separators=(",", ":")) + "\n")
