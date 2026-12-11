"""Assign published wall features to production areas by footprint overlap."""

import argparse
from collections import defaultdict
import json
from pathlib import Path
import sys

from shapely import get_parts, make_valid, union_all
from shapely.geometry import Point, box, shape
from shapely.strtree import STRtree

from period_city.slots import ERA, EVERY_SLOT, SLOT, between

# Every edition, c. 1600 included: its runs come from the bake's derivation (scripts/period_city/c1600.py).
EDITIONS = tuple(ERA[slot] for slot in EVERY_SLOT)

ROOT = Path(__file__).resolve().parents[1]


def load_areas():
    boundaries = defaultdict(list)
    for feature in json.loads((ROOT / 'research' / 'data' / 'production-areas.geojson').read_text())['features']:
        boundaries[feature['properties']['areaId']].append(shape(feature['geometry']))
    return {area_id: union_all(parts) for area_id, parts in sorted(boundaries.items())}


def identify_buildings(stream, boundaries, anchor_footprints=None):
    areas, geoms = tuple(boundaries), tuple(boundaries.values())
    spatial = STRtree(geoms)
    weights = defaultdict(lambda: defaultdict(float))
    for line in stream:
        fragment = json.loads(line)
        # The vector tile buffer repeats geometry at the seams. Restrict each
        # fragment to its nonoverlapping core before summing district intersections.
        footprint = make_valid(shape(fragment['geometry'])).intersection(box(*fragment['bounds']))
        if footprint.area <= 0:
            continue
        feature_id = fragment['id']
        intersections = [(areas[index], geoms[index].intersection(footprint).area)
                         for index in spatial.query(footprint, predicate='intersects')]
        first, last = fragment['first'], fragment['last']
        if not (first in ERA and last in ERA and first <= last):
            raise ValueError(f'Invalid edition range for {feature_id}')
        if anchor_footprints is not None and first <= SLOT['1846'] <= last:
            anchor_footprints[feature_id].append(footprint)
        for edition in (ERA[slot] for slot in between(first, last, EVERY_SLOT)):
            overlap = weights[(feature_id, edition)]
            for area, amount in intersections:
                if amount > 1e-14:
                    overlap[area] += amount

    for feature_id, edition in sorted(weights):
        overlap = weights[(feature_id, edition)]
        owner = min(overlap, key=lambda area: (-overlap[area], area)) if overlap else None
        yield feature_id, edition, owner, sorted(overlap)


def catalog(stream, boundaries, anchor_footprints=None):
    inventories = {edition: {area: [] for area in boundaries} for edition in EDITIONS}
    unassigned = {edition: [] for edition in EDITIONS}
    shared = {edition: {} for edition in EDITIONS}
    pier_ids = set(json.loads((ROOT / 'research/data/ferry-pier-evidence.json').read_text()))
    waterfront = json.loads((ROOT / 'research/data/waterfront-landings.json').read_text())
    pier_ids.update(landing['buildingId'] for landing in waterfront['landings'].values())
    modeled_volumes = set()
    for file in ('san-polo-market-1886-1913.json', 'castello-c1886-arsenale.json'):
        packet = json.loads((ROOT / 'research' / 'data' / 'district-work' / file).read_text())
        modeled_volumes.update(item['properties']['id'] for item in packet['features'] if item['properties']['height'] > 0)
    junghans = json.loads((ROOT / 'research/data/district-work/giudecca-today-junghans.json').read_text())
    capuzzine = json.loads((ROOT / 'research/data/district-work/cannaregio-today-capuzzine.json').read_text())
    ponte_scuole = json.loads((ROOT / 'research/data/district-work/giudecca-today-ponte-scuole.json').read_text())
    castello = json.loads((ROOT / 'research/data/castello-today-ctrn.json').read_text())
    san_polo_roof = json.loads((ROOT / 'research/data/district-work/san-polo-today-roof.json').read_text())
    today_mandatory_walls = {
        san_polo_roof['buildingId'],
        ponte_scuole['buildingId'],
        'osm-20223010-54bfc881731a438c',
        # La Fenice stage house has its own record (src/city-evidence.js).
        'osm-813451654',
        *(item['properties']['id'] for item in junghans['features']),
        *(item['properties']['id'] for item in capuzzine['features']),
        *(item['newBuildingId'] for item in castello['changes']),
    }
    for feature_id, edition, owner, intersects in identify_buildings(stream, boundaries, anchor_footprints):
        # The surveyed walls and photographed Dieci Savi chimney are mandatory in Today.
        reviewed_today = edition == 'today' and feature_id in today_mandatory_walls
        # Palazzo Balbi's c. 1729 record covers the underlying wall.
        balbi_proxy = edition == 'c1729' and feature_id == 'osm-19269730-f84b955786ac1f67'
        if feature_id.startswith('atlas-transport-') or feature_id in modeled_volumes or feature_id in pier_ids or reviewed_today or balbi_proxy:
            continue
        if owner is None:
            unassigned[edition].append(feature_id)
        else:
            inventories[edition][owner].append(feature_id)
            if len(intersects) > 1:
                shared[edition][feature_id] = {
                    'owner': owner,
                    'alsoIntersects': [area for area in intersects if area != owner],
                }
    return inventories, unassigned, shared


def wall_anchor(anchor, fragments):
    wall = union_all(fragments)
    # A clipped fragment can contribute both polygons and linework.
    polygons = [part for part in get_parts(get_parts(wall)) if part.area > 0]
    if any(polygon.contains(Point(anchor)) for polygon in polygons):
        return anchor
    polygon = max(polygons, key=lambda part: part.area)
    point = polygon.representative_point()
    rounded = [round(point.x, 8), round(point.y, 8)]
    return rounded if polygon.contains(Point(rounded)) else [point.x, point.y]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--packets', action='store_true', help='Emit all 56 populations with published wall anchors for audit draws')
    parser.add_argument('--area', help='Area slug for an audit input')
    parser.add_argument('--era', choices=EDITIONS, help='Edition for an audit input')
    parser.add_argument('--run', help='Stable audit run identifier')
    args = parser.parse_args()
    boundaries = load_areas()
    if any((args.area, args.era, args.run)) and (args.area not in boundaries or not args.era or not args.run):
        parser.error('--area, --era and --run are required together')
    anchors = {}
    def with_anchors():
        for line in sys.stdin:
            record = json.loads(line)
            anchors[record['id']] = record['anchor']
            yield line

    anchor_footprints = defaultdict(list) if args.packets else None
    inventories, unassigned, shared = catalog(with_anchors() if args.packets else sys.stdin, boundaries, anchor_footprints)
    if not any(unassigned.values()) and not any(any(values.values()) for values in inventories.values()):
        parser.error('No building wall features arrived from the tile decoder')
    if args.packets:
        # The Dorsoduro 1846 review checked the anchors against the active walls.
        corrections = {}
        for feature_id in inventories['1846']['dorsoduro']:
            original = anchors[feature_id]
            anchor = wall_anchor(original, anchor_footprints[feature_id])
            if anchor != original:
                corrections[feature_id] = anchor
        report = {'populations': inventories, 'anchors': anchors, 'anchorOverrides': {'1846': corrections}}
    elif args.area:
        report = {
            'eraId': args.era, 'area': args.area, 'run': args.run, 'inventoryComplete': False,
            'ordinaryIds': inventories[args.era][args.area],
        }
    else:
        report = {
            'editionCounts': {
                edition: {area: len(ids) for area, ids in inventories[edition].items()}
                for edition in EDITIONS
            },
            'unassigned': unassigned,
            'crossBoundary': shared,
        }
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
