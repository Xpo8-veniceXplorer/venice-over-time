"""Bake pitched roof meshes from the same dated wall geometry as the city tiles.

Run city-geography.py with --keep-buildings, then:
uv run --python 3.13 --with 'shapely==2.2.0' python scripts/roofscape-build.py
"""

from collections import defaultdict
import gzip
import json
import math
from pathlib import Path
import sys

from shapely import constrained_delaunay_triangles, make_valid, orient_polygons, transform
from shapely.geometry import LineString, Polygon, shape
from numpy import log, radians, tan

from period_city.slots import EVERY_SLOT, SLOT, following


ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / '.city-buildings.geojson'
OUT = ROOT / 'public/roofscape'
SAN_POLO_TODAY_ROOF = ROOT / 'research/data/district-work/san-polo-today-roof.json'
ORIGIN = (12.335, 45.435)
METERS_PER_WORLD = 2 * math.pi * 6371008.8 * math.cos(math.radians(ORIGIN[1]))
CHUNK_SIZE = 540
QUANTIZATION = 16
# The wall properties that the inspector reads for a pipeline roof (src/engraving.js pipelineTags).
BLOCK_SOURCE = 'period-city-blocks'
PIPELINE_TAGS = {'evidence_id', 'event_ids', 'position_grade', 'footprint_grade', 'height_grade', 'roof_grade',
                 'appearance_grade', 'date_grade'}


def mercator_y(lat):
    return 0.5 - log(tan(math.pi / 4 + radians(lat) / 2)) / (2 * math.pi)


def local(lng, lat):
    return ((lng - ORIGIN[0]) * METERS_PER_WORLD / 360,
            (mercator_y(ORIGIN[1]) - mercator_y(lat)) * METERS_PER_WORLD)


def components(geometry, kind):
    if geometry.geom_type == kind:
        if not geometry.is_empty:
            yield geometry
    elif hasattr(geometry, 'geoms'):
        for item in geometry.geoms:
            yield from components(item, kind)


def aligned_rectangle(polygon, bearing):
    """The bounding rectangle whose first edge runs along a true bearing (clockwise from north)."""
    ux, uy = math.sin(math.radians(bearing)), math.cos(math.radians(bearing))
    along = [x * ux + y * uy for x, y in polygon.exterior.coords]
    across = [y * ux - x * uy for x, y in polygon.exterior.coords]
    corners = [(min(along), min(across)), (max(along), min(across)), (max(along), max(across)), (min(along), max(across))]
    return Polygon([(s * ux - t * uy, s * uy + t * ux) for s, t in corners])


def roof_planes(polygon, gable_across_rise=None, roof_outline=None, *, gable_along=False, ridge_bearing=None,
                roof_form=None, roof_rise=None, high_side=None):
    """The roof planes of a wall. A traced building can name its form (gable, hip or lean-to) and its rise; a lean-to
    rises towards the named compass side of its ridge."""
    reference = polygon if roof_outline is None else roof_outline
    if ridge_bearing is None:
        rectangle = reference.minimum_rotated_rectangle
        vertices = list(rectangle.exterior.coords)[:4]
        length, index = max((math.dist(vertices[i], vertices[(i + 1) % 4]), i) for i in range(4))
    else:
        # The parcel pipeline sets the ridge parallel to the main street or water frontage.
        rectangle = aligned_rectangle(reference, ridge_bearing)
        vertices = list(rectangle.exterior.coords)[:4]
        length, index = max(math.dist(vertices[0], vertices[1]), 0.01), 0
    width = math.dist(vertices[index - 1], vertices[index])
    if gable_across_rise is not None:
        index = (index + 1) % 4
        length, width = width, length
    midpoint = rectangle.centroid
    cos = (vertices[(index + 1) % 4][0] - vertices[index][0]) / length
    sin = (vertices[(index + 1) % 4][1] - vertices[index][1]) / length

    def flat(x, y):
        x -= midpoint.x
        y -= midpoint.y
        return cos * x + sin * y, -sin * x + cos * y

    def world(x, y):
        return midpoint.x + cos * x - sin * y, midpoint.y + sin * x + cos * y

    # Buffer only the analytical rectangle by a small fraction so exact rim
    # vertices stay on the roof when the clipping lines meet at floating precision.
    half_x, half_y = length / 2 + 1e-6, width / 2 + 1e-6
    rise = gable_across_rise if gable_across_rise is not None else roof_rise if roof_rise is not None else \
        min(4.4, max(0.65, width * 0.26))
    outline = transform(polygon, flat, interleaved=False)
    if roof_form == 'lean-to':
        # One plane, low at one long side and high at the other.
        east, north = world(0, half_y)
        centre_east, centre_north = world(0, 0)
        towards = {'east': east - centre_east, 'west': centre_east - east, 'north': north - centre_north,
                   'south': centre_north - north}[high_side]
        sign = 1 if towards > 0 else -1
        face = Polygon([(-half_x, -half_y), (half_x, -half_y), (half_x, half_y), (-half_x, half_y)])
        yield outline.intersection(face), outline.boundary, world, lambda x, y: max(0, rise * (half_y + sign * y) / (2 * half_y))
        return
    gabled = roof_form == 'gable' or (roof_form != 'hip' and (gable_along or gable_across_rise is not None or
                                                              length / max(width, 0.01) > 2.8))
    ridge = half_x if gabled else max(half_x * 0.25, half_x - half_y * 0.83)
    for side in (-1, 1):
        if gabled:
            face = Polygon([(-half_x, 0), (half_x, 0), (half_x, side * half_y), (-half_x, side * half_y)])
        else:
            face = Polygon([(-ridge, 0), (ridge, 0), (half_x, side * half_y), (-half_x, side * half_y)])
        yield outline.intersection(face), outline.boundary, world, lambda x, y: max(0, rise * (1 - abs(y) / half_y))
    if not gabled:
        for side in (-1, 1):
            face = Polygon([(side * ridge, 0), (side * half_x, -half_y), (side * half_x, half_y)])
            yield outline.intersection(face), outline.boundary, world, lambda x, y: max(0, rise * (half_x - abs(x)) / (half_x - ridge))


def roof_mesh(polygon, eaves, offset_x, offset_y, gable_across_rise=None, roof_outline=None, *, gable_along=False,
              ridge_bearing=None, roof_form=None, roof_rise=None, high_side=None):
    faces = []
    strokes = []
    eaves += 0.13

    def encode(world, x, y, z):
        x, y = world(x, y)
        return [round(value * QUANTIZATION) for value in (x - offset_x, y - offset_y, z)]

    for clipped, rim, world, rise in roof_planes(polygon, gable_across_rise, roof_outline, gable_along=gable_along,
                                                 ridge_bearing=ridge_bearing, roof_form=roof_form, roof_rise=roof_rise,
                                                 high_side=high_side):
        for panel in components(clipped, 'Polygon'):
            if panel.area < 0.025:
                continue
            for triangle in orient_polygons(constrained_delaunay_triangles(panel)).geoms:
                vertices = [encode(world, x, y, eaves + rise(x, y)) for x, y in list(triangle.exterior.coords)[:3]]
                if len(set(map(tuple, vertices))) == 3:
                    faces.extend(value for point in vertices for value in point)

            # Exposed tops of irregular wall segments receive a gable or fascia
            # where the clipped plane meets them above the surrounding eaves.
            for line in components(panel.boundary, 'LineString'):
                points = list(line.coords)
                for (x1, y1), (x2, y2) in zip(points, points[1:]):
                    if rim.distance(LineString([(x1, y1), (x2, y2)]).interpolate(0.5, normalized=True)) > 1e-4:
                        continue
                    if max(rise(x1, y1), rise(x2, y2)) <= 0.15:
                        continue
                    a0 = encode(world, x1, y1, eaves - 0.10)
                    b0 = encode(world, x2, y2, eaves - 0.10)
                    a1 = encode(world, x1, y1, eaves + rise(x1, y1))
                    b1 = encode(world, x2, y2, eaves + rise(x2, y2))
                    faces.extend(a0 + b0 + a1 + b0 + b1 + a1)

            if gable_across_rise == 0 or roof_form == 'lean-to':
                continue
            # The flat-frame line y=0 crosses the two principal pitched slopes.
            left, _, right, _ = panel.bounds
            line = panel.intersection(LineString([(left, 0), (right, 0)]))
            for segment in components(line, 'LineString'):
                if segment.length < 0.8:
                    continue
                for x, y in (segment.coords[0], segment.coords[-1]):
                    strokes.append(tuple(encode(world, x, y, eaves + rise(x, y) + 0.15)))

    # The ridge is shared by two planes. Emit a single stroke for each interval.
    edges = dict.fromkeys(tuple(sorted((a, b))) for a, b in zip(strokes[::2], strokes[1::2]) if a != b)
    return faces, [v for edge in edges for vertex in edge for v in vertex]


def tapered_roof(polygon, seat, rise, offset_x, offset_y):
    def encode(x, y, z):
        return [round(value * QUANTIZATION) for value in (x - offset_x, y - offset_y, z)]

    center = polygon.centroid
    apex = encode(center.x, center.y, seat + rise)
    rim = [encode(x, y, seat) for x, y in orient_polygons(polygon).exterior.coords]
    return [v for a, b in zip(rim, rim[1:]) for v in a + b + apex], []


# The wall properties that shape a roof mesh (scripts/period_city/bake.py, tower_record and roof_props).
ROOF_KEYS = ('taper_rise', 'gable_across_rise', 'roof_form', 'roof_rise', 'roof_high_side')


def merge_unchanged_blocks(footprints):
    """Join the runs of a block roof unit in consecutive editions (1500, c. 1600 and c. 1729) whose wall, height, tone,
    ridge and roof form are unchanged. The tiles keep each run for its edition evidence. One roof mesh serves those
    editions. c. 1600 extends a unit's 1500 or c. 1729 run to slot 0.5 (scripts/period_city/c1600.py). A unit whose
    roof differs between them, such as San Moisè's bell tower, flat in 1500 and with its spire from c. 1729, keeps
    both meshes."""
    runs = defaultdict(list)
    for item in footprints:
        props = item['properties']
        if props['tier'] == 'wall' and props.get('height_source') == BLOCK_SOURCE and props['last'] <= SLOT['c1729']:
            runs[json.dumps([props['building_id'], item['geometry'], props['height'], props['tone'], props.get('ridge_deg'),
                             props.get('base', 0), *(props.get(key) for key in ROOF_KEYS)])].append(item)
    merged = set()
    for items in runs.values():
        items = sorted(items, key=lambda item: item['properties']['first'])
        # A unit missing from an edition between two runs keeps both, so no roof stands in that edition.
        joined = all(following(early['properties']['last'], EVERY_SLOT) == late['properties']['first']
                     for early, late in zip(items, items[1:]))
        if len(items) > 1 and joined:
            items[0]['properties'] = dict(items[0]['properties'], last=items[-1]['properties']['last'])
            merged.update(id(item) for item in items[1:])
    return [item for item in footprints if id(item) not in merged]


def main():
    colour = json.loads((ROOT / 'research/data/giudecca-roof-colour.json').read_text())
    painted_ids = set(colour['paintedIds'])
    colour_edition = colour['editionIndex']
    # The Doge's Palace wings take lead roofs in every edition (src/doges-palace.js).
    palace_wings = {identifier for identifier, piece in json.loads((ROOT / 'research/data/period-city/doges-palace.json').read_text())
                    ['pieces'].items() if piece.get('roof') == 'lead'}
    chunks = defaultdict(lambda: defaultdict(list))
    bounds = {}
    footprints = merge_unchanged_blocks(json.loads(SOURCE.read_text())['features'])
    san_polo_roof = json.loads(SAN_POLO_TODAY_ROOF.read_text())['buildingId']
    landings = json.loads((ROOT / 'research/data/waterfront-landings.json').read_text())['landings']
    shelter_ids = {landing['buildingId'] for landing in landings.values()}
    for item in footprints:
        props = item['properties']
        if props['tier'] != 'wall' or props.get('roofless'):
            continue
        building_id = props.get('building_id')
        market_roof = props.get('height_source') == 'atlas-market-roof-proxy'
        gable_along = building_id == san_polo_roof and props['first'] == props['last'] == 7
        roof_outline = None
        if 'roof_outline' in item:
            roof_outline = transform(shape(item['roof_outline']), local, interleaved=False)
        for polygon in components(make_valid(transform(shape(item['geometry']), local, interleaved=False)), 'Polygon'):
            if polygon.area < 1:
                continue
            centroid = polygon.centroid
            cx = math.floor(centroid.x / CHUNK_SIZE) * CHUNK_SIZE
            cy = math.floor(centroid.y / CHUNK_SIZE) * CHUNK_SIZE
            chunk = cx, cy
            if 'taper_rise' in props:
                positions, strokes = tapered_roof(polygon, props['height'], props['taper_rise'], cx, cy)
            else:
                positions, strokes = roof_mesh(polygon, props['height'], cx, cy,
                                               props.get('gable_across_rise'), roof_outline, gable_along=gable_along,
                                               ridge_bearing=props.get('ridge_deg'), roof_form=props.get('roof_form'),
                                               roof_rise=props.get('roof_rise'), high_side=props.get('roof_high_side'))
            if market_roof:
                # Keep the principal ridge, ending the stroke at the hip junctions.
                strokes = [coordinate for i in range(0, len(strokes), 6)
                           if strokes[i + 2] == strokes[i + 5] for coordinate in strokes[i:i + 6]]
            if not positions:
                continue
            for variant in props.get('ordinary_variants', [props]):
                if variant.get('landmark_anchor') or variant.get('roofless'):
                    continue
                first, last = variant['first'], variant['last']
                keyed_id = building_id if first <= colour_edition <= last and building_id in painted_ids or \
                    building_id in palace_wings else None
                runs = chunks[chunk][first, last, props['tone'] % 6]
                if not runs or runs[-1][2] != keyed_id:
                    runs.append(([], [], keyed_id, []))
                faces, ridges, _, references = runs[-1]
                review = variant.get('ordinary_review')
                taper_colour = props.get('taper_colour')
                if (review or taper_colour or market_roof or
                        (first <= 6 <= last and building_id in shelter_ids)):
                    reference = [building_id, len(faces), len(positions), len(ridges), len(strokes), review, props['height']]
                    if taper_colour:
                        reference.append(dict(surface_colour=taper_colour, height_source=props['height_source'],
                                              height_grade=props['height_grade'], roof_grade=props['roof_grade']))
                    # A reviewed pipeline roof keeps its wall's evidence key, grades and events, because a
                    # quantized eave can lie outside the vector wall that the picker would otherwise read.
                    tags = {key: value for key, value in {**props, **variant}.items() if key in PIPELINE_TAGS}
                    # A tapered cap with its own evidence keeps the key too, as the San Rocco dome does.
                    if (review or taper_colour) and 'evidence_id' in tags:
                        reference.extend([tags] if taper_colour else [None, tags])
                    references.append(reference)
                faces.extend(positions)
                ridges.extend(strokes)
            previous = bounds.setdefault(chunk, list(polygon.bounds))
            for i, value in enumerate(polygon.bounds):
                previous[i] = min(previous[i], value) if i < 2 else max(previous[i], value)

    OUT.mkdir(parents=True, exist_ok=True)
    manifest = []
    written = set()
    for (cx, cy), geometry in sorted(chunks.items()):
        key = f'{cx}_{cy}'
        manifest.append([key, cx, cy, *(round(value, 2) for value in bounds[cx, cy])])
        file = OUT / f'{key}.json.gz'
        batches = []
        for interval, runs in sorted(geometry.items()):
            for positions, strokes, keyed_id, references in runs:
                batch = [*interval, positions, strokes]
                if keyed_id:
                    batch.append(keyed_id)
                if references:
                    batch.append(references)
                batches.append(batch)
        file.write_bytes(gzip.compress(json.dumps(batches, separators=(',', ':')).encode(), mtime=0))
        written.add(file)
    index = OUT / 'index.json'
    index.write_text(json.dumps(dict(origin=ORIGIN, quantization=QUANTIZATION, chunks=manifest), separators=(',', ':')) + '\n')
    for stale in OUT.glob('*_*.json*'):
        if stale not in written:
            stale.unlink()
    print(f'Baked {len(chunks)} roofscape chunks from {SOURCE.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
