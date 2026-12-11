"""Build standalone 1997 stock and Today heights from the pinned city inputs."""

import argparse
from collections import Counter, defaultdict
import gzip
from importlib import import_module
from io import BytesIO
import json
from math import isfinite, sqrt
from pathlib import Path
import re
from statistics import median
from subprocess import check_output
import sys

from shapely import STRtree, distance, get_coordinates, make_valid, orient_polygons, set_precision, transform, union_all
from shapely import points as vertex_points
from shapely.geometry import LineString, Polygon, box, mapping, shape
from shapely.ops import polygonize

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'research' / 'data'
OUTPUT = DATA / 'period-city'
sys.path.insert(0, str(ROOT / 'scripts'))

# The bake computes IDs from the unsimplified component in its metric frame.
bake = import_module('city-geography')
from period_city.bake import ROOF_SHAPES, roof_note, way_source  # noqa: E402
from period_city.islands import AREAS as ISLAND_AREAS  # noqa: E402

OSM = 'osm-openfreemap-2026-11-15'
OSM_TAGS = 'osm-2026-11-15-tags'
CTRN = 'arpav-ctrn-edifici'
TYPOLOGY = 'trincanato-housing'
AERIAL = ('aima-1996-08', 'mase-1998-07-09')
ATTRIBUTES = ('position', 'footprint', 'height', 'roof', 'appearance', 'date')
SOURCE_URLS = {
    OSM: 'https://www.openstreetmap.org/copyright',
    OSM_TAGS: 'https://www.openstreetmap.org/copyright',
    CTRN: 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici',
    TYPOLOGY: 'https://archive.org/details/guidetovenetiand0000trin',
    AERIAL[0]: 'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities',
    AERIAL[1]: 'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map&service=WMS&request=GetCapabilities',
}
TAG_KEYS = ('building', 'building:part', 'building:levels', 'height', 'historic', 'man_made',
            'amenity', 'religion', 'tower:type', 'landuse')
# OSM building classes (grade C). Worship buildings and towers draw no house façade, small
# structures are single-volume pavilions, and none of these take a housing height.
TOWERS = {'tower', 'bell_tower', 'campanile'}
WORSHIP = {'church', 'cathedral', 'chapel', 'basilica', 'religious', 'synagogue', 'mosque', 'temple', 'shrine'}
SMALL = {'hut', 'shed', 'kiosk', 'garage', 'garages', 'roof', 'carport', 'toilets', 'service',
         'boathouse', 'greenhouse', 'cabin', 'container'}
INDUSTRIAL = {'industrial', 'warehouse', 'hangar', 'factory', 'manufacture', 'parking'}
PUBLIC = {'hotel', 'commercial', 'retail', 'transportation', 'terminal', 'train_station', 'school', 'university',
          'college', 'kindergarten', 'office', 'hospital', 'public', 'civic', 'government', 'fire_station'}
PUBLIC_AMENITIES = {'school', 'university', 'college', 'kindergarten', 'hospital', 'fire_station', 'townhall',
                    'police', 'public_building'}
HOUSES = {'apartments', 'residential', 'house', 'detached', 'semidetached_house', 'terrace'}
# Types that never take the housing median of their block.
NON_HOUSE = {'church', 'tower', 'pavilion', 'industrial'}
# A component at least this share inside an OSM outline takes that outline's class.
CLASS_SHARE = .5
# A tower or building part tagged at least this high (the bake's MONUMENT_HEIGHT) keeps its OSM
# height: a record centred in its plan may measure the lower building beneath or around it.
TALL_PART = 20
# A CTRN vertex this close to a stock outline counts as lying on it. CTRN and OSM
# outlines of the same wall commonly differ by about a metre.
VERTEX_TOLERANCE = 1.5

def il_percent(share):
    """'il 12%' or 'l’87%': the Italian article follows how the number is read."""
    return ('l’' if share in (1, 8, 11) or 80 <= share <= 89 else 'il ') + f'{share}%'


def read_json(path):
    return json.loads(path.read_text())


def read_gzip(path):
    with gzip.open(path, 'rt') as source:
        return json.load(source)


def write_json(path, data):
    if path.suffix == '.gz':
        payload = json.dumps(data, sort_keys=True, separators=(',', ':'), allow_nan=False)
        compressed = BytesIO()
        with gzip.GzipFile(fileobj=compressed, filename='', mode='wb', mtime=0) as archive:
            archive.write(payload.encode())
        path.write_bytes(compressed.getvalue())
    else:
        path.write_text(json.dumps(data, indent=2, sort_keys=True, allow_nan=False) + '\n')


def stock(extract):
    bounds = bake.project(box(*bake.BOUNDS))
    records = sorted(bake.union_by_id(extract['building']),
                     key=lambda entry: entry[0].get('height', 0), reverse=True)
    clipped = [geometry.intersection(bounds) for _, geometry in records]
    spatial = STRtree(clipped)
    buildings = {}
    excluded = {bake.waterfront['doganaProxy'], 'osm-19269730-7406b4fccb78317e'}
    for index, ((record, _), geometry) in enumerate(zip(records, clipped)):
        if geometry.is_empty:
            continue
        visible = geometry.difference(bake.overlapping_geometry(spatial, clipped, geometry, before=index))
        for part in bake.features(visible, 'Polygon'):
            if part.area >= 18:
                key = f"osm-{record['id']}-{bake.footprint_digest(part)}"
                if key not in excluded:
                    buildings[key] = part
    return dict(sorted(buildings.items()))


def island_parts(buildings):
    """The stock outlines that the island areas draw themselves (scripts/island-stock.py), as in the bake, except a
    dated ferry platform."""
    return {key for key, footprint in buildings.items() if bake.ISLAND_GROUND.intersects(footprint)
            and key not in bake.ferry_platform_first_editions}


def assign_areas(buildings):
    # The island areas have their own stock (scripts/island-stock.py), so the city's statistics keep their pools.
    parts = [item for item in read_json(DATA / 'production-areas.geojson')['features']
             if item['properties']['areaId'] not in ISLAND_AREAS]
    geometry = [bake.project(shape(item['geometry'])) for item in parts]
    spatial = STRtree(geometry)
    areas = {}
    for key, footprint in buildings.items():
        overlaps = defaultdict(float)
        for index in spatial.query(footprint, predicate='intersects'):
            area = parts[index]['properties']['areaId']
            overlaps[area] += geometry[index].intersection(footprint).area
        areas[key] = max(overlaps, key=lambda area: (overlaps[area], area), default='outside-production-areas')
    return areas


def source_geometry(element):
    if element['type'] == 'way':
        points = [(p['lon'], p['lat']) for p in element['geometry']]
        if len(points) >= 4 and points[0] == points[-1]:
            return make_valid(bake.project(Polygon(points)))
    elif element['type'] == 'relation':
        rings = defaultdict(list)
        for member in element['members']:
            if member['role'] in ('outer', 'inner') and len(member.get('geometry', [])) >= 2:
                rings[member['role']].append(LineString(
                    [(p['lon'], p['lat']) for p in member['geometry']]))
        outer = union_all(list(polygonize(rings['outer'])))
        inner = union_all(list(polygonize(rings['inner'])))
        return bake.project(outer.difference(inner))
    return Polygon()


def osm_class(tags):
    """The building class that OSM tags state, or None."""
    kinds = {tags.get('building'), tags.get('building:part')}
    if kinds & TOWERS or tags.get('man_made') in TOWERS or tags.get('tower:type') == 'bell_tower':
        return 'tower'
    if kinds & WORSHIP or tags.get('amenity') == 'place_of_worship' or tags.get('historic') in ('church', 'chapel'):
        return 'church'
    # A pier tagged only as a building is a landing stage, not a house (castello-1997-independent-final.json).
    if kinds & SMALL or tags.get('man_made') == 'pier':
        return 'small'
    if kinds & INDUSTRIAL or tags.get('amenity') == 'parking':
        return 'industrial'
    if kinds & PUBLIC or tags.get('amenity') in PUBLIC_AMENITIES:
        return 'public'
    if kinds & {'palace', 'castle'} or tags.get('historic') in ('palace', 'castle'):
        return 'palace'
    if kinds & HOUSES:
        return 'house'
    # Untagged buildings in the port and shipyards are sheds and depots.
    if tags.get('landuse') in ('port', 'industrial'):
        return 'industrial'
    return None


def match_osm_tags(buildings, elements):
    """The strongest two-way OSM match of each component, and the smallest classed OSM outline containing it."""
    candidates = []
    for item in elements:
        tags = {key: item['tags'][key] for key in TAG_KEYS if key in item.get('tags', {})}
        if not tags or tags == {'building': 'yes'}:
            continue
        geometry = source_geometry(item)
        if not geometry.is_empty and geometry.area > 0:
            candidates.append((geometry, f"{item['type']}/{item['id']}", tags))
    spatial = STRtree([row[0] for row in candidates])
    output = {}
    for key, footprint in buildings.items():
        best = (0, '')
        container = None
        for index in spatial.query(footprint, predicate='intersects'):
            geometry, ref, tags = candidates[index]
            intersection = footprint.intersection(geometry).area
            share = intersection / footprint.area
            if share >= CLASS_SHARE and osm_class(tags) and (container is None or
                                                             (geometry.area, ref) < container[0]):
                container = ((geometry.area, ref), dict(ref=ref, tags=tags, share=round(share, 4)))
            # Only building outlines supply the two-way match and its height tags.
            if 'building' not in tags and 'building:part' not in tags or \
                    intersection < .6 * max(footprint.area, geometry.area):
                continue
            iou = intersection / (geometry.area + footprint.area - intersection)
            if (iou, ref) > best:
                best = (iou, ref)
                output[key] = dict(ref=ref, tags=tags, iou=round(iou, 4))
        if container:
            output.setdefault(key, {})['container'] = container[1]
    return output


def component_class(row):
    """The class of the matched outline, else of the smallest classed outline containing the component."""
    return osm_class(row.get('tags', {})) or osm_class(row.get('container', {}).get('tags', {}))


def attach_records(buildings, records):
    """Attach each CTRN record to the one stock component containing its centroid.

    The WMS snapshot reduces most outlines to triangles, segments or points, so the record
    supplies an eaves elevation and a location, not a footprint. A record is unambiguous
    when every one of its vertices also lies within VERTEX_TOLERANCE of that component."""
    keys = list(buildings)
    spatial = STRtree(list(buildings.values()))
    attached = defaultdict(list)
    for survey, evidence in records:
        centroid = survey.centroid
        hits = spatial.query(centroid, predicate='within')
        if len(hits) != 1:
            continue
        key = keys[hits[0]]
        unambiguous = distance(buildings[key], vertex_points(get_coordinates(survey))).max() <= VERTEX_TOLERANCE
        attached[key].append((evidence, bool(unambiguous)))
    return attached


def tall_part(row):
    """A tower or building part whose matched OSM outline is tagged at least TALL_PART high."""
    tags = row.get('tags', {})
    height = tagged_height(tags.get('height'))
    return height is not None and height >= TALL_PART and ('building:part' in tags or osm_class(tags) == 'tower')


# A tagged height that exceeds the eaves of a CTRN record covering most of the part by more than 1 m and at most
# ROOF_RISE includes the roof. OpenStreetMap measures height to the top of the roof, and the snapshot keeps no
# roof:height (san-marco-doges-palace-review.json, sameCause[1]).
ROOF_RISE = 5


def roofed_parts(buildings, entries, records):
    """Stock whose height is an OpenStreetMap total height that includes the roof, other than towers and churches,
    matched to the CTRN record that covers more than half of it. A tower or church tag describes a crown or tower top
    above the surveyed eaves of the nave, so it keeps its tag. A record that already supplies a component's eaves, or
    covers several such parts, supplies only the one it covers most."""
    spatial = STRtree([survey for survey, _ in records])
    used = {ref for row in entries.values() if row['source'] == CTRN for ref in row.get('surveyIds', [])}
    best = {}
    for key, entry in entries.items():
        footprint = buildings[key]
        if entry['source'] != 'osm-height' or entry['type'] in NON_HOUSE or footprint.area <= 0:
            continue
        cover = max(((records[i][0].intersection(footprint).area, str(records[i][1]['height_source_id']), i)
                     for i in spatial.query(footprint, predicate='intersects')), default=None)
        if not cover or cover[0] <= .5 * footprint.area or cover[1] in used:
            continue
        evidence = records[cover[2]][1]
        if 1 < entry['height'] - evidence['survey_eaves_m'] <= ROOF_RISE and \
                (cover[1] not in best or (cover[0], key) > best[cover[1]][:2]):
            best[cover[1]] = (cover[0], key, evidence)
    return {key: dict(evidence, grade='B', surveyIds=[ref], coverShare=round(area / buildings[key].area, 2))
            for ref, (area, key, evidence) in best.items()}


def surveyed_roofs(entries, roofed):
    """Give the roofed parts their CTRN eaves. They do not join the block and type medians of the other stock."""
    for key, row in roofed.items():
        entries[key] = dict(entries[key], height=round(row['survey_eaves_m'], 4), source=CTRN, grade=row['grade'],
                            sourceId=str(row['height_source_id']), surveyIds=row['surveyIds'],
                            match=dict(taggedHeight=entries[key]['height'], coverShare=row['coverShare']))


# A part whose pinned OpenStreetMap way tags its own roof (roof:height and a roof:shape, no min_height) is tagged at a
# total height that includes that roof (san-marco-*-independent-final-recheck-i4.json, bakeCorrections[0]).
ROOF_HEIGHT = 'osm-roof-height'


def tagged_roofs(buildings, entries, records, parts):
    """Decisions for the parts of tagged-roofs.json that stand at their OpenStreetMap height. A part takes the eaves of
    its own CTRN record (centred in the part, more than half of it inside, covering more than half of the part and
    supplying no other component's eaves),
    else its height less its roof:height, graded C. A raised top (min_height), a part without a tagged roof shape, and a
    tower whose inferred eaves stand above the record covering most of it, which then measures the building below,
    keep the tag. Returns the applied rows and every part's decision."""
    spatial = STRtree([survey for survey, _ in records])
    used = {ref for row in entries.values() if row['source'] == CTRN for ref in row.get('surveyIds', [])}
    applied, decisions = {}, {}
    for key, part in sorted(parts.items()):
        entry, tags = entries.get(key), part['tags']
        total = float(tags['height'])
        if not entry or entry['source'] != 'osm-height' or abs(entry['height'] - total) > .01:
            continue
        rise, shape = float(tags.get('roof:height', 0)), tags.get('roof:shape')
        if 'min_height' in tags:
            decisions[key] = 'kept: raised top (min_height)'
            continue
        if not rise or shape not in ROOF_SHAPES:
            decisions[key] = 'kept: no tagged roof shape'
            continue
        footprint = buildings[key]
        hits = [(records[i][0].intersection(footprint).area, str(records[i][1]['height_source_id']), i)
                for i in spatial.query(footprint, predicate='intersects')]
        roof = dict(way=part['way'], version=part['version'], total=total, rise=rise, shape=shape,
                    **{name: tags['roof:' + name] for name in ('direction', 'orientation') if 'roof:' + name in tags})
        own = [hit for hit in hits if records[hit[2]][0].area > 0 and hit[1] not in used and
               footprint.contains(records[hit[2]][0].centroid) and hit[0] > .5 * records[hit[2]][0].area and
               hit[0] > .5 * footprint.area]
        if own:
            area, ref, index = max(own)
            applied[key] = dict(height=round(records[index][1]['survey_eaves_m'], 4), source=CTRN, sourceId=ref,
                                surveyIds=[ref], roof=dict(roof, recordShare=round(area / records[index][0].area, 2)))
            decisions[key] = f'eaves of CTRN {ref}'
            continue
        cover = max(hits, default=None)
        eaves = round(total - rise, 4)
        if entry['type'] == 'tower' and cover and cover[0] > .5 * footprint.area and \
                eaves > records[cover[2]][1]['survey_eaves_m']:
            decisions[key] = f'kept: tower whose inferred eaves stand above CTRN {cover[1]}'
            continue
        applied[key] = dict(height=eaves, source=ROOF_HEIGHT, roof=roof)
        decisions[key] = 'tagged height less roof:height'
    return applied, decisions


def roofed_tags(entries, applied):
    """Give the tagged-roof parts their eaves. They do not join the block and type medians of the other stock."""
    for key, row in applied.items():
        entries[key] = dict({name: value for name, value in entries[key].items() if name != 'sourceId'},
                            height=row['height'], source=row['source'], grade='B' if row['source'] == CTRN else 'C',
                            roof=row['roof'], **{name: row[name] for name in ('sourceId', 'surveyIds') if name in row})


def lower_median(values):
    """The observed value at the lower median, as the eaves selection uses."""
    return sorted(values)[(len(values) - 1) // 2]


def match_survey(attached):
    """One observed eaves per component: the lower median of its unambiguous records, else of all its records."""
    matched = {}
    for key, rows in attached.items():
        clear = [evidence for evidence, unambiguous in rows if unambiguous]
        pool = sorted(clear or [evidence for evidence, _ in rows],
                      key=lambda row: (row['survey_eaves_m'], str(row['height_source_id'])))
        matched[key] = dict(pool[(len(pool) - 1) // 2], grade='A' if clear else 'B',
                            surveyIds=sorted(str(row['height_source_id']) for row in pool))
    return matched


def attachment_summary(buildings, records, attached, entries):
    """Attachment counts, and a check against the records that keep a full survey outline."""
    used = {ref for row in entries.values() if row['source'] == CTRN for ref in row['surveyIds']}
    flags = [clear for rows in attached.values() for _, clear in rows]
    where = {str(evidence['height_source_id']): key for key, rows in attached.items() for evidence, _ in rows}
    keys = list(buildings)
    spatial = STRtree(list(buildings.values()))
    rings = Counter()
    for survey, evidence in records:
        if survey.area < 18 or len({tuple(xy) for xy in get_coordinates(survey).round(3)}) < 4:
            continue
        overlap, best = max(((buildings[keys[i]].intersection(survey).area, keys[i])
                             for i in spatial.query(survey, predicate='intersects')), default=(0, None))
        found = where.get(str(evidence['height_source_id']))
        rings['mostlyOffStock' if overlap < .5 * survey.area else 'unattached' if found is None else
              'largestOverlap' if found == best else 'otherComponent'] += 1
    # Where a component holds both kinds of record, how far preferring the unambiguous ones moves its median.
    shifts = []
    for rows in attached.values():
        eaves = [row['survey_eaves_m'] for row, _ in rows]
        clear = [row['survey_eaves_m'] for row, unambiguous in rows if unambiguous]
        if 0 < len(clear) < len(eaves):
            shifts.append(lower_median(clear) - lower_median(eaves))
    shifts.sort()
    return dict(validRecords=len(records), attached=len(flags), unambiguous=sum(flags),
                unattached=len(records) - len(flags), recordsUsed=len(used),
                componentsByGrade=dict(Counter(row['grade'] for row in entries.values() if row['source'] == CTRN)),
                fullOutlineRecords=dict(rings),
                mixedComponents=dict(count=len(shifts), meanShiftM=round(sum(shifts) / len(shifts), 3),
                                     p10ShiftM=round(shifts[len(shifts) // 10], 3),
                                     p90ShiftM=round(shifts[9 * len(shifts) // 10], 3)))


def tagged_height(value):
    match = re.fullmatch(r'\s*(\d+(?:\.\d+)?)\s*(m|ft)?\s*', value or '')
    if not match:
        return None
    height = float(match[1]) * (.3048 if match[2] == 'ft' else 1)
    return height if 2 <= height <= 110 else None


def tagged_levels(value):
    try:
        levels = float(value)
    except (ValueError, TypeError):
        return None
    return levels if isfinite(levels) and 1 <= levels <= 30 and (2 * levels).is_integer() else None


def calibrate(survey, osm):
    pairs = {}
    for key, measurement in survey.items():
        levels = tagged_levels(osm.get(key, {}).get('tags', {}).get('building:levels'))
        # Calibrate only on components that hold a single unambiguous survey record.
        if levels is None or measurement['grade'] != 'A' or len(measurement['surveyIds']) != 1:
            continue
        pairs[measurement['height_source_id']] = (key, measurement['survey_eaves_m'], levels)
    calibration = sorted((height, levels) for _, height, levels in pairs.values())
    if len(calibration) < 5:
        raise ValueError('Too few matched CTRN and OSM storey counts to calibrate')
    # Use the published pinned data to fit one citywide multiplier. A separate
    # deterministic fifth of survey IDs estimates error before the full fit.
    train = [height / levels for ref, (_, height, levels) in pairs.items() if int(ref) % 5]
    test = [(height, levels) for ref, (_, height, levels) in pairs.items() if int(ref) % 5 == 0]
    training_height = median(train)
    errors = [abs(height - levels * training_height) for height, levels in test]
    return dict(
        storeyHeightM=round(median(height / levels for height, levels in calibration), 4),
        matched=len(calibration),
        heldOut=len(test),
        heldOutMAEM=round(sum(errors) / len(errors), 3),
        heldOutRMSEM=round(sqrt(sum(error ** 2 for error in errors) / len(errors)), 3),
        heldOutMedianAbsoluteErrorM=round(median(errors), 3),
    )


FACADE_CLASSES = {'tower': 'tower', 'church': 'church', 'small': 'pavilion', 'industrial': 'industrial',
                  'public': 'commercial', 'palace': 'palazzo'}


# A building part this tall on a smaller footprint is the upper stage of a tower or campanile.
SLENDER_AREA = 150


def facade_type(footprint, height, row):
    kind = component_class(row)
    if kind in FACADE_CLASSES:
        return FACADE_CLASSES[kind]
    if tall_part(row) and footprint.area < SLENDER_AREA:
        return 'tower'
    if kind == 'house':
        return 'casa'
    # Size alone does not make a palace: a large untagged component often merges a block of houses
    # (public/reviews/district-audits/castello-1997-editor.json). Only palace and castle tags give palazzo.
    if footprint.area <= 45 and height < 5:
        return 'pavilion'
    return 'casa'


def connected_blocks(buildings, areas):
    """Connected stock fabric, allowing up to a metre of tile seam."""
    keys = list(buildings)
    footprints = list(buildings.values())
    spatial = STRtree(footprints)
    remaining = set(range(len(keys)))
    for start in range(len(keys)):
        if start not in remaining:
            continue
        remaining.remove(start)
        block = [start]
        for index in block:
            for other in spatial.query(footprints[index], predicate='dwithin', distance=1):
                if other in remaining and areas[keys[other]] == areas[keys[index]]:
                    remaining.remove(other)
                    block.append(other)
        yield [keys[index] for index in sorted(block)]


def height_estimates(buildings, areas, survey, osm, storey_height):
    areas_and_types = defaultdict(list)
    by_type = defaultdict(list)
    by_area = defaultdict(list)
    survey_types = {}
    for key, row in survey.items():
        height = row['survey_eaves_m']
        kind = survey_types[key] = facade_type(buildings[key], height, osm.get(key, {}))
        areas_and_types[areas[key], kind].append(height)
        by_type[kind].append(height)
        by_area[areas[key]].append(height)
    city_median = median(row['survey_eaves_m'] for row in survey.values())
    output = {}
    for block in connected_blocks(buildings, areas):
        # Only surveyed houses set the housing median of their block.
        anchors = sorted({survey[key]['height_source_id']: survey[key]['survey_eaves_m']
                          for key in block if key in survey and survey_types[key] in ('casa', 'palazzo')}.items())
        for key in block:
            source_id = None
            osm_row = osm.get(key, {})
            tags = osm_row.get('tags', {})
            height = tagged_height(tags.get('height'))
            levels = tagged_levels(tags.get('building:levels'))
            kind = facade_type(buildings[key], city_median, osm_row)
            if key in survey:
                row = survey[key]
                height, source, grade = row['survey_eaves_m'], CTRN, row['grade']
                source_id = str(row['height_source_id'])
            elif height is not None:
                source, grade, source_id = 'osm-height', 'B', osm_row['ref']
            elif levels is not None:
                height, source, grade = levels * storey_height, 'osm-levels', 'C'
                source_id = osm_row['ref']
            elif anchors and kind not in NON_HOUSE:
                height = median(value for _, value in anchors)
                source, grade = 'ctrn-block-median', 'C'
            else:
                # Churches, towers, small structures and industrial sheds take the surveyed
                # eaves of their own type, never the housing median of their block or area.
                pool = areas_and_types[areas[key], kind] or by_type[kind]
                if not pool and kind not in NON_HOUSE:
                    pool = by_area[areas[key]]
                height = median(pool) if pool else city_median
                source, grade = 'ctrn-type-median', 'C'
            entry = dict(height=round(height, 4), source=source, grade=grade, area=areas[key],
                         type=facade_type(buildings[key], height, osm_row))
            if source_id is not None:
                entry['sourceId'] = source_id
            if source == 'ctrn-block-median':
                entry['surveyIds'] = [str(ref) for ref, _ in anchors]
            if source == CTRN:
                entry['surveyIds'] = row['surveyIds']
            output[key] = entry
    return output


def giudecca_stock(buildings):
    scene = read_json(ROOT / 'public/city/giudecca-1997.geojson')['features']
    cutouts = read_json(DATA / 'giudecca-1997-stock-cutouts.json')['features']
    geometry = [item for item in scene if item['properties']['kind'] != 'giudecca-land']
    mask = union_all([bake.project(shape(item['geometry'])) for item in geometry + cutouts]).buffer(.35)
    from giudecca_1997 import HELD_ENVELOPES

    output = {}
    overlap = []
    for key, footprint in buildings.items():
        if key in HELD_ENVELOPES or footprint.intersects(mask):
            overlap.append(key)
            if key in HELD_ENVELOPES:
                continue
            remainder = [part for part in bake.features(footprint.difference(mask), 'Polygon')
                         if part.area >= 18]
            if not remainder:
                continue
            footprint = union_all(remainder)
        output[key] = footprint
    return output, dict(stockOverlaps=len(overlap), stockSuppressed=len(buildings) - len(output),
                        stockClipped=len(overlap) - (len(buildings) - len(output)),
                        existingBuildings=sum(item['properties']['kind'] == 'giudecca-building' for item in scene))


def historical_stock(buildings, packet, omitted):
    """The 1997 footprints: the Giudecca scene trim, less the stock the inventory omits, clipped by the 1997 masks."""
    historical, giudecca = giudecca_stock(buildings)
    removed = omitted.intersection(historical)
    historical = {key: footprint for key, footprint in historical.items() if key not in omitted}
    masks = [bake.project(shape(item['geometry'])) for item in packet['landmarkMasks']]
    masks.extend(geometry for first, last, geometry in bake.build_masks if first <= 6 <= last)
    historical_mask = union_all(masks)
    prior = len(historical)
    for key, footprint in list(historical.items()):
        if footprint.intersects(historical_mask):
            parts = [part for part in bake.features(footprint.difference(historical_mask), 'Polygon')
                     if part.area >= 18]
            if parts:
                historical[key] = union_all(parts)
            else:
                del historical[key]
    return historical, giudecca, removed, prior - len(historical)


def historical_feature(key, footprint, entry, check, unresolved):
    grade = entry['grade']
    height_sources = [CTRN] if entry['source'] not in ('osm-height', 'osm-levels') else [OSM_TAGS]
    if entry['source'] == 'osm-levels':
        height_sources.append(CTRN)
    if 'roof' in entry:
        height_sources = [way_source(entry['roof']), *([CTRN] if entry['source'] == CTRN else [])]
        note = roof_note(entry)
        height_note = {language: note[language] + (SURVEY_DATE[language] if entry['source'] == CTRN else '')
                       for language in note}
    elif 'match' in entry:
        tagged, share = entry['match']['taggedHeight'], round(100 * entry['match']['coverShare'])
        height_sources.append(OSM_TAGS)
        height_note = dict(
            en=f'OpenStreetMap tags this outline {tagged:g} m, a height that includes the roof. CTRN survey record {entry["sourceId"]}, which covers {share}% of the outline, gives eaves of {entry["height"]:g} m, so the eaves are used. The CTRN mapping dates from 2007 or earlier, with later updates. Persistence to 1997 is assumed.',
            it=f'OpenStreetMap indica per questa sagoma {tagged:g} m, un’altezza che comprende il tetto. Il record {entry["sourceId"]} del rilievo CTRN, che copre {il_percent(share)} della sagoma, dà una gronda di {entry["height"]:g} m, perciò si usa la gronda. La CTRN risale al 2007 o prima, con aggiornamenti successivi. Si presume la permanenza fino al 1997.'
            .replace(f'{tagged:g} m', f'{tagged:g} m'.replace('.', ',')).replace(f'{entry["height"]:g} m', f'{entry["height"]:g} m'.replace('.', ',')))
    elif entry['source'] == CTRN and grade == 'B':
        height_note = dict(
            en='The height is the lower median of the CTRN eaves elevations whose records are centred in this outline and have every vertex within 1.5 m of it. The CTRN mapping dates from 2007 or earlier, with later updates. Persistence to 1997 is assumed.',
            it='L’altezza è la mediana inferiore delle quote di gronda CTRN i cui record sono centrati in questa sagoma e hanno tutti i vertici entro 1,5 m da essa. La CTRN risale al 2007 o prima, con aggiornamenti successivi. Si presume la permanenza fino al 1997.')
    elif entry['source'] == CTRN:
        height_note = dict(
            en='The height is the lower median of the CTRN eaves elevations whose records are centred in this outline. Each has a vertex of its simplified geometry more than 1.5 m outside it, so the match is uncertain. The CTRN mapping dates from 2007 or earlier, with later updates. Persistence to 1997 is assumed.',
            it='L’altezza è la mediana inferiore delle quote di gronda CTRN i cui record sono centrati in questa sagoma. Ciascuno ha un vertice della geometria semplificata a oltre 1,5 m da essa, per cui la corrispondenza è incerta. La CTRN risale al 2007 o prima, con aggiornamenti successivi. Si presume la permanenza fino al 1997.')
    else:
        height_note = dict(
            en='Height is inferred from modern tags or surveyed comparables.',
            it='Altezza dedotta da attributi moderni o da edifici comparabili rilevati.')
    date_grade = 'C'
    date_sources = [OSM]
    date_note = dict(en='The modern outline is carried back as an approximate envelope.',
                     it='La sagoma moderna è riportata al 1997 come ingombro indicativo.')
    if check:
        date_grade = 'B' if check['result'] == 'consistent' else 'C'
        date_sources.extend(AERIAL)
        date_note = check['note']
    if unresolved:
        date_grade = 'C'
        date_sources.append(unresolved['id'])
        date_note = unresolved['note']
    sources = dict(position=[OSM], footprint=[OSM], height=height_sources,
                   roof=[way_source(entry['roof'])] if 'roof' in entry else [OSM, TYPOLOGY], appearance=[TYPOLOGY],
                   date=date_sources)
    grades = dict.fromkeys(ATTRIBUTES, 'C')
    grades.update(height=grade, date=date_grade)
    geometry = transform(footprint, bake.geographic, interleaved=False)
    geometry = orient_polygons(set_precision(geometry, 1e-8))
    properties = dict(building_id=key, first=6, last=6, height=entry['height'],
                      type=entry['type'], area=entry['area'], grades=grades, sources=sources,
                      note={lang: date_note[lang] + ' ' + height_note[lang] for lang in date_note},
                      height_source=entry['source'])
    feature = dict(type='Feature', id=key, geometry=mapping(geometry), properties=properties)
    if 'surveyIds' in entry:
        properties['surveyIds'] = entry['surveyIds']
    if 'sourceId' in entry:
        properties['height_source_id'] = entry['sourceId']
    if 'roof' in entry:
        properties['roof'] = entry['roof']
    return feature


SURVEY_DATE = dict(en=' The CTRN mapping dates from 2007 or earlier, with later updates. Persistence to 1997 is assumed.',
                   it=' La CTRN risale al 2007 o prima, con aggiornamenti successivi. Si presume la permanenza fino al 1997.')


def counts(entries):
    def tally(rows):
        return dict(total=len(rows), byGrade=dict(Counter(row['grade'] for row in rows)),
                    bySource=dict(Counter(row['source'] for row in rows)))

    by_area = defaultdict(list)
    for row in entries.values():
        by_area[row['area']].append(row)
    return {**tally(list(entries.values())), 'byArea': {area: tally(rows) for area, rows in by_area.items()}}


def build(extract, output=OUTPUT, overpass=None):
    buildings = stock(extract)
    areas = assign_areas(buildings)
    tags_path = output / 'osm-tags.json.gz'
    if overpass is not None:
        write_json(tags_path, match_osm_tags(buildings, read_json(overpass)['elements']))
    osm = read_gzip(tags_path)
    records = list(bake.survey_records(bake.project))
    attached = attach_records(buildings, records)
    # The offset CTRN tower centroid at San Giacomo dall’Orio falls on the L-shaped house
    # around it. The two-storey house (OSM way 331813853) lies on survey unit 2839375.
    house_survey = next(row for _, row in records if row['height_source_id'] == '2839375')
    attached['osm-66393180-0394c13b690598e2'] = [(house_survey, False)]
    survey = {key: row for key, row in match_survey(attached).items() if not tall_part(osm.get(key, {}))}
    calibration = calibrate(survey, osm)
    today = height_estimates(buildings, areas, survey, osm, calibration['storeyHeightM'])
    surveyed_roofs(today, roofed_parts(buildings, today, records))
    tagged_parts = read_json(output / 'tagged-roofs.json')['parts']
    tagged_today, decisions_today = tagged_roofs(buildings, today, records, tagged_parts)
    roofed_tags(today, tagged_today)

    packet = read_json(output / 'post-1997.json')
    inventory = packet['entries']
    identified = {key: row for row in inventory for key in row['buildingIds']}
    if unknown := identified.keys() - buildings.keys():
        raise ValueError(f'Post-1997 inventory refers to missing stock: {sorted(unknown)}')
    omitted = {key for key, row in identified.items() if row['action'] in ('omit', 'handled-by-bake')}
    unresolved = {key: row for key, row in identified.items() if row['action'] == 'unresolved'}
    check_rows = read_json(output / '1997-aerial-checks.json')['buildings']
    aerial = {row['buildingId']: row for row in check_rows}
    historical, giudecca, removed, masked = historical_stock(buildings, packet, omitted)
    if unknown := aerial.keys() - buildings.keys():
        raise ValueError(f'Aerial audit refers to missing stock: {sorted(unknown)}')
    carried = attach_records(historical, records)
    carry = match_survey(carried)
    carry = {key: row for key, row in carry.items()
             if key not in unresolved and aerial.get(key, {}).get('result') not in ('changed', 'inconclusive')
             and not tall_part(osm.get(key, {}))}
    heights = height_estimates(historical, areas, carry, osm, calibration['storeyHeightM'])
    roofed = {key: row for key, row in roofed_parts(historical, heights, records).items()
              if key not in unresolved and aerial.get(key, {}).get('result') not in ('changed', 'inconclusive')}
    surveyed_roofs(heights, roofed)
    carry.update(roofed)
    tagged_1997, decisions_1997 = tagged_roofs(historical, heights, records, tagged_parts)
    for key in list(tagged_1997):
        # As for the roofed parts, a part the 1997 aerial check finds changed or inconclusive keeps its tag.
        if key in unresolved or aerial.get(key, {}).get('result') in ('changed', 'inconclusive'):
            del tagged_1997[key]
            decisions_1997[key] = 'kept: unresolved or changed in the 1997 aerial check'
    roofed_tags(heights, tagged_1997)
    for key, entry in heights.items():
        # A carried-back measurement is B only where its attachment is unambiguous.
        entry['grade'] = 'B' if carry.get(key, {}).get('grade') == 'A' else 'C'
    # Their outlines inside the city rectangle stay in the calibration and the type medians above, so the city's
    # heights do not move.
    island = island_parts(buildings)
    today = {key: row for key, row in today.items() if key not in island}
    heights = {key: row for key, row in heights.items() if key not in island}
    features = [historical_feature(key, footprint, heights[key], aerial.get(key), unresolved.get(key))
                for key, footprint in historical.items() if key not in island]
    source_urls = {**SOURCE_URLS, **{row['id']: row['sourceUrl'] for row in unresolved.values()},
                   **{way_source(row['roof']): f'https://www.openstreetmap.org/way/{row["roof"]["way"]}/history/'
                      f'{row["roof"]["version"]}' for row in tagged_1997.values()}}
    write_json(output / 'city-1997.geojson.gz',
               dict(type='FeatureCollection', edition='1997-09-17', sources=source_urls, features=features))
    write_json(output / 'today-heights.json.gz', today)
    ordinary_reviews = {}
    for packet_name in ('dorsoduro-1997', 'santa-croce-1997'):
        path = DATA / 'district-work' / f'{packet_name}-ordinary-review.json'
        profiles = read_json(path)['profiles']
        conflicting = sum(key in heights and heights[key]['grade'] != row['attributes']['height']['grade']
                          for row in profiles.values() for key in row['ids'])
        ordinary_reviews[str(path.relative_to(ROOT))] = conflicting
    summary = dict(
        today=counts(today), city1997=counts(heights), calibration=calibration,
        attachment=dict(
            method='centroid within one stock component; unambiguous when every vertex lies within the tolerance',
            vertexToleranceM=VERTEX_TOLERANCE,
            today=attachment_summary(buildings, records, attached, today),
            city1997=attachment_summary(historical, records, carried, heights)),
        baseline=dict(
            overlapMethod=dict(population='candidate OSM stock footprint IDs with CTRN eaves before the attachment',
                               sourceCommit='182eec9fcf0198e391d1808bb0c4a157f72f4b49',
                               today=dict(components=575, total=6351, recordsUsed=1173),
                               city1997=dict(components=547, total=6213, recordsUsed=1138)),
            briefToday=dict(population='assigned baked wall IDs', source='P4 implementation brief',
                            surveyWalls=7644, assignedWalls=13350, surveyPercent=57.26),
            publishedOsmWalls=dict(population='distinct OSM wall IDs in the pinned zoom-16 city tiles',
                                   source='public/city/tiles/16',
                                   sourceCommit='1620d215c4c2ed8c6d59106caa61e95c7ef8af20',
                                   today=dict(total=6033, byGrade={'D': 6033}),
                                   city1997=dict(total=6199, byGrade={'D': 6199})),
        ),
        coverage=dict(population='candidate OSM stock footprint IDs',
                      todaySurveyPercent=round(100 * sum(row['source'] == CTRN for row in today.values()) / len(today), 2),
                      city1997SurveyPercent=round(100 * len(carry) / len(heights), 2),
                      todayWithSourcePercent=100, city1997WithSourcePercent=100),
        integration=dict(bakeMaskStockOmitted=masked,
                         signed1997HeightGradeConflicts=ordinary_reviews),
        post1997=dict(stockOmitted=len(removed), alsoInGiudeccaCutout=len(omitted) - len(removed),
                      unresolvedRetained=len(unresolved.keys() & historical.keys()),
                      inventoryEntries=dict(Counter(row['action'] for row in inventory))),
        taggedRoofs=dict(today=decisions_today, city1997=decisions_1997),
        giudecca=giudecca, aerialChecks=dict(
            total=len(aerial), todaySurveyMatches=len(aerial.keys() & survey.keys()),
            byResult=dict(Counter(row['result'] for row in aerial.values()))),
    )
    write_json(output / 'modern-summary.json', summary)
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=OUTPUT,
                        help='directory containing the pinned inputs and generated outputs')
    parser.add_argument('--osm-overpass', type=Path,
                        help='refresh the pinned tag matches from a dated Overpass out geom response')
    args = parser.parse_args()
    extract = json.loads(check_output(['node', str(ROOT / 'scripts/city-extract.mjs')], cwd=ROOT))
    summary = build(extract, args.output, args.osm_overpass)
    print(f"Today {summary['today']['total']}, 1997 {summary['city1997']['total']}")
    print(json.dumps(summary['coverage'], sort_keys=True))


if __name__ == '__main__':
    main()
