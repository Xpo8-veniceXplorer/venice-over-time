"""Compare sampled 1997 walls from a verified release with ARPAV footprints."""

import argparse
from collections import defaultdict
import json
from pathlib import Path
from subprocess import Popen, PIPE

from pyproj import Transformer
from shapely import make_valid, transform, union_all
from shapely.geometry import box, shape
from shapely.strtree import STRtree

from ctrn_survey import survey_records


ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('collection', type=Path, help='Built atlas directory with its collection manifest')
    collection = parser.parse_args().collection.resolve()
    draw = json.loads((collection / 'reviews/building-draws.json').read_text())
    # Frozen rows name walls that no longer stand in 1997 (public/reviews/building-draws.json).
    areas = {wall_id: packet['area'] for packet in draw['packets'] if packet['eraId'] == '1997'
             for wall_id, _, _ in packet['ordinary'] if wall_id not in packet.get('frozen', {}).get('successors', {})}
    market = json.loads((ROOT / 'research/data/district-work/san-polo-market-1997.json').read_text())
    stock_market = market['stockId']
    split_market = market['markets'] if areas.get(stock_market) == market['area'] else {}
    walls = defaultdict(list)
    heights = {}
    named = {}
    command = ['node', str(ROOT / 'scripts/city-audit-tiles.mjs'), '--collection', str(collection)]
    with Popen(command, stdout=PIPE, text=True) as decoder:
        for line in decoder.stdout:
            fragment = json.loads(line)
            wall_id = fragment['id']
            if (wall_id not in areas and wall_id not in split_market) or not fragment['first'] <= 6 <= fragment['last']:
                continue
            core = make_valid(shape(fragment['geometry'])).intersection(box(*fragment['bounds']))
            if core.area > 0:
                walls[wall_id].append(core)
                if heights.setdefault(wall_id, fragment['height']) != fragment['height']:
                    raise ValueError(f'Conflicting 1997 wall heights for {wall_id}')
                if 'sourceId' in fragment:
                    named[wall_id] = fragment['sourceId']
        if decoder.wait() != 0:
            raise ValueError('Could not read the verified collection of wall tiles')
    if split_market and stock_market not in walls:
        # The original fixed draw also applies to releases before the split.
        del areas[stock_market]
        areas.update(dict.fromkeys(split_market, market['area']))
    if not areas or walls.keys() != areas.keys():
        raise ValueError('The published wall tiles must cover the complete 1997 sample')

    projection = Transformer.from_crs(4326, 32633, always_xy=True)
    def project(geometry):
        return transform(geometry, projection.transform, interleaved=False)

    # Filter whole survey records here; the city bake applies its area cutoff to individual polygons.
    surveyed = list(survey_records(project))
    record_eaves = {props['height_source_id']: props['survey_eaves_m'] for _, props in surveyed}
    records = [(geom, props) for geom, props in surveyed if geom.area >= 18]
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
        # A pipeline wall names the CTRN record that supplied its eaves. Most snapshot outlines are degenerate,
        # so the footprint score below is a weak check (research/notes/city/period-city-modern.md).
        if wall_id in named:
            row.update(namedSurveyId=named[wall_id], namedEavesM=record_eaves[named[wall_id]],
                       namedDifferenceM=round(heights[wall_id] - record_eaves[named[wall_id]], 2))
        if matches:
            iou, survey_id, eaves = max(matches)
            row.update(iou=iou, surveyId=survey_id, eavesM=eaves,
                       differenceM=round(heights[wall_id] - eaves, 2))
        results.append(row)

    print(json.dumps({'run': draw['run'], 'crs': 'EPSG:32633', 'results': results}, indent=2))


if __name__ == '__main__':
    main()
