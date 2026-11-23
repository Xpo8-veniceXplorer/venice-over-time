"""Read and check the ARPAV building survey in an atlas metric frame."""

import gzip
import json
import math
from pathlib import Path

from shapely import make_valid
from shapely.geometry import shape


SOURCE_ID = 'arpav-ctrn-edifici'
SNAPSHOT = Path(__file__).resolve().parents[1] / 'data/ctrn-venice.json.gz'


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
    for record in data['features']:
        values = measurement(record['properties'])
        if values is not None:
            geometry = project(make_valid(shape(record['geometry'])))
            evidence = dict(height_grade='C', height_source=SOURCE_ID, height_source_id=record['id'], **values)
            yield geometry, evidence
