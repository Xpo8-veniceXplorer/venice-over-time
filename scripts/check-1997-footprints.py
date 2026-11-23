"""Compare sampled 1997 walls from the tile exporter on stdin with ARPAV footprints."""

from collections import defaultdict
import json
from pathlib import Path
import sys

from pyproj import Transformer
from shapely import make_valid, transform, union_all
from shapely.geometry import box, shape
from shapely.strtree import STRtree

from ctrn_survey import survey_records


ROOT = Path(__file__).resolve().parents[1]
DRAW = ROOT / 'public/reviews/building-draws.json'


def main():
    draw = json.loads(DRAW.read_text())
    areas = {wall_id: packet['area'] for packet in draw['packets'] if packet['eraId'] == '1997'
             for wall_id, _, _ in packet['ordinary']}
    walls = defaultdict(list)
    heights = {}
    for line in sys.stdin:
        fragment = json.loads(line)
        wall_id = fragment['id']
        if wall_id not in areas or not fragment['first'] <= 6 <= fragment['last']:
            continue
        core = make_valid(shape(fragment['geometry'])).intersection(box(*fragment['bounds']))
        if core.area > 0:
            walls[wall_id].append(core)
            if heights.setdefault(wall_id, fragment['height']) != fragment['height']:
                raise ValueError(f'Conflicting 1997 wall heights for {wall_id}')
    if not areas or walls.keys() != areas.keys():
        raise ValueError('The published wall tiles must cover the complete 1997 sample')

    projection = Transformer.from_crs(4326, 32633, always_xy=True)
    def project(geometry):
        return transform(geometry, projection.transform, interleaved=False)

    # The city bake also requires at least 18 square metres and consistent elevations.
    records = [(geom, props) for geom, props in survey_records(project) if geom.area >= 18]
    index = STRtree([geom for geom, _ in records])
    results = []
    for wall_id in sorted(walls):
        wall = project(union_all(walls[wall_id]))
        matches = []
        for i in index.query(wall, predicate='intersects'):
            footprint, source = records[i]
            common_area = wall.intersection(footprint).area
            if common_area > 0:
                iou = common_area / (wall.area + footprint.area - common_area)
                matches.append((iou, source['height_source_id'], source['survey_eaves_m']))
        row = {'id': wall_id, 'area': areas[wall_id], 'wallHeightM': heights[wall_id]}
        if matches:
            iou, survey_id, eaves = max(matches)
            row.update(iou=iou, surveyId=survey_id, eavesM=eaves,
                       differenceM=round(heights[wall_id] - eaves, 2))
        results.append(row)

    print(json.dumps({'run': draw['run'], 'crs': 'EPSG:32633', 'results': results}, indent=2))


if __name__ == '__main__':
    main()
