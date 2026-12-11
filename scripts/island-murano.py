"""The dated geometry of the Murano island area (research/notes/city/islands-murano.md).

Writes the built extents, the removed outlines, the dated water and the detailed site's clearances of
research/data/islands/murano.json, keeping the grades, sources, notes, storey rules and landmark states written there by hand.

- 1846 to 1913: the built land of the undated 1:5000 Pianta di Murano (c. 1870–1890, Wikimedia Commons, CC0),
  fitted to the canals and standing churches with an affine transform. The plan's built land is its red-edged pink
  fill, segmented by colour.
- 1500 and c. 1729: the plan's built land within 30 m of a canal bank. The de' Barbari woodcut shows building along
  every bank in 1500, and the plan shows the same banks built about 1880, so the bank frontage is bracketed.
- 1997: every Today outline that the 1994 CTR raster (element 128093) draws as a building.
- Before 1997, Sacca San Mattia and Sacca Serenella are water.

uv run --python 3.13 --with 'shapely==2.2.0' --with numpy --with scipy --with pillow --with rasterio \
  --with mapbox-vector-tile python scripts/island-murano.py
"""

import gzip
from io import BytesIO
import json
import math
from pathlib import Path
import sys
from urllib.request import Request, urlopen

from affine import Affine
import mapbox_vector_tile
import numpy as np
from PIL import Image
import rasterio.features
from scipy import ndimage
from shapely import affinity, make_valid, transform, union_all
from shapely.geometry import Polygon, mapping, shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from period_city.islands import area_polygons, geographic, project  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache' / 'island-murano'
OUTPUT = ROOT / 'research' / 'data' / 'islands' / 'murano.json'
STOCK = ROOT / 'research' / 'data' / 'period-city' / 'island-stock.geojson.gz'
PLAN = 'https://upload.wikimedia.org/wikipedia/commons/8/8e/Pianta_di_Murano_sec._XIX.jpg'
CTR = ('https://idt2-geoserver.regione.veneto.it/geoserver/wms?service=WMS&version=1.3.0&request=GetMap&layers=rv:ctrr'
       '&styles=&crs=EPSG:4326&bbox={s},{w},{n},{e}&width=2600&height=2600&format=image/png')
# Four quadrants of the CTR raster at 0.39 m per pixel: south, west, north and east bounds.
CTR_TILES = {'sw': (45.4495, 12.3400, 45.45875, 12.3530), 'se': (45.4495, 12.3530, 45.45875, 12.3660),
             'nw': (45.45875, 12.3400, 45.4680, 12.3530), 'ne': (45.45875, 12.3530, 45.4680, 12.3660)}
# Plan pixels (full 1,989 × 1,724 image) against the bake's metric frame. Canal corners and junctions are read on the
# OpenStreetMap water of public/modern/14; the churches at their standing outlines.
CONTROLS = {
    'rio-dei-vetrai-junction': ((1090, 975), (1790, 2875)),
    'rio-dei-vetrai-mouth': ((818, 1555), (1545, 2395)),
    'canal-grande-east-bank-north': ((1352, 1000), (2010, 2852)),
    'canal-grande-east-bank-south': ((1325, 1372), (1985, 2562)),
    'east-strip-south-west-corner': ((1455, 1295), (2088, 2617)),
    'east-strip-knee': ((1600, 1215), (2210, 2692)),
    'san-donato-canal-branch': ((1577, 745), (2165, 3112)),
    'santa-maria-degli-angeli': ((722, 632), (1468, 3183)),
    'san-pietro-martire': ((1045, 1070), (1763, 2789)),
    'santi-maria-e-donato': ((1520, 752), (2127, 3054)),
    'three-canal-junction': ((1425, 968), (2050, 2890)),
}
# The island on the plan, leaving out the title, the key and the lettering in the lagoon.
PLAN_ISLAND = Polygon([(470, 545), (850, 390), (1290, 200), (1500, 230), (1850, 470), (1860, 700), (1640, 1250),
                       (1520, 1320), (1330, 1400), (830, 1580), (640, 1560), (500, 1250), (480, 900)])
# Slack for the fit and for outlines whose representative point lies behind the plan's frontage, in metres.
GROW = 6
BANK = 30
# The north shore of Murano before Sacca San Mattia: the centre line of the San Mattia canal and of the water north of
# the Fondamenta San Giovanni dei Battuti, in the metric frame. The plan of c. 1880 puts its north shore here.
SAN_MATTIA_SHORE = [(1100, 3405), (1300, 3415), (1500, 3433), (1625, 3437), (1725, 3395), (1825, 3378), (1890, 3400),
                    (1920, 3470), (1935, 3540), (1975, 3565), (2050, 3555), (2130, 3530), (2250, 3480), (2450, 3480)]
# Sacca Serenella: the made ground west of the Canale di Serenella.
SERENELLA = Polygon([(1000, 2650), (1285, 2650), (1290, 2800), (1462, 2830), (1462, 3110), (1000, 3130)])
# A footprint is drawn on the CTR raster when at least this share of its inner pixels is ink.
CTR_INK = 0.06
# The Today outlines of Santi Maria e Donato and its bell tower, which the landmark model draws in every edition
# (src/murano-donato-editions.js); the sacristy and baptistery chapel built on the north side in the restoration of
# 1866–1873 (Rahtgens 1903, pp. 13 and 21); and the stone lighthouse of 1934–1936.
DONATO = ['island-ctrn-ef6d8d25-56d5-484d-a67e-e9b436a64686', 'island-ctrn-3567e97f-0279-465a-bab6-c0f4db536e13']
DONATO_NORTH = 'island-ctrn-d993b7d3-b36b-4544-a02e-33a29f6fb9ec'
LIGHTHOUSE = 'island-ctrn-3419252e-66e1-4c17-8485-ef7af05410d8'
REMOVE = {'1500': [*DONATO, DONATO_NORTH, LIGHTHOUSE], 'c1729': [*DONATO, DONATO_NORTH, LIGHTHOUSE],
          '1846': [*DONATO, DONATO_NORTH, LIGHTHOUSE], 'c1863': [*DONATO, DONATO_NORTH, LIGHTHOUSE],
          'c1886': [*DONATO, LIGHTHOUSE], '1913': [*DONATO, LIGHTHOUSE], '1997': DONATO}

# The plans of the two landmark models (src/murano-donato-editions.js) in each model's frame, metres east and north
# before its bearing turns them clockwise about its anchor: every triangle of every state projected to the ground and
# joined with the 2010 outline of the building it replaces, straightened and grown by 0.25 m. No island wall enters them.
SITES = {
    'murano-donato': ((12.357391, 45.4574686), 89.7, [[-12.86, 0.24], [-6.54, 0.5], [-5.64, 2.55], [-3.68, 4.4], [-1.22, 5.35], [1.17, 5.35], [3.99, 4.19], [6.28, 1.77], [6.83, 0.51], [18.12, 0.49], [18.16, -18.44], [16.96, -18.67], [16.9, -25.3], [12.86, -25.4], [12.74, -37.97], [12.02, -38.34], [-1.46, -38.35], [-12.82, -37.98], [-12.86, 0.24]]),
    'murano-donato-campanile': ((12.3569369, 45.4572362), 19.14, [[5.16, -4.72], [-5.08, -4.88], [-5.08, 4.87], [5.07, 4.88], [5.16, -4.72]]),
}
# The dated water of the two Sacche, as the reader names it (src/island-evidence.js).
SURFACE_TEXT = {
    'sacca-san-mattia': (
        {'en': 'Lagoon before Sacca San Mattia', 'it': 'Laguna prima della Sacca San Mattia'},
        {'en': 'Water north of the San Mattia canal, which the plan of about 1880, fitted to the canals, puts within 30 m of Murano’s north shore. The frame of October 1955 first shows an embanked enclosure here, partly filled; when the filling began is not known. The medieval islet of San Mattia lay in this water and is not drawn until a historical fit places it.',
         'it': 'Acqua a nord del canale di San Mattia, che la pianta del 1880 circa, adattata ai canali, pone entro 30 m dalla riva nord di Murano. Il fotogramma dell’ottobre 1955 mostra qui per la prima volta un recinto arginato, in parte colmato; non si sa quando iniziò la colmata. L’isoletta medievale di San Mattia si trovava in quest’acqua e non è disegnata finché un adattamento storico non la colloca.'}),
    'sacca-serenella': (
        {'en': 'Lagoon before Sacca Serenella', 'it': 'Laguna prima della Sacca Serenella'},
        {'en': 'Water west of the Canale di Serenella: the made ground was begun between the World Wars, and the plan of about 1880 draws lagoon here. The polygon takes in the canals round the Sacca.',
         'it': 'Acqua a ovest del canale di Serenella: la colmata fu iniziata tra le due guerre, e la pianta del 1880 circa disegna qui laguna. Il poligono comprende i canali attorno alla sacca.'}),
}


def fetch(url, path):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with urlopen(Request(url, headers={'User-Agent': 'vx-atlas-research/1.0'}), timeout=180) as response:
            path.write_bytes(response.read())
    return path.read_bytes()


def fit():
    plan = np.array([pixel for pixel, _ in CONTROLS.values()], float)
    frame = np.array([metric for _, metric in CONTROLS.values()], float)

    def solve(rows):
        coefficients, *_ = np.linalg.lstsq(np.c_[plan[rows], np.ones(len(rows))], frame[rows], rcond=None)
        return coefficients

    every = list(range(len(plan)))
    coefficients = solve(every)
    held = [float(np.linalg.norm(np.r_[plan[i], 1] @ solve([j for j in every if j != i]) - frame[i])) for i in every]
    residuals = np.linalg.norm(np.c_[plan, np.ones(len(plan))] @ coefficients - frame, axis=1)
    record = dict(rms=round(float(np.sqrt((residuals ** 2).mean())), 1), heldOutMedian=round(float(np.median(held)), 1),
                  heldOutP90=round(float(np.percentile(held, 90)), 1), heldOutMax=round(max(held), 1))
    return coefficients, record


def plan_built(coefficients):
    """The plan's built land in the metric frame: its pink fill and the red outlines that close around buildings."""
    image = np.asarray(Image.open(BytesIO(fetch(PLAN, CACHE / 'pianta-di-murano.jpg'))).convert('RGB')).astype(int)
    red, green, blue = image[..., 0], image[..., 1], image[..., 2]
    fill = ((red - green) > 28) & ((blue - green) > -40) & (red > 150)
    line = ((red - green) > 45) & (red > 140)
    built = ndimage.binary_closing(fill | ndimage.binary_closing(line, structure=np.ones((7, 7))), structure=np.ones((5, 5)))
    holes = ndimage.binary_fill_holes(built) & ~built
    labels, count = ndimage.label(holes)
    sizes = ndimage.sum(holes, labels, range(1, count + 1))
    built |= np.isin(labels, np.where(sizes < 400)[0] + 1)
    built = ndimage.binary_opening(built, structure=np.ones((3, 3)))
    labels, count = ndimage.label(built)
    sizes = ndimage.sum(built, labels, range(1, count + 1))
    built = np.isin(labels, np.where(sizes >= 60)[0] + 1)
    parts = [shape(geometry) for geometry, value in rasterio.features.shapes(built.astype(np.uint8), mask=built) if value == 1]
    pixels = union_all(parts).intersection(PLAN_ISLAND)
    (a, d), (b, e), (c, f) = coefficients
    return affinity.affine_transform(pixels, [a, b, d, e, c, f])


def modern_water():
    """OpenStreetMap water over Murano from the pinned z14 tiles, in the metric frame."""
    pieces = []
    for x in (8753, 8754):
        for y in (5863, 5864):
            layer = mapbox_vector_tile.decode((ROOT / f'public/modern/14/{x}/{y}.pbf').read_bytes()).get('water', {})
            for item in layer.get('features', []):
                def metric(points, x=x, y=y):
                    lon = (x + points[:, 0] / 4096) / 2 ** 14 * 360 - 180
                    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + 1 - points[:, 1] / 4096) / 2 ** 14))))
                    return np.c_[(lon - 12.33) * 78100, (lat - 45.43) * 111100]
                pieces.append(make_valid(transform(shape(item['geometry']), metric)))
    return union_all(pieces)


def present_in_1994(features):
    """The Today outlines that the 1994 CTR raster draws as buildings, and the share of ink inside each."""
    tiles = {key: np.asarray(Image.open(BytesIO(fetch(CTR.format(s=s, w=w, n=n, e=e), CACHE / f'ctr-{key}.png')))
                             .convert('L')) < 128 for key, (s, w, n, e) in CTR_TILES.items()}
    ink = {}
    for item in features:
        footprint = make_valid(project(shape(item['geometry'])))
        inner = footprint.buffer(-0.8)
        inner = transform(footprint if inner.is_empty else inner, lambda points: np.array([geographic(*p) for p in points]))
        point = inner.representative_point()
        key = ('n' if point.y >= 45.45875 else 's') + ('e' if point.x >= 12.3530 else 'w')
        s, w, n, e = CTR_TILES[key]
        mask = rasterio.features.geometry_mask([mapping(inner)], (2600, 2600), Affine((e - w) / 2600, 0, w, 0, -(n - s) / 2600, n),
                                               invert=True)
        ink[item['properties']['id']] = float((tiles[key] & mask).sum() / max(mask.sum(), 1))
    return ink


def site_clearance(anchor, bearing, ring):
    """A model plan in longitude and latitude, by the scene's spherical Mercator scale at the anchor."""
    turn, scale = math.radians(bearing), 6378137 * math.cos(math.radians(anchor[1]))
    north = math.log(math.tan(math.pi / 4 + math.radians(anchor[1]) / 2))
    points = []
    for x, y in ring:
        east, up = x * math.cos(turn) + y * math.sin(turn), -x * math.sin(turn) + y * math.cos(turn)
        points.append((anchor[0] + math.degrees(east / scale), math.degrees(2 * math.atan(math.exp(north + up / scale)) - math.pi / 2)))
    return {'type': 'MultiPolygon', 'coordinates': [[[[round(lon, 8), round(lat, 8)] for lon, lat in points]]]}


def geojson(geometry):
    """A metric polygon as a GeoJSON MultiPolygon in longitude and latitude, rounded to six decimals."""
    polygons = [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'Polygon' and part.area > 0]
    rounded = [[[[round(x, 6), round(y, 6)] for x, y in (geographic(*point) for point in ring.coords)]
                for ring in (polygon.exterior, *polygon.interiors)] for polygon in polygons]
    return {'type': 'MultiPolygon', 'coordinates': rounded}


def dump(data):
    """The input with one geometry per line, so the file stays readable and small."""
    compact = []

    def placeholder(value):
        if isinstance(value, dict) and value.get('type') == 'MultiPolygon':
            compact.append(json.dumps(value, separators=(',', ':')))
            return f'@geometry{len(compact) - 1}@'
        if isinstance(value, dict):
            return {key: placeholder(item) for key, item in value.items()}
        if isinstance(value, list):
            return [placeholder(item) for item in value]
        return value

    text = json.dumps(placeholder(data), ensure_ascii=False, indent=1)
    for index, geometry in enumerate(compact):
        text = text.replace(f'"@geometry{index}@"', geometry)
    return text + '\n'


def main():
    ground = union_all(area_polygons()['murano'])
    with gzip.open(STOCK, 'rt') as source:
        stock = [item for item in json.load(source)['features'] if item['properties']['area'] == 'murano']
    coefficients, record = fit()
    north = Polygon([*SAN_MATTIA_SHORE, (2450, 4100), (1100, 4100)])
    san_mattia = ground.buffer(5).intersection(north)
    serenella = ground.buffer(5).intersection(SERENELLA)
    sacche = union_all([san_mattia, serenella])
    plan = plan_built(coefficients).buffer(GROW, join_style='mitre').intersection(ground).difference(sacche)
    # Simplified, then kept a little inside the registered ground, which the input may not leave.
    inside = ground.buffer(-0.5)
    plan = plan.simplify(1.5).intersection(inside)
    canals = modern_water().intersection(ground.buffer(-1))
    banks = plan.intersection(canals.buffer(BANK)).simplify(1.5).intersection(inside)
    ink = present_in_1994(stock)
    absent_1997 = sorted(identifier for identifier, share in ink.items() if share < CTR_INK)
    data = json.loads(OUTPUT.read_text())
    data = {'area': data['area'], 'note': data['note'],
            'sites': {identifier: {'clearance': site_clearance(*site)} for identifier, site in SITES.items()},
            'editions': data['editions']}
    extents = {'1500': banks, 'c1729': banks, '1846': plan, 'c1863': plan, 'c1886': plan, '1913': plan}
    # The few outlines the raster draws whose representative point lies off the registered ground, such as a shed on
    # the lighthouse bank, are kept in 1997 by ID.
    off_ground = sorted(item['properties']['id'] for item in stock if item['properties']['id'] not in absent_1997 and
                        not inside.covers(make_valid(project(shape(item['geometry']))).representative_point()))
    for era, entry in data['editions'].items():
        entry['remove'] = sorted(set(REMOVE[era]) | (set(absent_1997) if era == '1997' else set()))
        if era == '1997':
            entry['keep'] = [identifier for identifier in off_ground if identifier not in entry['remove']]
        if era in extents:
            entry['builtExtent'] = geojson(extents[era])
            entry['surfaces'] = [{'id': identifier, 'kind': 'water', 'label': SURFACE_TEXT[identifier][0],
                                  'note': SURFACE_TEXT[identifier][1], 'geometry': geojson(geometry)}
                                 for identifier, geometry in (('sacca-san-mattia', san_mattia), ('sacca-serenella', serenella))]
        else:
            entry['builtExtent'] = geojson(inside)
    OUTPUT.write_text(dump(data))
    print(json.dumps(dict(fit=record, planBuiltM2=round(plan.area), bankBuiltM2=round(banks.area),
                          sanMattiaM2=round(san_mattia.area), serenellaM2=round(serenella.area),
                          absentFrom1994=len(absent_1997), outlines=len(stock)), indent=1))


if __name__ == '__main__':
    main()
