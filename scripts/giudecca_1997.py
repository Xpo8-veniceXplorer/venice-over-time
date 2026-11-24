"""Apply the audited Giudecca geometry to edition 6 of the normal city map."""

import json
from pathlib import Path

from shapely import make_valid, transform, union_all
from shapely.geometry import mapping, shape

ROOT = Path(__file__).resolve().parents[1]
EDITION = 6
APPROVED = json.loads((ROOT / 'data/giudecca-1997.json').read_text())['features']
# These stock IDs are single envelopes for the two ex-Fregnan lots and
# the restored mill. The neighboring industrial roof has a different ID.
HELD_ENVELOPES = {
    'osm-20804210-d6f167d0264d1558',
    'osm-20804210-7fffe6c949b2c3d5',
    'osm-20804210-f6726d0537930a01',
}


def trim_stock(buildings, project, geographic, features):
    cutouts = json.loads((ROOT / 'data/giudecca-1997-stock-cutouts.json').read_text())['features']
    footprints = [item for item in APPROVED if item['properties']['kind'] != 'land']
    # Allow for tile quantization and rounding at the edges of the flat fills.
    mask = union_all([project(shape(item['geometry'])) for item in footprints + cutouts]).buffer(0.35)
    mask_extent = mask.envelope
    revised = []
    for item in buildings:
        p = item['properties']
        if not p['first'] <= EDITION <= p['last']:
            revised.append(item)
            continue
        held = p['building_id'] in HELD_ENVELOPES
        geometry = project(shape(item['geometry']))
        if not held and (not mask_extent.intersects(geometry) or not mask.intersects(geometry)):
            revised.append(item)
            continue

        # Keep the exact original geometry and order in the other dated scenes.
        if p['first'] < EDITION:
            revised.append(dict(item, properties=dict(p, last=EDITION - 1)))
        if not held:
            for part in features(make_valid(geometry).difference(mask), 'Polygon'):
                clipped = dict(item, geometry=mapping(transform(part, geographic, interleaved=False)),
                               properties=dict(p, first=EDITION, last=EDITION))
                if p['tier'] == 'wall':
                    clipped['roof_outline'] = item.get('roof_outline', item['geometry'])
                revised.append(clipped)
        if p['last'] > EDITION:
            revised.append(dict(item, properties=dict(p, first=EDITION + 1)))
    buildings[:] = revised


def dated_surfaces():
    return [
        dict(type='Feature', geometry=item['geometry'], properties={
            'id': item['id'], 'first': EDITION, 'last': EDITION,
            'kind': 'giudecca-' + item['properties']['kind'],
            **{'grade_' + attr: grade for attr, grade in item['properties']['grades'].items()},
        })
        for item in APPROVED
    ]


def bake_base_water(project, geographic, features):
    from subprocess import check_call, check_output
    from tempfile import NamedTemporaryFile

    script = ROOT / 'scripts' / 'giudecca-water.mjs'
    tiles = json.loads(check_output(['node', str(script), 'read']))
    mask = union_all([
        project(shape(item['geometry'])) for item in APPROVED if item['properties']['kind'] in ('water', 'land')
    ])
    # Leave the processing seams uninked. Outside this narrow margin, retain the
    # original quay strokes and water from each source tile.
    shore_mask = mask.buffer(0.8)

    def encode(geometry, kind):
        return [mapping(transform(part, geographic, interleaved=False)) for part in features(geometry, kind)]

    output = {}
    for tile, geometries in tiles.items():
        water = union_all([
            part for item in geometries for part in features(make_valid(project(shape(item))), 'Polygon')
        ])
        output[tile] = {
            'water': encode(water.difference(mask), 'Polygon'),
            'quays': encode(water.boundary.difference(shore_mask), 'LineString') if not water.is_empty else [],
        }
    with NamedTemporaryFile(mode='w', dir=ROOT) as intermediate:
        json.dump(output, intermediate, separators=(',', ':'))
        intermediate.flush()
        check_call(['node', str(script), 'write', intermediate.name])
