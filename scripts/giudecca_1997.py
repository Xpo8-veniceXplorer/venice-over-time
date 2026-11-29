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
            # Buildings with a recorded eaves height are extruded from the city's zero plane, like the CTRN volumes.
            **({'height': item['properties']['heightM'], 'base': 0} if item['properties'].get('heightM') is not None else {}),
        })
        for item in APPROVED
    ]


def lower_median(values):
    ordered = sorted(values)
    return ordered[(len(ordered) - 1) // 2]


def building_heights():
    """Eaves heights for the 1997 buildings, by the city-1997 pipeline's order of evidence.

    1. The CTRN eaves of the Today walls that share the outline (giudecca-1997-independent-final.json, tileWalls).
    2. Else the lower median of the CTRN records centred in the 1997 outline.
    3. Else the pipeline's Today estimate for the shared wall (OSM levels or the block median).
    4. Else the median measured height of the same group in this layer (the Sacca Fisola estate).
    The Ex-Fregnan Lot 1 ranges take their own CTRN record. The church of Sant'Eufemia stays flat: its one centred
    record cannot be assigned to a part of the church.
    """
    import gzip

    review = json.loads((ROOT / 'public/reviews/district-audits/giudecca-1997-independent-final.json').read_text())
    tile_walls = next(item['tileWalls'] for item in review['bakeCorrections'] if 'tileWalls' in item)
    today = json.loads(gzip.decompress((ROOT / 'data/period-city/today-heights.json.gz').read_bytes()))
    survey = {item['id']: (shape(item['geometry']), item['properties'])
              for item in json.loads(gzip.decompress((ROOT / 'data/ctrn-venice.json.gz').read_bytes()))['features']}
    heights = {}
    for item in APPROVED:
        p = item['properties']
        if p['kind'] != 'building':
            continue
        if p.get('ctrnId'):
            heights[item['id']] = dict(heightM=survey[str(p['ctrnId'])][1]['gronda'], heightSource='ctrn-own',
                                       heightSurveyIds=[str(p['ctrnId'])])
            continue
        if item['id'] == 'giudecca-building-osm-410344929':
            continue
        walls = [today[wall] for wall in tile_walls.get(item['id'], []) if wall in today]
        if walls and all(wall['source'] == 'arpav-ctrn-edifici' for wall in walls):
            ids = sorted({str(i) for wall in walls for i in wall.get('surveyIds', [wall.get('sourceId')]) if i})
            heights[item['id']] = dict(heightM=lower_median([wall['height'] for wall in walls]),
                                       heightSource='ctrn-today-wall', heightSurveyIds=ids)
            continue
        outline = shape(item['geometry'])
        centred = sorted((identifier, props['gronda']) for identifier, (geometry, props) in survey.items()
                         if not geometry.is_empty and outline.contains(geometry.envelope.centroid))
        if centred:
            heights[item['id']] = dict(heightM=lower_median([value for _, value in centred]), heightSource='ctrn-centred',
                                       heightSurveyIds=[identifier for identifier, _ in centred])
        elif walls:
            heights[item['id']] = dict(heightM=lower_median([wall['height'] for wall in walls]),
                                       heightSource='today-' + walls[0]['source'])
    for item in APPROVED:
        p = item['properties']
        if p['kind'] == 'building' and item['id'] not in heights and item['id'] != 'giudecca-building-osm-410344929':
            group = [heights[other['id']]['heightM'] for other in APPROVED if other['id'] in heights
                     and other['properties']['name'] == p['name'] and heights[other['id']]['heightSource'].startswith('ctrn')]
            heights[item['id']] = dict(heightM=lower_median(group), heightSource='group-median')
    return {key: dict(value, heightM=round(value['heightM'], 2)) for key, value in heights.items()}


if __name__ == '__main__':
    # Write the heights into data/giudecca-1997.json and the published scene, which the bake also writes
    # (scripts/city-geography.py, persist).
    path = ROOT / 'data/giudecca-1997.json'
    data = json.loads(path.read_text())
    heights = building_heights()
    for item in data['features']:
        p = item['properties']
        if item['id'] in heights:
            p.update(heights[item['id']], roof='flat-cap')
            p['grades'] = dict(p['grades'], height='C', roof='C')
        elif item['id'] == 'giudecca-building-osm-410344929':
            p['heightNote'] = dict(
                en='No present wall shares this outline, and the one CTRN record centred in it (2812722, 6.99 m eaves) cannot be assigned to a part of the church, so the church stays a flat plan.',
                it='Nessun muro attuale condivide questa sagoma, e l’unico record CTRN centrato in essa (2812722, gronda a 6,99 m) non si può attribuire a una parte della chiesa: la chiesa resta quindi in pianta.')
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    APPROVED[:] = data['features']
    scene = ROOT / 'public/city/giudecca-1997.geojson'
    published = json.loads(scene.read_text())
    published['features'] = dated_surfaces()
    scene.write_text(json.dumps(published, separators=(',', ':')) + '\n')
    print(len(heights), 'buildings extruded')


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
