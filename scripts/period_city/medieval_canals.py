"""Derive the c. 1200 and c. 1346 canal networks from the 1808 water and the dated canal fills.

A reach is a 1808 water polygon, or the course of a canal filled after the edition, inside the
edition's built ground: the dated edge widened by the 3 m that simplified it, as for the block
groups. Water wider than 20 m is left to the terrain and the dated waterways, as the research edges
leave it out, and the detailed sites keep their own footprints. A canal filled before the edition,
such as the Rio Batario, is in neither source, so it is absent. See research/notes/city/period-city-medieval-blocks.md.
"""

import argparse
import gzip
from hashlib import sha256
import json
from pathlib import Path

from shapely import set_precision, union_all
from shapely.geometry import LineString, shape

from .blocks import GRID, geometry_refs, load_packets
from .medieval_blocks import (
    CUT_KINDS, DATA, EDGE_TOLERANCE, EDGES, EDITIONS, EVENTS, OPEN_GROUND, PINNED_OSM, SOURCE_PAGE, export_sites, lonlat,
    metric, paint, polygons, read,
)
from .parcels_1846 import CACHE, OSM, ROOT, polygonal, project, read_epfl

# The research edges keep rii narrower than 20 m inside built ground (scripts/period_city/medieval_edges.py).
OPENING_M = 10
MIN_REACH_M2 = 20
SURVEY_YEAR = 1808
FILL_CORRIDOR_M = 2
# The bake looks for the 1808 water within this distance of the street on a later fill.
COURSE_REACH_M = 12
# A piece that vanishes under this inward buffer is a sliver of a bank, not a canal.
SLIVER_M = 0.5
ATTRIBUTES = ('position', 'footprint', 'height', 'roof', 'appearance', 'date')

EXCLUDED = [dict(
    id='rio-batario', earliest=1172, latest=1178,
    title=dict(en='Rio Batario', it='Rio Batario'),
    note=dict(
        en='Filled when Doge Ziani enlarged Piazza San Marco in 1172–1178, so it is open in neither edition. '
           'Neither the 1808 water nor the register of dated changes holds it.',
        it='Interrato quando il doge Ziani ampliò piazza San Marco nel 1172–1178, quindi non è aperto in nessuna delle due '
           'edizioni. Non compare né nelle acque del 1808 né nel registro dei cambiamenti datati.'),
    sources=['associazione-piazza-san-marco', 'di-lenardo-2025'],
)]

# Where the register's dates disagree, the card says so. From the dateNote and sources of research/data/period-city/events.json.
EVENT_NOTES = {
    'rio-de-la-maddalena-fill': dict(
        en='Conoscere Venezia gives 1398 and the Wikipedia list gives 1720. The two dates conflict and come from the same '
           'compiler. The Strada Nova page cites Lorenzetti for the covering in 1398. Either date leaves the canal open in '
           'both editions.',
        it='Conoscere Venezia indica il 1398 e l’elenco di Wikipedia il 1720. Le due date sono in contrasto e derivano dallo '
           'stesso compilatore. La voce Strada Nova cita Lorenzetti per la copertura nel 1398. Con entrambe le date il rio è '
           'aperto nelle due edizioni.'),
}

SOURCES = {
    'epfl-1808': dict(title='Isabella di Lenardo et al. (EPFL), Venice 1808 land register, vector edition',
                      url='https://doi.org/10.5281/zenodo.16761169'),
    'medieval-edges': dict(title='Atlas research layer: edges of built ground, parish cores and material mix, c. 1200 and c. 1346',
                           url=f'{SOURCE_PAGE}/research/data/period-city/medieval-edges.json'),
    'citywide-dated-events': dict(title='Atlas register of dated changes', url=f'{SOURCE_PAGE}/research/data/period-city/events.json'),
    'osm-maddalena': dict(title='OpenStreetMap contributors, Rio Terà de la Maddalena, way 172200633 v12 (ODbL 1.0)',
                          url='https://www.openstreetmap.org/way/172200633/history/12'),
    'associazione-piazza-san-marco': dict(title='Associazione Piazza San Marco, Piazza San Marco nel XII secolo',
                                          url='https://www.associazionepiazzasanmarco.it/storia-della-piazza/piazza-san-marco-nel-xii-secolo/57'),
    'di-lenardo-2025': dict(title='di Lenardo et al. (2025), Reconstructing Saint Mark’s Square in Venice, §3.1',
                            url='https://doi.org/10.3390/heritage8020075'),
}

WATER = dict(en='Drawn as open water in the channel colour of each water scenario.',
             it='Disegnato come acqua aperta, nel colore dei canali di ciascuno scenario idrico.')
NONE = dict(en='A canal has no height or roof.', it='Un rio non ha altezza né copertura.')
PROFILES = {
    'cadastre': dict(
        label=dict(en='Canal in the 1808 survey', it='Rio del rilievo del 1808'),
        sources=['epfl-1808', 'medieval-edges'],
        reasoning=dict(
            position=dict(
                en='The reach follows the water of the 1808 land register inside the dated edge of built ground for this '
                   'edition. Its course is carried back on the persistence of the canal. No view of this date was checked '
                   'for the reach.',
                it='Il tratto segue le acque del catasto del 1808 entro il limite datato del suolo edificato di questa '
                   'edizione. Il tracciato è riportato indietro per la persistenza del rio. Nessuna veduta di questa data è '
                   'stata verificata per il tratto.'),
            footprint=dict(
                en='The banks are those of 1808. Before the fondamente were built they may have stood elsewhere.',
                it='Le sponde sono quelle del 1808. Prima della costruzione delle fondamenta potevano trovarsi altrove.'),
            height=NONE, roof=NONE, appearance=WATER,
            date=dict(
                en='The reach is drawn because it lies within this edition’s built ground. That it was open at this date '
                   'is inferred from its 1808 course, not from a record of the reach.',
                it='Il tratto è disegnato perché si trova entro il suolo edificato di questa edizione. Che fosse aperto a '
                   'questa data è dedotto dal tracciato del 1808, non da un documento sul tratto.'))),
    'fill': dict(
        label=dict(en='Canal filled after this edition', it='Rio interrato dopo questa edizione'),
        sources=['citywide-dated-events', 'medieval-edges'],
        reasoning=dict(
            position=dict(
                en='The reach follows the course the register of dated changes gives for the filled canal: its 1808 water, '
                   'a dated plan, or the centre line of the later street on the fill.',
                it='Il tratto segue il tracciato che il registro dei cambiamenti datati indica per il rio interrato: le sue '
                   'acque del 1808, una pianta datata o l’asse della strada posteriore sull’interramento.'),
            footprint=dict(
                en='Where the register gives only the later street, the reach is 2 m either side of its centre line, as in '
                   'the 1500 block groups. No historic width was measured.',
                it='Dove il registro indica solo la strada posteriore, il tratto si estende 2 m per lato dal suo asse, come '
                   'nei gruppi del 1500. Nessuna larghezza storica è stata misurata.'),
            height=NONE, roof=NONE, appearance=WATER,
            date=dict(
                en='The date grade is the register’s grade for the fill, which closes the reach after this edition. That it '
                   'was open at this date rests on the dated edge of built ground.',
                it='Il grado della data è quello del registro per l’interramento, che chiude il tratto dopo questa edizione. '
                   'Che fosse aperto a questa data si basa sul limite datato del suolo edificato.'))),
}


def fill_course(event, epfl, osm, water, repository, named):
    """The course of a filled canal, resolved as elsewhere in the atlas, or None without one.

    A named 1808 polygon or dated plan is the reach. Otherwise a canal filled after the 1808 survey is
    the 1808 water under the present street, as in scripts/period_city/bake.py, and one filled before it
    is 2 m either side of the street, as in the 1500 block groups. 1808 water that another fill names is
    that fill's, and water that does not meet the street is not this canal, so the event has no course.
    """
    refs = list(geometry_refs(event, 0, epfl, osm, repository))
    dated = [geometry for role, tag, geometry in refs if role in {'before', 'both'} and tag in {'water', 'reclaimed'}
             and geometry.area]
    if dated:
        return union_all(dated)
    streets = [geometry for role, tag, geometry in refs if role == 'after' and tag == OSM]
    if not streets:
        return None
    if event['earliest'] > SURVEY_YEAR:
        course = union_all([geometry.buffer(COURSE_REACH_M if geometry.geom_type == 'LineString' else 3)
                            for geometry in streets])
        reach = union_all([polygon for key, polygon in water.items()
                           if polygon.intersects(course) and named.get(key, event['id']) == event['id']]).intersection(course)
        return reach if reach.intersects(union_all(streets)) else None
    return union_all([geometry.buffer(FILL_CORRIDOR_M, cap_style='flat') for geometry in streets
                      if geometry.geom_type == 'LineString'])


def cited(event):
    """The records the register cites for an event that have a link."""
    return [dict(title=record['title'], url=record['url']) for record in [event.get('primaryRecord'), *event['secondarySources']]
            if record and record.get('url')]


def epfl_refs(event):
    return [item['id'] for ref in event['geometryRef'] if ref['type'] == 'epfl-1808' and ref['role'] in {'before', 'both'}
            for item in ref['features']]


def osm_refs(event):
    return [f'way/{way}' for ref in event['geometryRef'] if ref['type'] == 'osm' and ref['role'] == 'after'
            for way in ref.get('ways', [])]


def reach_parts(geometry, land, wide, sites):
    """The canal-like part of a geometry inside built ground and outside the detailed sites."""
    piece = geometry.intersection(land).difference(wide).difference(sites)
    parts = [part for part in polygons(piece)
             if part.area >= MIN_REACH_M2 and not part.buffer(-SLIVER_M).is_empty]
    return union_all(parts) if parts else None


def build(edges, events, epfl_features, osm, repository, exported):
    zones = [(zone, metric(shape(zone['geometry']))) for zone in edges['zones']]
    water = {row['properties']['id']: set_precision(polygonal(project(shape(row['geometry']))), GRID)
             for row in epfl_features if row['properties']['geometry_type'] == 'water'}
    epfl = {row['properties']['id']: (row['properties']['geometry_type'],
                                       set_precision(polygonal(project(shape(row['geometry']))), GRID))
            for row in epfl_features}
    wide = union_all(list(water.values())).buffer(-OPENING_M).buffer(OPENING_M)
    by_id = {event['id']: event for event in events['events']}
    collections = {}
    for edition, year in EDITIONS.items():
        edge = union_all([metric(shape(edges['edges'][area][edition]['geometry'])) for area in edges['areas']])
        state = paint(edge.buffer(EDGE_TOLERANCE), zones, edition)
        land = union_all([state[name] for name in ('built', 'reclaimed') if name in state])
        # The structures, dated waterways, marshes and open precincts the early editions draw, as for the block groups.
        sites = union_all([metric(shape(site['geometry'])) for site in exported[edition]['sites']
                           if site['kind'] in CUT_KINDS or site['id'] in OPEN_GROUND])
        fills = [event for event in events['events'] if event['kind'] == 'canal-fill' and event['earliest'] > year]
        # 1808 water polygons the register assigns to a fill by name.
        named = {key: event['id'] for event in events['events'] if event['kind'] == 'canal-fill' for key in epfl_refs(event)}
        courses = {event['id']: fill_course(event, epfl, osm, water, repository, named) for event in fills}
        unresolved = sorted(key for key, course in courses.items() if course is None or course.is_empty)
        features, used = [], []
        # Canals filled after the edition, on the course the register gives. Where two courses meet, the first
        # in ID order keeps the junction, so no water has two records.
        for identifier, course in sorted(courses.items()):
            event = by_id[identifier]
            if identifier not in unresolved and used:
                course = course.difference(union_all(used))
            geometry = None if identifier in unresolved else reach_parts(course, land, wide, sites)
            if geometry is None:
                continue
            used.append(geometry)
            features.append((f'{edition}-canal-{identifier.removesuffix("-fill")}', geometry, dict(
                reach='fill', event=identifier, epfl=sorted(epfl_refs(event)), osm=sorted(osm_refs(event)))))
        consumed = union_all(used) if used else None
        for key, polygon in sorted(water.items()):
            geometry = reach_parts(polygon if consumed is None else polygon.difference(consumed), land, wide, sites)
            if geometry is None:
                continue
            features.append((f'{edition}-canal-{key.replace("/", "-")}', geometry, dict(reach='cadastre', epfl=[key], osm=[])))
        rows, area = [], 0
        for identifier, geometry, props in sorted(features, key=lambda row: row[0]):
            area += geometry.area
            event = by_id.get(props.get('event'))
            grades = dict(position='C', footprint='C', height='N', roof='N', appearance='C',
                          date=event['dateGrade'] if event else 'C')
            properties = dict(id=identifier, kind='canal', reach=props['reach'], grades=grades,
                              area_m2=round(geometry.area), epfl=props['epfl'])
            if event:
                properties['event'] = event['id']
            if props['osm']:
                properties['osm'] = props['osm']
            rows.append(dict(type='Feature', geometry=lonlat(geometry), properties=properties))
        events_used = sorted({row['properties']['event'] for row in rows if 'event' in row['properties']})
        osm_used = sorted({way for row in rows for way in row['properties'].get('osm', [])})
        sources = dict(SOURCES, **{f'osm-{way.replace("/", "-")}': dict(
            title=f'OpenStreetMap contributors, {way} (ODbL 1.0)', url=f'https://www.openstreetmap.org/{way}')
            for way in osm_used if way != 'way/172200633'})
        register = {key: dict(title=by_id[key]['title'], earliest=by_id[key]['earliest'], latest=by_id[key]['latest'],
                              dateGrade=by_id[key]['dateGrade'], sources=cited(by_id[key]),
                              **({'note': EVENT_NOTES[key]} if key in EVENT_NOTES else {})) for key in events_used}
        collections[edition] = dict(
            type='FeatureCollection', edition=edition, method='research/notes/city/period-city-medieval-blocks.md',
            sources=dict(sorted(sources.items())), profiles=PROFILES, events=register,
            excluded=EXCLUDED, unresolvedEvents=sorted(unresolved), features=rows,
            summary=dict(reaches=len(rows), areaM2=round(area),
                         fillReaches=sum(1 for row in rows if row['properties']['reach'] == 'fill')))
    return collections


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=CACHE, help='Verified EPFL source path')
    parser.add_argument('--output', type=Path, default=DATA, help='Directory for the generated exports')
    args = parser.parse_args()
    source = read(ROOT / 'public/cadastre/source.json')
    osm = {row['properties']['id']: (metric(shape(row['geometry'])) if row['geometry']['type'] in {'Polygon', 'MultiPolygon'}
                                    else set_precision(project(shape(row['geometry'])), GRID))
           for row in read(DATA / 'blocks-osm-references.geojson')['features']}
    for key, pinned in PINNED_OSM.items():
        osm[key] = set_precision(project(LineString(pinned['coordinates'])), GRID)
    for key, way in read(DATA / 'event-ways.json')['ways'].items():
        osm[f'way/{key}'] = set_precision(polygonal(project(shape(way['geometry']))) if way['geometry']['type'] == 'Polygon'
                                          else project(shape(way['geometry'])), GRID)
    repository, _ = load_packets({})
    exported = export_sites()
    collections = build(read(EDGES), read(EVENTS), read_epfl(args.cache, source), osm, repository, exported)
    args.output.mkdir(parents=True, exist_ok=True)
    for edition, collection in collections.items():
        collection['inputs'] = {
            'epfl-1808': source['sha256'],
            'medieval-edges.json': sha256(EDGES.read_bytes()).hexdigest(),
            'events.json': sha256(EVENTS.read_bytes()).hexdigest(),
            'event-ways.json': sha256((DATA / 'event-ways.json').read_bytes()).hexdigest(),
            'earlySites': sha256(json.dumps(exported[edition]['sites'], sort_keys=True).encode()).hexdigest(),
        }
        encoded = json.dumps(collection, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
        compressed = gzip.compress(encoded, compresslevel=9, mtime=0)
        (args.output / f'canals-{edition}.geojson.gz').write_bytes(compressed)
        print(f'{edition}: {collection["summary"]["reaches"]:,} reaches, {collection["summary"]["areaM2"]:,} m², '
              f'{collection["summary"]["fillReaches"]} from dated fills, {len(compressed):,} gzip bytes')


if __name__ == '__main__':
    main()
