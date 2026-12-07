"""Read and check the ARPAV building survey in an atlas metric frame."""

import gzip
from hashlib import sha256
import json
import math
from pathlib import Path

from shapely import make_valid
from shapely.geometry import shape


DATA = Path(__file__).resolve().parents[1] / 'research' / 'data'
SOURCE_ID = 'arpav-ctrn-edifici'
SNAPSHOT = DATA / 'ctrn-venice.json.gz'


def measurement(properties):
    foot, eaves, height = (properties[key] for key in ('piede', 'gronda', 'altezza'))
    if not all(isinstance(value, (int, float)) and math.isfinite(value)
               for value in (foot, eaves, height)):
        return None
    if height < 2 or eaves <= 0 or abs(eaves - foot - height) > 0.15:
        return None
    return dict(survey_foot_m=foot, survey_eaves_m=eaves, survey_height_m=height)


def survey_records(project, snapshot=SNAPSHOT):
    with gzip.open(snapshot, 'rt') as source:
        data = json.load(source)
    corrections = {}
    if snapshot == SNAPSHOT:
        packet = json.loads((DATA / 'castello-today-ctrn.json').read_text())
        corrections = {row['sourceId']: row for row in packet['changes']}
        ponte_scuole = json.loads((DATA / 'district-work/giudecca-today-ponte-scuole.json').read_text())
        corrections[ponte_scuole['sourceId']] = ponte_scuole
        source = {record['id']: record for record in data['features']}
        for source_id, row in corrections.items():
            record = source[source_id]
            pinned = json.dumps(record, sort_keys=True, separators=(',', ':')).encode()
            if (sha256(pinned).hexdigest() != row['beforeSourceSha256']
                    or record['properties'] != row['replaceWith']['properties']
                    or row['replaceWith']['id'] != source_id):
                raise ValueError(f'CTRN source record changed: {source_id}')

    for record in data['features']:
        correction = corrections.get(record['id'])
        if correction:
            record = correction['replaceWith']
        values = measurement(record['properties'])
        if values is not None:
            geometry = project(make_valid(shape(record['geometry'])))
            evidence = dict(height_grade='C', height_source=SOURCE_ID, height_source_id=record['id'], **values)
            if correction:
                evidence.update(roof_grade='D', survey_ground_grade='C')
            yield geometry, evidence
