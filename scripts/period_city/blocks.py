"""Build early city block groups and roof units from the 1808 register and dated evidence."""

import argparse
from collections import Counter, defaultdict
import csv
import gzip
from hashlib import sha256
from importlib import import_module
from io import StringIO
import json
from math import isfinite
from pathlib import Path
from statistics import median

from shapely import STRtree, normalize, orient_polygons, set_precision, transform, union_all
from shapely.geometry import Point, Polygon, mapping, shape

from .parcels_1846 import (
    ATTRIBUTES, CACHE, DATA, EPFL, FILENAME, OSM, OUTPUT, ROOT, STOREY, TO_GEOGRAPHIC, TYPOLOGY,
    area_owner, frontage, parcel_ids, polygon_parts, polygonal, production_areas, project, read_epfl, records,
)
from .slots import SLOT

EDITIONS = ('1500', 'c1729')
GRID = 0.01  # Metres in UTM zone 33N.
CLOSING = 0.25
MIN_AREA = 0.25
BUILDINGS = {'building', 'sottoportico'}
BLOCK_LAND = BUILDINGS | {'courtyard'}
STREET_WATER = {'street', 'water'}
WOODCUT = 'de-barbari-1500'
UGHI = 'ughi-c1729'
CATASTICI = 'catastici-1740-study'
EVENTS = 'citywide-dated-events'
# These events date an enclosure, not the houses inside it (see each event's dateNote), so they annotate without masking.
ENCLOSURES = {'ghetto-novissimo'}
# The build reads the register on main once this module merges; a branch SHA would not survive a rebase.
SOURCE_PAGE = 'https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/main'
PERIOD_SOURCES = {
    WOODCUT: dict(title='Jacopo de’ Barbari, View of Venice (1500)', url='https://www.clevelandart.org/art/1949.565'),
    UGHI: dict(title='Lodovico Ughi, Iconografica Rappresentatione (c. 1729)', url='https://www.loc.gov/item/2006629148/'),
    CATASTICI: dict(title='Study of the 1740 land register linkage', url='https://doi.org/10.1017/chr.2025.10014'),
    EVENTS: dict(title='Atlas register of dated changes', url=f'{SOURCE_PAGE}/research/data/period-city/events.json'),
}
WOODCUT_FIT = {
    'cannaregio': ('Western regional held-out P90 665 m. The northern fringe lacks an independent fit.',
                   'P90 regionale a ovest 665 m. Nessuna verifica indipendente sul margine nord.'),
    'castello': ('Eastern regional held-out P90 1,567 m.',
                 'P90 regionale a est 1.567 m.'),
    'dorsoduro': ('Western regional held-out P90 665 m. The published local Dorsoduro trace checks differ by 21.9–74.4 m.',
                  'P90 regionale a ovest 665 m. Scarti locali a Dorsoduro di 21,9–74,4 m.'),
    'san-marco': ('Basin regional held-out P90 164 m. Two Piazza checks differ by 30.19 and 30.55 m.',
                  'P90 regionale del bacino 164 m. Due verifiche in Piazza danno scarti di 30,19 e 30,55 m.'),
    'san-polo': ('Western regional held-out P90 665 m.',
                 'P90 regionale a ovest 665 m.'),
    'santa-croce': ('Western regional held-out P90 665 m.',
                    'P90 regionale a ovest 665 m.'),
    'giudecca': ('Placed using Ughi’s later canal mouths. There is no independent local woodcut check.',
                 'Collocazione secondo gli sbocchi dei rii nella pianta più tarda di Ughi. Mancano verifiche locali indipendenti.'),
}
UGHI_FIT = {
    'cannaregio': ('Three northwestern checks differ by 29.9–50.1 m.',
                   'Tre verifiche a nord-ovest danno scarti di 29,9–50,1 m.'),
    'castello': ('The San Pietro check differs by 39.24 m.', 'Scarto di 39,24 m nel riscontro di San Pietro.'),
    'dorsoduro': ('Local checks at Accademia and Salute differ by 34.9 and 11.5 m. Santa Marta checks differ by 11.6–26.2 m.',
                  'Scarti locali di 34,9 e 11,5 m all’Accademia e alla Salute e di 11,6–26,2 m a Santa Marta.'),
    'san-marco': ('Local P90 is 16.52 m at the Piazza and 14.36 m at San Giorgio.',
                  'P90 locale di 16,52 m presso la Piazza e 14,36 m a San Giorgio.'),
    'san-polo': ('Rialto market local held-out P90 is 17.1 m.',
                 'P90 locale di 17,1 m sui punti di verifica del mercato di Rialto.'),
    'santa-croce': ('Two nearby checks differ by 8.3 and 14.8 m, and a western check by 40.1 m.',
                    'Due verifiche vicine danno scarti di 8,3 e 14,8 m, una a ovest di 40,1 m.'),
    'giudecca': ('Nearby checks differ by 2–20 m, reaching 47 m at the rear San Biagio mouth.',
                 'Scarti vicini di 2–20 m, fino a 47 m allo sbocco interno di San Biagio.'),
}


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def metric(geometry):
    return set_precision(polygonal(project(shape(geometry))), GRID)


def compact(geometry):
    return [part for part in polygon_parts(geometry) if part.area >= MIN_AREA]


def stable_id(geometry):
    return sha256(normalize(geometry).wkb).hexdigest()[:16]


def geometry_refs(event, slot, epfl, osm, repository):
    for ref in event['geometryRef']:
        role = ref['role']
        if role == 'site':
            continue
        if ref['type'] == 'polygon':
            yield role, 'reclaimed', set_precision(project(Polygon(ref['coordinates'])), GRID)
        if ref['type'] == 'epfl-1808':
            for item in ref['features']:
                yield role, *epfl[item['id']]
        if ref['type'] == 'osm':
            for key in ('ways', 'relations'):
                for identifier in ref.get(key, []):
                    geometry = osm.get(f'{key[:-1]}/{identifier}')
                    if geometry is not None:
                        yield role, OSM, geometry
        if ref['type'] == 'repo':
            for identifier in ref['ids']:
                candidates = repository.get((ref['file'], identifier), [])
                if len(candidates) > 1:
                    dated = [(props, geom) for props, geom in candidates
                             if props.get('first', slot) <= slot <= props.get('last', slot)]
                    candidates = dated or candidates
                for properties, geometry in candidates:
                    yield role, properties.get('kind'), geometry


def edition_events(events, slot, epfl, osm, repository):
    """Resolve a dated state only where the source actually bounds the land or the mass."""
    masks, retained, drawn, unresolved = {}, {}, {}, []
    for event in events:
        kind, identifier = event['kind'], event['id']
        before = slot in event['effect']['before']
        if kind in {'bridge', 'quay', 'street-cut'}:
            continue
        if kind in {'construction', 'canal-fill'} and event['earliest'] > 1809:
            continue
        refs = list(geometry_refs(event, slot, epfl, osm, repository))

        def polygons(roles, kinds):
            return union_all([g for role, tag, g in refs if role in roles and tag in kinds and g.area], grid_size=GRID)

        if kind == 'canal-fill' and before:
            mask = polygons({'before', 'both'}, {'water', 'reclaimed'})
            if mask.is_empty:
                # A current street gives a course but no measured historic width.
                mask = union_all([g.buffer(2, cap_style='flat') for role, tag, g in refs
                                  if role == 'after' and tag == OSM and g.geom_type == 'LineString'], grid_size=GRID)
            masks[identifier] = mask
        elif kind == 'reclamation' and before:
            water = polygons({'before', 'both'}, {'water'})
            after = polygons({'after', 'both'}, {'garden', 'land', 'reclaimed', 'rail'})
            if not water.is_empty and not after.is_empty:
                masks[identifier] = water.intersection(after)
            else:
                # With no prior shoreline, only an explicitly bounded patch can be treated as fill.
                masks[identifier] = polygons({'after', 'both'}, {'reclaimed'})
        elif kind == 'construction':
            footprint = polygons({'after', 'both'}, BLOCK_LAND | {OSM})
            if before and identifier not in ENCLOSURES:
                masks[identifier] = footprint
                predecessor = polygons({'before'}, {'block'})
                if not predecessor.is_empty:
                    drawn[identifier] = predecessor
            elif not footprint.is_empty:
                retained[identifier] = footprint
        elif kind in {'demolition', 'canal-cut'} and before:
            footprint = polygons({'before'}, BLOCK_LAND | {'block'})
            if not footprint.is_empty:
                retained[identifier] = footprint
            if kind == 'demolition':
                # Only a mapped predecessor building can supply a missing 1808 mass.
                predecessor = polygons({'before'}, {'block'})
                if not predecessor.is_empty:
                    drawn[identifier] = predecessor
                if footprint.is_empty and event['earliest'] <= 1834:
                    unresolved.append(identifier)
        if identifier in masks and masks[identifier].is_empty:
            del masks[identifier]
            unresolved.append(identifier)
    return masks, retained, drawn, sorted(unresolved)


def load_packets(source_catalogue):
    repository, traces = defaultdict(list), []
    paths = [ROOT / 'public/city/revisions.geojson', *sorted((DATA / 'district-work').glob('*.json'))]
    for path in paths:
        packet = read(path)
        name = path.relative_to(ROOT).as_posix()
        for row in packet.get('features', []):
            if row.get('type') != 'Feature' or not row.get('geometry'):
                continue
            props = row['properties']
            identifier = props.get('id')
            if not identifier:
                continue
            raw = shape(row['geometry'])
            geom = metric(row['geometry']) if raw.geom_type in {'Polygon', 'MultiPolygon'} else project(raw)
            if geom.is_empty:
                continue
            repository[(name, identifier)].append((props, geom))
            if props.get('kind') != 'block' or props['first'] > 1:
                continue
            source_ids = props.get('geometrySourceIds', props.get('sourceIds', []))
            for key in source_ids:
                if key in packet.get('sources', {}):
                    source_catalogue.setdefault(key, packet['sources'][key])
            traces.append((packet['area'], props, geom, [key for key in source_ids if key in source_catalogue]))
    return repository, traces


def geojson(geometry, properties):
    geographic = transform(geometry, TO_GEOGRAPHIC, interleaved=False)
    # Normalize before orienting so ring ordering and starting vertices survive input order changes.
    geometry = orient_polygons(normalize(set_precision(geographic, 1e-8)))
    coordinates = mapping(geometry)
    coordinates = json.loads(json.dumps(coordinates), parse_float=lambda value: round(float(value), 8))
    return dict(type='Feature', geometry=coordinates, properties=properties)


def block_properties(identifier, area, slot, events, sources, trace_ids, *, proxy):
    period = WOODCUT if slot == 0 else UGHI
    geometry_sources = sorted({period, *sources, *([EVENTS] if events else [])})
    grades = dict.fromkeys(ATTRIBUTES, 'C')
    fit_en, fit_it = (WOODCUT_FIT if slot == 0 else UGHI_FIT)[area]
    if slot == 1:
        fit_en = f'Ughi sheet held-out P90 68 m. {fit_en}'
        fit_it = f'P90 di 68 m sui punti di verifica della pianta di Ughi. {fit_it}'
    if proxy:
        en = 'Period trace of a built group. Height and ridge are inferred at group scale. Internal building divisions are unknown.'
        it = 'Tracciato d’epoca di un gruppo edificato. Altezza e colmo sono desunti alla scala del gruppo. Le divisioni interne sono ignote.'
    else:
        en = 'Inferred block outline carried back from 1808. Height and roof fields summarize the roof units.'
        it = 'Contorno dell’isolato desunto dal catasto del 1808. Altezza e copertura riassumono le singole unità di tetto.'
    return dict(id=identifier, block_id=identifier, first=slot, last=slot, kind='block-group',
                type='block-group', area=area, events=sorted(events), traces=sorted(trace_ids), grades=grades,
                sources=dict(position=geometry_sources, footprint=geometry_sources,
                             height=TYPOLOGY, roof=sorted({*geometry_sources, *TYPOLOGY}), appearance=TYPOLOGY,
                             date=geometry_sources),
                note=dict(en=f'{en} {fit_en}', it=f'{it} {fit_it}'))


def roof_properties(block, parcel, ridge, facing, events):
    identifier, slot = block['id'], block['first']
    storeys = parcel['storeys']
    reduction = slot == 0 and storeys > 2 and parcel['type'] != 'institutional'
    height = round(parcel['height'] - (STOREY if reduction else 0), 2)
    basis = (
        ('Two storeys or fewer and large institutional massing keep the 1808 estimate. '
         'Other 1500 housing is modeled one 3.1 m storey lower.',
         'Gli edifici fino a due piani e i grandi volumi istituzionali mantengono la stima del 1808. '
         'Le altre abitazioni del 1500 sono ridotte di un piano di 3,1 m.')
        if slot == 0 else
        ('The eaves estimate is carried back from the 1808 parcel baseline.',
         'La stima della gronda è ripresa dal modello particellare del 1808.')
    )
    roof_en = 'The ridge follows the parcel or block frontage.' if facing else 'The longest exterior edge is the ridge proxy.'
    roof_it = 'Il colmo segue il fronte della particella o dell’isolato.' if facing else 'Il lato esterno più lungo suggerisce il colmo.'
    sources = {key: list(values) for key, values in parcel['sources'].items()}
    footprint = [EPFL, *([EVENTS] if events else [])]
    sources.update(position=footprint, footprint=footprint,
                   date=[key for key in block['sources']['date'] if key != EVENTS or events])
    sources['height'] = sorted({*sources['height'], *TYPOLOGY})
    props = dict(id=f'roof-{parcel["id"]}-{identifier}', block_id=identifier, first=slot, last=slot,
                 kind='roof-unit', height=height, storeys=storeys - int(reduction), roof=parcel['roof'],
                 ridge_deg=ridge, type=parcel['type'], area=block['area'], events=events,
                 grades=dict.fromkeys(ATTRIBUTES, 'C'), sources=sources,
                 note=dict(en=f'Roof subdivision follows 1808 parcels; period subdivision unknown. {basis[0]} {roof_en}',
                           it=f'Le unità di tetto seguono le particelle del 1808. La suddivisione storica è ignota. {basis[1]} {roof_it}'))
    if 'base' in parcel:
        props['base'] = parcel['base']
    return props


def count_catastici(text, by_number):
    """Count linked register rows once per edition, discarding all item-level linkage."""
    parse_numbers = import_module('scripts.check-catastici-linkage').parse_numbers
    counts = Counter()
    for row in csv.DictReader(StringIO(text), delimiter='\t'):
        if not row['x'] or not row['y']:
            continue
        x, y = float(row['x']), float(row['y'])
        if not (isfinite(x) and isfinite(y)):
            continue
        point = Point(x, y)
        candidates = ((geometry.distance(point), block_id)
                      for number in parse_numbers(row['id_napo'].strip())
                      for geometry, block_id in by_number.get(number, ()))
        distance, block_id = min(candidates, default=(float('inf'), ''))
        if distance <= 1:
            counts[block_id] += 1
    return counts


def build(epfl_features, parcel_features, sources, catastici):
    areas = production_areas()
    epfl, buildings, parcel_numbers, open_space = {}, [], {}, []
    for row in epfl_features:
        props = row['properties']
        raw = polygonal(project(shape(row['geometry'])))
        geom = set_precision(raw, GRID)
        kind = props['geometry_type']
        epfl[props['id']] = (kind, geom)
        if kind in BUILDINGS:
            buildings.append((raw, props))
        elif kind in STREET_WATER:
            open_space.append(geom)
    for identifier, (_, props) in zip(parcel_ids(buildings), buildings):
        if props['parcel_number']:
            parcel_numbers[identifier] = props['parcel_number']
    parcels = sorted(parcel_features, key=lambda f: f['properties']['id'])
    parcels = [(metric(row['geometry']), row['properties']) for row in parcels]
    parcel_tree = STRtree([geom for geom, _ in parcels])
    public_space = union_all(open_space, grid_size=GRID)
    blocks = union_all([geom for kind, geom in epfl.values() if kind in BLOCK_LAND], grid_size=GRID)
    blocks = set_precision(blocks.buffer(CLOSING).buffer(-CLOSING), GRID).difference(public_space)
    parents = [(f'block-{stable_id(geom)}', geom, area_owner(geom, areas, nearest=True)) for geom in compact(blocks)]

    sources.update(PERIOD_SOURCES)
    repository, traces = load_packets(sources)
    giudecca_evidence = read(DATA / 'district-work/giudecca-1500-group-evidence.json')
    for area, props, geom, _ in traces:
        if area == 'giudecca':
            parents.append((f'block-{props["id"]}', geom, area))
    osm = {row['properties']['id']: (metric(row['geometry']) if row['geometry']['type'] in {'Polygon', 'MultiPolygon'}
                                    else set_precision(project(shape(row['geometry'])), GRID))
           for row in read(OUTPUT / 'blocks-osm-references.geojson')['features']}
    events = read(OUTPUT / 'events.json')['events']
    event_kinds = {row['id']: row['kind'] for row in events}
    summary, collections = {}, {}
    for edition in EDITIONS:
        slot = SLOT[edition]
        active = [(area, props, geom, ids) for area, props, geom, ids in traces if props['first'] <= slot <= props['last']]
        active_ids = {f'block-{props["id"]}' for _, props, _, _ in active}
        trace_tree = STRtree([geom for _, _, geom, _ in active])
        masks, retained, drawn, unresolved = edition_events(events, slot, epfl, osm, repository)
        # A reopened canal or removed shoreline is also a frontage candidate.
        water = [geom for key, geom in masks.items() if event_kinds[key] in {'reclamation', 'canal-fill'}]
        mask_tree = STRtree(list(masks.values()))
        retained_tree = STRtree(list(retained.values()))
        mask_keys, retained_keys = list(masks), list(retained)
        frontage_tree = STRtree([geom.buffer(1) for geom in [*open_space, *water]])
        by_area = {area: Counter(blockGroups=0, roofUnits=0, traceMatches=0) for area in areas}
        by_number, numbers_by_block = defaultdict(list), defaultdict(set)
        output, block_rows = [], []
        event_counts = Counter()
        overlaps = defaultdict(dict)
        for parent_id, parent, area in sorted(parents):
            if area == 'giudecca' and parent_id not in active_ids:
                continue
            overlapping = [mask_keys[index] for index in mask_tree.query(parent, predicate='intersects')]
            changed = {key for key in overlapping if parent.intersection(masks[key]).area > MIN_AREA}
            remainder = parent
            if overlapping:
                remainder = parent.difference(union_all([masks[key] for key in sorted(overlapping)], grid_size=GRID))
            parts = sorted(compact(remainder), key=lambda geom: (-geom.area, stable_id(geom)))
            for rank, geom in enumerate(parts):
                identifier = parent_id if rank == 0 else f'{parent_id}-{stable_id(geom)}'
                linked = changed | {retained_keys[index] for index in retained_tree.query(geom, predicate='intersects')
                                    if geom.intersection(retained_tree.geometries[index]).area > MIN_AREA}
                matches = []
                for index in sorted(trace_tree.query(geom, predicate='intersects')):
                    trace_area, props, trace, ids = active[index]
                    share = geom.intersection(trace).area / min(geom.area, trace.area)
                    if area == trace_area and share >= 0.5:
                        matches.append((props['id'], ids))
                        overlaps[props['id']][identifier] = round(share, 3)
                if area != 'giudecca':
                    candidates = (parcels[index] for index in parcel_tree.query(geom, predicate='intersects'))
                    units = sorted(candidates, key=lambda item: ('base' not in item[1], item[0].area, item[1]['id']))
                else:
                    units = []
                used = Polygon()
                roof_rows = []
                trace_ids = [key for key, _ in matches]
                trace_sources = {key for _, ids in matches for key in ids}
                props = block_properties(identifier, area, slot, linked,
                                         trace_sources | ({EPFL} if area != 'giudecca' else set()),
                                         trace_ids, proxy=area == 'giudecca')
                if area == 'giudecca' and slot == 0:
                    evidence = giudecca_evidence[parent_id.removeprefix('block-')]
                    for lang, note in props['note'].items():
                        props['note'][lang] = f'{note} {evidence["depicted"][lang]} {evidence["limits"][lang]}'
                ridge, front = frontage(geom, frontage_tree)
                for footprint, parcel in units:
                    unit = union_all(compact(footprint.intersection(geom).difference(used)), grid_size=GRID)
                    if unit.is_empty:
                        continue
                    used = used.union(unit, grid_size=GRID)
                    unit_ridge, unit_front = frontage(unit, frontage_tree)
                    if not unit_front and front:
                        unit_ridge, unit_front = ridge, front
                    # A roof cites only events whose mask clipped its parcel or whose retained footprint it overlaps.
                    # An enclosure annotates its group but dates no individual house.
                    unit_events = sorted(key for key in linked if key not in ENCLOSURES and (
                        footprint.intersection(masks[key]).area > MIN_AREA if key in masks
                        else unit.intersection(retained[key]).area > MIN_AREA))
                    roof_rows.append(geojson(unit, roof_properties(props, parcel, unit_ridge, unit_front, unit_events)))
                    if slot == 1 and (number := parcel_numbers.get(parcel['id'])):
                        by_number[number].append((unit, identifier))
                        numbers_by_block[identifier].add(number)
                if area != 'giudecca' and not roof_rows:
                    continue
                height = round(median(row['properties']['height'] for row in roof_rows), 2) if roof_rows else 2 * STOREY
                storeys = round(median(row['properties']['storeys'] for row in roof_rows)) if roof_rows else 2
                props.update(height=height, storeys=storeys, roof='pitched', ridge_deg=ridge)
                props['sources']['height'] = sorted({*TYPOLOGY, *(key for row in roof_rows
                                                                  for key in row['properties']['sources']['height'])})
                block_rows.append((geom, props))
                output.extend(roof_rows)
                event_counts.update(linked)
                by_area[area].update(blockGroups=1, roofUnits=len(roof_rows), traceMatches=bool(matches))
        if drawn:
            occupied = union_all([geom for geom, _ in block_rows], grid_size=GRID)
            for key, predecessor in sorted(drawn.items()):
                geom = union_all(compact(predecessor.difference(occupied)), grid_size=GRID)
                if geom.is_empty:
                    continue
                area = area_owner(geom, areas, nearest=True)
                matches = [(props, ids) for _, props, trace, ids in active if predecessor.equals(trace)]
                props = block_properties(f'block-before-{key}', area, slot, [key],
                                         {source for _, ids in matches for source in ids},
                                         [props['id'] for props, _ in matches], proxy=True)
                height = matches[0][0]['height'] if matches else 2 * STOREY
                props.update(height=height, storeys=round(height / STOREY), roof='pitched',
                             ridge_deg=frontage(geom, frontage_tree)[0])
                props['sources']['height'] = sorted({*TYPOLOGY, *(source for _, ids in matches for source in ids)})
                for trace_props, _ in matches:
                    overlaps[trace_props['id']][props['id']] = round(
                        geom.intersection(predecessor).area / min(geom.area, predecessor.area), 3)
                block_rows.append((geom, props))
                by_area[area].update(blockGroups=1, traceMatches=bool(matches))
                event_counts.update([key])
        counts = count_catastici(catastici, by_number) if slot == 1 else {}
        for geom, props in block_rows:
            if props['id'] in counts and len(numbers_by_block[props['id']]) > 1:
                props['catastici1740_entries'] = counts[props['id']]
                props['sources']['date'] = [*props['sources']['date'], CATASTICI]
                props['note']['en'] += ' The 1740 count links through the later register and does not date these walls.'
                props['note']['it'] += ' Il conteggio del 1740 usa il catasto posteriore e non data questi muri.'
            output.append(geojson(geom, props))
        referenced = {key for row in output for ids in row['properties']['sources'].values() for key in ids}
        collections[edition] = dict(type='FeatureCollection', features=sorted(output, key=lambda row: row['properties']['id']),
                                    sources={key: sources[key] for key in sorted(referenced)})
        summary[edition] = dict(byArea=by_area, events=dict(sorted(event_counts.items())),
                                appliedMasks=sorted(masks), unresolvedEvents=unresolved,
                                traceOverlap={props['id']: overlaps[props['id']] for _, props, _, _ in active},
                                blockGroups=len(block_rows), roofUnits=len(output) - len(block_rows))
    return collections, summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=CACHE, help='Verified EPFL source path')
    parser.add_argument('--output', type=Path, default=OUTPUT, help='Directory for all generated exports')
    args = parser.parse_args()
    source = read(ROOT / 'public/cadastre/source.json')
    with gzip.open(OUTPUT / FILENAME, 'rt', encoding='utf-8') as source_file:
        sources = json.load(source_file)['sources']
    linkage = import_module('scripts.check-catastici-linkage')
    catastici = linkage.load(linkage.CATASTICI, '491ba8e5799114cdde3d3fdde8a89c2a65aafc1e5d55632f026cb06b86f79ff0')
    collections, summary = build(read_epfl(args.cache, source), records(), sources, catastici)
    args.output.mkdir(parents=True, exist_ok=True)
    for edition, collection in collections.items():
        encoded = json.dumps(collection, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
        compressed = gzip.compress(encoded, mtime=0)
        (args.output / f'blocks-{edition}.geojson.gz').write_bytes(compressed)
        summary[edition]['gzipBytes'] = len(compressed)
        print(f'{edition}: {summary[edition]["blockGroups"]:,} blocks, {summary[edition]["roofUnits"]:,} roof units, {len(compressed):,} gzip bytes')
    (args.output / 'blocks-summary.json').write_text(json.dumps(summary, sort_keys=True, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
