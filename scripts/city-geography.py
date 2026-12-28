"""Bake the dated city surfaces and modeled roof tiers from the local tile extract."""

from collections import defaultdict
from hashlib import sha256
import gzip
import json
import re
from math import atan2, cos, hypot, radians, sin
from pathlib import Path
from statistics import median
from subprocess import check_call, check_output
from sys import argv

from shapely import STRtree, affinity, make_valid, prepare, transform
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box, mapping, shape
from shapely.ops import split, unary_union

from ctrn_survey import survey_records
from giudecca_1997 import bake_base_water, dated_surfaces, trim_stock
from ordinary_review import apply_ordinary_reviews, mark_superseded, named_reviews
from period_city import bake, c1600, islands
from period_city.slots import SLOT, SLOTS, between, following, preceding

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'city'
# The city rectangle that clips the OpenFreeMap stock. The island areas draw their own stock (scripts/island-stock.py).
BOUNDS = (12.306, 45.421, 12.374, 45.4512)
# The tiles cover the whole model, the city and the island areas (cityModelBounds in src/lagoon-coverage.js).
MODEL_BOUNDS = tuple(json.loads((ROOT / 'src' / 'model-region.json').read_text())['bounds'])
# The registered island polygons. An OpenFreeMap part that reaches them gives way to the island stock, which takes a
# building that overlaps them (scripts/island-stock.py).
ISLAND_GROUND = unary_union([polygon for polygons in islands.area_polygons().values() for polygon in polygons])
prepare(ISLAND_GROUND)
# Venice is small enough for this local metre approximation. It is used for offsets,
# not to re-register the surveys or to calculate archival measurement accuracy.
def metric(x, y):
    return (x - 12.33) * 78100, (y - 45.43) * 111100


def geographic(x, y):
    return x / 78100 + 12.33, y / 111100 + 45.43


def project(geometry):
    return transform(geometry, metric, interleaved=False)


def features(geometry, kind):
    if geometry.geom_type == kind:
        if not geometry.is_empty:
            yield geometry
    elif hasattr(geometry, 'geoms'):
        for child in geometry.geoms:
            yield from features(child, kind)


def coords(points):
    # Store traces below as offsets in thousandths of a degree around the city.
    return [(12.3 + x / 1000, 45.4 + y / 1000) for x, y in points]


def polygon(points):
    return project(Polygon(coords(points)))


def line(points):
    return project(LineString(coords(points)))


def feature(geometry, *, coordinate_decimals=6, **properties):
    geometry = mapping(transform(geometry, geographic, interleaved=False))
    geometry = json.loads(json.dumps(geometry), parse_float=lambda value: round(float(value), coordinate_decimals))
    return dict(type='Feature', geometry=geometry, properties=properties)


periods = []
build_masks = []
masked_surfaces = {}


def surface(name, kind, first, last, geometry, exclude_buildings=False, **properties):
    periods.append(feature(geometry, id=name, kind=kind, first=first, last=last, **properties))
    if exclude_buildings:
        build_masks.append((first, last, geometry))
        masked_surfaces[name] = geometry


def trim_to_register(name, land):
    """Keep a schematic lagoon trace as water, and as a building mask, only where the 1808 register maps no land.
    Returns the area removed in square metres."""
    item, = (item for item in periods if item['properties']['id'] == name)
    geometry = masked_surfaces[name]
    trimmed = geometry.difference(land)
    item['geometry'] = feature(trimmed)['geometry']
    build_masks[:] = [(first, last, trimmed if mask is geometry else mask) for first, last, mask in build_masks]
    masked_surfaces[name] = trimmed
    return round(geometry.intersection(land).area)


# 0 = 1500, 1 = c1729, 2 = 1846, 3 = c1863, 4 = c1886, 5 = 1913, 6 = 1997, 7 = today.
# Broad reclaimed areas: local traces from the registered plan tiles. Extend into
# the lagoon so present-day quays, docks and reclaimed edges are covered.
surface('western-lagoon-before-port', 'water', 0, 3, polygon([
    (-1, 47), (16.8, 47), (17, 45.2), (17.4, 44.2), (18.6, 42.8), (19.3, 41.4),
    (19.1, 40.6), (17.2, 39.8), (16.2, 38.7), (15.3, 37.8), (15.4, 36.4),
    (14.8, 34.3), (13.8, 33.4), (10.2, 32.4), (9.1, 31.15), (8.5, 30.7),
    (-1, 30.5),
]), True)
surface('pedestrian-terminal-before-road', 'water', 0, 5, polygon([
    (16.9, 40.1), (18.0, 40.1), (19.0, 39.6), (19.13, 38.7), (18.6, 37.45),
    (17.8, 37.3), (17.35, 37.65), (17.55, 38.5),
]), True)
surface('campo-di-marte-earlier-water', 'water', 0, 1, polygon([
    (10.1, 32.36), (13.6, 33.15), (15.2, 33.75), (15.0, 36.9), (14.8, 38.1),
    (13.5, 37.6), (10.2, 34.1),
]), True)
surface('santa-chiara', 'land', 0, 3, polygon([
    (16.9, 39.95), (17.55, 40.38), (18.15, 39.93), (17.68, 39.43), (17.38, 39.39),
]))
surface('santa-lucia-before-rail-yards', 'land', 0, 2, polygon([
    (18.35, 42.05), (19.09, 42.67), (20.41, 42.34), (21.68, 41.4),
    (21.1, 40.91), (20.17, 39.95), (19.64, 40.08), (19.57, 41.26),
]))
surface('early-rail-yard', 'land', 3, 3, polygon([
    (16.1, 43.95), (17.35, 44.14), (19.28, 43.23), (21.75, 41.19),
    (21.0, 40.55), (19.3, 41.6), (17.25, 42.57), (16.3, 43.0),
]))
surface('western-docks-before-twentieth-century-extensions', 'water', 4, 5, polygon([
    (-1, 47), (16.1, 47), (16.85, 44.2), (15.45, 42.75), (17.0, 41.58),
    (16.8, 41.06), (11.5, 39.3), (7, 33.85), (-1, 32.0),
]), True)
surface('late-port-moorage', 'water', 4, 5, polygon([
    (10.55, 37.8), (12.41, 38.51), (13.28, 37.85), (12.1, 36.1),
    (10.5, 34.05), (9.41, 33.06), (8.64, 33.51),
]), True)
# Early deposits are documented from 1839–40, but there is no support for placing
# a dry-land outline locally on the 1846 and c. 1863 editions. See the edition notes.
surface('sacca-fisola-before-housing', 'water', 0, 5, polygon([
    (5.0, 30.3), (18.95, 29.47), (18.93, 28.85), (17.52, 26.04),
    (18.35, 25.35), (17.7, 23.3), (5.0, 23.0),
]), True)
surface('sacca-fisola-north-patch', 'reclaimed', 4, 5, polygon([
    (14.25, 28.87), (15.01, 28.92), (18.35, 28.71), (18.66, 28.45),
    (18.55, 28.03), (17.76, 26.20), (17.52, 26.08), (16.78, 26.20),
    (14.84, 26.8), (14.28, 27.03), (14.12, 27.42), (14.21, 28.13),
]))
surface('san-biagio-unbroken-patch', 'reclaimed', 4, 4, polygon([
    (14.02, 26.47), (14.45, 26.43), (16.93, 25.77), (17.26, 25.63),
    (17.17, 25.46), (15.56, 25.02), (14.46, 24.9), (14.04, 25.03),
    (13.95, 25.72),
]))
for index, patch in enumerate([
    [(14.02, 26.42), (14.68, 26.42), (14.77, 25.00), (14.28, 24.93), (14.03, 25.2)],
    [(14.94, 26.34), (15.5, 26.18), (15.6, 25.13), (15.03, 25.09)],
    [(15.78, 26.11), (16.85, 25.8), (17.32, 25.56), (16.87, 25.35), (15.86, 25.18)],
]):
    surface(f'san-biagio-patch-{index + 1}', 'reclaimed', 5, 5, polygon(patch))

surface('santelena-modern-reclamation', 'water', 0, 5, polygon([
    (59.05, 32.18), (61.0, 32.12), (62.4, 33.19), (70.9, 33.19),
    (70.9, 24.6), (57.1, 24.55), (56.55, 25.87), (57.85, 26.94),
    (58.95, 28.11), (59.39, 29.2), (59.53, 30.52),
]), True)
# The monastery islet of Sant’Elena. No registered edition plan reaches it: the five sheets end west of
# 12.3622° E and the 1808 cadastre does not cover the island. The 1500 woodcut fit locates the monastery at
# the church, OSM way 138800732 (ODbL), so the islet is a schematic 70 m disc around the church centre, as in
# research/data/period-city/medieval-edges.json. Its shoreline is unknown. The earlier trace lay 312 m to the WSW.
surface('historic-santelena-islet', 'land', 0, 5, project(Point(12.3656505, 45.4271246)).buffer(70, quad_segs=8))
# San Michele and San Cristoforo della Pace were two islands until the canal between them was filled in 1835–1839
# (san-michele-lagoon-before-cemetery in src/evidence-revisions.js). No registered edition plan reaches them before
# 1913 and the 1808 cadastre does not cover them. The San Michele islet is the monastery's precinct as it stands,
# with the church, the two cloisters and the friars' garden, drawn round the walls it keeps so they stand whole and
# carried past the shore. The woodcut and the island's history put the smaller San Cristoforo in front of San
# Michele, to the south: its islet is a schematic 60 m disc. The rest of the modern island, 25 m beyond its shore,
# is lagoon in 1500 and c. 1729, and the stock on that lagoon and on the San Cristoforo disc is masked.
san_michele_precinct = project(Polygon([
    (12.347684, 45.449178), (12.347663, 45.449182), (12.347627, 45.449087), (12.347688, 45.449074),
    (12.347697, 45.448860), (12.347520, 45.448600), (12.347513, 45.448579), (12.347549, 45.448568),
    (12.347476, 45.448443), (12.347469, 45.448445), (12.347426, 45.448315), (12.347321, 45.448226),
    (12.347250, 45.448236), (12.347245, 45.448228), (12.347197, 45.448243), (12.347040, 45.448264),
    (12.346640, 45.448400), (12.346365, 45.448462), (12.346371, 45.448483), (12.346311, 45.448497),
    (12.346301, 45.448468), (12.346092, 45.448482), (12.346073, 45.448490), (12.346068, 45.448486),
    (12.346024, 45.448509), (12.346001, 45.448488), (12.345820, 45.448500), (12.346680, 45.449420),
    (12.347680, 45.449270),
]))
san_cristoforo_islet = project(Point(12.34625, 45.44775)).buffer(60, quad_segs=8)
surface('san-michele-lagoon-before-cemetery', 'water', 0, 1, project(Polygon([
    (12.343011, 45.446304), (12.342966, 45.446329), (12.343906, 45.447264), (12.344828, 45.447924),
    (12.345003, 45.447983), (12.345506, 45.448395), (12.345600, 45.448484), (12.345580, 45.448497),
    (12.346125, 45.448968), (12.346656, 45.449589), (12.347425, 45.449396), (12.347450, 45.449454),
    (12.348251, 45.449294), (12.348197, 45.449160), (12.351364, 45.447269), (12.347737, 45.444250),
    (12.346771, 45.444819), (12.346443, 45.444788), (12.346025, 45.444439), (12.344905, 45.445114),
    (12.344939, 45.445143), (12.344761, 45.445248), (12.344693, 45.445240), (12.344320, 45.445464),
    (12.344308, 45.445514), (12.344115, 45.445628), (12.344082, 45.445601), (12.342966, 45.446265),
])).difference(san_michele_precinct).difference(san_cristoforo_islet), True)
build_masks.append((0, 1, san_cristoforo_islet))
# The 1500 edition keeps the church, its campanile and the fifteenth-century first cloister. It leaves out the Cappella
# Emiliani at the island's tip, begun in 1528, and the ranges south of the first cloister: the city's leaflet dates the
# monastery on that side to 1501–1575, with the second cloister of 1501–1520 (san-michele-lagoon-before-cemetery).
SAN_MICHELE_AFTER_1500 = {
    'osm-8150536582-54b7228d737b5d5e', 'osm-8150536652-d7357b9f75e0f0ff',  # Cappella Emiliani
    'osm-1388412070-5c35bf531d87dd6e', 'osm-8150536480-d37aade982150070', 'osm-8150536480-2dfc58108e3464f0',
    'osm-1388412070-c6ecb7d12b08444f', 'osm-1388004650-a040e49b9bc9869d', 'osm-1388004650-673db107a0a2c1d2',
    'osm-1388004650-845c3439e3918ad1', 'osm-8156659820-213b481d5c404eee',
}
surface('santelena-parade-ground', 'reclaimed', 4, 5, polygon([
    (59.09, 30.48), (61.5, 30.66), (63.51, 30.56), (64.16, 29.59),
    (64.11, 27.97), (62.62, 26.6), (59.24, 27.21), (58.8, 27.55),
]))
surface('eastern-castello-before-gardens', 'water', 0, 1, polygon([
    (53.9, 30.56), (55.04, 30.0), (56.01, 29.41), (57.32, 27.6),
    (58.08, 27.73), (57.27, 29.01), (57.1, 29.7), (58.04, 30.43),
    (58.55, 30.66), (59.04, 31.11), (59.45, 30.17), (58.85, 26.54),
    (54.17, 26.42), (52.46, 28.13),
]), True)
# San Giuseppe di Castello and its convent stood throughout 1846–1913. The plan revised through 1846 and the c. 1863
# plan draw the convent's ranges around their courts, and the Salesian Visitation nuns gave the convent to the city
# as a school only in 1912 (castello-1846-independent-final-recheck.json). The garden leaves the church outline,
# OSM way 138803936 (pinned in research/data/period-city/event-ways.json), and the 1808 convent parcel open.
san_giuseppe_church = project(shape(json.loads((ROOT / 'research/data/period-city/event-ways.json').read_text())
                                    ['ways']['138803936']['geometry']))
with gzip.open(ROOT / 'research/data/period-city/parcels-1846.geojson.gz', 'rt') as parcel_source:
    san_giuseppe_convent, = (project(shape(item['geometry'])) for item in json.load(parcel_source)['features']
                             if item['properties']['id'] == 'epfl1808-15794')
surface('giardini', 'garden', 2, 5, polygon([
    (54.71, 30.59), (55.82, 30.85), (56.43, 30.41), (58.98, 30.95), (59.17, 30.15),
    (58.98, 28.8), (58.3, 27.75), (57.52, 27.69), (56.34, 28.91), (55.71, 29.55),
]).difference(san_giuseppe_church.union(san_giuseppe_convent)), True)
surface('giardini-first-pavilions', 'land', 5, 5, polygon([
    (56.45, 29.82), (56.65, 29.88), (56.94, 29.59), (56.79, 29.52),
]))
surface('arsenale-basin-divider', 'land', 0, 3, polygon([
    (51.43, 36.7), (51.59, 37.04), (54.34, 36.4), (56.74, 35.67),
    (56.43, 35.39), (54.22, 35.94), (52.5, 36.37),
]))
# Close the water revision offshore, with the western end on the existing
# enclosure edge. The southwest return meets the lagoon above San Pietro.
# The 1500 woodcut establishes the relationship between the enclosure and the
# lagoon. Use Ughi's later bank as a schematic guide for its placement.
pre_dock_offshore = [
    (55.4, 38.06), (55.71, 38.61), (56.968, 38.86), (56.968, 39.16),
    (59.0, 40.4), (62.53, 41.13), (63.49, 39.86), (63.49, 37.94),
    (63.0, 36.7), (61.2, 35.98),
]
# Ughi, registered z16 tiles. Combatti, Castello's reviewed pre-dock trace.
# Ettling corroborates the pre-works arrangement with a less certain fit.
ughi_bank = [
    (59.04, 35.548), (57.945, 36.376), (58.589, 36.993), (57.302, 37.309),
]
combatti_bank = [
    (59.265, 35.768), (58.902, 36.216), (58.225, 36.692),
    (58.635, 37.253), (57.56, 37.480),
]
for name, edition, bank in [
    ('arsenale-before-dry-docks', 0, ughi_bank),
    ('arsenale-before-dry-docks-c1729', 1, ughi_bank),
    ('arsenale-before-dry-docks-1846', 2, combatti_bank),
    ('arsenale-before-dry-docks-c1863', 3, combatti_bank),
]:
    surface(name, 'water', edition, edition, polygon([*pre_dock_offshore, *bank, (56.5, 37.682)]), True)
surface('arsenale-darsena-channels', 'water', 0, 3,
        line([(51.37, 36.8), (51.75, 36.23), (51.67, 36.13)]).buffer(5))

# Ughi shows open water in front of the island. The detached harbor wall is
# present in the 1841 correction. Cover only the modern detached wall here.
surface('san-giorgio-before-harbor-wall', 'water', 0, 1, polygon([
    (46.248, 29.280), (43.183, 30.064), (43.095, 30.098), (43.110, 30.202),
    (43.441, 30.330), (43.750, 30.323), (45.918, 29.749), (46.124, 29.653),
    (46.268, 29.501), (46.334, 29.341),
]))

# Suppress the later Piemonte headland in the c. 1886 comparison. This is a
# conservative display mask across the modern projection, with an approximate
# landward closure. The 1881 works plan shows the two older docks and open water
# farther east. The guidebook does not cover the entire site of the later dock.
surface('arsenale-piemonte-before-expansion', 'water', 4, 4, polygon([
    (61.15, 37.77), (63.4, 37.77), (63.4, 41.25), (61.15, 41.25),
]), True)
# Carry the existing banks into the rendered Cannaregio Canal (water feature
# 1773621192). Its bank crosses the rio obliquely, so the full 10 m opening
# needs more overlap than the shortest gap between the original polygons.
surface('rio-de-san-leonardo', 'water', 0, 1,
        line([(25.460172, 43.757341), (25.95, 43.68), (27.38, 43.74), (27.84, 43.81),
              (28.5, 43.98)]).buffer(5.0, cap_style='flat'), True)
rio_de_castelo = line([(50.63, 31.952), (52.7, 32.218), (54.18, 32.389),
                       (55.52, 32.487)]).buffer(9.2, cap_style='flat')
# Ughi shows the open western reach joining the surviving eastern reach at Calle Loredana.
# Join the two rendered waters across the display gap without changing either reach's banks.
castelo_join = polygon([(55.5, 32.435), (55.5, 32.510), (55.61, 32.507), (55.61, 32.447)])
surface('rio-de-castelo', 'water', 0, 0, rio_de_castelo)
surface('rio-de-castelo', 'water', 1, 1, rio_de_castelo.union(castelo_join))
build_masks.append((0, 1, rio_de_castelo))

# Calle Gambara: EPFL 1808 courtyard way/6605, the hole of parcel 14634
# (relation/158, CC BY 4.0, doi:10.5281/zenodo.16761169). Dorsoduro VI,
# ASVE_MA_003280 parcel 1942, corroborates an open court in the Austrian series.
# Keep the EPFL alignment and allow 15 cm for close-view export quantization.
build_masks.append((2, 2, project(Polygon([
    (12.327585, 45.4318556), (12.3274574, 45.43175569999999),
    (12.3275527, 45.4317052), (12.3276837, 45.4317877),
])).buffer(0.15, join_style='mitre')))


# Physical landings and vehicles are suppressed in earlier footprints where today's
# building extract otherwise reveals later neighborhoods. These masks apply to the modern
# stock only. The 1846–1913 parcels come from the 1808 register, not the modern extract.
stock_only_masks = [
    # Present ACTV boarding platforms, OSM ways 138842420 and 138842534.
    # Their roof footprints must not become houses in the historical canal.
    (0, 6, project(Polygon([(12.3286455, 45.4316724), (12.3287760, 45.4316053),
                            (12.3287432, 45.4315737), (12.3286123, 45.4316408)])).buffer(1)),
    (0, 6, project(Polygon([(12.3284765, 45.4317767), (12.3285938, 45.4316961),
                            (12.3285534, 45.4316669), (12.3284360, 45.4317480)])).buffer(1)),
    (0, 5, polygon([(15.55, 44.28), (18.31, 44.37), (22.23, 41.48),
                    (20.13, 39.85), (17.6, 41.2)])),
    (0, 5, polygon([(8.5, 38.46), (14.9, 40.0), (17.35, 38.3),
                    (17.36, 34.54), (16.08, 32.75), (12.29, 30.81), (8.2, 31.2)])),
    # Teatro Verde, inaugurated in 1954. The mask follows its mapped OSM
    # footprint and clears the adjacent building.
    (0, 5, polygon([
        (44.7450, 26.7539), (44.7356, 26.7732), (44.7907, 26.8701),
        (44.8569, 26.8615), (44.9081, 26.9581), (44.8545, 27.0102),
        (44.9354, 27.1606), (45.0245, 27.1756), (45.0697, 27.2615),
        (45.0227, 27.2852), (45.0738, 27.3864), (45.4176, 27.3046),
        (45.3714, 27.1937), (45.3123, 27.1990), (45.2638, 27.1086),
        (45.3144, 27.0561), (45.2335, 26.9059), (45.1470, 26.8904),
        (45.0987, 26.7992), (45.1347, 26.7758), (45.0836, 26.6761),
    ])),
    (0, 4, project(Point(12.31939, 45.42862)).buffer(100)),  # Molino Stucky
    (0, 0, project(Point(12.3528, 45.4343)).buffer(106)),  # post-1500 Corderie
]
build_masks.extend(stock_only_masks)


# Roof footprints matched to OSM ferry platforms and the Rialto ticket pier.
# The pinned extract can group multiple buildings under a vector tile source ID.
# Match the exact footprint digest. Edition 6 keeps schematic 1997 structures
# where near-period imagery supports them or the placement remains uncertain.
# The Libreria Sansoviniana was begun in 1537. The earlier shops and inns at
# this site are documented, but their individual outlines are unresolved.
marciana_footprints = {
    'osm-2063332422-12c3c1843ab03ac1',
    'osm-2063332422-cf0164ae50bc9d32',
    'osm-19270230-aaa9b8a3e0f98a0f',
    'osm-23733090-6e7ebeb90ce0b4c2',
    'osm-4310036220-7d6cd0d7228a44fc',
    'osm-4316137040-7f2229aeb077a9ba',
    'osm-8108088212-fff9be87f88c691c',
}

# Exact modern Piazza components. The medieval north arcade is a separate
# landmark. The earlier south and west frontages remain unresolved at this scale.
san_marco_first_editions = {
    # Renaissance Procuratie Vecchie along the north side of the Piazza.
    'osm-20658830-5d3d78397fd95275': 1,
    'osm-20658830-806df2c8340f5f49': 1,
    # The authored Clock Tower core replaces its stock wall and roof only in 1500.
    'osm-4310036220-0596725981fdf3ca': 1,
    # Clock Tower side wings and their joined front component.
    'osm-4316137040-2d5efd84780dbb8f': 1,
    'osm-1388006700-d7f8725196e1e5f5': 1,
    'osm-8125565770-847111eeecd45002': 1,
    # Procuratie Nuove, including the two fragments to the rear.
    'osm-176512910-07658f2688430445': 1,
    'osm-176512910-b8eaaf018f5ede51': 1,
    'osm-176512910-938545cb7f3fb40b': 1,
    # The Napoleonic closure postdates the Ughi edition as well.
    'osm-20658830-b818462088a70d73': 2,
    'osm-1388006700-77e889127e35a22c': 2,
}
PROCURATIE_NUOVE = {'osm-176512910-07658f2688430445', 'osm-176512910-b8eaaf018f5ede51', 'osm-176512910-938545cb7f3fb40b'}
ALA_NAPOLEONICA = {'osm-20658830-b818462088a70d73', 'osm-1388006700-77e889127e35a22c'}

ferry_platform_first_editions = {
    'osm-19269730-ac5ce62d3d4976ef': 6,  # Arsenale "A", way 175653199
    'osm-19269730-c992c2096dbeea14': 7,  # Arsenale "B", way 138802643
    'osm-20716090-611b8babe086db07': 7,  # Bacini, way 232364940
    'osm-19269730-48ae8023ad15e254': 6,  # Ca' D' Oro, way 138802455
    'osm-19269730-54316cffcc368e92': 6,  # Ca' Rezzonico, way 138843293
    'osm-20716090-5fc6baac89981480': 6,  # Celestia, way 138803116
    'osm-19225260-5199182861099c94': 7,  # Cimitero, way 232475244
    'osm-22910980-db358d748f80a2f5': 6,  # Crea, way 292300764
    'osm-918676790-4e696f00f801e18e': 6,  # Ferrovia "A", way 138842206
    'osm-918676790-43f988531c6efa10': 6,  # Ferrovia "B", way 138842379
    'osm-918676790-72dbd811a44a2ebd': 6,  # Ferrovia "C", way 352872851
    'osm-918676790-85db291adb0ec20b': 6,  # Ferrovia "D", way 138843571
    'osm-918676790-dd28f27516383c93': 7,  # Ferrovia "E", way 559401306
    'osm-1388002230-77fc8165eceb099f': 7,  # Fondamente Nove "A", way 480605686
    'osm-19269730-a8dc30af692ce83f': 6,  # Fondamente Nove "B", way 138802249
    'osm-19269730-9ee052fbe0a9558d': 6,  # Fondamente Nove "C", way 138802582
    'osm-19269730-58adc034d8ca2506': 6,  # Fondamente Nove "D", way 138802880
    'osm-20716090-35181364347ddcfd': 7,  # Giardini "B", way 176243910
    'osm-19222710-320fe9e1d7dc0eb4': 7,  # Giardini della Biennale "A", way 176243916
    'osm-19222710-b3a268d8d2907bd3': 6,  # Giardini della Biennale "B", way 138802696
    'osm-19269730-f99ad71f74d48bb7': 6,  # Giglio, way 138803094
    'osm-23827960-9db2732c76a08c44': 7,  # Giudecca Palanca "A", way 175509449
    'osm-23827960-4294914177c46fc2': 7,  # Giudecca Palanca "B", way 175509450
    'osm-918676790-74ec9716aa85253c': 7,  # Guglie "A", way 481618906
    'osm-918676790-3716b6b4227c9cbe': 7,  # Guglie "B", way 292300426
    'osm-19225260-0d67609cb08e084f': 6,  # Murano Colonna, way 142022579
    'osm-19225260-2e872513ea92c1ca': 6,  # Orto, way 138800215
    'osm-19269730-da7c00dda217060a': 6,  # Ospedale, way 138800739
    'osm-18047380-053d8b18236d521c': 6,  # Piazzale Roma Parisi "D", way 138842279
    'osm-18047380-1fd599518957227c': 6,  # Piazzale Roma Parisi "E", way 138842732
    'osm-18047380-ad47e796ae963e38': 7,  # Piazzale Roma Sant'Andrea "B", way 332735613
    'osm-18047380-5ee1779c5fd62e1f': 6,  # Piazzale Roma Santa Chiara "F", way 138842657
    'osm-18047380-f1c09b9a43a2c45f': 6,  # Piazzale Roma Santa Chiara "G", way 332735609
    'osm-18047380-d79ff2c968a5cc5c': 6,  # Piazzale Roma Scomenzera "C", way 332735618
    'osm-19269850-21fa3d14d91a908a': 6,  # Redentore, way 175509465
    'osm-19269730-b195092f8da1b1e1': 7,  # Rialto "A", way 485132597
    'osm-19269730-cb867f47dd06c397': 6,  # Rialto "B", way 138803124
    'osm-1388002230-18500f85a49267fe': 6,  # Rialto "C", way 138802314
    'osm-1388002230-e809a20713e6e9e8': 6,  # Rialto "D", way 138802331
    'osm-19269730-52b0d120540ce444': 7,  # Rialto Mercato, way 232379806
    'osm-1388002230-1ad4bd46c53b8ff5': 6,  # Rialto ticket point, way 138802996
    'osm-18047380-22eef814e6b0ac6e': 6,  # Riva di Biasio "A", way 480012003
    'osm-18047380-81bb8c9187260bf3': 7,  # Riva di Biasio "B", way 171137028
    'osm-19222710-33f2a1e9c4cb098d': 6,  # S.Elena-Stadio Penzo "B", way 138995571
    'osm-19222710-76b2797e5d23c63a': 6,  # S.Elena-Stadio Penzo "C", way 265937517
    'osm-23827960-1b85285a31ba89c6': 6,  # Sacca Fisola "A", way 138842143
    'osm-23827960-786a83cffcb4c262': 7,  # Sacca Fisola "B", way 840434874
    'osm-19225260-9fba280c8d54c3e6': 6,  # San Alvise, way 138842339
    'osm-18047380-0b8fb623795ceaca': 6,  # San Basilio, way 138842533
    'osm-19269730-cdfbaca74544d944': 6,  # San Giorgio, way 138801355
    'osm-19269730-18ae0a04ff4a1722': 7,  # San Marco Giardinetti, way 138802381
    'osm-19269730-2e3c94326f759486': 7,  # San Marco Giardinetti "A", way 292751158
    'osm-19269730-bc37e3aadb151c3d': 6,  # San Marco Vallaresso "A", way 292750092
    'osm-19269730-5a30e85193724998': 6,  # San Marco Vallaresso "B", way 138801172
    'osm-19269730-9e6f2407cc49ab07': 6,  # San Marcuola "A", way 232456033
    'osm-19269730-976e78b122991dfc': 7,  # San Marcuola "B", way 480610258
    'osm-20716090-7cc6becf022615dc': 7,  # San Pietro di Castello, way 232364939
    'osm-19269730-85282d2dc06cfd9d': 6,  # San Samuele, way 138842847
    'osm-19269730-db407b8b675e7dde': 6,  # San Silvestro, way 138802634
    'osm-19269730-ba89a3c334406f4f': 6,  # San Tomà "A", way 138842224
    'osm-19269730-ec1bac521f76099f': 6,  # San Tomà "B", way 138843357
    'osm-19269730-e3e6531d08b1ad99': 6,  # San Zaccaria (Danieli) "E", way 138801183
    'osm-19269730-592515a92fd8c39b': 7,  # San Zaccaria (Danieli) "F", way 267114654
    'osm-19269730-6e12ab3b56b3506c': 7,  # Riva ferry approach west of Danieli, way 1561045445
    'osm-19269730-c6487c1d589c225d': 7,  # Riva outer ferry landing west of Danieli, way 1561045446
    'osm-19269730-97c03a65f91397e2': 6,  # San Zaccaria (Jolanda) "D", way 138803027
    'osm-19269730-3adc3aeb98caeb13': 6,  # San Zaccaria - (Jolanda) "C", way 138800792
    'osm-19269730-d5d3fcc20ce3df5a': 6,  # Sant'Angelo, way 232457459
    'osm-18047380-fd8be5511c68bb91': 6,  # Santa Marta, way 232457935
    'osm-19269850-4c43f80704b33017': 7,  # Spirito Santo, way 352878428
    'osm-22910980-8c126e10c68bff0f': 6,  # Tre Archi, way 232379807
    'osm-18047380-3b9027e42e9a3221': 6,  # Tronchetto, way 232379800
    'osm-18047380-ec5ea6dad2154865': 6,  # Tronchetto, way 232379801
    'osm-18047380-48ac382ff9f5bcdf': 7,  # Tronchetto Mercato, way 352877768
    'osm-18047380-b17e17e64829ee0f': 6,  # Zattere "A", way 138842627
    'osm-18047380-2abcfedace54a67b': 7,  # Zattere "B", way 489933386
    'osm-19269850-7718ffdf64bc9440': 7,  # Zitelle "A", way 138802647
    'osm-19269850-377b481b294f77da': 6,  # Zitelle "B", way 138802480
    **{key: record['first'] for key, record in
       json.loads((ROOT / 'research/data/ferry-pier-evidence.json').read_text()).items()},
}


# Grades and forms that the final reviews corrected for records in published tracing packets (src/final-review-regrades.js).
REGRADES = json.loads((ROOT / 'research/data/district-work/final-review-regrades.json').read_text())


def regraded(identifier, grades):
    """A packet record's grades with the final reviews' corrections applied."""
    return {**grades, **{row['attribute']: row['grade'] for row in REGRADES['regrades'] if row['id'] == identifier}}


waterfront = json.loads((ROOT / 'research/data/waterfront-landings.json').read_text())
waterfront_shelters = {row['buildingId']: row for row in waterfront['landings'].values()}


def building(first, last, footprint, height, tone, building_id, anchor, *, wall_decimals=6, flat_cap=False, base=0, **evidence):
    lng, lat = geographic(anchor.x, anchor.y)
    body = dict(first=first, last=last, tone=tone, building_id=building_id, roof_grade=evidence.pop('roof_grade', 'C'),
                height_grade=evidence.pop('height_grade'))
    # Pipeline roofs and ridges resolve to the same evidence, grades and dated events as their wall.
    if 'evidence_id' in evidence:
        body.update({key: evidence.pop(key) for key in ('evidence_id', 'position_grade', 'footprint_grade',
                                                        'appearance_grade', 'date_grade', 'event_ids') if key in evidence})
    buildings.append(feature(footprint, coordinate_decimals=wall_decimals, tier='wall', base=base, height=height, **body,
                             building_lon=round(lng, 6), building_lat=round(lat, 6), **evidence))
    if flat_cap:
        return
    # Inset raised terraces suggest the roof slope and leave crisp eaves.
    cap = footprint.buffer(-min(1.1, footprint.minimum_clearance / 2)).simplify(0.28)
    for roof in features(cap, 'Polygon'):
        buildings.append(feature(roof, tier='roof', base=height,
                                 height=height + 0.95, **body))
    ridge = footprint.buffer(-2.8).simplify(0.35)
    if ridge.area >= 14:
        for roof in features(ridge, 'Polygon'):
            buildings.append(feature(roof, tier='ridge', base=height + 0.95,
                                     height=height + 1.8, **body))


def san_giorgio_1997():
    """Mazzoleni's 1970 survey readings for the campanile, drawn from 1846, the first edition after the tower was
    completed in 1791 (san-giorgio-campanile-rebuilt), and carried forward to Today."""
    spire_id = 'osm-3978244592-6130e9187370a4aa'
    belfry_id = 'osm-7772233822-b93d68e722cba9d2'
    stock = {}
    for item in buildings:
        props = item['properties']
        identifier = props['building_id']
        if identifier not in (spire_id, belfry_id) or props['last'] < 2:
            continue
        if props['tier'] == 'wall' and props['first'] <= 2:
            stock[identifier] = item
        # The stock outline stands in for the earlier tower in 1500 and c. 1729 and stays in the spatial index.
        props['ordinary_variants'] = [dict(first=props['first'], last=1)] if props['first'] <= 1 else []

    drum = project(shape(stock[spire_id]['geometry']))
    belfry = Polygon(project(shape(stock[belfry_id]['geometry'])).exterior)
    shaft = affinity.scale(belfry, 0.9, 0.9, origin='centroid')
    # Graphic readings above the drawn church grades (Mazzoleni R0000084/R0000083),
    # approximately transferred to local model zero.
    shaft_top, belfry_top, seat, rise = 41.7, 50.7, 55.5, 13.3

    def add_part(footprint, identifier, base, height, tier='wall', **profile):
        props = stock[identifier]['properties']
        lon, lat = geographic(footprint.centroid.x, footprint.centroid.y)
        # The survey readings support the seat and apex heights at C (src/evidence-cards/san-marco.js). One geometry per
        # part and tier: scripts/tile-city.mjs stacks the z12 and z13 spire tiers by base before it expands variants.
        buildings.append(feature(
            footprint, coordinate_decimals=8, tier=tier, first=2, last=7,
            base=base, height=height, tone=props['tone'], building_id=identifier,
            building_lon=round(lon, 6), building_lat=round(lat, 6),
            height_grade='C', roof_grade=props['roof_grade'],
            height_source=SAN_GIORGIO_MODEL, **profile))

    add_part(shaft, belfry_id, 0, shaft_top, roofless=True)
    stone, cladding = '#e6ddc9', '#638577'
    add_part(belfry, belfry_id, shaft_top, belfry_top, tier='belfry-overview', surface_colour=stone)
    add_part(drum, spire_id, belfry_top, seat, taper_rise=rise, taper_colour=cladding)

    # Bon's August 1997 photograph shows open bays and a balustrade around the
    # drum. Use the mapped footprint for orientation and schematic member sizes.
    a, b, _, d, _ = belfry.minimum_rotated_rectangle.exterior.coords
    transform_belfry = [b[0] - a[0], d[0] - a[0], b[1] - a[1], d[1] - a[1], *a]

    def stonework(footprint, base, top):
        for part in features(footprint, 'Polygon'):
            add_part(part, belfry_id, base, top, tier='belfry-detail', surface_colour=stone)

    def member(left, bottom, right, top):
        return belfry.intersection(affinity.affine_transform(box(left, bottom, right, top), transform_belfry))

    sill, lintel, rail = 43.25, 49.45, 51.75
    stonework(belfry, shaft_top, sill)
    stonework(belfry, lintel, belfry_top)
    for x in (0.10, 0.90):
        for y in (0.10, 0.90):
            stonework(member(x - 0.10, y - 0.10, x + 0.10, y + 0.10), sill, lintel)
    for offset in (0.36, 0.64):
        for edge in (0.10, 0.90):
            stonework(member(offset - 0.045, edge - 0.06, offset + 0.045, edge + 0.06), sill, lintel)
            stonework(member(edge - 0.06, offset - 0.045, edge + 0.06, offset + 0.045), sill, lintel)
    stonework(belfry.difference(member(0.10, 0.10, 0.90, 0.90)), rail, rail + 0.35)
    for offset in (0.16, 0.33, 0.50, 0.67, 0.84):
        for edge in (0.055, 0.945):
            stonework(member(offset - 0.035, edge - 0.035, offset + 0.035, edge + 0.035), belfry_top, rail)
            stonework(member(edge - 0.035, offset - 0.035, edge + 0.035, offset + 0.035), belfry_top, rail)

    scales = (1, 0.80, 0.60, 0.42, 0.29)
    for i, scale in enumerate(scales):
        footprint = affinity.scale(drum, scale, scale, origin='centroid')
        add_part(footprint, spire_id, round(seat + rise * i / len(scales), 3),
                 round(seat + rise * (i + 1) / len(scales), 3), tier='spire-overview',
                 surface_colour=cladding, spire_apex=round(seat + rise, 3))


SAN_GIORGIO_MODEL = 'san-giorgio-1970-local-model'
# Mazzoleni's sheets, as the reader cites them (src/san-giorgio-1913-evidence.js, src/evidence-cards/san-marco.js).
MAZZOLENI_SHEETS = {
    'san-giorgio-mazzoleni-r0000084': ('Silvio Mazzoleni · 1970, R0000084',
                                       'https://mediateca.palladiomuseum.org/palladio/immagine.php?id=8550'),
    'san-giorgio-mazzoleni-transverse': ('Silvio Mazzoleni · 1970, R0000083',
                                         'https://mediateca.palladiomuseum.org/palladio/immagine.php?id=8547'),
}


def san_giorgio_campanile(evidence, carryback):
    """The evidence of the 1970 campanile model in 1846–1913: Levi's note on the tower completed in 1791, its event and
    grades (position and footprint C, height, roof and appearance D, date from the event)."""
    for identifier, (title, url) in MAZZOLENI_SHEETS.items():
        evidence.cite(identifier, title, url)
    note = {
        'en': 'The campanile follows Silvio Mazzoleni’s 1970 survey of the tower, sheets R0000084 and R0000083, as drawn in 1997 and Today: the roof seat at 55.5 m and the apex at 68.8 m above an approximate local zero. The outline is the mapped tower.',
        'it': 'Il campanile segue il rilievo di Silvio Mazzoleni del 1970, tavole R0000084 e R0000083, come nel 1997 e oggi: l’imposta della copertura a 55,5 m e la punta a 68,8 m sopra uno zero locale approssimato. La sagoma è quella del campanile cartografato.',
    }
    key = evidence.key('k', 'kept-tall', note, {
        **{attribute: ['openstreetmap'] for attribute in bake.ATTRIBUTES}, 'height': sorted(MAZZOLENI_SHEETS),
        'roof': sorted(MAZZOLENI_SHEETS)})
    return carryback.campanile(key, 2)


def attach_san_giorgio_campanile(changes):
    """Give the model its 1846–1913 evidence after the last restyle, which would split a feature that already has
    ordinary_variants. 1997 and Today keep their properties."""
    for item in buildings:
        props = item['properties']
        if props.get('height_source') == SAN_GIORGIO_MODEL:
            props['ordinary_variants'] = [dict(first=2, last=5, **changes), dict(first=6, last=7)]


def junghans_volumes():
    packet = ROOT / 'research' / 'data' / 'district-work' / 'giudecca-today-junghans.json'
    data = json.loads(packet.read_text())
    mask = data['cityMask']
    build_masks.append((7, 7, project(shape(mask['geometry']))))
    for item in data['features']:
        props = item['properties']
        footprint = project(shape(item['geometry']))
        for part in features(footprint, 'Polygon'):
            survey = props['survey']
            # The city layer uses the eaves elevation above its zero plane.
            # Keep the component's relative height available in the evidence.
            building(7, 7, part, survey['grondaM'], 0, props['id'], part.representative_point(),
                     wall_decimals=8, height_grade=props['grades']['height'], roof_grade=regraded(props['id'], props['grades'])['roof'],
                     height_source='arpav-ctrn-edifici', height_source_id=props['idedi'],
                     survey_foot_m=survey['piedeM'], survey_eaves_m=survey['grondaM'],
                     survey_height_m=survey['altezzaM'], gable_across_rise=0, flat_cap=True)


# The Zitelle outline, whose record gives the volumes their appearance and date rows
# (research/data/period-city/giudecca-period-mask.json, gradeRecords).
ZITELLE_OUTLINE = 'osm-19269850-175f98d4d669b13d'


def zitelle_volumes(evidence, pipelines, mask):
    """The Zitelle church body and the drum of its dome, from their CTRN records, above the outline of the church and
    its hospice wings from c. 1729 to Today (research/data/period-city/zitelle-ctrn.json; research/notes/city/period-city.md#giudecca-period-mask)."""
    packet = json.loads((ROOT / 'research/data/period-city/zitelle-ctrn.json').read_text())
    outline, = (row['attributes'] for row in mask['gradeRecords'] if row['id'] == ZITELLE_OUTLINE)
    for identifier, source in mask['gradeSources'].items():
        evidence.cite(identifier, source['title']['en'], source['url'])
    evidence.event(pipelines.events['zitelle-church-built'])
    for item in packet['features']:
        props = item['properties']
        survey, part_en, part_it = props['survey'], props['part']['en'], props['part']['it']
        note = {
            'en': f'The {part_en} of the Zitelle church, as CTRN record {props["idedi"]} maps it, stands above the outline of the church and its hospice wings at its eaves, {survey["grondaM"]:g} m. ARPAV’s CTRN service returned the record on 30 November 2026. The record is dated 16 May 2020 in the layer, and persistence since the church’s construction is assumed.',
            'it': f'Il {part_it} delle Zitelle, come lo disegna il record CTRN {props["idedi"]}, sorge sopra la sagoma della chiesa e delle ali dell’ospizio alla sua gronda, {bake.comma(survey["grondaM"])} m. Il servizio CTRN di ARPAV ha restituito il record il 30 novembre 2026. Il record è datato 16 maggio 2020 nello strato, e si presume la permanenza dalla costruzione della chiesa.',
        }
        # FAI describes the central dome but no lantern, and the volumes give the basis of their appearance and date as
        # the outline's record does (giudecca-*-independent-final-recheck-i7.json, bakeCorrections).
        notes = {'roof': {
            'en': 'The volume has a flat cap at its eaves. FAI describes a large central dome, which the 1911 photoplan shows, but no source gives its profile, so the dome is not drawn.',
            'it': 'Il volume ha una copertura piana alla gronda. Il FAI descrive una grande cupola centrale, che il fotopiano del 1911 mostra, ma nessuna fonte ne dà il profilo, perciò la cupola non è disegnata.'},
            'appearance': outline['appearance']['note'], 'date': outline['date']['note']}
        key = evidence.key('z', 'survey', note, {
            'position': ['arpav-ctrn-edifici'], 'footprint': ['arpav-ctrn-edifici'], 'height': ['arpav-ctrn-edifici'],
            'roof': ['fai-zitelle', 'tardivo-1911'], 'appearance': ['fai-zitelle', 'tardivo-1911'],
            'date': ['period-city-event-zitelle-church-built', 'fai-zitelle', 'cisa-zitelle']}, notes)
        footprint = project(shape(item['geometry']))
        for part in features(footprint, 'Polygon'):
            building(props['first'], props['last'], part, survey['grondaM'], 0, props['id'], part.representative_point(),
                     wall_decimals=8, flat_cap=True, evidence_id=key, position_grade='C', footprint_grade='C',
                     height_grade='C', roof_grade='D', appearance_grade='C', date_grade='C',
                     event_ids='zitelle-church-built', facade_type='none', height_source='arpav-ctrn-edifici',
                     height_source_id=props['idedi'], survey_foot_m=survey['piedeM'], survey_eaves_m=survey['grondaM'],
                     survey_height_m=survey['altezzaM'], gable_across_rise=0)


def tower_volumes(evidence, pipelines, carryback):
    """The standing bell towers that no modern outline draws, on their 1808 parcels at the eaves of their CTRN records,
    in the editions the citywide tower rule lists (research/data/period-city/bell-towers.json, volumes): San Bartolomeo's in every
    edition, standing in for the earlier tower before 1846, and the others in 1997 and Today."""
    shapes = {props['id']: geometry for props, geometry in carryback.parcels}
    for gid, eras in sorted(bake.BELL_TOWERS['volumes'].items(), key=lambda item: int(item[0])):
        footprint = shapes[f'epfl1808-{gid}']
        runs = []
        for era in eras:
            edition = SLOT[era]
            dated = []
            sources = {attribute: ['epfl-1808'] for attribute in bake.ATTRIBUTES}
            height, grades, note, sources, drawing = bake.tower_record(gid, edition, 0, sources, dated, volume=True)
            for event_id in dated:
                evidence.event(pipelines.events[event_id])
            key = evidence.key('w', 'tower', note, sources)
            values = dict(height=height, evidence_id=key, drawing=drawing,
                          **{f'{attribute}_grade': grades.get(attribute, 'C') for attribute in bake.ATTRIBUTES},
                          **({'event_ids': bake.TOWERS[gid]['event']} if 'event' in bake.TOWERS[gid] else {}))
            if runs and runs[-1][1] == preceding(edition) and runs[-1][2] == values:
                runs[-1][1] = edition
            else:
                runs.append([edition, edition, values])
        survey = bake.TOWERS[gid]['ctrn']
        for first, last, values in runs:
            values = dict(values)
            drawing = values.pop('drawing')
            height = values.pop('height')
            for part in features(footprint, 'Polygon'):
                building(first, last, part, height, bake.tone(gid), f'campanile-epfl1808-{gid}', part.representative_point(),
                         wall_decimals=8, facade_type='none', height_source='arpav-ctrn-edifici',
                         height_source_id=survey['record'], survey_foot_m=survey['base'],
                         survey_eaves_m=survey['eaves'], survey_height_m=survey['height'], **drawing, **values)


# The stepped overview of a bell tower's pyramidal cap, as for the San Giorgio spire: the roof mesh draws the cap from
# zoom 15, and these tiers stand in for it below (src/city-style.js, city-spire-overview). The colour is a neutral roof
# tone, since no source gives a cap's covering (appearance D).
SPIRE_SCALES = (1, 0.80, 0.60, 0.42, 0.29)
SPIRE_COLOUR = '#8a7d70'
SPIRE_TAGS = ('first', 'last', 'tone', 'building_id', 'building_lon', 'building_lat', 'height_source', 'evidence_id',
              'position_grade', 'footprint_grade', 'height_grade', 'roof_grade', 'appearance_grade', 'date_grade', 'event_ids')


def tower_spires(evidence, walls):
    """Overview tiers for the capped bell towers in the city and on the islands."""
    towers = set(bake.TOWER_OUTLINES)
    spires = []
    for item in walls:
        props = item['properties']
        identifier = props['building_id']
        if props['tier'] != 'wall' or 'taper_rise' not in props or 'taper_colour' in props or \
                props.get('height_source') == SAN_GIORGIO_MODEL or \
                not (identifier in towers or evidence.records.get(props.get('evidence_id'), {}).get('kind') in ('tower', 'island-height')):
            continue
        footprint = project(make_valid(shape(item['geometry'])))
        seat, rise = props['height'], props['taper_rise']
        tags = {key: props[key] for key in SPIRE_TAGS if key in props}
        for i, scale in enumerate(SPIRE_SCALES):
            part = affinity.scale(footprint, scale, scale, origin='centroid')
            spires.append(feature(part, coordinate_decimals=8, tier='spire-overview', **tags,
                                  base=round(seat + rise * i / len(SPIRE_SCALES), 3),
                                  height=round(seat + rise * (i + 1) / len(SPIRE_SCALES), 3),
                                  surface_colour=SPIRE_COLOUR, spire_apex=round(seat + rise, 3)))
    buildings.extend(spires)


def cannaregio_today_volumes():
    packet = ROOT / 'research' / 'data' / 'district-work' / 'cannaregio-today-capuzzine.json'
    evidence = json.loads(packet.read_text())['features']
    accepted = [(item['properties'], project(shape(item['geometry']))) for item in evidence]
    survey_ids = {p['idedi'] for p, _ in accepted}
    replacement = unary_union([footprint for _, footprint in accepted])
    original = buildings[:]
    buildings.clear()
    for item in original:
        p = item['properties']
        if p['last'] != 7:
            buildings.append(item)
            continue
        own_survey = p.get('height_source_id') in survey_ids or any(
            p['building_id'].startswith(f'ctrn-{identifier}-') for identifier in survey_ids)
        geometry = project(shape(item['geometry']))
        if not own_survey and not geometry.intersects(replacement):
            buildings.append(item)
            continue
        if p['first'] < 7:
            buildings.append(dict(item, properties=dict(p, last=6)))
        if not own_survey:
            for part in features(geometry.difference(replacement), 'Polygon'):
                buildings.append(feature(part, coordinate_decimals=8, **dict(p, first=7)))
    for p, footprint in accepted:
        survey = p['survey']
        # The roof bake infers the roof: the ridge runs along the canal front, or along the long courtyard side where
        # the packet names no bearing, as the dated aerial shows. The wall takes the modern pipeline's house type.
        ridge = {'ridge_deg': p['ridgeDeg']} if 'ridgeDeg' in p else {}
        for part in features(footprint, 'Polygon'):
            building(7, 7, part, survey['grondaM'], 0, p['id'], part.representative_point(),
                     wall_decimals=8, height_grade='C', roof_grade=p['attributes']['roof']['grade'],
                     facade_type=p['facadeType'], height_source='arpav-ctrn-edifici', height_source_id=p['idedi'],
                     survey_foot_m=survey['piedeM'], survey_eaves_m=survey['grondaM'],
                     survey_height_m=survey['altezzaM'], **ridge)


def pescheria_volumes():
    packet = ROOT / 'research' / 'data' / 'district-work' / 'san-polo-market-1886-1913.json'
    volumes = []
    canopies = []
    for item in json.loads(packet.read_text())['features']:
        props = item['properties']
        identifier = props['id']
        first, last = props['first'], props['last']
        footprint = project(shape(item['geometry']))
        if props['height'] == 0:
            kind = 'canopy-projection' if props['kind'] == 'building' else 'land'
            surface(identifier, kind, first, last, footprint, exclude_buildings=True)
            # The 1884 iron canopy had open sides and slender supports: its roof stands at the record's height.
            for row in REGRADES['openRoofs']:
                if row['id'] == identifier:
                    canopies.append((first, last, footprint, row['height'], identifier, props['grades']))
        else:
            # The new wholesale hall postdates the c. 1886 view. Its earlier
            # use is only drawn where the pre-removal canopy can be traced.
            mask_first = 4 if identifier == 'san-polo-pescaria-wholesale-loggia-1913' else first
            build_masks.append((mask_first, last, footprint))
            volumes.append((first, last, footprint, props['height'], identifier, props['grades']))
    return volumes, canopies


def pescheria_1997():
    district = ROOT / 'research' / 'data' / 'district-work'
    packet = json.loads((district / 'san-polo-market-1997.json').read_text())
    outlines = {item['properties']['id']: item['geometry'] for item in
                json.loads((district / 'san-polo-market-1886-1913.json').read_text())['features']}
    edition = packet['editionIndex']
    # The 1907 buildings stand in 1997. The volumes carry the 1913 records' height and grades forward
    # and keep the 1997 roof envelopes (research/data/district-work/san-polo-market-1997.json).
    records = {item['properties']['id']: item['properties'] for item in
               json.loads((district / 'san-polo-market-1886-1913.json').read_text())['features']}
    revised = []
    for item in buildings:
        props = item['properties']
        if props['building_id'] != packet['stockId'] or not props['first'] <= edition <= props['last']:
            revised.append(item)
            continue
        if props['tier'] == 'wall':
            tone = props['tone']
        if props['first'] < edition:
            revised.append(dict(item, properties=dict(props, last=preceding(edition))))
        if props['last'] > edition:
            revised.append(dict(item, properties=dict(props, first=following(edition))))
    buildings[:] = revised
    for identifier, market in packet['markets'].items():
        envelope = project(shape(outlines[market['outlineId']]))
        if 'clipAgainst' in market:
            # The versioned Stalon envelope just touches a taller stock wall.
            # Preserve that wall and trim the small overlap from the proxy.
            neighbor = unary_union([project(shape(item['geometry'])) for item in revised
                                    if item['properties']['building_id'] == market['clipAgainst'] and
                                    item['properties']['tier'] == 'wall' and
                                    item['properties']['first'] <= edition <= item['properties']['last']])
            envelope = envelope.difference(neighbor)
        record = records[market['outlineId']]
        grades = {f'{attribute}_grade': grade for attribute, grade in regraded(record['id'], record['grades']).items()
                  if attribute not in ('height', 'roof')}
        # The pescheria-rebuilt event (1901–08, grade A) dates the buildings.
        grades['date_grade'] = 'A'
        building(edition, edition, envelope, record['height'], tone, identifier, project(Point(*market['anchor'])),
                 wall_decimals=8, height_grade=record['grades']['height'], roof_grade='C',
                 height_source='atlas-market-roof-proxy', **grades)


# Teatro Verde, inaugurated in 1954, is an open-air theatre. OSM tags its stage part 0.75 m high, below the 2 m floor
# of the height pipeline, and gives the cavea no height, so neither part is drawn as a roofed volume in 1997 or Today
# (public/reviews/district-audits/san-marco-1997-editor.json). The earlier editions predate it, as the stock mask above says.
TEATRO_VERDE = {
    'osm-1187146480-4c6625b99b41efb0': 'stage, tagged 0.75 m (way 583886151)',
    'osm-1187146480-b3f0c4bd2703d101': 'cavea, no height tag',
}


# The hotel swimming pool east of the Zitelle: the wall's outline is OSM way 138995740, tagged leisure=swimming_pool, so
# no edition draws it as a building and the pool's water shows (giudecca-1997- and
# giudecca-today-independent-final-recheck-i5.json, bakeCorrections). No other wall matches an OSM pool, fountain or basin.
SWIMMING_POOLS = {
    'osm-23828290-dee668d13746eabe': 'swimming pool, the outline of way 138995740 (leisure=swimming_pool)',
}


def open_air_theatre():
    bake.retire(buildings, {identifier: set(SLOTS) for identifier in {**TEATRO_VERDE, **SWIMMING_POOLS}})
    return {**TEATRO_VERDE, **SWIMMING_POOLS}


def santa_marta_cubo_1997():
    """The Santa Marta Cubo had a continuous flat roof with small light wells in 1997. The inner court belongs
    to the 2017–2019 conversion (public/reviews/district-audits/dorsoduro-1997-editor.json)."""
    identifier, edition = 'osm-23758150-0fbc4444c2cdf5fc', 6
    events = {row['id'] for row in json.loads((ROOT / 'research/data/period-city/events.json').read_text())['events']}
    event = 'santa-marta-cubo-court-opened'
    revised = []
    for item in buildings:
        props = item['properties']
        if props['building_id'] != identifier or not props['first'] <= edition <= props['last']:
            revised.append(item)
            continue
        if props['first'] < edition:
            revised.append(dict(item, properties=dict(props, last=preceding(edition))))
        if props['last'] > edition:
            revised.append(dict(item, properties=dict(props, first=following(edition))))
        # Only the wall stands in 1997, with the flat roof mesh of its filled outline.
        if props['tier'] == 'wall':
            filled = Polygon(shape(item['geometry']).exterior)
            changes = dict(first=edition, last=edition, gable_across_rise=0,
                           **({'event_ids': event} if event in events else {}))
            revised.append(dict(item, geometry=mapping(filled), properties=dict(props, **changes)))
    buildings[:] = revised
    return event if event in events else None


def persist(path, collection, **metadata):
    path.write_text(json.dumps(dict(type='FeatureCollection', features=collection, **metadata),
                               separators=(',', ':')) + '\n')


def union_by_id(records):
    groups = {}
    for record in records:
        key = record.get('id') or json.dumps(record['geometry'])
        if key not in groups:
            groups[key] = (record, [])
        groups[key][1].append(project(make_valid(shape(record['geometry']))))
    for record, geometry in groups.values():
        yield record, unary_union(geometry)


buildings = []


def overlapping_geometry(tree, geometries, geometry, before=None):
    indices = sorted(i for i in tree.query(geometry, predicate='intersects')
                     if before is None or i < before)
    return unary_union([geometries[i] for i in indices])


# The pinned CTRN snapshot keeps the survey attributes but reduces most outlines to triangles, segments or
# points (research/notes/city/period-city-modern.md). Its records supply the eaves of the Today stock outlines through the
# height lookup instead of walls of their own. Only these outlines are drawn as their own Today volumes: the
# four reviewed close-scale units and the four-vertex unit that the Rialto bridge-facing frontage is fitted to.
SURVEY_VOLUMES = {
    *(row['newBuildingId'] for row in json.loads((ROOT / 'research/data/castello-today-ctrn.json').read_text())['changes']),
    json.loads((ROOT / 'research/data/district-work/giudecca-today-ponte-scuole.json').read_text())['buildingId'],
    'ctrn-2847779-7af0516f14ca3c0f',  # src/rialto-today-frontage.js
}
# This survey footprint covers the strip of the separately modeled Fondaco dei Tedeschi. It stays clear in Today.
FONDACO_SURVEY = 'ctrn-2848960-9fb03bdf3b7a56b3'


def survey_volumes(modern, bounds):
    """The CTRN outlines drawn as their own Today volumes, with their cover by the modern fabric, and the Fondaco strip."""
    modern_tree = STRtree(modern)
    volumes, fondaco = [], []
    for geometry, evidence in survey_records(project):
        for footprint in features(geometry, 'Polygon'):
            identifier = f"ctrn-{evidence['height_source_id']}-{footprint_digest(footprint)}"
            if identifier == FONDACO_SURVEY:
                fondaco.append(footprint.intersection(bounds))
            elif identifier in SURVEY_VOLUMES:
                overlap = footprint.intersection(overlapping_geometry(modern_tree, modern, footprint))
                volumes.append((identifier, footprint, evidence, round(overlap.area / footprint.area, 3)))
    if {identifier for identifier, *_ in volumes} != SURVEY_VOLUMES or len(fondaco) != 1:
        raise ValueError('The CTRN volumes drawn in Today changed')
    return volumes, fondaco[0]


def footprint_digest(footprint):
    return sha256(footprint.normalize().wkb).hexdigest()[:16]


def fenice_gable():
    # La Fenice stage house: way 813451654 v1, © OpenStreetMap contributors (ODbL).
    # Keep the four source corners. The generalized tile ID groups several parts.
    outline = Polygon([
        (12.3332215, 45.4335468), (12.3333804, 45.4333094),
        (12.3331662, 45.4332539), (12.3330181, 45.4334775),
    ])
    revised = []
    for item in buildings:
        props = item['properties']
        if props['last'] != 7:
            revised.append(item)
            continue
        # Retire every Today tier of this local proxy. The other footprints
        # grouped under extract ID 8134516540 still use their original geometry.
        if props['building_id'] == 'osm-8134516540-da53e793ec184949':
            if props['first'] < 7:
                revised.append(dict(item, properties=dict(props, last=6)))
            continue
        geometry = shape(item['geometry'])
        if not geometry.intersects(outline):
            revised.append(item)
            continue
        geometry = make_valid(geometry)
        visible = geometry.difference(outline)
        if visible.equals(geometry):
            revised.append(item)
            continue
        if props['first'] < 7:
            revised.append(dict(item, properties=dict(props, last=6)))
        for part in features(visible, 'Polygon'):
            clipped = dict(item, geometry=mapping(part), properties=dict(props, first=7))
            if props['tier'] == 'wall':
                # Retain the original roof planes above the neighboring walls.
                clipped['roof_outline'] = item['geometry']
            revised.append(clipped)
    buildings[:] = revised
    # The mapped total is 35.6 m, including a 7.6 m rise above the eaves.
    footprint = project(outline)
    # The explicit OpenStreetMap heights are graded C, as the stage house record states (src/city-evidence.js).
    building(7, 7, footprint, 28, 0, 'osm-813451654', footprint.representative_point(), wall_decimals=7,
             height_grade='C', height_source='atlas-modern-massing', gable_across_rise=7.6)


def fenice_fire():
    # September 1997: the auditorium, stage tower and audited Apollinee roof
    # proxy show finished forms. Use their modern outlines to locate the
    # damaged parts while surviving wall heights and temporary cover are open.
    damaged = {
        'osm-1388013470-5134baa0d6344681',  # Auditorium
        'osm-8134516540-da53e793ec184949',  # Stage tower
        'osm-1388013470-c4a4dd6cefccd1fa',  # Apollinee, inner front range
    }
    revised = []
    outlines = []
    for item in buildings:
        props = item['properties']
        if props['building_id'] not in damaged or not props['first'] <= 6 <= props['last']:
            revised.append(item)
            continue
        if props['tier'] == 'wall':
            outlines.append(project(shape(item['geometry'])))
        if props['first'] < 6:
            revised.append(dict(item, properties=dict(props, last=5)))
        if props['last'] > 6:
            revised.append(dict(item, properties=dict(props, first=7)))
    buildings[:] = revised
    surface('fenice-fire-footprint', 'fire-damaged-footprint', 6, 6, MultiPolygon(outlines))


# Match only the two stock fragments that overlap the post-1500 church.
def redentore_1500_fragment(identifier, geometry):
    return identifier == 'osm-19269850-a0fa32e2eb24a983' and any(
        project(box(*bounds)).covers(geometry) for bounds in (
            (12.33226, 45.42519, 12.33265, 45.42531),  # Entrance and steps
            (12.33224, 45.42460, 12.33241, 45.42467),  # Rear of the church
        )
    )


# Match the theatre components, not the extract IDs shared with nearby buildings.
FENICE_THEATRE = {
    'osm-8134516540-da53e793ec184949',  # Stage tower
    'osm-4500894290-2f718d4352430e7a',  # West stage range
    'osm-1388013470-5134baa0d6344681',  # Auditorium
    'osm-1388013470-c4a4dd6cefccd1fa',  # Inner Apollinee
    'osm-1388025550-ad30c53bedd0b2e9',  # Northwest wing
    'osm-1388025550-a5990fdd7724038e',  # Campo entrance
    'osm-20658830-dbf990945bd22d33',  # Auditorium perimeter
    'osm-1388006700-0c0262ed8e4aa500',  # South service range
    'osm-1388003650-8ede0ec5631879f3',  # East service fragment
}


def open_shells():
    """A part drawn without a roof after a fire stands as an open perimeter of schematic walls, so the extrusion has no
    solid top: La Fenice's west stage range in 1997 (research/data/period-city/tagged-roofs.json, roofless)."""
    shells = {identifier: part['roofless']['wallThicknessM'] for identifier, part in bake.TAGGED_ROOFS['sanMarco'].items()
              if 'roofless' in part}
    for item in buildings:
        props = item['properties']
        if props['tier'] == 'wall' and props['building_id'] in shells and props.get('roofless'):
            footprint = make_valid(project(shape(item['geometry'])))
            ring = footprint.difference(footprint.buffer(-shells[props['building_id']], join_style='mitre'))
            item['geometry'] = feature(ring, coordinate_decimals=7)['geometry']


def fenice_pre_theatre():
    for item in buildings:
        props = item['properties']
        if props['building_id'] in FENICE_THEATRE and props['first'] < 2:
            props['first'] = 2  # 1846 is the first atlas edition after the 1792 opening.

    # Locator only. The modern perimeter comes from OSM way 813451645 v3 (ODbL).
    outline = Polygon([
        (12.3334819, 45.4336730), (12.3334648, 45.4337041), (12.3338732, 45.4338124),
        (12.3339679, 45.4336339), (12.3337115, 45.4335669), (12.3337118, 45.4335666),
        (12.3337410, 45.4335148), (12.3336433, 45.4334891), (12.3336318, 45.4334465),
        (12.3336568, 45.4334411), (12.3336657, 45.4334260), (12.3336642, 45.4334088),
        (12.3336562, 45.4333925), (12.3336477, 45.4333829), (12.3335521, 45.4333565),
        (12.3333804, 45.4333094), (12.3331662, 45.4332539), (12.3331030, 45.4332730),
        (12.3329763, 45.4334636), (12.3332215, 45.4335468), (12.3331996, 45.4335795),
        (12.3332071, 45.4336614), (12.3333301, 45.4336496), (12.3333372, 45.4336400),
        (12.3333811, 45.4336545), (12.3333900, 45.4336424),
    ])
    periods.append(feature(project(outline), coordinate_decimals=7,
                           id='fenice-pre-theatre', kind='site-locator', first=0, last=1))


def san_polo_market_stock():
    # The custom c. 1729 mesh replaces the stock Fabbriche Nuove and its roof.
    # The separate stock fish-market complex represents the 1907–08 buildings.
    packet = ROOT / 'research' / 'data' / 'san-polo-market-c1729.json'
    stock = set(json.loads(packet.read_text())['stockIds'])
    revised = []
    for item in buildings:
        props = item['properties']
        if props['building_id'] not in stock or not props['first'] <= 1 <= props['last']:
            revised.append(item)
            continue
        # The omitted footprint masks the c. 1729 block roof units under the market model.
        if props['tier'] == 'wall':
            omitted_footprints[1].append(project(make_valid(shape(item['geometry']))))
        # Split every wall, roof and ridge run around the one affected edition.
        if props['first'] < 1:
            revised.append(dict(item, properties=dict(props, last=preceding(1))))
        if props['last'] > 1:
            revised.append(dict(item, properties=dict(props, first=following(1))))
    buildings[:] = revised


RIALTO_CUTOUT = ROOT / 'research/data/period-city/rialto-cutout.json'
# The plans of the San Stae, Salute and Redentore models, by the editions that draw each model.
LANDMARK_CUTOUTS = json.loads((ROOT / 'research/data/period-city/landmark-cutouts.json').read_text())['sites']


def landmark_models():
    """The model clearances of each edition (research/data/period-city/landmark-cutouts.json)."""
    models = defaultdict(list)
    for site in LANDMARK_CUTOUTS.values():
        for era in site['editions']:
            models[SLOT[era]].append(project(shape(site['polygon'])))
    return {edition: unary_union(models[edition]) for edition in SLOTS}


def strip(part):
    """A cut part that opening by the 3 m width reduces to less than half, as for a church parcel's remainder."""
    return part.buffer(-bake.CUT_HALF_WIDTH).buffer(bake.CUT_HALF_WIDTH).area < 0.5 * part.area


def extract_buildings(extract):
    bounds = project(box(*BOUNDS))
    models = landmark_models()
    cutouts = [
        (0, 7, project(Point(12.33905, 45.43404)).buffer(12)),   # Campanile
        (0, 7, project(box(12.34978, 45.43469, 12.35042, 45.43499))),  # Arsenale gate
        (0, 7, polygon([(36.4723, 38.512), (37.066, 38.4299), (36.9067, 38.0023),
                        (36.3145, 38.1057)])),  # Fondaco dei Tedeschi
        # San Stae, the Salute and the Redentore clear the plan of their models, so the neighbours' walls end straight
        # where the model begins. In 1500 the Trinità stands on the Salute site, and the Redentore site has no model.
        *((edition, edition, models[edition]) for edition in SLOTS),
        (0, 0, project(Point(12.33472, 45.43063)).buffer(39)),   # Salute site
        (0, 0, project(Point(12.33238, 45.42495)).buffer(34)),   # Redentore site
        # The stone Rialto's footprint after the ramp, end-landing, end-flight and axis correction (stoneRialto in
        # src/landmark-bridges.js, bearing 40): F-RIALTO2's polygon, unbuffered. It contains the OSM outline, and a
        # buffer above 0.05 m would trim ctrn-2847779-7af0516f14ca3c0f at the San Marco landing in Today.
        (0, 7, project(Polygon(json.loads(RIALTO_CUTOUT.read_text())['polygon']['coordinates'][0]))),
    ]
    # In 1997 and Today the bell towers drawn on their 1808 parcels clear the modern outlines they overlap
    # (bell-towers.json, volumes; continuity-route-2026-12.json, bell-tower-roof-overlap).
    with gzip.open(ROOT / 'research/data/period-city/parcels-1846.geojson.gz', 'rt') as source:
        shapes = {item['properties']['id']: item['geometry'] for item in json.load(source)['features']}
    for gid, eras in sorted(bake.BELL_TOWERS['volumes'].items()):
        for edition in (6, 7):
            if edition in map(SLOT.get, eras):
                cutouts.append((edition, edition, project(shape(shapes[f'epfl1808-{gid}']))))
    # These bridge footprints occupy water and are modeled independently. The narrow
    # masks extend only to the immediate approaches and are active during absences.
    for x, y, bearing, length, width in [
        (12.328944, 45.431685, -62, 75, 6),
        (12.325543, 45.443652, -22, 30, 7),
        (12.319437, 45.438842, -52, 96, 8),
    ]:
        center = project(Point(x, y))
        span = affinity.rotate(box(-length / 2, -width / 2, length / 2, width / 2), -bearing)
        cutouts.append((0, 7, affinity.translate(span, center.x, center.y)))
    masks = {index: unary_union([geometry for first, last, geometry in build_masks if first <= index <= last] +
                                [geometry for first, last, geometry in cutouts if first <= index <= last])
             for index in SLOTS}
    # The 1846–1913 parcels take the dated masks and landmark cutouts, but not the stock-only masks.
    parcel_masks.update({index: unary_union(
        [geometry for first, last, geometry in build_masks if first <= index <= last and
         not any(geometry is mask for _, _, mask in stock_only_masks)] +
        [geometry for first, last, geometry in cutouts if first <= index <= last]) for index in SLOTS})
    # Building parts with credible heights take precedence over their parent outlines
    # so roofs are built once per patch. Many untagged records carry a fallback of 1 m.
    records = sorted(union_by_id(extract['building']),
                     key=lambda entry: entry[0].get('height', 0), reverse=True)
    # Keep the OSM massing inside verified dome and bell cap footprints in Today.
    # Tile IDs can group other buildings. San Marco's drums are contained by the
    # basilica outline; match the other parts by their pinned polygon digests.
    silhouette_parts = {
        3978244582: '5bb7762113419a14',  # San Giorgio Maggiore dome, way 397824458
        8158546642: 'a66c05b76ae4040c',  # Santi Geremia e Lucia dome, way 815854664
        8146217882: '70ec87b2794fd875',  # San Giorgio dei Greci dome, way 814621788
        8149364012: '4cd85f7c9b5846cf',  # San Pietro di Castello dome, way 814936401
        8201732402: '19e65abfd80be860',  # San Giuseppe di Castello bell cap, way 820173240
    }
    landmark_parts = {record['id']: geometry for record, geometry in records
                      if record.get('id') in silhouette_parts or record.get('id') in (1388009322, 4310035210)}
    basilica = landmark_parts.get(1388009322, Polygon())  # OSM way 138800932
    drums = features(landmark_parts.get(4310035210, Polygon()), 'Polygon')
    dome_mask = unary_union([drum for drum in drums if basilica.covers(drum)])
    silhouettes = {tile_id: part for tile_id, digest in silhouette_parts.items()
                   for part in features(landmark_parts.get(tile_id, Polygon()), 'Polygon')
                   if footprint_digest(part) == digest}
    geometries = [geometry.intersection(bounds) for _, geometry in records]
    tree = STRtree(geometries)
    modern = [part for geometry in geometries for part in features(geometry, 'Polygon')]
    volumes, fondaco = survey_volumes(modern, bounds)
    drawn = []
    ponte_scuole = json.loads((ROOT / 'research/data/district-work/giudecca-today-ponte-scuole.json').read_text())
    for identifier, footprint, evidence, cover in volumes:
        # The reviewed Ponte de le Scuole unit takes the generated roof at its record's grade.
        if identifier == ponte_scuole['buildingId']:
            evidence = dict(evidence, roof_grade=ponte_scuole['roofGrade'])
        for part in features(footprint.intersection(bounds).difference(masks[7]).difference(fondaco), 'Polygon'):
            if part.area >= 18:
                drawn.append(part)
                building(7, 7, part, evidence['survey_eaves_m'], int(evidence['height_source_id']) % 6, identifier,
                         footprint.representative_point(), survey_cover=cover, **evidence)
    # The stock gives way to the Fondaco strip and the survey volumes in Today. They cut only the outlines they
    # reach, so the other outlines keep the ring order of the edition mask.
    today_cuts = unary_union([fondaco, *drawn])
    for index, (record, _) in enumerate(records):
        geometry = geometries[index]
        if geometry.is_empty:
            continue
        # Only preceding overlaps can reduce this record's visible footprint.
        geometry = geometry.difference(overlapping_geometry(tree, geometries, geometry, before=index))
        for footprint in features(geometry, 'Polygon'):
            if footprint.area < 18:
                continue
            digest = footprint_digest(footprint)
            identifier = record.get('id')
            building_id = f'osm-{identifier}-{digest}' if identifier is not None else f'atlas-{digest}'
            # Island stock replaces the OpenFreeMap parts in the island areas, except a ferry platform that its table dates.
            if ISLAND_GROUND.intersects(footprint) and building_id not in ferry_platform_first_editions:
                continue
            # The Dogana-tip outline is a probable transient vessel, not a fixed structure.
            if building_id == waterfront['doganaProxy']:
                continue
            # OSM way 555624958 is Ferrari's equestrian monument. The city
            # landmark layer draws the sculpture from 1913 onward.
            if building_id == 'osm-19269730-7406b4fccb78317e':
                continue
            anchor = footprint.representative_point()
            # Keep the restored Today part in its own run so earlier roof batches
            # retain their geometry and draw order.
            today_silhouette = identifier in silhouettes and silhouettes[identifier].covers(anchor)
            if identifier in silhouette_parts or identifier in landmark_parts or dome_mask.intersects(footprint):
                today_silhouettes.add(building_id)
            footprint = footprint.simplify(0.4)
            inferred = 7.2 + (index % 5) * 1.1
            # Towers and tall parts keep their full tagged height (the Frari campanile, San Giorgio).
            listed = record.get('height', 0)
            height = round(listed if listed >= 5 else inferred, 1)
            if shelter := waterfront_shelters.get(building_id):
                landward = shelter.get('landward1997M', 0)
                for edition, offset in ((6, landward), (7, 0)):
                    modeled = affinity.translate(footprint, yoff=-offset)
                    building(edition, edition, modeled, height, index % 6, building_id,
                             modeled.representative_point(), height_grade='D', roof_grade='D',
                             height_source='atlas-ferry-schematic', flat_cap=True, gable_across_rise=0)
                continue
            runs = []
            first_edition = 1 if building_id in marciana_footprints else san_marco_first_editions.get(
                building_id, ferry_platform_first_editions.get(building_id, 0))
            for edition in between(first_edition, SLOTS[-1]):
                fragment = footprint.difference(masks[edition])
                if edition == 7 and fragment.intersects(today_cuts):
                    fragment = fragment.difference(today_cuts)
                if fragment.area <= 18:
                    continue
                if edition == 7 and today_silhouette:
                    runs.append((7, 7, fragment))
                    continue
                if runs and runs[-1][1] == preceding(edition) and runs[-1][2].equals(fragment):
                    # Keep the earlier ring order when extending a dome run. GEOS may
                    # reorder equal rings, which can alter tile and roof simplification.
                    if edition == 7 and dome_mask.intersects(footprint):
                        fragment = runs[-1][2]
                    runs[-1] = (runs[-1][0], edition, fragment)
                else:
                    runs.append((edition, edition, fragment))
            for first, last, fragment in runs:
                for part in features(fragment, 'Polygon'):
                    start = 1 if first == 0 and redentore_1500_fragment(building_id, part) else first
                    # A strip left along a landmark model is an offset between the modern outline and the model.
                    if part.distance(models[first]) < 0.01 and strip(part):
                        continue
                    if part.area >= 18 and start <= last:
                        building(start, last, part, height, index % 6, building_id, anchor,
                                 height_grade='D', height_source='atlas-modern-massing')
    fenice_gable()
    fenice_fire()
    fenice_pre_theatre()


def pensieri_street():
    packet = ROOT / 'research' / 'data' / 'district-work' / 'santa-croce-pensieri-1846.geojson'
    street = json.loads(packet.read_text())
    periods.append(street)
    outline = shape(street['geometry'])
    edition = street['properties']['first']
    proxy = 'osm-20804300-8ce3c9e69bebc9af'
    revised = []
    for item in buildings:
        props = item['properties']
        if props['building_id'] != proxy or not props['first'] <= edition <= props['last']:
            revised.append(item)
            continue
        geometry = make_valid(shape(item['geometry']))
        if geometry.intersection(outline).area == 0:
            revised.append(item)
            continue
        if props['first'] < edition:
            revised.append(dict(item, properties=dict(props, last=preceding(edition))))
        for part in features(geometry.difference(outline), 'Polygon'):
            clipped = dict(item, geometry=mapping(part), properties=dict(props, first=edition, last=edition))
            if props['tier'] == 'wall':
                # Trim the mesh at the street without refitting the schematic roof planes.
                clipped['roof_outline'] = item.get('roof_outline', item['geometry'])
            revised.append(clipped)
        if props['last'] > edition:
            revised.append(dict(item, properties=dict(props, first=following(edition))))
    buildings[:] = revised


# Footprints omitted from the stock in an edition mask the 1846–1913 parcels there. A wall
# variant keeps its stock wall, so the parcels are cut around it instead.
parcel_masks = {}
omitted_footprints = defaultdict(list)
held_variants = set()
# Mapped landmark silhouettes and domes that keep their modern massing in 1997 and Today.
today_silhouettes = set()


def omit_stock(ids, edition, *, wall_variant=None):
    seen = set()
    for item in buildings:
        props = item['properties']
        identifier = props['building_id']
        if identifier not in ids:
            continue
        if props['tier'] == 'wall' and any(variant['first'] <= edition <= variant['last'] for variant in
                                           props.get('ordinary_variants', [props])):
            if wall_variant:
                held_variants.add((edition, identifier))
            else:
                omitted_footprints[edition].append(project(make_valid(shape(item['geometry']))))
        variants = []
        for variant in props.get('ordinary_variants', [{'first': props['first'], 'last': props['last']}]):
            if not variant['first'] <= edition <= variant['last']:
                variants.append(variant)
                continue
            if props['tier'] == 'wall':
                seen.add(identifier)
            if variant['first'] < edition:
                variants.append(dict(variant, last=preceding(edition)))
            if wall_variant and props['tier'] == 'wall':
                variants.append(dict(variant, first=edition, last=edition, **wall_variant))
            if variant['last'] > edition:
                variants.append(dict(variant, first=following(edition)))
        props['ordinary_variants'] = variants
    if seen != set(ids):
        raise ValueError(f'Expected stock walls missing in edition {edition}: {set(ids) - seen}')


# The submarine S 513 Enrico Dandolo on its slipway at the Arsenale, OSM way 1549403561 (historic=ship since v2). The
# extract still yields a building wall. A boat is not a building, so Today draws a plain hull massing to the published
# beam, with no roof or façade (castello-today-independent-final-recheck-2.json). Before 1997 it stood elsewhere
# (research/data/period-city/post-1997.json).
SUBMARINE = 'osm-20716090-5741f082a3b88fbe'
SUBMARINE_SOURCES = {
    'osm-way-1549403561-v2': ('OpenStreetMap · way 1549403561 v2', 'https://www.openstreetmap.org/way/1549403561/history/2'),
    'toti-class-wikipedia': ('Wikipedia (en), Toti-class submarine', 'https://en.wikipedia.org/wiki/Toti-class_submarine'),
    'dandolo-wikipedia': ('Wikipedia (it), Enrico Dandolo (S 513)', 'https://it.wikipedia.org/wiki/Enrico_Dandolo_(S_513)'),
    'dandolo-qdpnews-2024': ('QDPnews, A bordo del Dandolo (4 June 2024)',
                             'https://www.qdpnews.it/comuni/venezia/a-bordo-del-dandolo-il-sommergibile-utilizzato-durante-la-guerra-fredda-contro-le-minacce-nucleari/'),
}
SUBMARINE_BEAM = 4.75


def submarine_today(evidence):
    for identifier, (title, url) in SUBMARINE_SOURCES.items():
        evidence.cite(identifier, title, url)
    note = {'en': 'The submarine S 513 Enrico Dandolo, a museum ship on a slipway of the Arsenale.',
            'it': 'Il sommergibile S 513 Enrico Dandolo, nave museo su uno scalo dell’Arsenale.'}
    notes = {
        'position': {'en': 'OpenStreetMap maps the boat on its slipway.', 'it': 'OpenStreetMap cartografa l’imbarcazione sul suo scalo.'},
        'footprint': {'en': 'The outline is the mapped hull.', 'it': 'La sagoma è lo scafo cartografato.'},
        'height': {
            'en': 'A boat is not a building, so the massing rises only to the published beam of the class, 4.75 m, as a plain hull. The cradle, the slipway and the sail are not drawn, so the drawn top is lower than the boat.',
            'it': 'Un’imbarcazione non è un edificio: il volume sale soltanto alla larghezza pubblicata della classe, 4,75 m, come uno scafo semplice. Invaso, scalo e torretta non sono disegnati, perciò la sommità disegnata è più bassa dell’imbarcazione.'},
        'roof': {'en': 'A hull has no roof, so the roof is not applicable. The top of the massing is flat.',
                 'it': 'Uno scafo non ha copertura, perciò la copertura non è applicabile. La sommità del volume è piana.'},
        'appearance': {
            'en': 'The plain massing does not show the hull’s form, material or colour, and no façade or building finish is drawn.',
            'it': 'Il volume semplice non mostra la forma, il materiale né il colore dello scafo, e non sono disegnate facciate né finiture edilizie.'},
        'date': {
            'en': 'Decommissioned on 30 September 1996, the boat has stood at the Arsenale as a museum ship since 2001 (QDPnews) or 2002 (Wikipedia, without a source).',
            'it': 'Radiato il 30 settembre 1996, il sommergibile si trova all’Arsenale come nave museo dal 2001 (QDPnews) o dal 2002 (Wikipedia, senza fonte).'},
    }
    key = evidence.key('t', 'vessel', note, {
        'position': ['osm-way-1549403561-v2'], 'footprint': ['osm-way-1549403561-v2'], 'height': ['toti-class-wikipedia'],
        'roof': ['osm-way-1549403561-v2'], 'appearance': ['osm-way-1549403561-v2'],
        'date': ['dandolo-qdpnews-2024', 'dandolo-wikipedia']}, notes)
    omit_stock({SUBMARINE}, 7, wall_variant=dict(
        height=SUBMARINE_BEAM, height_method='published-beam', facade_type='none', roofless=True, evidence_id=key,
        **bake.grades({attribute: 'C' for attribute in bake.ATTRIBUTES}, footprint='B', roof='N', appearance='D')))


def castello_c1886():
    packet = json.loads((ROOT / 'research/data/district-work/castello-c1886-arsenale.json').read_text())
    ropewalk, = (item for item in packet['features'] if item['properties']['disposition'] == 'normal')
    evidence = ropewalk['properties']
    edition = evidence['first']
    footprint = project(shape(ropewalk['geometry']))
    # Allow for vector tile simplification at the shared edge.
    clearance = footprint.buffer(0.35)
    # OSM way 138803198 v8 matches the 1977 Palasport proxy in the pinned extract.
    palasport = 'osm-20716090-ef67fe18889dc4ab'
    overlapping_stock = {'osm-20716090-14625f663856f23b', 'osm-20716090-87554dd1f3c183a7'}
    revised = []
    for item in buildings:
        props = item['properties']
        identifier = props['building_id']
        if identifier == palasport:
            # The sports hall opened in 1977. The 1913 ordinary review omits the
            # remaining historical proxy and records the reason in its report.
            if props['last'] >= 5:
                revised.append(dict(item, properties=dict(props, first=max(props['first'], 5))))
            continue
        if identifier not in overlapping_stock or not props['first'] <= edition <= props['last']:
            revised.append(item)
            continue
        geometry = project(shape(item['geometry']))
        if not clearance.intersects(geometry):
            revised.append(item)
            continue
        if props['first'] < edition:
            revised.append(dict(item, properties=dict(props, last=preceding(edition))))
        for part in features(make_valid(geometry).difference(clearance), 'Polygon'):
            clipped = feature(part, coordinate_decimals=8, **dict(props, first=edition, last=edition))
            if props['tier'] == 'wall':
                clipped['roof_outline'] = item.get('roof_outline', item['geometry'])
            revised.append(clipped)
        if props['last'] > edition:
            revised.append(dict(item, properties=dict(props, first=following(edition))))
    buildings[:] = revised
    building(edition, edition, footprint, evidence['height'], 3, evidence['id'],
             footprint.representative_point(), wall_decimals=8, height_grade=evidence['grades']['height'],
             roof_grade=evidence['grades']['roof'], height_source='castello-c1886-biennale-arsenale')




DRAWN_APPEARANCE = {
    'en': ' The atlas draws plain walls with at most the generic façade of the building type, not these details, so the drawn appearance is graded C.',
    'it': ' L’atlante disegna muri semplici, al più con la facciata generica del tipo edilizio, senza questi dettagli: l’aspetto disegnato ha quindi grado C.',
}
UNDRAWN_DOME = {
    'en': ' The dome is not drawn: its diameter is unknown and the roof bake has no dome form, so the nave gable is the highest drawn roof.',
    'it': ' La cupola non è disegnata: il diametro è ignoto e il calcolo dei tetti non ha una forma a cupola, perciò il frontone della navata è la copertura più alta disegnata.',
}


# Palazzo Mocenigo at San Stae: its event, stock wall and 1808 parcel (santa-croce-1500-independent-final-recheck.json).
MOCENIGO = ('palazzo-mocenigo-san-stae-enlarged', 'osm-19269730-0f1fa96540a557b8', 'epfl1808-1008')
MOCENIGO_SOURCES = {
    'mocenigo-muve': ('Fondazione Musei Civici di Venezia, Palazzo Mocenigo: la sede e la storia',
                      'https://mocenigo.visitmuve.it/la-sede-e-la-storia/'),
    'mocenigo-wikipedia': ('Wikipedia (it), Palazzo Mocenigo (Santa Croce)',
                           'https://it.wikipedia.org/wiki/Palazzo_Mocenigo_(Santa_Croce)'),
}


def mocenigo_1500_plan():
    """The palace in 1500: the museum reads de’ Barbari’s view as a nearly square plan around a central court. Take the
    square of the present depth centred on the surviving court, clipped to the present outline."""
    identifier = MOCENIGO[1]
    outline = unary_union([project(make_valid(shape(item['geometry']))) for item in buildings
                           if (props := item['properties'])['building_id'] == identifier and props['tier'] == 'wall'
                           and bake.active(props, 0)])
    court, = (Polygon(ring) for ring in outline.interiors)
    corners = list(outline.minimum_rotated_rectangle.exterior.coords)
    sides = [(corners[i + 1][0] - corners[i][0], corners[i + 1][1] - corners[i][1]) for i in range(2)]
    (length_x, length_y), width = max(sides, key=lambda side: hypot(*side)), min(hypot(*side) for side in sides)
    band = affinity.rotate(box(-width / 2, -100, width / 2, 100), atan2(length_y, length_x), origin=(0, 0), use_radians=True)
    return outline.intersection(affinity.translate(band, court.centroid.x, court.centroid.y))


def mocenigo_1500(footprint, evidence, pipelines):
    """Draw the 1500 palace under the stock wall's ID, with the height of the 1808 roof unit beneath it."""
    event_id, identifier, parcel = MOCENIGO
    evidence.event(pipelines.events[event_id])
    for key, (title, url) in MOCENIGO_SOURCES.items():
        evidence.cite(key, title, url)
    with gzip.open(ROOT / 'research/data/period-city/blocks-1500.geojson.gz', 'rt') as source:
        unit, = (item['properties'] for item in json.load(source)['features']
                 if item['properties']['id'].startswith(f'roof-{parcel}-'))
    stock, = {item['properties']['tone'] for item in buildings if item['properties']['building_id'] == identifier
              and item['properties']['tier'] == 'wall'}
    note = {'en': 'Palazzo Mocenigo at San Stae in 1500, before it was enlarged to its present form.',
            'it': 'Palazzo Mocenigo a San Stae nel 1500, prima dell’ampliamento nella forma attuale.'}
    height = unit['height']
    height_it, number = f'{height:g}'.replace('.', ','), parcel.split('-')[1]
    notes = {
        'position': {
            'en': 'The palace stands on its present site, which the Musei Civici identify in Jacopo de’ Barbari’s view of 1500.',
            'it': 'Il palazzo sorge nel sito attuale, che i Musei Civici riconoscono nella veduta di Jacopo de’ Barbari del 1500.'},
        'footprint': {
            'en': 'The Musei Civici describe the palace in de’ Barbari’s view as nearly square around a central court, later enlarged as the heirs bought the neighbouring houses. The atlas draws the square of the present depth, about 26 m, centred on the surviving court and clipped to the present outline. The view gives no measurement, so the outline is inferred. The 1808 roof unit covers most of the rest of the present outline; where the 1808 parcel and the present outline differ, part of it stays open.',
            'it': 'I Musei Civici descrivono il palazzo nella veduta di de’ Barbari come pressoché quadrato attorno a un cortile centrale, ampliato poi quando gli eredi acquistarono le case vicine. L’atlante disegna il quadrato della profondità attuale, circa 26 m, centrato sul cortile superstite e limitato alla sagoma attuale. La veduta non dà misure, quindi la sagoma è dedotta. L’unità di tetto del 1808 copre la maggior parte del resto della sagoma attuale; dove la particella del 1808 e la sagoma attuale non coincidono, una parte resta libera.'},
        'height': {
            'en': f'No source gives the height of the 1500 palace. It takes the {height:g} m estimate of the 1808 roof unit of parcel {number} in 1500, inferred from its type.',
            'it': f'Nessuna fonte dà l’altezza del palazzo del 1500. Riceve la stima di {height_it} m dell’unità di tetto del 1808 della particella {number} nel 1500, dedotta dal tipo.'},
        'roof': {
            'en': 'The roof is generated from the outline and the building type.',
            'it': 'La copertura è generata dalla sagoma e dal tipo edilizio.'},
        'appearance': {
            'en': 'The façade is the generic palace type. The present appearance probably dates from works at the beginning of the seventeenth century, whose timing is not known (Musei Civici), so it is not drawn here.',
            'it': 'La facciata è quella generica del palazzo. L’aspetto attuale risale probabilmente a lavori dell’inizio del Seicento, di cui non si conoscono i tempi (Musei Civici), perciò qui non è disegnato.'},
        'date': {
            'en': 'The Musei Civici identify the palace in de’ Barbari’s view of 1500. The atlas has not matched it in the woodcut itself, so the date is inferred from that reading.',
            'it': 'I Musei Civici riconoscono il palazzo nella veduta di de’ Barbari del 1500. L’atlante non lo ha individuato direttamente nella xilografia, quindi la data è dedotta da quella lettura.'},
    }
    # The card is headed as a palace drawn in its period plan, not as a building carried back (santa-croce-1500 re-check after I3).
    key = evidence.key('c', 'period-plan', note, {
        'position': ['de-barbari-1500', 'mocenigo-muve'], 'footprint': ['mocenigo-muve', 'openstreetmap'],
        'height': ['epfl-1808', *unit['sources']['height']], 'roof': bake.TYPOLOGY,
        'appearance': ['mocenigo-muve', 'mocenigo-wikipedia', *bake.TYPOLOGY], 'date': ['de-barbari-1500', 'mocenigo-muve']},
        notes)
    for part in features(footprint, 'Polygon'):
        building(0, 0, part, height, stock, identifier, part.representative_point(), wall_decimals=7,
                 height_source=bake.PERSISTED_SOURCE, height_method=bake.BLOCK_SOURCE, facade_type='palazzo',
                 evidence_id=key, event_ids=event_id, parcel_id=parcel, **bake.grades({attribute: 'C' for attribute in bake.ATTRIBUTES}))


DOGES_PALACE = ROOT / 'research/data/period-city/doges-palace.json'


def doges_palace(evidence):
    """The Doge's Palace pieces in every edition: their CTRN eaves and tagged roof heights, lead roofs on the three
    wings, no house façade and the palace's own evidence (public/reviews/district-audits/san-marco-doges-palace-review.json).
    Returns the plan that restyles them after the integration."""
    palace = json.loads(DOGES_PALACE.read_text())
    for identifier, source in palace['sources'].items():
        evidence.cite(identifier, source['title'], source['url'])
    parts, site, drawn = palace['parts'], palace['site1500'], palace['drawn']
    join = lambda *texts: {language: ' '.join(text[language] for text in texts if text) for language in ('en', 'it')}
    plan = defaultdict(dict)
    for identifier, piece in palace['pieces'].items():
        part = parts[piece['part']]
        wing = piece['part'] in ('basin', 'piazzetta', 'canal')
        way = piece.get('way')
        # Each piece cites the OpenStreetMap version that its outline and roof height come from.
        part_source = []
        if way:
            number, version = way.split(' v')
            part_source = [f'osm-way-{number}-v{version}']
            evidence.cite(part_source[0], f'OpenStreetMap · way {number} v{version}',
                          f'https://www.openstreetmap.org/way/{number}/history/{version}')
        for edition in piece.get('editions', SLOTS):
            carried = edition < 6
            building_site = edition == 0 and piece.get('site1500')
            outline = bi('OpenStreetMap way 138803915 and its building part' + (f' (way {way})' if way else '') +
                         ' give the outline.', 'La way 138803915 di OpenStreetMap e la sua parte di edificio' +
                         (f' (way {way})' if way else '') + ' danno la sagoma.')
            if carried:
                outline = join(outline, bi(
                    'Before 1997 it is carried back on MUVE’s statement that the fires of 1574 and 1577 left the structure and appearance unchanged. The 1808 cadastre maps the palace as parcel 15798 without the street arcades on the basin and Piazzetta fronts, so the modern outline replaces it.',
                    'Prima del 1997 è riportata indietro sulla base di MUVE, secondo cui gli incendi del 1574 e del 1577 non mutarono struttura e aspetto. Il catasto del 1808 rappresenta il palazzo come particella 15798 senza i portici pubblici sui fronti del bacino e della Piazzetta, perciò la sagoma moderna la sostituisce.'))
            eaves = piece['eaves']
            eaves_it = f'{eaves:g}'.replace('.', ',')
            if 'kept' in piece:
                height = bi(piece['kept'] + '.', 'OpenStreetMap lo indica alto 28 m, 0,41 m sopra la gronda di 27,59 m del record CTRN 2848406, perciò il muro disegnato conserva il valore indicato.')
            else:
                height = bi(f'The eaves are the {eaves:g} m of CTRN survey record {piece["ctrn"]}.',
                            f'La gronda è a {eaves_it} m, dal record {piece["ctrn"]} del rilievo CTRN.')
                if 'rise' in piece:
                    height = join(height, bi(
                        f'The roof rises {piece["rise"]:g} m, the roof:height that OpenStreetMap tags on way {way}. OpenStreetMap’s total height includes the roof, so it is not used as the eaves.',
                        f'Il tetto si alza di {piece["rise"]:g} m, il roof:height che OpenStreetMap indica sulla way {way}. L’altezza totale di OpenStreetMap comprende il tetto, perciò non è usata come gronda.'))
            if carried:
                height = join(height, bi('Before 1997 the measurement is carried back with the outline.',
                                         'Prima del 1997 la misura è riportata indietro con la sagoma.'))
            if piece.get('roof') == 'lead':
                roof = bi(f'Lead: OpenStreetMap tags roof:material metal on way {way}, and MUVE names the Piombi prisons after the palace’s lead roof. The sources do not date when the lead was laid or say which wing covers the Piombi.',
                          f'Piombo: OpenStreetMap indica roof:material metal sulla way {way}, e MUVE ricorda che le prigioni dei Piombi prendono nome dal tetto di piombo del palazzo. Le fonti non datano la posa del piombo né dicono quale ala copra i Piombi.')
                if edition == 1 and piece['part'] in ('basin', 'canal'):
                    roof = join(roof, bi('Canaletto shows grey roofs on this wing in 1743.', 'Canaletto mostra tetti grigi su quest’ala nel 1743.'))
            elif piece.get('roof') == 'tiles':
                roof = bi(f'Clay tiles, as OpenStreetMap tags roof:material roof_tiles on way {way}.',
                          f'Coppi, come indica OpenStreetMap con roof:material roof_tiles sulla way {way}.')
            else:
                roof = bi('No cited source names the covering, so the roof is the generic pitched roof.',
                          'Nessuna fonte citata indica il manto, perciò il tetto è quello generico a falde.')
            appearance = join(part['appearance'], drawn if wing else bi('The atlas draws it as a plain mass.', 'L’atlante lo disegna come un volume semplice.'))
            date = join(part['date'], part.get('depicted', {}).get(str(edition)),
                        bi('The building stands as mapped.', 'L’edificio è quello cartografato.') if not carried else None)
            if building_site:
                height, date = join(height, site), join(date, site)
            notes = dict(position=outline, footprint=outline, height=height, roof=roof, appearance=appearance, date=date)
            sources = dict(
                position=['osm-138803915', *part_source, *(['muve-history', 'epfl-1808'] if carried else [])],
                height=['arpav-ctrn-edifici', *part_source, *(['muve-guide'] if carried else [])],
                roof=[*(part_source or ['osm-138803915']), *(['muve-guide'] if piece.get('roof') == 'lead' else []),
                      *(['canaletto-molo-1743'] if edition == 1 and piece['part'] in ('basin', 'canal') else [])],
                appearance={'basin': ['de-barbari-1500', 'canaletto-molo-1743', 'muve-guide'],
                            'piazzetta': ['san-marco-bellini-1496', 'muve-guide'],
                            'canal': ['muve-guide', 'canaletto-molo-1743']}.get(piece['part'], part_source or ['osm-138803915']),
                date={'basin': ['muve-history', 'muve-guide', *({0: ['de-barbari-1500'], 1: ['canaletto-molo-1743']}.get(edition, []))],
                      'piazzetta': ['muve-guide', 'san-marco-bellini-1496'],
                      'canal': ['muve-guide', 'canaletto-molo-1743']}.get(piece['part'], ['muve-history']))
            sources['footprint'] = sources['position']
            key = evidence.key('g', 'palazzo-ducale', palace['note'], sources, notes)
            values = bake.grades({attribute: 'C' for attribute in bake.ATTRIBUTES},
                                 **({'footprint': 'B'} if edition == 7 else {}),
                                 **({'date': 'B'} if piece['part'] == 'basin' and edition in (0, 1) else {}))
            surveyed = 'kept' not in piece
            changes = dict(height_source='period-city-persisted' if carried else bake.MODERN_SOURCES[edition],
                           height_method='arpav-ctrn-edifici' if surveyed else 'osm-height', facade_type='none',
                           evidence_id=key, **values,
                           **(dict(height_source_id=piece['ctrn'], survey_eaves_m=eaves) if surveyed else {}),
                           **({'roof_rise': piece['rise']} if 'rise' in piece else {}),
                           **({'roof_form': piece['roofForm']} if 'roofForm' in piece else {}))
            plan[identifier][edition] = (changes, eaves)
    return plan


def bi(en, it):
    return {'en': en, 'it': it}


def giudecca_grades(evidence, mask):
    """The Giudecca grade records of the period mask: each listed edition of a wall keeps its record and takes the
    record's grade, sources and note for the attributes it lists (research/notes/city/period-city.md#giudecca-period-mask)."""
    for identifier, source in mask['gradeSources'].items():
        evidence.cite(identifier, source['title']['en'], source['url'])
    identifiers = {row['id'] for row in mask['gradeRecords']}
    current = {}
    for item in buildings:
        props = item['properties']
        if props['tier'] != 'wall' or props['building_id'] not in identifiers:
            continue
        for variant in bake.variants(props):
            for edition in between(variant['first'], variant['last']):
                current.setdefault((props['building_id'], edition), {**props, **variant})
    plan = defaultdict(dict)
    for row in mask['gradeRecords']:
        identifier = row['id']
        for era in row['editions']:
            edition = SLOT[era]
            wall = current.get((identifier, edition))
            if wall is None:
                raise ValueError(f'Giudecca grade record without a wall: {identifier} in {era}')
            record = evidence.records[wall['evidence_id']]
            sources, notes = dict(record['sources']), dict(record.get('notes') or {})
            for attribute, change in row['attributes'].items():
                sources[attribute] = sorted({evidence.source(item) for item in change['sources']})
                notes[attribute] = change['note']
            key = evidence.registered('gz', record['kind'], record['note'], sources, notes)
            values = {attribute: wall[attribute + '_grade'] for attribute in bake.ATTRIBUTES}
            changes = dict(evidence_id=key, **bake.grades(values, **{attribute: change['grade']
                                                                   for attribute, change in row['attributes'].items()}))
            if 'height' in row:
                # The Zitelle keep each edition's pipeline height_source, so the reader shows the record's height note.
                changes.update(height_method='arpav-ctrn-edifici', survey_eaves_m=row['height'],
                               height_source_id=','.join(row['attributes']['height']['surveyIds']))
            plan[identifier][edition] = (changes, row.get('height', wall['height']))
    return plan


HEIGHT_OVERRIDES = ROOT / 'research/data/period-city/height-overrides.json'
# The height sentence of a parcel or storey-rule record that a reading from a photograph replaces
# (scripts/period_city/parcels_1846.py, height_notes; scripts/period_city/bake.py, the storey rule for the remaining stock).
REPLACED_HEIGHT = {
    'en': re.compile(r'Height inferred from [^.]*? at 3\.1 m(?: each)?\. ?|Height carried back from CTRN .*?Storeys estimated from eaves\. ?'
                     r'|The 1808 register names the \w+ floor of this parcel, .*?was lower\. ?'
                     r'|Its height follows the storey rule of the 1808 parcel pipeline .*?four above\)\. ?'
                     r'|The eaves estimate is carried back from the 1808 parcel baseline\. ?'),
    'it': re.compile(r'Altezza desunta da[^.]*?di 3,1 m\. ?|Altezza riportata dalla CTRN .*?Piani stimati dalla gronda\. ?'
                     r'|Il catasto del 1808 nomina .*?era inferiore\. ?'
                     r'|L’altezza segue la regola dei piani della pipeline particellare del 1808 .*?quattro oltre\)\. ?'
                     r'|La stima della gronda è ripresa dal modello particellare del 1808\. ?'),
}


def height_overrides(evidence):
    """The heights read from dated photographs, or carried back on a dated print, for single walls whose building is unchanged
    (research/data/period-city/height-overrides.json), as a restyle plan. Each wall keeps its record: the height takes
    the photograph and the survey as its sources, and the reading takes the place of the height sentence it replaces."""
    data = json.loads(HEIGHT_OVERRIDES.read_text())
    for identifier, source in data['sources'].items():
        evidence.cite(identifier, source['title'], source['url'])
    standing = {}
    for item in buildings:
        props = item['properties']
        if props['tier'] == 'wall':
            for variant in props.get('ordinary_variants', [props]):
                for edition in between(variant['first'], variant['last']):
                    standing.setdefault((props['building_id'], edition), {**props, **variant})
    plan = defaultdict(dict)
    for row in data['walls']:
        for era, grade in row['editions'].items():
            key = standing[row['id'], SLOT[era]]['evidence_id']
            record = evidence.records[key]
            note = {}
            for language, text in record['note'].items():
                reading = row['note'][language]
                note[language], found = REPLACED_HEIGHT[language].subn(lambda _: reading + ' ', text, count=1)
                if not found:
                    raise ValueError(f'{row["id"]} {era}: no height sentence to replace in its {language} note')
                note[language] = note[language].rstrip()
            sources = dict(record['sources'], height=sorted({evidence.source(source) for source in row['sources']}))
            notes = {**record.get('notes', {}), 'height': row['note']}
            # The storey rule no longer gives the height, so the card does not take its heading.
            kind = 'photographed' if record['kind'] == 'typology' else record['kind']
            changes = dict(height_grade=grade, height_method=row.get('method', 'dated-photograph'),
                           evidence_id=evidence.registered(key.rstrip('0123456789'), kind, note, sources, notes))
            plan[row['id']][SLOT[era]] = (changes, row['heightM'])
    return plan


STUCKY = 'osm-20804210-f6726d0537930a01'


def stucky_1997(evidence):
    """The Molino Stucky in 1997, which both orthophotos of the post-1997 inventory show (post-1997.json,
    molino-stucky-hotel), as a restyle plan: the held envelope of 1913, its height a placeholder."""
    note = dict(
        en='The Molino Stucky stands in 1997: the MASE orthophotos flown in August 1996 and on 9 July 1998 '
           'both show the mill, before its conversion into the hotel that opened in 2007. The Giudecca scene of 1997 '
           'draws only the land under it, so the modern outline is carried back as an envelope, at the 11 m massing '
           'also drawn in 1913. That massing is a placeholder: the CTRN records inside the outline put the '
           'lower median of their eaves at 21.93 m, so the height is graded D. The date is graded B from the two '
           'flights, one before the edition and one after it.',
        it='Il Molino Stucky esiste nel 1997: le ortofoto MASE riprese nell’agosto 1996 e il 9 luglio 1998 '
           'mostrano entrambe il mulino, prima della trasformazione nell’albergo aperto nel 2007. La scena della '
           'Giudecca del 1997 disegna solo il terreno su cui sorge, perciò la sagoma moderna è riportata come '
           'ingombro, con la volumetria di 11 m disegnata anche nel 1913. Quella volumetria è provvisoria: '
           'i record CTRN nella sagoma danno una mediana inferiore delle gronde di 21,93 m, perciò l’altezza ha grado '
           'D. La data ha grado B per i due voli, uno prima e uno dopo l’edizione.')
    outline = ['osm-openfreemap-2026-11-15']
    key = evidence.key('y', 'city-1997', note, dict(
        position=outline, footprint=outline, height=['arpav-ctrn-edifici', *outline], roof=outline,
        appearance=outline, date=['aima-1996-08', 'mase-1998-07-09']))
    return {STUCKY: {6: (dict(height_grade='D', date_grade='B', height_method='held-envelope', evidence_id=key), 11)}}


def stucky_today(evidence):
    """Divide the mill at three necks in the stock outline. The reduced CTRN records locate groups of eaves,
    not the precise lines of the party walls (research/notes/city/period-city.md)."""
    mill, = (item for item in buildings if (p := item['properties'])['building_id'] == STUCKY
             and p['tier'] == 'wall' and bake.active(p, 7))
    footprint = project(shape(mill['geometry']))
    with gzip.open(bake.DATA / 'today-heights.json.gz', 'rt') as source:
        ids = set(json.load(source)[STUCKY]['surveyIds'])
    with gzip.open(ROOT / 'research/data/ctrn-venice.json.gz', 'rt') as source:
        samples = {row['id']: (project(make_valid(shape(row['geometry']))).centroid, row['properties']['gronda'])
                   for row in json.load(source)['features'] if row['id'] in ids}
    # The low southern works, the west wing, the narrow connecting range and what remains to the east.
    south, rest = sorted(split(footprint, line([(19.7057, 27.4571), (20.0381, 27.3627)])).geoms,
                         key=lambda part: part.centroid.y)
    west, rest = sorted(split(rest, line([(19.1101, 28.199), (19.302, 28.5329)])).geoms,
                        key=lambda part: part.centroid.x)
    link, east = sorted(split(rest, line([(19.6588, 28.0723), (19.685, 28.1901), (19.6393, 28.2186),
                                         (19.6456, 28.2897)])).geoms, key=lambda part: part.centroid.x)
    bake.retire(buildings, {STUCKY: {7}})
    bake.materialize(buildings, {STUCKY})
    for suffix, section, en, it in [('', south, 'southern works', 'corpi meridionali'),
                                    ('-west', west, 'west wing', 'ala occidentale'),
                                    ('-link', link, 'connecting range', 'corpo di raccordo'),
                                    ('-east', east, 'east wing', 'ala orientale')]:
        records = sorted(key for key, (point, _) in samples.items() if section.covers(point))
        ids.difference_update(records)
        height = median(samples[key][1] for key in records)
        note = bi(f'Molino Stucky, {en}. The median eaves of the {len(records)} CTRN records in this section are '
                  f'{height:g} m. The four sections follow breaks in the OpenStreetMap outline. Their divisions and roofs '
                  'are approximate. The survey dates of these individual eaves are unknown.',
                  f'Molino Stucky, {it}. La mediana delle gronde dei {len(records)} record CTRN in questa parte è '
                  f'di {bake.comma(height)} m. I quattro corpi seguono le rientranze della sagoma OpenStreetMap. '
                  'Le divisioni e i tetti sono approssimativi. Non si conoscono le date di rilievo delle singole gronde.')
        key = evidence.key('t', 'city-today', note, {
            attribute: ['arpav-ctrn-edifici'] if attribute == 'height' else ['openstreetmap']
            for attribute in bake.ATTRIBUTES})
        building(7, 7, section, height, mill['properties']['tone'], STUCKY + suffix, section.representative_point(),
                 wall_decimals=8, height_source=bake.MODERN_SOURCES[7], height_method='arpav-ctrn-edifici',
                 height_source_id=','.join(records), survey_eaves_m=height, facade_type='none',
                 evidence_id=key, **{f'{attribute}_grade': 'C' for attribute in bake.ATTRIBUTES})
    if ids:
        raise ValueError(f'Molino Stucky survey records outside the four sections: {ids}')


def lost_buildings(evidence, pipelines):
    """The lost buildings of Piazza San Marco traced for 1500 and c. 1729. Each stands as a wall with its traced height,
    roof form and grades, and cuts the roof units it meets (research/notes/city/period-city.md#lost-buildings-of-piazza-san-marco)."""
    packet = json.loads((ROOT / 'research/data/period-city/san-marco-lost-buildings.json').read_text())
    for identifier, source in sorted(packet['sources'].items()):
        if identifier not in bake.REGISTRY:
            evidence.cite(identifier, source['title'], source['url'])
    for item in packet['features']:
        p = item['properties']
        footprint = project(make_valid(shape(item['geometry'])))
        roof = p['roof']
        rise = round(p['ridgeHeight'] - p['height'], 2)
        lon, lat = geographic(*footprint.centroid.coords[0])
        bearing = bake.ridge_bearing(lon, lat, roof['ridgeDeg']) if 'ridgeDeg' in roof else None
        if roof['form'] == 'pyramid':
            form = dict(taper_rise=rise)
        else:
            form = dict(roof_form=roof['form'], roof_rise=rise, ridge_deg=bearing,
                        **({'roof_high_side': roof['highSide']} if roof['form'] == 'lean-to' else {}))
        parts = [footprint]
        if roof.get('ridges') == 2:
            # Two parallel roofs of equal depth along the bearing, as on each granary.
            centre = footprint.centroid
            along = (sin(radians(bearing)) * 500, cos(radians(bearing)) * 500)
            cut = LineString([(centre.x - along[0], centre.y - along[1]), (centre.x + along[0], centre.y + along[1])])
            parts = sorted(features(split(footprint, cut), 'Polygon'), key=lambda part: part.wkb)
        notes = {attribute: packet['reasons'][p['gradeReasons'][attribute]] for attribute in bake.ATTRIBUTES}
        traced = dict(p['grades'])
        # The renderer draws plain walls with at most the generic façade of the type, not the depicted details.
        if traced['appearance'] in 'AB':
            traced['appearance'] = 'C'
            notes['appearance'] = {language: notes['appearance'][language] + DRAWN_APPEARANCE[language] for language in ('en', 'it')}
        if 'dome' in roof:
            notes['roof'] = {language: notes['roof'][language] + UNDRAWN_DOME[language] for language in ('en', 'it')}
        key = evidence.key('l', 'traced', p['note'], {attribute: p['sourceIds'] for attribute in bake.ATTRIBUTES}, notes)
        events = sorted(event for event in (p.get('removedBy'), p.get('builtBy')) if event)
        for event_id in events:
            evidence.event(pipelines.events[event_id])
        grades = {f'{attribute}_grade': grade for attribute, grade in traced.items()}
        for part in parts:
            building(p['first'], p['last'], part, p['height'], bake.tone(p['id']), p['id'], part.representative_point(),
                     wall_decimals=8, height_source=bake.TRACED_SOURCE, facade_type=p['type'], evidence_id=key,
                     event_ids=','.join(events), **grades, **form)


def railway_approach_1846(causeway):
    approach = json.loads((ROOT / 'research' / 'data' / 'railway-1846-approach.json').read_text())
    angle = radians(approach['bearing'])
    east, north = metric(*approach['colombola'])

    def along_approach(distance):
        return east + distance * cos(angle), north - distance * sin(angle)

    # The ordinary scene supplies the elevated reach between these two ends.
    # Leave the ground clear beneath the timber span and the masonry openings.
    paths = [
        LineString([*causeway.coords[:2], along_approach(-900), along_approach(approach['masonryStart'] + 0.4)]),
        LineString([along_approach(approach['rampEnd'] - 0.4), along_approach(380), causeway.coords[-1]]),
    ]
    half_width = approach['masonryWidth'] / 2
    rail = unary_union([path.buffer(half_width, cap_style='flat') for path in paths])
    tracks = [unary_union([path.offset_curve(offset) for path in paths]) for offset in approach['trackCentres']]
    return [feature(rail, id='railway-1846', kind='rail', first=2, last=2), *[
        feature(track, id=f'railway-track-{index}', kind='track', first=2, last=2)
        for index, track in enumerate(tracks)
    ]]


def transport():
    connections = json.loads((ROOT / 'research' / 'data' / 'accademia-platform-connections.json').read_text())
    # OSM supplies the alignments. Buffer the centrelines for a schematic
    # deck 1.8 m wide and overlap the ends where ways meet.
    deck = unary_union([
        project(LineString(way['coordinates'])).buffer(0.9, cap_style='square', join_style='mitre')
        for way in connections
    ])
    surface('accademia-platform-connections', 'deck', 7, 7, deck)
    for site, landing in waterfront['landings'].items():
        historical = project(LineString(landing['schematic1997']))
        surface(f'{site}-landing-deck-1997', 'deck', 6, 6,
                historical.buffer(0.9, cap_style='square'))
        today = unary_union([
            project(Polygon(way['polygon'])) if 'polygon' in way else
            project(LineString(way['coordinates'])).buffer(0.9, cap_style='square', join_style='mitre')
            for way in landing['today']
        ])
        surface(f'{site}-landing-deck-today', 'deck', 7, 7, today)
    causeway = line([(-12.6, 60.4), (-2.6, 54.8), (6.35, 49.76), (15.93, 44.39), (20.89, 41.87)])
    surface('railway-1846', 'rail', 2, 5, causeway.buffer(5.2, cap_style='flat'))
    for index, offset in enumerate([-1.7, 1.7]):
        surface(f'railway-track-{index}', 'track', 2, 5, causeway.offset_curve(offset))
    surface('rome-causeway', 'road', 6, 7, causeway.buffer(15.5, cap_style='flat'))
    for index, end in enumerate([(20.48, 41.25), (20.88, 40.95), (21.15, 41.36)]):
        surface(f'rail-yard-track-{index}', 'track', 3, 5,
                line([(16.0, 44.27), (17.71, 43.51), end]))
    # The port line of the Stazione Marittima, in service from 1 May 1880, as the registered Wagner & Debes (c. 1886) and
    # Baedeker (1913) plans draw it: off the main line round the bastion, across the mouth of the Canale di Santa Chiara,
    # past the west side of the military hospital to a junction, then one line down the Molo di Levante and one on Campo
    # di Marte beside the Canale Scomenzera. The plans register to 63 and 71 m at P90, so the lines keep their order and
    # sides on the ground the bake draws in these editions. Their Molo di Ponente line is not drawn: that mole is water
    # here. No deck is drawn where the line crosses the canal mouth and the head of the Canale Scomenzera.
    port_trunk = [(16.696, 43.982), (16.776, 43.938), (16.852, 43.89), (16.923, 43.838), (16.988, 43.782), (17.047, 43.724),
                  (17.1, 43.662), (17.147, 43.598), (17.187, 43.532), (17.22, 43.464), (17.245, 43.394), (17.264, 43.324),
                  (17.275, 43.252), (17.279, 43.18), (17.45, 42.1), (17.467, 41.941), (17.467, 41.782), (17.45, 41.623),
                  (17.417, 41.466), (17.367, 41.311), (17.302, 41.158), (17.22, 41.01), (17.123, 40.866), (17.012, 40.728),
                  (15.92, 40.05)]
    port_split = (15.25, 39.2)
    surface('rail-port-track-0', 'track', 4, 5, line([port_split, (14.5, 38.65), (13.83, 38.0), (10.32, 33.6)]))
    surface('rail-port-track-1', 'track', 4, 5, line([
        *port_trunk, port_split, (14.78, 38.35), (14.5, 37.94), (14.75, 37.65), (14.71, 37.6), (14.65, 37.4),
        (14.68, 37.1), (14.66, 36.7), (14.2, 36.4), (13.6, 36.0), (13.0, 35.2), (12.3, 34.4), (11.7, 33.7)]))
    # Both plans draw the line across the north-west wing of the 1808 parcel on the island of Santa Chiara
    # (epfl1808-2706), with open quay between it and the lagoon and the hospital east of it. The Stazione Marittima works
    # cleared that ground, so it stands open in c. 1886 and 1913, and the parcel cites the works there and, for its
    # footprint, the plan of each edition.
    port_ground = unary_union([line(port_trunk[-4:]).buffer(4, cap_style='flat'),
                               polygon([(17.22, 41.2), *port_trunk[-4:], (14.8, 40.0), (14.8, 40.4), (15.6, 41.2)])])
    build_masks.append((4, 5, port_ground))
    def port_cut(plan, plan_it, year, year_it):
        return dict(
            en=f'In {year} the parcel is cut back: the registered {plan} plan draws the port railway of the Stazione '
               'Marittima, in service from 1880, across its north-west wing, with open quay between the line and the '
               'lagoon and the buildings it labels Ospitale Militare east of it. The wall draws the part east of the '
               'railway, at the height estimated for the whole parcel.',
            it=f'Nel {year_it} la particella è ridotta: la pianta registrata {plan_it} disegna la ferrovia del porto '
               'della Stazione Marittima, in servizio dal 1880, attraverso la sua ala nord-occidentale, con una '
               'banchina libera tra la linea e la laguna e a est della linea gli edifici che indica come Ospitale '
               'Militare. Il muro disegna la parte a est della ferrovia, con l’altezza stimata per l’intera particella.')
    # Each edition's card names and cites the plan of that edition.
    bake.EVENT_CUTS['stazione-marittima-first-basin'] = (port_ground, {
        4: dict(port_cut('Wagner & Debes (c. 1886)', 'di Wagner & Debes (1886 circa)', 'c. 1886', '1886 circa'), plans=['wagner-debes-c1886']),
        5: dict(port_cut('Baedeker (1913)', 'del Baedeker (1913)', '1913', '1913'), plans=['1913'])})
    surface('rio-terra-san-leonardo', 'street', 2, 7,
            line([(25.84, 43.67), (27.38, 43.74), (27.84, 43.81), (28.5, 43.98)]))
    surface('via-eugenia', 'street', 2, 3,
            line([(50.68, 31.96), (52.7, 32.218), (54.18, 32.389), (55.52, 32.487)]))
    surface('via-garibaldi', 'street', 4, 7,
            line([(50.68, 31.96), (52.7, 32.218), (54.18, 32.389), (55.52, 32.487)]))
    persist(OUT / 'railway-1846.geojson', railway_approach_1846(causeway))


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    extract = json.loads(check_output(['node', str(ROOT / 'scripts' / 'city-extract.mjs')]))
    transport()
    market_volumes, market_canopies = pescheria_volumes()
    junghans_volumes()
    # The dated event water masks the stock as well as the parcels, so it is added before extraction.
    pipelines = bake.Context(project, geographic)
    pipelines.landmark_models = landmark_models()
    event_water = bake.event_surfaces(pipelines, surface)
    # The island areas' dated land and water join the published revisions and mask the island walls, but no city
    # pipeline reads them: island water far from a city wall would still change its overlay with the city's masks. City
    # stock on island ground gives way to the island stock in any case (extract_buildings).
    island_inputs = islands.load_inputs()
    islands.reader_inputs(island_inputs)
    island_periods, island_masks_dated = [], []

    def island_surface(name, kind, first, last, geometry, exclude_buildings=False, **properties):
        island_periods.append(feature(geometry, id=name, kind=kind, first=first, last=last, **properties))
        if exclude_buildings:
            island_masks_dated.append((first, last, geometry))
    island_record = islands.surfaces(island_surface, island_inputs)
    # The registered c. 1729 and 1846 plans draw built ground and gardens where these two schematic lagoon
    # traces overlap land that the 1808 register maps (research/notes/city/period-city.md), so the register wins there.
    trimmed_traces = {name: trim_to_register(name, pipelines.register_land)
                      for name in ('pedestrian-terminal-before-road', 'western-lagoon-before-port')}
    extract_buildings(extract)
    cannaregio_today_volumes()
    # Representative volumes reflect location and use on their documented date. Their
    # dimensions are schematic, and only the better-surveyed modern extract is reused after 1913.
    for number, (first, last, points, height) in enumerate([
        (2, 2, [(19.77, 42.08), (20.55, 41.71), (20.39, 41.55), (19.59, 41.91)], 7.2),
        # The c. 1863 sources locate the yard but do not establish these two volumes.
        (4, 5, [(19.47, 42.25), (20.71, 41.61), (20.49, 41.39), (19.24, 42.06)], 9),
        (4, 5, [(18.98, 42.05), (20.19, 41.42), (20.06, 41.3), (18.84, 41.91)], 7),
        (5, 5, [(56.45, 29.82), (56.65, 29.88), (56.94, 29.59), (56.79, 29.52)], 7.8),
        (5, 5, [(56.87, 29.23), (56.99, 29.26), (57.04, 29.17), (56.94, 29.14)], 4.8),
    ], start=1):
        footprint = polygon(points)
        building(first, last, footprint, height, 4, f'atlas-transport-{number}',
                 footprint.representative_point(), height_grade='D', height_source='atlas-transport')
    for first, last, footprint, height, identifier, grades in market_volumes:
        building(first, last, footprint, height, 4, identifier, footprint.representative_point(),
                 height_grade=grades['height'], roof_grade=grades['roof'], height_source='atlas-historic-market')
    for first, last, footprint, height, identifier, grades in market_canopies:
        building(first, last, footprint, height, 4, identifier, footprint.representative_point(), flat_cap=True,
                 gable_across_rise=0, base=round(height - bake.ROOF_FASCIA, 2), height_grade=grades['height'],
                 roof_grade=grades['roof'], height_source='atlas-historic-market')
    bake_base_water(project, geographic, features)
    pensieri_street()
    castello_c1886()
    giudecca_scenes = {
        index: json.loads((ROOT / f'research/data/district-work/giudecca-{edition}-scene.json').read_text())
        for index, edition in [(2, '1846'), (3, 'c1863')]
    }
    for scene in giudecca_scenes.values():
        periods.extend(scene['features'])
    surface('redentore-pre-church-site', 'site-locator', 0, 0, project(Point(12.332519, 45.425252)))
    persist(OUT / 'revisions.geojson', periods + island_periods)
    persist(OUT / 'giudecca-1997.geojson', dated_surfaces(), edition='1997-09-17', attribution=[
        {'credit': '© OpenStreetMap contributors', 'licence': 'https://opendatacommons.org/licenses/odbl/1-0/'},
        {'credit': 'Edifici (CTRN), ARPA Veneto (ARPAV)', 'licence': 'https://creativecommons.org/licenses/by/3.0/',
         'changes': 'Vertex normalization and inferred 1997 edition assignment'},
    ])
    trim_stock(buildings, project, geographic, features)
    san_giorgio_1997()
    bespoke, district_records = bake.bespoke_walls(buildings)
    # Stock walls that carry a dated first edition or support a landmark keep their massing.
    special_stock = defaultdict(dict)
    for edition in SLOTS:
        special_stock[edition].update({identifier: 'dated-stock' for identifier in
                                       [*san_marco_first_editions, *marciana_footprints, *FENICE_THEATRE]})
    # The c. 1729 Dogana belvedere stands on the 5 m warehouse proxy (src/dogana-c1729.js).
    special_stock[1]['osm-19269730-6bfe1bc016e5b557'] = 'dogana-c1729-base'
    special_stock[2]['osm-1388414470-b4e983193cce910a'] = 'carmini-1846-church'
    special_stock[3]['osm-19269730-ce80a21211d73f72'] = 'fondaco-dei-turchi-c1863-relief'
    special_stock[5]['osm-19269990-0f41ec2fda59daaa'] = 'camerlenghi-1913-frontage'
    # The Doge's Palace wings and north pieces stand in 1500–1913 and cut the 1808 parcel and roof units of the palace.
    for identifier, piece in json.loads(DOGES_PALACE.read_text())['pieces'].items():
        for edition in between(0, 5):
            if edition in piece.get('editions', SLOTS):
                special_stock[edition][identifier] = bake.PALACE
    # The c. 1886 and 1913 Ala Napoleonica reliefs are scaled to the front wall’s height (src/ala-napoleonica-1913.js).
    for edition in (4, 5):
        special_stock[edition]['osm-1388006700-77e889127e35a22c'] = 'ala-napoleonica-relief'
    market_1997 = json.loads((ROOT / 'research/data/district-work/san-polo-market-1997.json').read_text())
    # The market walls carry the stock display height beside the separate 1997 roofs and the Today survey.
    for edition in (6, 7):
        special_stock[edition][market_1997['stockId']] = 'san-polo-market'
    # Pick rules in src/geography.js and the San Giorgio tower model key on these walls.
    special_stock[6]['osm-4492680980-d07a8da04fae4d6d'] = 'parcel-2091-lane-roof'
    special_stock[7]['osm-20804300-22dc23d32e279751'] = 'formenti-south-today'
    for edition in (6, 7):
        # The ex-Fregnan courtyard face is built to the 11 m envelope.
        special_stock[edition]['osm-20804210-d6f167d0264d1558'] = 'ex-fregnan-envelope'
    for edition in (6, 7):
        special_stock[edition].update({identifier: 'landmark-silhouette' for identifier in today_silhouettes})
    evidence = bake.Evidence()
    carryback = bake.Carryback(pipelines, evidence)
    modern, carried_back, modern_sources = bake.modern_heights(buildings, bespoke, named_reviews(ROOT), special_stock,
                                                               carryback)
    apply_ordinary_reviews(ROOT, buildings)
    open_shells()
    # After the review variants, so that a reviewed wall loses its 1997 run too. Stock that the inventory dates
    # after 1997 stood in no earlier edition either.
    bake.retire(buildings, {identifier: set(between(0, 6)) for identifier in modern['omitted']})
    submarine_today(evidence)
    modern['openAir'] = open_air_theatre()
    if cubo_event := santa_marta_cubo_1997():
        evidence.event(pipelines.events[cubo_event])
    # Ordinary-review omissions in 1913 mask the parcels like omit_stock.
    castello_review = json.loads((ROOT / 'research/data/district-work/castello-1913-ordinary-review.json').read_text())
    omitted_footprints[5].extend(project(make_valid(shape(item['geometry']))) for item in buildings
                                 if item['properties']['building_id'] in castello_review['omissions']
                                 and item['properties']['tier'] == 'wall'
                                 and item['properties']['first'] <= 5 <= item['properties']['last'])
    san_polo_market_stock()
    pescheria_1997()
    # Frozen San Marco 1913 draw 29. The theatre replaced the garden in the 1950s.
    omit_stock({'osm-19269730-b85da4625c20c8c0'}, 5)
    omit_stock(SAN_MICHELE_AFTER_1500, 0)
    for edition, scene in giudecca_scenes.items():
        omit_stock(scene['omitStock'], edition)
    # Giudecca stock that the final reviews found on open ground in an edition's registered plan.
    plan_retired = defaultdict(set)
    for row in json.loads((ROOT / 'research/data/period-city/giudecca-plan-retirements.json').read_text())['retirements']:
        for identifier in row['ids']:
            plan_retired[identifier].add(SLOT[row['edition']])
    # The Giudecca period mask: outlines on open ground in each edition's registered plan, and the bunker, boat store,
    # greenhouse and held-wall decisions (research/notes/city/period-city.md#giudecca-period-mask).
    giudecca_mask = json.loads((ROOT / 'research/data/period-city/giudecca-period-mask.json').read_text())
    for row in giudecca_mask['retirements']:
        for identifier in row['ids']:
            plan_retired[identifier].add(SLOT[row['edition']])
    # The registered c. 1886 and 1913 plans draw the port railway and the hospital garden where these two modern outlines
    # stand west of Santa Chiara (continuity-route-2026-12.json, port-railway-through-water-and-houses).
    for identifier in ('osm-18047380-c6a7c35a000da3e1', 'osm-18047380-9a2ed2e37e71f527'):
        plan_retired[identifier].update({4, 5})
    bake.retire(buildings, plan_retired)
    dorsoduro = json.loads((ROOT / 'research/data/district-work/dorsoduro-1846-dispositions.json').read_text())
    omit_stock(dorsoduro['sites'], 2)
    giudecca_audit = json.loads((ROOT / 'public/reviews/district-audits/giudecca-1913.json').read_text())
    eastern_shore = giudecca_audit['easternShore']
    omit_stock(eastern_shore['sites'], eastern_shore['editionSlot'])
    western_industry = giudecca_audit['westernIndustry']
    omit_stock({identifier for identifier, site in western_industry['sites'].items()
                if site['model'] == 'omitted'}, western_industry['editionSlot'])
    # Retire the old lantern proxy and any surviving 1846 shaft fragments.
    # The current extract drops the shaft remnant below the area threshold.
    carmini_parts = {'osm-8180401322-029202a202400220'}
    carmini_parts.update(props['building_id'] for item in buildings if
                         (props := item['properties'])['building_id'].startswith('osm-8180401312-')
                         and props['tier'] == 'wall' and props['first'] <= 2 <= props['last'])
    omit_stock(carmini_parts, 2)
    # The Frari model replaces both stock parts while the frozen sample still
    # locates its original source feature.
    frari_crown = 'osm-8154422202-d4c62db875f9a624'
    omit_stock([frari_crown, 'osm-1575710792-f6fa751025c864d2'], 5, wall_variant={'landmark_anchor': frari_crown})
    # Retain the crossing footprint below the drawn drum. The landmark supplies
    # the drum, shell and lantern, so neither ordinary roof representation applies.
    omit_stock(['osm-3978244582-ff984173b2dd1d17'], 5, wall_variant={
        'height': 24, 'height_grade': 'C', 'height_source': 'san-giorgio-1913-crossing', 'roofless': True,
    })
    # Frati (1909), pp. 8 and 52: the Zecca court became the Marciana's reading room.
    # Keep the c. 1886 draw ID and omit only its later roof part, across all tiers.
    omit_stock({'osm-8108088212-fff9be87f88c691c'}, 4)
    held_variants.update((edition, identifier) for edition, identifier in named_reviews(ROOT) if edition in between(2, 5))
    carryback.district = district_records
    campanile = san_giorgio_campanile(evidence, carryback)
    lost_buildings(evidence, pipelines)
    zitelle_volumes(evidence, pipelines, giudecca_mask)
    # The dated stock with a construction in the event list takes its date from that event.
    carryback.stock_events = {**{identifier: 'libreria-sansoviniana-built' for identifier in marciana_footprints},
                              **{identifier: 'procuratie-nuove-built' for identifier in PROCURATIE_NUOVE},
                              **{identifier: 'ala-napoleonica-built' for identifier in ALA_NAPOLEONICA}}
    # Stock that first appears in a later edition leaves its footprint open for a landmark model or an
    # unresolved earlier frontage, such as the 1500 Procuratie and Clock Tower or the c. 1729 San Geminiano front.
    for item in buildings:
        props = item['properties']
        if props['tier'] == 'wall' and props['building_id'] in special_stock[0]:
            for edition in between(SLOTS[0], preceding(props['first'])):
                omitted_footprints[edition].append(project(make_valid(shape(item['geometry']))))
    # The Corderie were rebuilt in 1579–85. The 1808 outline of the ropewalk leaves the 1500 roof units open there.
    corderie_1808, = (project(shape(item['geometry'])) for item in
                      json.loads((ROOT / 'research/data/district-work/castello-c1886-arsenale.json').read_text())['features']
                      if item['properties']['id'] == 'castello-arsenale-corderie-c1886')
    omitted_footprints[0].append(corderie_1808.buffer(0.5, join_style='mitre'))
    # Palazzo Mocenigo's 1500 plan leaves the roof units open. The wall is drawn after the integration, which retires
    # the stock outline in 1500 under the same ID.
    mocenigo = mocenigo_1500_plan()
    omitted_footprints[0].append(mocenigo)
    blocks = bake.integrate_blocks(buildings, periods, pipelines, carryback, parcel_masks, omitted_footprints, bespoke,
                                   held_variants, special_stock, building, evidence)
    # The c. 1886 plan that the Stazione Marittima cut cites (transport), from the Giudecca mask's catalogue.
    plan = giudecca_mask['gradeSources']['wagner-debes-c1886']
    evidence.cite('wagner-debes-c1886', plan['title']['en'], plan['url'])
    parcels = bake.integrate_parcels(buildings, periods, pipelines, carryback, parcel_masks, omitted_footprints, bespoke,
                                     held_variants, special_stock, building, evidence)
    mocenigo_1500(mocenigo, evidence, pipelines)
    with gzip.open(ROOT / 'research/data/period-city/parcels-1846.geojson.gz', 'rt') as source:
        parcel_sources = json.load(source)['sources']
    palace = doges_palace(evidence)
    catalogue = {**modern_sources, **blocks.pop('sources'), **parcel_sources}
    classes = {**blocks.pop('byEdition'), **parcels.pop('byEdition')}
    # One pass gives the carried-back and storey-rule walls their values in 1500–1913, so equal runs stay joined.
    plan = defaultdict(dict)
    for rows in (blocks.pop('plan'), parcels.pop('plan')):
        for identifier, editions in rows.items():
            plan[identifier].update(editions)
    bake.restyle(buildings, plan)
    # The bell-tower outlines carried back or standing in end flat at their eaves (bell-towers.json).
    bake.drop_caps(buildings, carryback.capless)
    tower_volumes(evidence, pipelines, carryback)
    tower_spires(evidence, buildings)
    attach_san_giorgio_campanile(campanile)
    bake.restyle(buildings, palace)
    # The palace's overview ridge tiers reach the tagged roof height, as its roof meshes do.
    rises = {identifier: piece['rise'] for identifier, piece in json.loads(DOGES_PALACE.read_text())['pieces'].items()
             if 'rise' in piece}
    for item in buildings:
        props = item['properties']
        if props['tier'] == 'ridge' and props['building_id'] in rises:
            props['height'] = round(props['base'] - 0.95 + rises[props['building_id']], 2)
    # The Giudecca grade records come last, so nothing overwrites them, and their keys are written with the rest.
    bake.restyle(buildings, giudecca_grades(evidence, giudecca_mask))
    bake.restyle(buildings, height_overrides(evidence))
    bake.restyle(buildings, stucky_1997(evidence))
    stucky_today(evidence)
    modern['kept'][7].pop(STUCKY)
    # The sampled CTRN wall at the mill now falls in its eastern range.
    frozen = bake.freeze_draws(buildings, classes, project)
    # The island stock comes last, so no city pipeline reads or restyles it (research/notes/city/islands-bake.md).
    # Its walls give way to any city wall that reaches the island ground in the same edition, such as the dated Murano
    # Colonna ferry platform, so nothing is drawn twice.
    city_walls = defaultdict(list)
    for item in buildings:
        props = item['properties']
        if props['tier'] == 'wall':
            footprint = make_valid(project(shape(item['geometry'])))
            if ISLAND_GROUND.intersects(footprint):
                for index in between(props['first'], props['last']):
                    city_walls[index].append(footprint)
    island_masks = {index: unary_union([geometry for first, last, geometry in [*build_masks, *island_masks_dated]
                                        if first <= index <= last] + city_walls[index]) for index in SLOTS}
    island_start = len(buildings)
    islands.stock(building, evidence, island_masks, island_inputs, island_record)
    tower_spires(evidence, buildings[island_start:])
    # c. 1600 is built back from the c. 1729 and 1500 runs once every other edition is drawn (scripts/period_city/c1600.py).
    surface_rows = json.loads(bake.SURFACES.read_text())
    c1600_record = c1600.derive(buildings, periods, pipelines, evidence, building, feature, LANDMARK_CUTOUTS, surface_rows,
                                island_periods, island_inputs)
    bake.SURFACES.write_text(json.dumps(surface_rows, ensure_ascii=False, indent=1) + '\n')
    event_water['surfaces'] = [row['id'] for row in surface_rows]
    persist(OUT / 'revisions.geojson', periods + island_periods)
    # The parts that tag their own roof (research/data/period-city/tagged-roofs.json) reach its top in the overview ridges too.
    bake.ridges_to_rise(buildings)
    evidence.write(catalogue)
    mark_superseded(ROOT, bake.restyled_runs(plan), modern['omitted'])
    bake.write_overrides(classes, blocks, parcels, bespoke, modern, carried_back, event_water,
                         {edition: len(footprints) for edition, footprints in omitted_footprints.items()},
                         sorted(held_variants), frozen, trimmed_traces, carryback.small_omitted, island_record, c1600_record)
    intermediate = ROOT / '.city-buildings.geojson'
    persist(intermediate, buildings, bbox=MODEL_BOUNDS)
    try:
        check_call(['node', str(ROOT / 'scripts' / 'tile-city.mjs'), str(intermediate)])
    finally:
        if '--keep-buildings' not in argv:
            intermediate.unlink()
