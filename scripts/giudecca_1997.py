"""Apply the audited Giudecca geometry to edition 6 of the normal city map."""

import json
from pathlib import Path

from shapely import make_valid, transform, union_all
from shapely.geometry import mapping, shape

from period_city.slots import following, preceding

ROOT = Path(__file__).resolve().parents[1]
EDITION = 6
APPROVED = json.loads((ROOT / 'research/data/giudecca-1997.json').read_text())['features']
# These stock IDs are single envelopes for the two ex-Fregnan lots. The scene has no building for the Molino Stucky,
# which both orthophotos show (research/data/period-city/post-1997.json, molino-stucky-hotel), so its stock envelope,
# osm-20804210-f6726d0537930a01, stands in 1997 as in 1913 and Today.
HELD_ENVELOPES = {
    'osm-20804210-d6f167d0264d1558',
    'osm-20804210-7fffe6c949b2c3d5',
}


def trim_stock(buildings, project, geographic, features):
    cutouts = json.loads((ROOT / 'research/data/giudecca-1997-stock-cutouts.json').read_text())['features']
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
            revised.append(dict(item, properties=dict(p, last=preceding(EDITION))))
        if not held:
            for part in features(make_valid(geometry).difference(mask), 'Polygon'):
                clipped = dict(item, geometry=mapping(transform(part, geographic, interleaved=False)),
                               properties=dict(p, first=EDITION, last=EDITION))
                if p['tier'] == 'wall':
                    clipped['roof_outline'] = item.get('roof_outline', item['geometry'])
                revised.append(clipped)
        if p['last'] > EDITION:
            revised.append(dict(item, properties=dict(p, first=following(EDITION))))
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

    `heightSource` names the step and `heightRecords` lists the CTRN records it used as [id, eaves m], the record whose
    eaves give the height first:
    own     the Ex-Fregnan Lot 1 range's own CTRN record;
    wall    the CTRN record of the present wall that shares the outline (giudecca-1997-independent-final.json,
            tileWalls), with the other records attached to that wall;
    centred the lower median of the CTRN records centred in the 1997 outline;
    levels  the pipeline's Today estimate for the shared wall from its OpenStreetMap storey count;
    block   the pipeline's Today estimate from the median surveyed eaves of its block;
    church  the lower median CTRN eaves of the city's church walls, with the record that gives it (Sant'Eufemia, whose
            one centred record cannot be assigned to a part of the church);
    group   the median of the measured heights of the same group in this layer (the Sacca Fisola estate), with the
            record or two records in the middle.
    """
    import gzip
    from statistics import median

    review = json.loads((ROOT / 'public/reviews/district-audits/giudecca-1997-independent-final.json').read_text())
    tile_walls = next(item['tileWalls'] for item in review['bakeCorrections'] if 'tileWalls' in item)
    today = json.loads(gzip.decompress((ROOT / 'research/data/period-city/today-heights.json.gz').read_bytes()))
    tags = json.loads(gzip.decompress((ROOT / 'research/data/period-city/osm-tags.json.gz').read_bytes()))
    survey = {item['id']: (shape(item['geometry']), item['properties'])
              for item in json.loads(gzip.decompress((ROOT / 'research/data/ctrn-venice.json.gz').read_bytes()))['features']}
    churches = sorted((entry['height'], entry['sourceId']) for key, entry in today.items() if entry['source'] == 'arpav-ctrn-edifici'
                      and (tags.get(key) or {}).get('tags', {}).get('building') == 'church')

    def records(ids, first=None):
        ordered = ([first] if first else []) + sorted(i for i in ids if i != first)
        return [[i, survey[i][1]['gronda']] for i in ordered]

    heights = {}
    for item in APPROVED:
        p = item['properties']
        if p['kind'] != 'building':
            continue
        if p.get('ctrnId'):
            own = str(p['ctrnId'])
            heights[item['id']] = dict(heightM=survey[own][1]['gronda'], heightSource='own', heightRecords=records([own]))
            continue
        if item['id'] == 'giudecca-building-osm-410344929':
            value, chosen = lower_median(churches)
            heights[item['id']] = dict(heightM=value, heightSource='church', heightCount=len(churches),
                                       heightRecords=records([chosen]))
            continue
        walls = [today[wall] for wall in tile_walls.get(item['id'], []) if wall in today]
        if len(walls) == 1 and walls[0]['source'] == 'arpav-ctrn-edifici':
            wall = walls[0]
            heights[item['id']] = dict(heightM=wall['height'], heightSource='wall',
                                       heightRecords=records(wall.get('surveyIds', [wall['sourceId']]), wall['sourceId']))
            continue
        outline = shape(item['geometry'])
        centred = sorted((props['gronda'], identifier) for identifier, (geometry, props) in survey.items()
                         if not geometry.is_empty and outline.contains(geometry.envelope.centroid))
        if centred:
            value, chosen = lower_median(centred)
            heights[item['id']] = dict(heightM=value, heightSource='centred',
                                       heightRecords=records([i for _, i in centred], chosen))
        elif len(walls) == 1 and walls[0]['source'] in ('osm-levels', 'ctrn-block-median'):
            wall = walls[0]
            heights[item['id']] = dict(heightM=wall['height'], heightSource='levels' if wall['source'] == 'osm-levels' else 'block',
                                       **({'heightRecords': records(wall['surveyIds'])} if wall.get('surveyIds') else {}))
    for item in APPROVED:
        p = item['properties']
        if p['kind'] == 'building' and item['id'] not in heights:
            group = sorted((heights[other['id']]['heightM'], heights[other['id']]['heightRecords'][0][0]) for other in APPROVED
                           if other['id'] in heights and other['properties']['name'] == p['name']
                           and heights[other['id']]['heightSource'] in ('own', 'wall', 'centred'))
            middle = group[(len(group) - 1) // 2:len(group) // 2 + 1]
            heights[item['id']] = dict(heightM=median(value for value, _ in group), heightSource='group', heightCount=len(group),
                                       heightRecords=records([i for _, i in middle], middle[0][1]))
    return {key: dict(value, heightM=round(value['heightM'], 2)) for key, value in heights.items()}


if __name__ == '__main__':
    # Write the heights into research/data/giudecca-1997.json and the published scene, which the bake also writes
    # (scripts/city-geography.py, persist).
    path = ROOT / 'research/data/giudecca-1997.json'
    data = json.loads(path.read_text())
    heights = building_heights()
    for item in data['features']:
        p = item['properties']
        if item['id'] in heights:
            for key in ('heightSource', 'heightRecords', 'heightCount', 'heightSurveyIds', 'heightNote'):
                p.pop(key, None)
            p.update(heights[item['id']], roof='flat-cap')
            p['grades'] = dict(p['grades'], height='C', roof='C')
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')
    # The sources the startup registry needs (src/giudecca-1997-sources.js), so the features load only with the reader.
    ways = {(way['way'], way['version']): way for item in data['features'] for way in item['properties'].get('osm', [])}
    surveys = {str(identifier) for item in data['features'] for identifier in
               [item['properties'].get('ctrnId')] + [record[0] for record in item['properties'].get('heightRecords', [])] if identifier}
    (ROOT / 'research/data/giudecca-1997-sources.json').write_text(json.dumps(
        dict(osm=[ways[key] for key in sorted(ways)], ctrn=sorted(surveys)), separators=(',', ':')) + '\n')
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
