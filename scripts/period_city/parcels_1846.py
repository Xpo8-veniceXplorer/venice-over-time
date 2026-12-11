"""Build the 1846–1913 parcel baseline from the pinned EPFL 1808 land register."""

import argparse
from collections import Counter, defaultdict
import csv
from dataclasses import dataclass
import gzip
from hashlib import sha256
import json
from math import atan, atan2, degrees, pi, sinh
from pathlib import Path
import re
from statistics import median
from subprocess import check_output
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

from pyproj import Transformer
from shapely import STRtree, clip_by_rect, make_valid, orient_polygons, prepare, set_precision, transform, union_all
from shapely.geometry import LineString, box, mapping, shape

from ..ctrn_survey import SOURCE_ID as CTRN
from ..ctrn_survey import survey_records
from .islands import AREAS as ISLAND_AREAS

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'research' / 'data'
OUTPUT = DATA / 'period-city'
FILENAME = 'parcels-1846.geojson.gz'
CACHE = ROOT / '.cache/epfl-1808.geojson'
TO_METRIC = Transformer.from_crs(4326, 32633, always_xy=True).transform
TO_GEOGRAPHIC = Transformer.from_crs(32633, 4326, always_xy=True).transform
EPFL = 'epfl-1808'
OSM = 'openstreetmap'
TYPOLOGY = ['trincanato-venezia-minore-1948', 'gianighian-pavanini-dietro-i-palazzi-1984']
ATTRIBUTES = ('position', 'footprint', 'height', 'roof', 'appearance', 'date')
PRESENT = 0.15
PERSISTED = 0.80
HEIGHT_MATCH = 0.85
STOREY = 3.1
# The 1808 register's textual entries (Sommarioni), pinned as in scripts/period_city/bake.py.
ENTRIES = (ROOT / '.cache/epfl-1808-entries.csv', 'https://raw.githubusercontent.com/epfl-timemachine/venice-1808-landregister/'
           '15dafe2f9d72bbcc4b6bec59f54ea1b95fa5c717/venice_1808_landregister_textual_entries.csv',
           '846f009f02493807ab504acd0ffc239cc7ceb0127beccf412ac1aa9828021f31')
ORDINALS = ('primo', 'secondo', 'terzo', 'quarto', 'quinto', 'sesto', 'settimo', 'ottavo', 'nono')
ORDINAL_EN = ('first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth')
# An entry that speaks of floors ("piano", "piani", and the spellings "paino" and "pano") names each one by an ordinal
# word or numeral, before or after the noun: "al primo, secondo, e terzo piano", "al primo piano, e secondo",
# "al primo. 2° e 3° piano".
FLOOR_WORD = re.compile(r'p(?:ia|ai)n[oi]|\bpano\b', re.I)
FLOOR_NAMES = re.compile(r'\b(' + '|'.join(ORDINALS) + r')\b|\b([1-9])°', re.I)


def records(path=OUTPUT / FILENAME):
    """Read the generated WGS 84 GeoJSON features without fetching inputs."""
    with gzip.open(path, 'rt', encoding='utf-8') as source:
        yield from json.load(source)['features']


def polygon_parts(geometry):
    if geometry.geom_type == 'Polygon':
        if not geometry.is_empty:
            yield geometry
    elif hasattr(geometry, 'geoms'):
        for part in geometry.geoms:
            yield from polygon_parts(part)


def polygonal(geometry):
    return union_all(list(polygon_parts(make_valid(geometry))))


def project(geometry):
    return transform(geometry, TO_METRIC, interleaved=False)


def read_epfl(cache, source):
    if cache.exists():
        raw = cache.read_bytes()
    else:
        with urlopen(source['source'], timeout=60) as response:
            raw = response.read()
    if sha256(raw).hexdigest() != source['sha256']:
        raise ValueError(f'EPFL checksum mismatch: {cache}')
    if not cache.exists():
        cache.parent.mkdir(parents=True, exist_ok=True)
        with NamedTemporaryFile(dir=cache.parent, delete_on_close=False) as staging:
            staging.write(raw)
            staging.flush()
            Path(staging.name).replace(cache)
    return json.loads(raw)['features']


def register_floors(path=ENTRIES[0]):
    """The highest floor that the 1808 register names for each geometry, counting the first floor above ground as 1.
    The building then had at least that many levels plus one (san-polo-1846-independent-final.json)."""
    if not path.exists():
        with urlopen(ENTRIES[1], timeout=120) as response:
            raw = response.read()
        if sha256(raw).hexdigest() != ENTRIES[2]:
            raise ValueError(f'Register checksum mismatch: {ENTRIES[1]}')
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != ENTRIES[2]:
        raise ValueError(f'Register checksum mismatch: {path}')
    floors = {}
    for row in csv.DictReader(raw.decode('utf-8').splitlines()):
        floor = named_floor(row['quality'])
        if row['geometry_id'] and floor:
            floors[row['geometry_id']] = max(floors.get(row['geometry_id'], 0), floor)
    return floors


def named_floor(quality):
    """The highest floor that one register entry names, or 0 when it names none."""
    if not FLOOR_WORD.search(quality):
        return 0
    return max([ORDINALS.index(word.lower()) + 1 if word else int(number)
                for word, number in FLOOR_NAMES.findall(quality)], default=0)


def parcel_ids(parcels):
    """Keep numeric IDs when possible and disambiguate by original EPFL feature ID."""
    groups = defaultdict(list)
    for index, (geometry, props) in enumerate(parcels):
        key = props['geometry_id']
        groups[key].append((props['geometry_type'] != 'building', -geometry.area, props['id'], index))
    result = [''] * len(parcels)
    for key, group in groups.items():
        for rank, (_, _, feature_id, index) in enumerate(sorted(group)):
            base = f'epfl1808-{key or "unassigned"}'
            result[index] = base if key and rank == 0 else f'{base}-{feature_id.replace("/", "-")}'
    return result


def production_areas():
    """The city's production areas. The 1808 register maps no island area (research/data/survey-residuals.json)."""
    groups = defaultdict(list)
    for feature in json.loads((DATA / 'production-areas.geojson').read_text())['features']:
        if feature['properties']['areaId'] in ISLAND_AREAS:
            continue
        groups[feature['properties']['areaId']].append(project(polygonal(shape(feature['geometry']))))
    return {slug: union_all(parts) for slug, parts in sorted(groups.items())}


def area_owner(geometry, areas, *, nearest=False):
    overlaps = [(geometry.intersection(area).area, slug)
                for slug, area in areas.items() if geometry.intersects(area)]
    weight, slug = min(overlaps, key=lambda item: (-item[0], item[1]), default=(0, None))
    if weight:
        return slug
    if nearest:
        return min(areas, key=lambda slug: (geometry.distance(areas[slug]), slug))
    return None


def tile_core(x, y, zoom):
    size = 2 ** zoom

    def latitude(row):
        return degrees(atan(sinh(pi * (1 - 2 * row / size))))

    return box(x / size * 360 - 180, latitude(y + 1), (x + 1) / size * 360 - 180, latitude(y))


def osm_footprints(scope):
    extract = json.loads(check_output(['node', 'scripts/city-extract.mjs', '--with-tile-metadata'], cwd=ROOT))
    geographic_scope = transform(scope, TO_GEOGRAPHIC, interleaved=False)
    prepare(geographic_scope)
    groups = defaultdict(list)
    for item in extract['building']:
        if float(item.get('minHeight') or 0) > 0:
            continue
        core = tile_core(*item['tile'])
        # Adjacent tile buffers can contain the same building with different feature IDs.
        footprint = polygonal(shape(item['geometry'])).intersection(core)
        for part in polygon_parts(footprint):
            if geographic_scope.intersects(part):
                groups[item['id']].append(part)
    return [project(part) for parts in groups.values() for part in polygon_parts(union_all(parts))]


def local_cover(geometry, tree):
    indices = tree.query(geometry, predicate='intersects')
    return union_all([geometry.intersection(other) for other in tree.geometries.take(indices)]).area / geometry.area


@dataclass(frozen=True)
class Match:
    coverage: float
    best_share: float
    reciprocal_share: float
    persisted: bool
    direct: bool
    target: int | None


def overlap_join(parcels, modern):
    """Find direct and merged matches, keeping intersection unions for both directions."""
    tree = STRtree(modern)
    reverse = defaultdict(list)
    groups = defaultdict(list)
    candidates = []
    for geometry in parcels:
        clips = [(int(index), geometry.intersection(modern[index]))
                 for index in sorted(tree.query(geometry, predicate='intersects'))]
        clips = [(index, clip) for index, clip in clips if clip.area > 0]
        for index, clip in clips:
            reverse[index].append(clip)
        coverage = union_all([clip for _, clip in clips]).area / geometry.area
        def rank(hit):
            index, clip = hit
            mutual = clip.area / max(geometry.area, modern[index].area)
            # Prefer an unambiguous two-way match over a containing tile or survey outline.
            return mutual >= HEIGHT_MATCH, mutual >= PERSISTED, clip.area

        best = max(clips, key=rank, default=None)
        if best is None:
            candidates.append((coverage, 0., 0., None))
            continue
        index, clip = best
        share, reciprocal = clip.area / geometry.area, clip.area / modern[index].area
        candidates.append((coverage, share, reciprocal, index))
        if share >= PERSISTED:
            groups[index].append(clip)
    merged = {index for index, clips in groups.items()
              if len(clips) > 1 and union_all(clips).area / modern[index].area >= PERSISTED}
    matches = [Match(coverage, share, reciprocal,
                     share >= PERSISTED and (reciprocal >= PERSISTED or index in merged),
                     min(share, reciprocal) >= HEIGHT_MATCH, index)
               for coverage, share, reciprocal, index in candidates]
    modern_coverage = [union_all(reverse[index]).area / geometry.area
                       for index, geometry in enumerate(modern)]
    return matches, modern_coverage


def persistence(*matches):
    if any(match.persisted for match in matches):
        return 'persisted'
    return 'modified' if any(match.coverage >= PRESENT for match in matches) else 'gone'


def austrian_checks():
    sources, checks = {}, {}
    for path in sorted((DATA / 'parcel-reconciliation').glob('*.json')):
        packet = json.loads(path.read_text())
        for row in packet['observations']:
            status = row['status']
            if status not in ('match', 'changed'):
                continue
            sheet = packet['sheets'][row['sheet']]
            source_id = sheet['archiveId']
            sources[source_id] = dict(title=sheet['title'], url=sheet['record'])
            if status == 'match':
                note = row['note']
            else:
                lots = ', '.join(row['austrian'])
                note = dict(en=f'{row["observation"]} Austrian lots {lots}.',
                            it=f'{row["observationIt"]} Mappali austriaci {lots}.')
            checks[row['id']] = (source_id, status, note)
    return sources, checks


def frontage(geometry, public_space):
    outline = geometry.simplify(0.25, preserve_topology=True)
    edges = []
    for part in polygon_parts(outline):
        points = list(part.exterior.coords)
        edges.extend(LineString((a, b)) for a, b in zip(points, points[1:]) if a != b)
    left, bottom, right, top = outline.bounds
    adjacent = union_all([make_valid(clip_by_rect(item, left - 1, bottom - 1, right + 1, top + 1))
                          for item in public_space.geometries.take(public_space.query(outline, predicate='intersects'))])
    facing = [edge for edge in edges if edge.intersection(adjacent).length >= edge.length / 2]
    edge = max(facing or edges, key=lambda line: line.length)
    (ax, ay), (bx, by) = edge.coords
    ridge = round(degrees(atan2(bx - ax, by - ay)) % 180, 1) % 180
    return ridge, edge.length if facing else 0.


def inferred_storeys(geometry, neighbors, heights, base):
    nearby = []
    for index in neighbors.query(geometry.buffer(35), predicate='intersects'):
        other = neighbors.geometries[index]
        if 0.5 <= other.area / geometry.area <= 2 and not geometry.equals(other):
            nearby.append(round(heights[index] / STOREY))
    if nearby:
        storeys = round(median(nearby) - base / STOREY)
    else:
        storeys = (2 if geometry.area < 50 else 3 if geometry.area < 180 else 4) - round(base / STOREY)
    return max(1, min(6, storeys)), len(nearby)


def facade_type(geometry, height, frontage_length):
    area = geometry.area
    if area >= 800 and (height < 12.4 or frontage_length < 12):
        return 'institutional'
    if area >= 260 and height >= 12.4 and frontage_length >= 12:
        return 'palazzo'
    if area >= 125 and height >= 9.3 and frontage_length >= 6:
        return 'palazzetto'
    rectangle = geometry.minimum_rotated_rectangle
    if 0 < frontage_length <= 8 and area <= 140 and area / rectangle.area >= 0.75:
        return 'casa-a-schiera'
    return 'casa'


def storey_count(storeys):
    """'1 storey at 3.1 m' and '1 piano di 3,1 m', or '3 storeys at 3.1 m each' and '3 piani di 3,1 m'."""
    if storeys == 1:
        return '1 storey at 3.1 m', '1 piano di 3,1 m'
    return f'{storeys} storeys at 3.1 m each', f'{storeys} piani di 3,1 m'


def height_notes(evidence, samples, storeys):
    en, it = storey_count(storeys)
    if evidence:
        survey = evidence['height_source_id']
        return dict(
            en=f'Height carried back from CTRN (2007 or earlier); footprint unchanged since 1808 under the overlap rule. CTRN {survey}. Storeys estimated from eaves.',
            it=f'Altezza riportata dalla CTRN (2007 o precedente). Sagoma invariata dal 1808 secondo la regola di sovrapposizione. CTRN {survey}. Piani stimati dalla gronda.',
        )
    if samples:
        return dict(
            en=f'Height inferred from {samples} similar nearby surveyed footprint{"" if samples == 1 else "s"} with {en}.',
            it=f'Altezza desunta da {samples} {"sagoma simile vicina rilevata" if samples == 1 else "sagome simili vicine rilevate"}: {it}.',
        )
    return dict(
        en=f'Height inferred from the footprint area: {en}.',
        it=f'Altezza desunta dalla superficie in pianta: {it}.',
    )


def feature(identifier, geometry, props, area, state, evidence, neighbors, heights, public_space, check, floor=None):
    base = STOREY if props['geometry_type'] == 'sottoportico' else 0.
    raised = False
    if evidence:
        height = round(evidence['survey_height_m'], 2)
        storeys = max(1, round((height - base) / STOREY))
        samples = 0
    else:
        storeys, samples = inferred_storeys(geometry, neighbors, heights, base)
        # The floors the 1808 register names set a minimum. Under a sottoportico the public passage is the ground level.
        if floor and floor + 1 - round(base / STOREY) > storeys:
            storeys, raised = floor + 1 - round(base / STOREY), True
        height = round(base + storeys * STOREY, 2)
    ridge, front = frontage(geometry, public_space)
    grades = dict.fromkeys(ATTRIBUTES, 'C')
    sources = dict(position=[EPFL], footprint=[EPFL], height=[CTRN] if evidence else
                   [*TYPOLOGY, *([CTRN] if samples else [])], roof=[EPFL, *TYPOLOGY],
                   appearance=[EPFL, *TYPOLOGY], date=[EPFL])
    notes = height_notes(evidence, samples, storeys)
    if raised:
        sources['height'] = [EPFL, *sources['height']]
        notes = dict(
            en=f'The 1808 register names the {ORDINAL_EN[floor - 1]} floor of this parcel, so the building had at least {floor + 1} levels, {storeys} storeys at 3.1 m each above the ground or passage level. The estimate from {"similar nearby surveyed footprints" if samples else "the footprint area"} was lower.',
            it=f'Il catasto del 1808 nomina {"l’" if ORDINALS[floor - 1][0] in "aeiou" else "il "}{ORDINALS[floor - 1]} piano di questa particella: l’edificio aveva quindi almeno {floor + 1} livelli, {storeys} piani di 3,1 m sopra il piano terra o il passaggio. La stima da {"sagome simili vicine rilevate" if samples else "superficie in pianta"} era inferiore.',
        )
    if check:
        archive_id, status, observation = check
        if status == 'match':
            grades.update(footprint='A', position='B')
            sources['position'].append(archive_id)
        for attribute in ('footprint', 'date'):
            sources[attribute].append(archive_id)
        for lang in notes:
            notes[lang] += f' {observation[lang]}'
    else:
        notes['en'] += ' The 1808 outline is carried into 1846–1913 pending confirmation of the full outline on the Austrian sheets.'
        notes['it'] += ' La sagoma del 1808 è riportata al 1846–1913 in attesa di conferma dell’intero perimetro sui fogli catastali austriaci.'
    if state == 'gone':
        notes['en'] += ' The modern join leaves the removal date open.'
        notes['it'] += ' Il confronto moderno lascia aperta la data di scomparsa.'
    if front:
        notes['en'] += ' The inferred ridge follows the longest street or water frontage.'
        notes['it'] += ' Il colmo ipotizzato segue il fronte stradale o d’acqua più lungo.'
    else:
        notes['en'] += ' The inferred ridge follows the longest exterior edge.'
        notes['it'] += ' Il colmo ipotizzato segue il lato esterno più lungo.'
    notes['en'] += ' Façade type inferred from area, shape, eaves and frontage.'
    notes['it'] += ' Tipo di facciata desunto da superficie, forma, gronda e fronte.'
    if base:
        notes['en'] += ' The upper volume leaves a 3.1 m opening below.'
        notes['it'] += ' Il volume superiore lascia un passaggio di 3,1 m.'
    properties = dict(id=identifier, first=2, last=5, kind='building', height=height,
                      storeys=storeys, roof='pitched', ridge_deg=ridge,
                      type=facade_type(geometry, height, front), area=area, persistence=state,
                      grades=grades, sources=sources, note=notes)
    if base:
        properties['base'] = base
    geographic = transform(geometry, TO_GEOGRAPHIC, interleaved=False)
    coordinates = mapping(orient_polygons(set_precision(geographic, 1e-8)))
    coordinates = json.loads(json.dumps(coordinates), parse_float=lambda value: round(float(value), 8))
    return dict(type='Feature', geometry=coordinates, properties=properties)


def overlap_histogram(values):
    cuts = (0.15, 0.50, 0.80, 0.85, 0.95)
    labels = ('(0,0.15)', '[0.15,0.5)', '[0.5,0.8)', '[0.8,0.85)', '[0.85,0.95)', '[0.95,1]')
    counts = Counter(next((label for cut, label in zip(cuts, labels) if value < cut), labels[-1])
                     for value in values if value > 0)
    return {'zero': sum(value == 0 for value in values), **{label: counts[label] for label in labels}}


def modern_summary(modern, matches, reverse, areas, coverage):
    by_area = {slug: Counter(footprints=0, matched=0, new=0, outside1808Coverage=0) for slug in areas}
    for geometry, historical_share in zip(modern, reverse):
        owner = area_owner(geometry, areas)
        assert owner is not None
        counts = by_area[owner]
        counts['footprints'] += 1
        if historical_share >= PRESENT:
            counts['matched'] += 1
        elif owner != 'giudecca' and local_cover(geometry, coverage) >= 0.5:
            counts['new'] += 1
        else:
            counts['outside1808Coverage'] += 1
    return dict(
        byArea=by_area,
        historicalByPersistence=Counter(persistence(match) for match in matches),
        historicalWithDirectMatch=sum(match.direct for match in matches),
        historicalCoverage=overlap_histogram([match.coverage for match in matches]),
        bestMutualOverlap=overlap_histogram([min(match.best_share, match.reciprocal_share) for match in matches]),
    )


def build(epfl_features, source):
    areas = production_areas()
    scope = union_all(list(areas.values()))
    prepare(scope)
    historical, open_space, fronts = [], [], []
    for item in epfl_features:
        props = item['properties']
        geometry = polygonal(project(shape(item['geometry'])))
        if geometry.is_empty:
            raise ValueError(f'Empty EPFL footprint: {props["id"]}')
        if props['geometry_type'] in ('building', 'sottoportico'):
            historical.append((geometry, props))
        else:
            open_space.append(geometry)
            if props['geometry_type'] in ('street', 'water'):
                fronts.append(geometry.buffer(1))
    geometry = [footprint for footprint, _ in historical]
    identifiers = parcel_ids(historical)
    def scope_overlap(item):
        return scope.covers(item) or (scope.intersects(item) and item.intersection(scope).area > 0)

    osm = [footprint for footprint in osm_footprints(scope) if scope_overlap(footprint)]
    survey = [(polygonal(footprint), evidence) for footprint, evidence in survey_records(project)]
    survey = [(footprint, evidence) for footprint, evidence in survey if scope_overlap(footprint)]
    ctrn = [footprint for footprint, _ in survey]
    osm_matches, osm_reverse = overlap_join(geometry, osm)
    ctrn_matches, ctrn_reverse = overlap_join(geometry, ctrn)
    # Only near-equal CTRN outlines qualify for a direct height carry-back.
    measured = {index: survey[match.target][1] for index, match in enumerate(ctrn_matches)
                if match.direct and survey[match.target][1]['survey_height_m'] >=
                (2 * STOREY if historical[index][1]['geometry_type'] == 'sottoportico' else 2)}
    # Weaker two-way matches inform the local storey distribution without supplying a parcel's eaves.
    neighbor_indices = [index for index, match in enumerate(ctrn_matches)
                        if match.best_share >= 0.65 and match.reciprocal_share >= 0.50
                        and historical[index][1]['geometry_type'] == 'building']
    neighbors = STRtree([geometry[index] for index in neighbor_indices])
    heights = [survey[ctrn_matches[index].target][1]['survey_height_m'] for index in neighbor_indices]
    frontage_tree = STRtree(fronts)
    check_sources, checks = austrian_checks()
    floors = register_floors()
    source_catalogue = {
        EPFL: dict(title=source['credit'], url=source['doi'], license=source['license'], sha256=source['sha256']),
        OSM: dict(title='OpenStreetMap contributors', url='https://www.openstreetmap.org/copyright'),
        CTRN: dict(title='ARPAV Edifici', url='https://gaia.arpa.veneto.it/layers/geonode:v_edifici'),
        TYPOLOGY[0]: dict(title='Egle R. Trincanato, Venezia minore (1948), English guide catalogue',
                          url='https://archive.org/details/guidetovenetiand0000trin'),
        TYPOLOGY[1]: dict(title='Giorgio Gianighian and Paola Pavanini, Dietro i palazzi (1984)',
                          url='https://openlibrary.org/books/OL43748883M'),
        **check_sources,
    }
    result = []
    epfl_counts = {slug: Counter(building=0, sottoportico=0) for slug in areas}
    height_source = Counter(ctrn=0, neighbor=0, register=0, typology=0)
    register_raised = Counter()
    area_counts = {slug: 0 for slug in areas}
    persistence_counts = Counter(persisted=0, modified=0, gone=0)
    grades = {attribute: Counter() for attribute in ATTRIBUTES}
    for index, (footprint, props) in enumerate(historical):
        area = area_owner(footprint, areas, nearest=True)
        epfl_counts[area][props['geometry_type']] += 1
        if area == 'giudecca':
            continue
        state = persistence(osm_matches[index], ctrn_matches[index])
        item = feature(identifiers[index], footprint, props, area, state, measured.get(index),
                       neighbors, heights, frontage_tree, checks.get(props['id']), floors.get(str(props['geometry_id'])))
        result.append(item)
        properties = item['properties']
        sources = properties['sources']['height']
        height_source['ctrn' if sources == [CTRN] else 'register' if sources[0] == EPFL else
                      'neighbor' if CTRN in sources else 'typology'] += 1
        if sources[0] == EPFL:
            register_raised[area] += 1
        area_counts[area] += 1
        persistence_counts[state] += 1
        for attribute, grade in properties['grades'].items():
            grades[attribute][grade] += 1
    historic_coverage = STRtree([*geometry, *open_space])
    modern = {
        OSM: modern_summary(osm, osm_matches, osm_reverse, areas, historic_coverage),
        CTRN: modern_summary(ctrn, ctrn_matches, ctrn_reverse, areas, historic_coverage),
    }
    totals = [item['properties']['height'] for item in result]
    summary = dict(
        features=len(result), byArea=area_counts, byPersistence=persistence_counts,
        byHeightSource=height_source, byGrade=grades, inputByArea=epfl_counts, modern=modern,
        neighborHeightAnchors=len(neighbor_indices), registerFloorMinimumByArea=dict(sorted(register_raised.items())),
        heightMeters=dict(min=min(totals), median=median(totals), max=max(totals)),
    )
    return dict(type='FeatureCollection', features=sorted(result, key=lambda row: row['properties']['id']),
                sources=source_catalogue), summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=CACHE, help='Use this path for the verified EPFL download')
    parser.add_argument('--output', type=Path, default=OUTPUT, help='Write both outputs to this directory')
    args = parser.parse_args()
    source = json.loads((ROOT / 'public/cadastre/source.json').read_text())
    collection, summary = build(read_epfl(args.cache, source), source)
    encoded = json.dumps(collection, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    compressed = gzip.compress(encoded, mtime=0)
    summary['gzipBytes'] = len(compressed)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / FILENAME).write_bytes(compressed)
    (args.output / 'parcels-1846-summary.json').write_text(json.dumps(summary, sort_keys=True, indent=2) + '\n')
    print(f'Wrote {summary["features"]:,} features ({len(compressed):,} gzip bytes)')


if __name__ == '__main__':
    main()
