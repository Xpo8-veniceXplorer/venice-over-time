"""Build a muted modern shoreline overlay outside the late city model."""

import json
import math
from pathlib import Path

from mapbox_vector_tile import decode
from shapely import make_valid, orient_polygons, set_precision, transform
from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'modern'
ZOOM = 13
WORLD = 2 ** ZOOM
LAGOON = box(12.24, 45.33, 12.52, 45.56)
CITY = box(12.306, 45.421, 12.374, 45.4512)
# The haze just inside the city rectangle.
FADE_DEPTH = 320
FADE_STEPS = 16


def geographic(x, y):
    return x / WORLD * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / WORLD))))


def tile(lng, lat):
    return int((lng + 180) / 360 * WORLD), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * WORLD)


def water_polygons():
    west, south, east, north = LAGOON.bounds
    left, bottom = tile(west, south)
    right, top = tile(east, north)
    for x in range(left, right + 1):
        for y in range(top, bottom + 1):
            raw = (ROOT / str(ZOOM) / str(x) / f'{y}.pbf').read_bytes()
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


def inset(metres):
    west, south, east, north = CITY.bounds
    dy = metres / 111320
    dx = metres / (111320 * math.cos(math.radians((south + north) / 2)))
    return box(west + dx, south + dy, east - dx, north - dy)


def fade(water):
    """Disjoint frames, each more transparent than the one outside it, split into the
    modern water and land so each fades towards the context across the edge."""
    for kind, region in (('water', water), ('land', CITY.difference(water))):
        for step in range(FADE_STEPS):
            frame = inset(step * FADE_DEPTH / FADE_STEPS).difference(inset((step + 1) * FADE_DEPTH / FADE_STEPS))
            t = (step + 0.5) / FADE_STEPS
            item = feature(kind, region.intersection(frame))
            item['properties']['opacity'] = round(1 - t * t * (3 - 2 * t), 4)
            yield item


def feature(kind, geometry):
    snapped = set_precision(geometry, 0.000001)
    rounded = transform(orient_polygons(snapped), lambda coordinates: coordinates.round(6))
    return {'type': 'Feature', 'properties': {'kind': kind}, 'geometry': mapping(rounded)}


if __name__ == '__main__':
    # Leave the exact city rectangle transparent so the dated scene shows through.
    water = unary_union(list(water_polygons())).simplify(0.00006).intersection(LAGOON)
    # Pitched cameras can see past the navigation bounds.
    land = LAGOON.buffer(0.15, join_style='mitre').difference(CITY)
    collection = {'type': 'FeatureCollection', 'features': [
        feature('land', land),
        feature('water', water.difference(CITY)),
        feature('city-water', water.intersection(CITY)),
    ]}
    (ROOT / 'lagoon-context.geojson').write_text(json.dumps(collection, separators=(',', ':')) + '\n')
    # The dated scene fades into the muted context, so the two do not meet on a hard line.
    haze = {'type': 'FeatureCollection', 'features': list(fade(water.intersection(CITY)))}
    (ROOT / 'lagoon-context-fade.geojson').write_text(json.dumps(haze, separators=(',', ':')) + '\n')
