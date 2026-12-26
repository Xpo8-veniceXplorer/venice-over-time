"""Draw the Rivoalto islands and channels before 900 on the pattern of Ammerman's island map.

Ammerman's map of the early archipelago, reproduced by Gelichi (2015, fig. 2) and measured in
research/notes/early/pre1000/island-geography.md, puts about 78 ha of firm ground and 89 ha of marsh in the
Rialto group. The firm ground lies mostly in the Grand Canal bend, on the left bank from Rialto to San Zaccaria
and in the Gemine; the west and Castello are mostly marsh, with lakes inside the islands. The map is a
copyrighted figure and is not traced: its measured areas and Grand Canal widths are targets, and the note's
places set where the ground lies. No outline follows the canals or edges of the c. 1200 town. Run from the
repository root:

    uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/archipelago.py

1. Firm ground, Ammerman's soil class. A rise (tumba) round each place the research puts on natural ground:
   the parish rises and the excavated nuclei. Each is an ellipse of the area given below, ASPECT times as long
   as it is wide, laid along the nearest reach of the Grand Canal like the levee crest of a tidal channel, with
   a seeded wobble of its edge. The areas are set so that each band of longitude comes close to Ammerman's
   soil, after the Grand Canal, the lakes and the drawn Dorsoduro flats, which keep priority, are taken out.
2. Marsh. A skirt round each rise, SKIRT times its area with a looser seeded edge, and marsh islands where
   the research puts marsh.
3. Lakes inside the islands, at the lakes the written record attests, each with a rim of marsh.
4. The Grand Canal follows the centre line of the dated canal at the widths measured on Ammerman's map,
   interpolated along it between the measuring points.
5. Creeks. The channels between the islands run through the marsh halfway between neighbouring places, along
   the edges of their Voronoi cells, kept off the firm ground and the sites. Each meanders with a wavelength
   of about MEANDER_WAVELENGTH widths, within the 10–20 widths Marani et al. (2002) measured in the lagoon.

The c. 1200 town is read only for `laterTown`, the area where build.py keeps the 2002 channels out: the 2002
survey has no bed there, and its channels beside it follow the later shores. The random wobble and meanders
come from SEED, so two runs give the same file.
"""

import json
import math
import random
from pathlib import Path

from shapely import affinity, set_precision, voronoi_polygons
from shapely.geometry import LineString, MultiPoint, Point, Polygon, mapping, shape
from shapely.ops import unary_union

from landforms import SITES_BEFORE_900

DATA = Path(__file__).resolve().parents[1]
OUTPUT = Path(__file__).with_name("rivoalto-archipelago.json")
METRES_PER_DEGREE = math.pi * 6371008.8 / 180
METRES_PER_LONGITUDE = METRES_PER_DEGREE * math.cos(math.radians(45.445))
SEED = 840

# Firm ground: (place, [lon, lat], hectares). The positions are the parish cores of
# research/data/period-city/medieval-edges.json, or the nucleus and site locators of research/data/early-settlement.json
# and early-rivoalto.json, for the places island-geography.md (sections 3 and 8) puts on the natural rises.
FIRM = [
    # West of 12.325 E: Luprio's western tumbe and the Cannaregio bank at Santa Lucia. Ammerman: 9.4 ha.
    ("san-simeone-profeta", (12.32451, 45.4407), 7.0),
    ("santa-lucia", (12.32103, 45.44108), 7.0),
    # The Grand Canal bend, 12.325–12.335 E: Sant'Agostin, whose construction surface of about 1000 stood about 0.5 m
    # above the water, San Polo, Luprio at San Giacomo dall'Orio, the upper bend, and on the left bank San Marcuola with
    # Ca' Vendramin, and San Benetto; and the natural bank behind the Ca' Foscari reclamation, which advanced
    # into the canal in 610–770. Ammerman: 27.0 ha.
    ("san-polo", (12.32968, 45.43716), 7.0),
    ("sant-agostin", (12.32857, 45.43865), 4.5),
    ("san-giacomo-dall-orio", (12.32742, 45.44012), 3.5),
    ("san-zan-degola", (12.3279, 45.4416), 2.5),
    ("santa-maria-mater-domini", (12.33034, 45.44005), 3.0),
    ("san-cassiano", (12.33214, 45.43971), 3.0),
    # Between the San Marcuola parish core and the Ca' Vendramin locator.
    ("san-marcuola", (12.3291, 45.44275), 4.0),
    ("san-benetto", (12.33239, 45.43566), 3.0),
    ("ca-foscari", (12.32639, 45.43454), 1.5),
    # The left bank from Rialto to San Zaccaria, 12.335–12.345 E: the Rialto rise at San Bartolomeo and San
    # Salvador, Rialto Nova at San Giacomo di Rialto, Malibran, Santi Apostoli, San Zulian, Santa Maria Formosa
    # and San Zaccaria. Ammerman: 23.0 ha.
    ("san-bartolomeo", (12.33646, 45.43755), 8.0),
    ("san-giacomo-di-rialto", (12.33546, 45.4385), 1.5),
    ("malibran", (12.3378, 45.439), 3.0),
    ("santi-apostoli", (12.33675, 45.44049), 3.5),
    # 50 m north of the San Zulian parish core, off the San Marco ground, which cores show was mudflat.
    ("san-zulian", (12.33864, 45.43625), 2.5),
    ("santa-maria-formosa", (12.34104, 45.43703), 3.5),
    ("san-zaccaria", (12.34357, 45.43471), 4.0),
    # East of 12.345 E: the Gemine at San Lorenzo and the Bragora, and Olivolo. Ammerman: 12.2 ha.
    ("san-lorenzo", (12.345497, 45.437292), 2.5),
    ("san-giovanni-in-bragora", (12.34699, 45.43434), 2.5),
    ("olivolo", (12.35986, 45.43454), 7.5),
]
# Marsh islands: (place, [lon, lat], hectares, aspect, bearing in degrees east of north, or None to follow the
# Grand Canal). Ammerman's marsh: 19.6 ha west of 12.325 E, 25.4 ha in the bend, 14.0 ha on the left bank and
# 24.7 ha east of 12.345 E, with the rims of the firm ground.
MARSH = [
    # Canaleclo, the reed marsh round the Cannaregio canal (San Giobbe).
    ("canaleclo", (12.32042, 45.44497), 10.0, 1.6, 30),
    # The marsh between Luprio and Dorsoduro, attacked from San Giacomo in the 13th century (San Pantalon).
    ("luprio-dorsoduro", (12.32473, 45.43571), 6.0, 1.4, None),
    # The ponds and marsh at San Tomà, San Stin and San Pantalon, round the lago dei Frari.
    ("frari", (12.32636, 45.43687), 6.0, 1.3, None),
    # The marsh round the lacus Badovariorum (Santi Simone e Giuda).
    ("santi-simone-e-giuda", (12.32241, 45.4403), 4.5, 1.3, None),
    # Santo Stefano and San Samuele, west San Marco: marsh beside the La Fenice core, where the natural
    # surface stood 2.4 m below the c. 840 water.
    ("san-samuele", (12.32829, 45.43362), 4.5, 1.5, None),
    # North of San Marziale, towards the reed marsh beyond the Misericordia.
    ("san-marziale", (12.33294, 45.44382), 6.0, 1.5, None),
    # The marsh between the Gemine and Olivolo (Santa Ternita and San Biagio), and the San Pietro di Castello
    # marsh, not located, set between Olivolo and the Celestia.
    ("santa-ternita", (12.34872, 45.43728), 6.0, 1.4, 160),
    ("san-pietro-marsh", (12.3575, 45.4385), 7.0, 1.5, 120),
    ("san-biagio", (12.35028, 45.43251), 3.0, 1.5, 70),
    ("castello-north", (12.3525, 45.4405), 4.0, 1.4, 120),
]
# Lakes attested inside the islands: (lake, [lon, lat], hectares). island-geography.md, section 6.
LAKES = [
    ("lacus-badovariorum", (12.32241, 45.4403), 1.2),
    # Inside Luprio, within the note's 250 m of San Giacomo dall'Orio, to its north-west.
    ("lacus-luprio", (12.3262, 45.4411), 1.0),
    ("lago-dei-frari", (12.32636, 45.43687), 1.0),
    ("piscina-di-san-silvestro", (12.3334, 45.43743), 0.8),
]
# Grand Canal widths measured on Ammerman's map (island-geography.md, section 5), held within the note's
# 60–100 m for the northern reach and 130–150 m for the southern: (point, [lon, lat] near it, metres).
# Each is measured where the centre line passes closest to the point.
GRAND_CANAL_WIDTHS = [
    ("San Marcuola", (12.32868, 45.44293), 62),
    ("San Stae", (12.33064, 45.44132), 86),
    ("Ca' d'Oro", (12.33391, 45.44088), 96),
    ("Rialto bridge", (12.33593, 45.43804), 64),
    # The reach in front of San Benetto and Sant'Angelo.
    ("Sant'Angelo", (12.33239, 45.43566), 139),
    ("Ca' Foscari bend", (12.3266, 45.4345), 146),
    ("Accademia", (12.32891, 45.43166), 146),
]
ASPECT = 1.5
WOBBLE = 0.12
SKIRT = 1.9
SKIRT_WOBBLE = 0.22
LAKE_RIM = 15
# Metres. Creeks keep this far off the firm ground and the sites, and are drawn only where longer than MIN_CREEK.
FIRM_CLEARANCE = 6
SITE_CLEARANCE = 12
MIN_CREEK = 40
CREEK_WIDTHS = (14, 24)
MEANDER_WAVELENGTH = 12
MEANDER_AMPLITUDE = 0.8
# Islands narrower than twice this, or smaller than MIN_ISLAND_M2, are dropped.
MIN_HALF_WIDTH = 4
MIN_ISLAND_M2 = 400
SIMPLIFY_M = 1
# The c. 1200 town for the 2002 channel mask, as before: gaps narrower than twice CLOSE_GAPS close up.
CLOSE_GAPS = 25
LATER_TOWN_REACH = 18


def metres(geometry):
    return affinity.scale(geometry, METRES_PER_LONGITUDE, METRES_PER_DEGREE, origin=(0, 0))


def degrees(geometry):
    return affinity.scale(geometry, 1 / METRES_PER_LONGITUDE, 1 / METRES_PER_DEGREE, origin=(0, 0))


def point(lonlat):
    return Point(lonlat[0] * METRES_PER_LONGITUDE, lonlat[1] * METRES_PER_DEGREE)


def parts(geometry):
    return [part for part in getattr(geometry, "geoms", [geometry]) if part.geom_type == "Polygon" and not part.is_empty]


def multipolygon(geometry):
    geometry = set_precision(degrees(geometry), 0.000001)
    return {"type": "MultiPolygon", "coordinates": [mapping(part)["coordinates"] for part in sorted(parts(geometry), key=lambda p: p.bounds)]}


def chaikin(points, rounds=3):
    for _ in range(rounds):
        cut = [points[0]]
        for (ax, ay), (bx, by) in zip(points, points[1:]):
            cut += [(.75 * ax + .25 * bx, .75 * ay + .25 * by), (.25 * ax + .75 * bx, .25 * ay + .75 * by)]
        points = cut + [points[-1]]
    return points


def grand_canal_axis(canal):
    """The centre line of the dated canal, from its western mouth to the basin.

    Its outline runs up one bank and back down the other: vertex i faces vertex 51 − i (0 for 51), and the
    western mouth's vertices 1 and 2 face 4 and 3.
    """
    ring = list(canal.exterior.coords)[:-1]
    assert len(ring) == 46
    pairs = [(2, 3), (1, 4)] + [(i, (51 - i) % 46) for i in range(5, 26)]
    assert all(math.dist(ring[a], ring[b]) < 60 for a, b in pairs[2:])
    return LineString(chaikin([((ring[a][0] + ring[b][0]) / 2, (ring[a][1] + ring[b][1]) / 2) for a, b in pairs]))


def grand_canal(axis, sites, measured=GRAND_CANAL_WIDTHS):
    """The canal at the measured widths, interpolated between the measuring points, clear of the sites."""
    stations = sorted((axis.project(point(lonlat)), width) for _, lonlat, width in measured)
    def width(s):
        if s <= stations[0][0]:
            return stations[0][1]
        for (s0, w0), (s1, w1) in zip(stations, stations[1:]):
            if s <= s1:
                return w0 + (w1 - w0) * (s - s0) / (s1 - s0)
        return stations[-1][1]
    count = int(axis.length / 4)
    samples = [axis.interpolate(axis.length * k / count) for k in range(count + 1)]
    pieces = [LineString([a, b]).buffer((width(axis.project(a)) + width(axis.project(b))) / 4, quad_segs=8)
              for a, b in zip(samples, samples[1:])]
    canal = unary_union(pieces).difference(sites.buffer(3, quad_segs=4))
    widths = [{"name": name, "coordinates": [round(c, 6) for c in degrees(axis.interpolate(axis.project(point(lonlat)))).coords[0]],
               "widthM": width_m} for name, lonlat, width_m in measured]
    return canal, widths


def bearing_along(axis, at):
    """The direction of the canal's nearest reach, in radians from east."""
    s = axis.project(at)
    a, b = axis.interpolate(max(s - 40, 0)), axis.interpolate(min(s + 40, axis.length))
    return math.atan2(b.y - a.y, b.x - a.x)


def blob(rng, centre, hectares, aspect, angle, wobble=WOBBLE, count=72):
    """An ellipse of this area and aspect, turned by angle, its edge pushed in and out by a smooth seeded profile."""
    radius = math.sqrt(hectares * 10_000 / math.pi)
    a, b = radius * math.sqrt(aspect), radius / math.sqrt(aspect)
    terms = [(harmonic, rng.uniform(0, 2 * math.pi), rng.uniform(.5, 1) / math.sqrt(harmonic)) for harmonic in (2, 3, 5, 8)]
    norm = math.sqrt(sum(weight ** 2 for _, _, weight in terms) / 2)
    ring = []
    for k in range(count):
        t = 2 * math.pi * k / count
        scale = 1 + wobble * sum(weight * math.sin(harmonic * t + phase) for harmonic, phase, weight in terms) / norm
        x, y = a * math.cos(t) * scale, b * math.sin(t) * scale
        ring.append((centre.x + x * math.cos(angle) - y * math.sin(angle), centre.y + x * math.sin(angle) + y * math.cos(angle)))
    return Polygon(ring)


def meander(rng, line, width):
    """Give a creek meanders about MEANDER_WAVELENGTH widths long, fading to nothing at both ends."""
    wavelength = MEANDER_WAVELENGTH * width * rng.uniform(.8, 1.25)
    phase = rng.uniform(0, 2 * math.pi)
    count = max(2, int(line.length / 3))
    out = []
    for k in range(count + 1):
        s = line.length * k / count
        here, ahead = line.interpolate(s), line.interpolate(min(s + 1, line.length))
        behind = line.interpolate(max(s - 1, 0))
        dx, dy = ahead.x - behind.x, ahead.y - behind.y
        norm = math.hypot(dx, dy) or 1
        fade = min(1, s / wavelength, (line.length - s) / wavelength)
        offset = MEANDER_AMPLITUDE * width * fade * math.sin(2 * math.pi * s / wavelength + phase)
        out.append((here.x - dy / norm * offset, here.y + dx / norm * offset))
    return LineString(out)


def later_town():
    """The c. 1200 town reaching a little past its edges, where the 2002 survey has no bed."""
    edges = json.loads((DATA / "period-city" / "medieval-edges.json").read_text(encoding="utf-8"))
    town = unary_union([metres(shape(edges["edges"][area]["c1200"]["geometry"]))
                        for area in edges["areas"] if area != "giudecca"])
    return town.buffer(CLOSE_GAPS, quad_segs=4).buffer(-CLOSE_GAPS, quad_segs=4).buffer(LATER_TOWN_REACH, quad_segs=4)


def clean(geometry):
    geometry = geometry.buffer(-MIN_HALF_WIDTH, quad_segs=4).buffer(MIN_HALF_WIDTH, quad_segs=4)
    return unary_union([part for part in parts(geometry) if part.area >= MIN_ISLAND_M2])


def draw():
    """The archipelago in local metres, as main() writes it. archipelago_c1000.py builds c. 1000 on it."""
    rng = random.Random(SEED)
    packet = json.loads((DATA / "early-medieval.json").read_text(encoding="utf-8"))
    dated = shape(next(feature["geometry"] for feature in packet["features"] if feature["properties"]["id"] == "medieval-grand-canal"))
    sites = unary_union([metres(shape(geometry)) for geometry in SITES_BEFORE_900])
    axis = metres(grand_canal_axis(dated))
    canal, widths = grand_canal(axis, sites)

    rises, skirts = [], []
    for _, lonlat, hectares in FIRM:
        centre = point(lonlat)
        angle = bearing_along(axis, centre)
        rises.append(blob(rng, centre, hectares, ASPECT, angle))
        skirts.append(blob(rng, centre, hectares * SKIRT, ASPECT, angle, SKIRT_WOBBLE))
    islets = [blob(rng, point(lonlat), hectares, aspect,
                   bearing_along(axis, point(lonlat)) if bearing is None else math.radians(90 - bearing))
              for _, lonlat, hectares, aspect, bearing in MARSH]
    firm = unary_union(rises).buffer(4, quad_segs=4).buffer(-4, quad_segs=4)
    marsh = unary_union(skirts + islets + [firm])
    lakes = unary_union([blob(rng, point(lonlat), hectares, 1.2, rng.uniform(0, math.pi)) for _, lonlat, hectares in LAKES])
    firm = firm.difference(lakes.buffer(LAKE_RIM, quad_segs=8))
    ground = marsh.difference(lakes)

    # Creeks along the Voronoi edges between the places, through the marsh only.
    anchors = MultiPoint([point(entry[1]) for entry in FIRM + MARSH])
    edges = voronoi_polygons(anchors, extend_to=ground.envelope.buffer(500), only_edges=True)
    room = ground.difference(firm.buffer(FIRM_CLEARANCE, quad_segs=4)).difference(sites.buffer(SITE_CLEARANCE, quad_segs=4))
    pieces = [line for line in getattr(edges.intersection(room), "geoms", [])
              if line.geom_type == "LineString" and line.length >= MIN_CREEK]
    creeks = []
    for line in sorted(pieces, key=lambda line: (round(line.centroid.x), round(line.centroid.y))):
        width = rng.uniform(*CREEK_WIDTHS)
        creeks.append(meander(rng, line, width).buffer(width / 2, quad_segs=4))
    creeks = unary_union(creeks).intersection(room)

    islands = clean(ground.difference(creeks).difference(canal)).simplify(SIMPLIFY_M)
    firm = clean(firm.intersection(islands)).simplify(SIMPLIFY_M).intersection(islands)
    channels = unary_union([creeks, lakes]).difference(canal).simplify(SIMPLIFY_M)
    return {"axis": axis, "sites": sites, "canal": canal, "widths": widths, "islands": islands, "firm": firm,
            "creeks": creeks, "lakes": lakes, "channels": channels}


def main():
    drawn = draw()
    OUTPUT.write_text(json.dumps({
        "method": {
            "inputs": ["research/notes/early/pre1000/island-geography.md (areas, widths and places)",
                       "research/data/period-city/medieval-edges.json parish cores and c1200 edges (laterTown only)",
                       "research/data/early-medieval.json medieval-grand-canal (centre line)",
                       "research/data/early-rivoalto.json, early-ducal.json and early-north.json site footprints"],
            "seed": SEED, "aspect": ASPECT, "wobble": WOBBLE, "skirt": SKIRT, "skirtWobble": SKIRT_WOBBLE, "lakeRimM": LAKE_RIM,
            "firmClearanceM": FIRM_CLEARANCE, "siteClearanceM": SITE_CLEARANCE, "minCreekM": MIN_CREEK,
            "creekWidthsM": list(CREEK_WIDTHS), "meanderWavelengthWidths": MEANDER_WAVELENGTH,
            "meanderAmplitudeWidths": MEANDER_AMPLITUDE, "minHalfWidthM": MIN_HALF_WIDTH, "minIslandM2": MIN_ISLAND_M2,
            "simplifyM": SIMPLIFY_M, "closeGapsM": CLOSE_GAPS, "laterTownReachM": LATER_TOWN_REACH,
            "firm": [[name, list(lonlat), hectares] for name, lonlat, hectares in FIRM],
            "marsh": [[name, list(lonlat), hectares] for name, lonlat, hectares, *_ in MARSH],
            "lakes": [[name, list(lonlat), hectares] for name, lonlat, hectares in LAKES],
        },
        "grandCanalWidths": drawn["widths"],
        # Use the same course for settlement on the two banks, including after the canal narrows.
        "grandCanalAxis": [[round(x, 7), round(y, 7)] for x, y in degrees(drawn["axis"]).coords],
        "islands": multipolygon(drawn["islands"]),
        "firm": multipolygon(drawn["firm"]),
        "channels": multipolygon(drawn["channels"]),
        "grandCanal": multipolygon(drawn["canal"].simplify(SIMPLIFY_M)),
        "laterTown": multipolygon(later_town().simplify(4)),
    }, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
