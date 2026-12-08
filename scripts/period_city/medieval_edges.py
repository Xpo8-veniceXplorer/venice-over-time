"""Derive the c. 1200 and c. 1346 edges of built ground from dated zones.

Each production area starts as its modern land: the OSM district boundary minus
the wide water in the pinned OpenFreeMap extract. Rii narrower than 20 m stay
inside the envelope. The dated zones in research/data/period-city/medieval-edges.json are
then painted in file order for each edition. Water, marsh and open ground are
removed. Built and reclaimed ground is restored, limited to modern land. The
script rewrites only the generated `geometry` of each zone and the `edges` block.
"""

import argparse
import json
from math import atan, degrees, pi, sinh
from pathlib import Path

import mapbox_vector_tile
from shapely import make_valid, set_precision, transform, union_all
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box, mapping, shape

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'research' / 'data' / 'period-city' / 'medieval-edges.json'
TILES = ROOT / 'public' / 'modern' / '14'
EDITIONS = ('c1200', 'c1346')
REMOVE = {'water', 'marsh', 'open'}
RESTORE = {'built', 'reclaimed'}
OPENING_M = 10
SIMPLIFY_M = 3
MIN_PART_M2 = 150


# The same local metre approximation as scripts/city-geography.py.
def metric(x, y):
    return (x - 12.33) * 78100, (y - 45.43) * 111100


def geographic(x, y):
    return x / 78100 + 12.33, y / 111100 + 45.43


def to_metric(geometry):
    return transform(geometry, metric, interleaved=False)


def to_geographic(geometry):
    return transform(geometry, geographic, interleaved=False)


def polygons(geometry):
    if geometry.is_empty:
        return []
    if geometry.geom_type == 'Polygon':
        return [geometry]
    if hasattr(geometry, 'geoms'):
        return [part for child in geometry.geoms for part in polygons(child)]
    return []


def modern_water():
    parts = []
    for column in sorted(TILES.iterdir(), key=lambda path: int(path.name)):
        x = int(column.name)
        for tile in sorted(column.glob('*.pbf'), key=lambda path: int(path.stem)):
            y = int(tile.stem)
            layer = mapbox_vector_tile.decode(tile.read_bytes(), default_options={'y_coord_down': True}).get('water')
            if not layer:
                continue
            extent, n = layer['extent'], 2 ** 14

            def lonlat(px, py, x=x, y=y, extent=extent, n=n):
                lat = degrees(atan(sinh(pi * (1 - 2 * (y + py / extent) / n))))
                return (x + px / extent) / n * 360 - 180, lat

            west, north = lonlat(0, 0)
            east, south = lonlat(extent, extent)
            core = box(west, south, east, north)
            for feature in layer['features']:
                geometry = feature['geometry']
                rings = [geometry['coordinates']] if geometry['type'] == 'Polygon' else geometry['coordinates']
                if geometry['type'] not in ('Polygon', 'MultiPolygon'):
                    continue
                for outer, *holes in rings:
                    polygon = make_valid(Polygon([lonlat(*p) for p in outer], [[lonlat(*p) for p in h] for h in holes]))
                    parts.append(polygon.intersection(core))
    return to_metric(union_all(parts))


def offsets(points):
    # scripts/city-geography.py stores traces in thousandths of a degree from 12.3 E, 45.4 N.
    return [(12.3 + x / 1000, 45.4 + y / 1000) for x, y in points]


class Builder:
    def __init__(self, areas):
        self.areas = areas
        self.cache = {}

    def production_area(self, name):
        matches = [shape(f['geometry']) for f in self.areas['features'] if f['properties']['name'] == name]
        if not matches:
            raise ValueError(f'No production area named {name}')
        return to_metric(union_all(matches))

    def packet_feature(self, path, identifier):
        if path not in self.cache:
            self.cache[path] = json.loads((ROOT / path).read_text())
        packet = self.cache[path]
        if 'features' in packet:
            for feature in packet['features']:
                if feature['properties']['id'] == identifier:
                    return to_metric(shape(feature['geometry']))
        for edition in packet.get('editions', {}).values():
            for feature in edition['features']:
                if feature['id'] == identifier:
                    return to_metric(shape(feature['geometry']))
        raise ValueError(f'{identifier} not found in {path}')

    def build(self, recipe):
        kind = recipe['type']
        if kind == 'polygon':
            geometry = to_metric(Polygon(recipe['coordinates']))
        elif kind == 'offsets':
            geometry = to_metric(Polygon(offsets(recipe['points'])))
        elif kind == 'buffer':
            line = recipe['line']
            base = Point(line[0]) if len(line) == 1 else LineString(line)
            geometry = to_metric(base).buffer(recipe['metres'], cap_style=recipe.get('cap', 'round'))
        elif kind == 'feature':
            geometry = self.packet_feature(recipe['path'], recipe['id'])
        elif kind == 'productionArea':
            geometry = self.production_area(recipe['name'])
        elif kind == 'box':
            geometry = to_metric(box(*recipe['bounds']))
        elif kind == 'difference':
            geometry = self.build(recipe['of']).difference(self.build(recipe['minus']))
        elif kind == 'intersection':
            geometry = self.build(recipe['of'][0])
            for other in recipe['of'][1:]:
                geometry = geometry.intersection(self.build(other))
        else:
            raise ValueError(f'Unknown construction {kind}')
        geometry = make_valid(geometry)
        if recipe.get('bufferMetres'):
            geometry = geometry.buffer(recipe['bufferMetres'])
        return geometry


def clean(geometry, minimum=MIN_PART_M2, tolerance=SIMPLIFY_M):
    parts = []
    for polygon in polygons(make_valid(geometry).simplify(tolerance)):
        holes = [ring for ring in polygon.interiors if Polygon(ring).area >= minimum]
        polygon = Polygon(polygon.exterior, holes)
        if polygon.area >= minimum:
            parts.append(polygon)
    return MultiPolygon(parts)


def lonlat_geometry(geometry):
    geometry = set_precision(to_geographic(geometry), 1e-6)
    parts = [polygon for polygon in polygons(make_valid(geometry)) if not polygon.is_empty]
    result = mapping(MultiPolygon(parts))
    result['coordinates'] = [
        [[[round(x, 6), round(y, 6)] for x, y in ring] for ring in polygon] for polygon in result['coordinates']
    ]
    return result


def paint(base, zones, edition):
    """Paint zones in order and return the area left in each state. The last active zone wins."""
    state = {'built': base}
    for zone, geometry in zones:
        value = zone['states'].get(edition)
        if value is None:
            continue
        piece = geometry.intersection(base)
        if piece.is_empty:
            continue
        state = {name: area.difference(piece) for name, area in state.items()}
        state[value] = state[value].union(piece) if value in state else piece
    return state


def run(path):
    document = json.loads(path.read_text())
    areas = json.loads((ROOT / 'research' / 'data' / 'production-areas.geojson').read_text())
    builder = Builder(areas)
    water = modern_water()
    wide_water = water.buffer(-OPENING_M).buffer(OPENING_M)
    bounds = to_metric(box(*document['cityBounds']))
    zones = []
    for zone in document['zones']:
        geometry = builder.build(zone['construction'])
        # Only the part over the city can change an edge, so store that part.
        zone['geometry'] = lonlat_geometry(clean(geometry.intersection(bounds), 20, 0))
        # Paint with the published geometry so the edges can be repainted from the file alone.
        zones.append((zone, to_metric(shape(zone['geometry']))))
    edges = {}
    for area in document['areas']:
        boundary = union_all([to_metric(shape(f['geometry'])) for f in areas['features']
                              if f['properties']['areaId'] == area])
        base = clean(boundary.difference(wide_water))
        edges[area] = {}
        painted = {}
        for edition in EDITIONS:
            state = paint(base, zones, edition)
            painted[edition] = union_all([state.get(name, Polygon()) for name in RESTORE])
            built = clean(painted[edition])
            edges[area][edition] = {
                'geometry': lonlat_geometry(built),
                'areaM2': round(built.area),
                'modernLandM2': round(base.area),
                'stateAreasM2': {name: round(state[name].area) for name in sorted(state) if state[name].area >= 1},
            }
        # Exact, before simplification: built ground of c. 1200 that c. 1346 does not keep.
        # Rounding the published zones to about 0.1 m leaves slivers well under 1 m².
        edges[area]['c1346']['lostSinceC1200M2'] = round(painted['c1200'].difference(painted['c1346']).area, 2)
    document['edges'] = edges
    text = json.dumps(document, ensure_ascii=False, indent=2)
    # Keep each coordinate pair on one line.
    path.write_text(compact_coordinates(text) + '\n')


def compact_coordinates(text):
    import re

    def scalars(match):
        inner = re.sub(r',\n\s+', ', ', match.group(1))
        return '[' + inner + ']' if len(inner) < 160 else match.group(0)

    text = re.sub(r'\[\n\s+([^\[\]{}\n]*(?:,\n\s+[^\[\]{}\n]*)*)\n\s+\]', scalars, text)
    previous = None
    while previous != text:
        previous = text
        text = re.sub(r'\[\s+((?:\[[^\[\]]*\],?\s*)+)\]',
                      lambda m: '[' + re.sub(r'\],\s+\[', '], [', m.group(1).strip()) + ']', text)
    return text


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--data', type=Path, default=DATA)
    run(parser.parse_args().data)
