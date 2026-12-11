"""Build a muted modern shoreline overlay outside the late city model.

The model is the city rectangle and the five island areas, each island widened by MARGIN over the water around it but
never over land the model does not hold, such as the mainland, Pellestrina or the Treporti shore.

    uv run --python 3.13 --with 'shapely==2.2.0' --with mapbox-vector-tile python scripts/lagoon-context.py
"""

import json
import math
from pathlib import Path
import sys

from mapbox_vector_tile import decode
from shapely import make_valid, orient_polygons, set_precision, transform
from shapely.geometry import Polygon, box, mapping, shape
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).resolve().parent))
# The water shown around each island, just wider than the haze, so the haze never covers island land. The dated input of
# an island area may reach as far (scripts/period_city/islands.py).
from period_city.islands import MARGIN  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
MODERN = ROOT / 'public' / 'modern'
ZOOM = 13
WORLD = 2 ** ZOOM
LAGOON = box(12.24, 45.33, 12.52, 45.56)
CITY = box(12.306, 45.421, 12.374, 45.4512)
ISLANDS = ('murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands')
# Land enclosed by the widened water and smaller than this, in square metres, stays in the model.
HOLE = 200_000
# The haze just inside the model's edge.
FADE_DEPTH = 320
FADE_STEPS = 16
# The present city and island ground outlines of src/model-region.json, simplified for the status check.
REGION_TOLERANCE = 0.00015


def geographic(x, y):
    return x / WORLD * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / WORLD))))


def tile(lng, lat):
    return int((lng + 180) / 360 * WORLD), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * WORLD)


def metric(geometry):
    return transform(geometry, lambda x, y: ((x - 12.33) * 78100, (y - 45.43) * 111100), interleaved=False)


def degrees(geometry):
    return transform(geometry, lambda x, y: (x / 78100 + 12.33, y / 111100 + 45.43), interleaved=False)


def water_polygons():
    west, south, east, north = LAGOON.bounds
    left, bottom = tile(west, south)
    right, top = tile(east, north)
    for x in range(left, right + 1):
        for y in range(top, bottom + 1):
            raw = (MODERN / str(ZOOM) / str(x) / f'{y}.pbf').read_bytes()
            layer = decode(raw, default_options={'y_coord_down': True}).get('water')
            if not layer:
                continue
            extent = layer['extent']
            clip = box(*geographic(x, y + 1), *geographic(x + 1, y))
            for item in layer['features']:
                if item['properties']['class'] not in ('ocean', 'lake', 'river'):
                    continue
                geo = item['geometry']
                polygons = [geo['coordinates']] if geo['type'] == 'Polygon' else geo['coordinates']
                for rings in polygons:
                    polygon = shape({'type': 'Polygon', 'coordinates': [
                        [geographic(x + dx / extent, y + dy / extent) for dx, dy in ring]
                        for ring in rings
                    ]})
                    yield make_valid(polygon).intersection(clip)


def model_region(water):
    """The city rectangle and each island area widened by MARGIN, less the land that no area holds."""
    areas = json.loads((ROOT / 'research/data/production-areas.geojson').read_text())['features']
    islands = unary_union([metric(shape(item['geometry'])) for item in areas if item['properties']['areaId'] in ISLANDS])
    held = unary_union([islands, metric(CITY)])
    # Land the model does not hold, kept a little clear of the island shores that the coarse water tiles blur.
    foreign = metric(LAGOON.difference(water)).difference(islands.buffer(25))
    widened = islands.buffer(MARGIN, quad_segs=4).difference(foreign).union(held)
    # Unheld marsh islets inside the widened water stay in the model as modern ground, so only large land such as the
    # mainland, Pellestrina or the Treporti shore leaves a hole. A few metres of simplification keeps the haze light.
    parts = [Polygon(part.exterior, [ring for ring in part.interiors if Polygon(ring).area >= HOLE])
             for part in getattr(widened, 'geoms', [widened])]
    return degrees(unary_union(parts).simplify(8)).intersection(LAGOON)


def inset(region, metres):
    # Round joins keep the frames parallel to the edge around the islands' curved outlines.
    return degrees(metric(region).buffer(-metres, quad_segs=4)) if metres else region


def fade(region, water):
    """Disjoint frames, each more transparent than the one outside it, split into the
    modern water and land so each fades towards the context across the edge."""
    for kind, ground in (('water', water), ('land', region.difference(water))):
        for step in range(FADE_STEPS):
            frame = inset(region, step * FADE_DEPTH / FADE_STEPS).difference(inset(region, (step + 1) * FADE_DEPTH / FADE_STEPS))
            t = (step + 0.5) / FADE_STEPS
            cut = ground.intersection(frame).simplify(0.00005)
            item = feature(kind, unary_union([part for part in getattr(cut, 'geoms', [cut]) if part.geom_type in ('Polygon', 'MultiPolygon')]), 5)
            item['properties']['opacity'] = round(1 - t * t * (3 - 2 * t), 4)
            yield item


def feature(kind, geometry, decimals=6):
    snapped = set_precision(geometry, 10 ** -decimals)
    rounded = transform(orient_polygons(snapped), lambda coordinates: coordinates.round(decimals))
    return {'type': 'Feature', 'properties': {'kind': kind}, 'geometry': mapping(rounded)}


def outward(value, low):
    return math.floor(value * 1000) / 1000 if low else math.ceil(value * 1000) / 1000


if __name__ == '__main__':
    water = unary_union(list(water_polygons())).simplify(0.00006).intersection(LAGOON)
    region = set_precision(model_region(water), 0.000001)
    # Leave the model region transparent so the dated scene shows through.
    # Pitched cameras can see past the navigation bounds.
    land = LAGOON.buffer(0.15, join_style='mitre').difference(region)
    collection = {'type': 'FeatureCollection', 'features': [
        feature('land', land),
        feature('water', water.difference(region)),
        feature('city-water', water.intersection(region)),
    ]}
    (MODERN / 'lagoon-context.geojson').write_text(json.dumps(collection, separators=(',', ':')) + '\n')
    # The dated scene fades into the muted context, so the two do not meet on a hard line.
    haze = {'type': 'FeatureCollection', 'features': list(fade(region, water.intersection(region)))}
    (MODERN / 'lagoon-context-fade.geojson').write_text(json.dumps(haze, separators=(',', ':')) + '\n')
    # The status check reads a simplified copy (src/lagoon-coverage.js, insideModel).
    simple = region.simplify(REGION_TOLERANCE)
    parts = list(getattr(simple, 'geoms', [simple]))
    west, south, east, north = region.bounds
    outline = {'bounds': [outward(west, True), outward(south, True), outward(east, False), outward(north, False)],
               'polygons': [[[[round(x, 5), round(y, 5)] for x, y in ring.coords]
                             for ring in [part.exterior, *part.interiors]] for part in parts if part.area > 0]}
    (ROOT / 'src' / 'model-region.json').write_text(json.dumps(outline, separators=(',', ':')) + '\n')
    print('model bounds', outline['bounds'], len(outline['polygons']), 'parts')
