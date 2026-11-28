"""Wire the citywide building pipelines into the city bake.

Editions 2–5 (1846–1913) replace the modern stock inside the six sestieri with the EPFL 1808
parcel volumes (data/period-city/parcels-1846.geojson.gz) and apply the dated events. Edition 6
takes the 17 September 1997 heights and edition 7 the Today height lookup. Walls with their own
evidence keep their geometry and properties. docs/period-city.md lists every override.
"""

import ast
from collections import defaultdict
import csv
import gzip
from hashlib import sha256
import json
from math import atan, degrees, radians, sin, tan
from pathlib import Path
from subprocess import check_output
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

from shapely import STRtree, box, make_valid, union_all
from shapely.geometry import LineString, Point, Polygon, shape

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'data' / 'period-city'
CACHE = ROOT / '.cache'
EVIDENCE = DATA / 'tile-evidence.json'
SURFACES = DATA / 'event-surfaces.json'
OVERRIDES = DATA / 'bake-overrides.json'

PARCEL_EDITIONS = (2, 3, 4, 5)
PARCEL_SOURCE = 'epfl-1808-parcels'
MODERN_SOURCES = {6: 'period-city-1997', 7: 'period-city-today'}
PERSISTED_SOURCE = 'period-city-persisted'
EVENT_SOURCE = 'period-city-event'
PIPELINE_SOURCES = {PARCEL_SOURCE, PERSISTED_SOURCE, EVENT_SOURCE, *MODERN_SOURCES.values()}
STOCK_SOURCE = 'atlas-modern-massing'
SESTIERI = {'Cannaregio', 'Castello', 'Dorsoduro', 'San Marco', 'San Polo', 'Santa Croce'}
ATTRIBUTES = ('position', 'footprint', 'height', 'roof', 'appearance', 'date')
MIN_AREA = 18
PARCEL_MIN_AREA = 4
# A stock outline replaced by parcels must lie mostly on land mapped by the 1808 register.
REGISTER_SHARE = 0.5
# A modern component inside a church parcel stands for part of that church.
CHURCH_SHARE = 0.6
# The storey rule of the parcel pipeline describes housing. A modern component at least this tall
# that lies inside one 1808 parcel, or a slender tower, keeps its Today height instead.
MONUMENT_HEIGHT = 20
TOWER_AREA = 160
# Register qualities of churches, bell towers and chapels. The atlas draws no house façade on them.
RELIGIOUS = {
    'CHIESA': ('church', 'chiesa'), 'CAMPANILE': ('bell tower', 'campanile'), 'ORATORIO': ('oratory', 'oratorio'),
    'CAPPELLA': ('chapel', 'cappella'), 'TORRE': ('tower', 'torre'), 'ANDITO DI CHIESA': ('church passage', 'andito di chiesa'),
    'SACRESTIA DI ORATORIO': ('oratory sacristy', 'sacrestia di oratorio'),
}
ENTRIES = ('epfl-1808-entries.csv', 'https://raw.githubusercontent.com/epfl-timemachine/venice-1808-landregister/'
           '15dafe2f9d72bbcc4b6bec59f54ea1b95fa5c717/venice_1808_landregister_textual_entries.csv',
           '846f009f02493807ab504acd0ffc239cc7ceb0127beccf412ac1aa9828021f31')
# Pipeline source IDs that the atlas source registry (src/evidence-sources.js) already holds.
REGISTRY = {
    'epfl-1808': 'cadastre-1808', 'trincanato-venezia-minore-1948': 'trincanato-housing',
    'gianighian-pavanini-dietro-i-palazzi-1984': 'gianighian-pavanini-housing', 'arpav-ctrn-edifici': 'arpav-ctrn-edifici',
    'ASVE_MA_003280': 'dorsoduro-vi', 'openstreetmap': 'today', 'osm-openfreemap-2026-11-15': 'today',
    'osm-2026-11-15-tags': 'today', 'aima-1996-08': 'mase-orthophoto-1994-1998', 'junghans-a2-a3': 'junghans-a2-a3',
    'trincanato-housing': 'trincanato-housing',
}
EVENT_REFERENCE = 'period-city-event-'
REFERENCES = {
    'ASVE_MA_003229': ('Austrian cadastre, San Marco II', 'Catasto austriaco, San Marco II'),
    'mase-1998-07-09': ('MASE colour orthophoto, 9 July 1998', 'Ortofoto a colori MASE, 9 luglio 1998'),
    'people-mover-piazzale-roma': ('People Mover, Piazzale Roma station', 'People Mover, stazione di Piazzale Roma'),
    'people-mover-tronchetto': ('People Mover, Tronchetto station', 'People Mover, stazione del Tronchetto'),
}
# Façade types of the modern height pipeline, mapped onto src/facade-types.js. 'none' draws no type façade.
MODERN_FACADES = {'casa': 'casa', 'palazzo': 'palazzo', 'industrial': 'industrial', 'commercial': 'institutional',
                  'pavilion': 'none', 'church': 'none', 'tower': 'none'}
TODAY_NOTES = {
    'arpav-ctrn-edifici': (
        'A CTRN survey polygon that matches this outline supplies the eaves elevation. The survey dates from 2007 or earlier with later updates, so the measurement carried forward to Today is graded C.',
        'Un poligono del rilievo CTRN corrispondente a questa sagoma fornisce la quota di gronda. Il rilievo risale al 2007 o prima, con aggiornamenti successivi: la misura riportata a oggi ha grado C.'),
    'osm-height': (
        'An explicit OpenStreetMap height on a matching outline supplies the height. OpenStreetMap usually measures from the ground and can include the roof, so the value is graded C.',
        'Un’altezza esplicita di OpenStreetMap su una sagoma corrispondente fornisce l’altezza. OpenStreetMap misura di solito dal suolo e può includere il tetto: il valore ha grado C.'),
    'osm-levels': (
        'The OpenStreetMap storey count is converted at 3.77 m per storey, calibrated on 134 surveyed buildings. Twenty-six held-out buildings give a mean error of 1.85 m.',
        'Il numero di piani di OpenStreetMap è convertito a 3,77 m per piano, tarati su 134 edifici rilevati. Ventisei edifici di controllo danno un errore medio di 1,85 m.'),
    'ctrn-block-median': (
        'The height is the median surveyed eaves of the matched neighbours in the same block.',
        'L’altezza è la mediana delle gronde rilevate degli edifici vicini dello stesso isolato.'),
    'ctrn-type-median': (
        'No neighbour in the block has a survey match, so the height is the median surveyed eaves for this building type and area.',
        'Nessun edificio dell’isolato ha un riscontro nel rilievo: l’altezza è la mediana delle gronde rilevate per questo tipo edilizio e questa zona.'),
    'osm-render-height': (
        'The height pipeline has only a neighbourhood median for this tall component. The atlas keeps the height that the OpenStreetMap extract renders from its tags, capped at 38 m as in the earlier massing.',
        'Per questo elemento alto la pipeline delle altezze dispone solo di una mediana di zona. L’atlante mantiene l’altezza che l’estratto OpenStreetMap ricava dai suoi attributi, limitata a 38 m come nel modello precedente.'),
}
MEDIANS = ('ctrn-block-median', 'ctrn-type-median')


def modern_facade(kind, method):
    """A tall component kept at its tagged height is usually a church or tower. Only a palace keeps a type façade."""
    if method == 'osm-render-height':
        return 'palazzo' if kind == 'palazzo' else 'none'
    return MODERN_FACADES[kind]


def today_row(today, identifier, stock_height):
    """The Today estimate, or the tagged extract height of a tall monument where the pipeline has only a median."""
    row = today[identifier]
    if row['source'] in MEDIANS and stock_height >= MONUMENT_HEIGHT:
        return dict(row, height=stock_height, source='osm-render-height')
    return row


def pinned(name, url, digest):
    path = CACHE / name
    if not path.exists():
        with urlopen(url, timeout=120) as response:
            raw = response.read()
        if sha256(raw).hexdigest() != digest:
            raise ValueError(f'Checksum mismatch: {url}')
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    raw = path.read_bytes()
    if sha256(raw).hexdigest() != digest:
        raise ValueError(f'Checksum mismatch: {path}')
    return raw


def tone(identifier):
    return int(sha256(identifier.encode()).hexdigest()[:8], 16) % 6


def geometry_id(parcel_id):
    part = parcel_id.split('-')[1]
    return part if part.isdigit() else None


def ridge_bearing(lon, lat, grid_bearing):
    """Convert a UTM 33N grid bearing to a true bearing for the Mercator roof frame."""
    convergence = degrees(atan(tan(radians(lon - 15)) * sin(radians(lat))))
    return round((grid_bearing + convergence) % 180, 1)


def cells(geometry, size=250):
    """Split a large polygonal surface into local pieces for cheap spatial differences."""
    if geometry.is_empty:
        return []
    west, south, east, north = geometry.bounds
    pieces = []
    x = west
    while x < east:
        y = south
        while y < north:
            piece = geometry.intersection(box(x, y, x + size, y + size))
            pieces.extend(part for part in polygons(piece))
            y += size
        x += size
    return pieces


def polygons(geometry):
    if geometry.geom_type == 'Polygon':
        if not geometry.is_empty:
            yield geometry
    elif hasattr(geometry, 'geoms'):
        for part in geometry.geoms:
            yield from polygons(part)


def substantial(geometry, minimum=MIN_AREA):
    """Drop slivers left by cuts. Keep parts of at least the minimum area and wider than about a metre."""
    return [part for part in polygons(geometry) if part.area >= minimum and not part.buffer(-0.5).is_empty]


class Context:
    def __init__(self, project, geographic):
        self.project = project
        self.geographic = geographic
        self.events = {event['id']: event for event in json.loads((DATA / 'events.json').read_text())['events']}
        self.ways = json.loads((DATA / 'event-ways.json').read_text())['ways']
        source = json.loads((ROOT / 'public/cadastre/source.json').read_text())
        epfl = json.loads(pinned('epfl-1808.geojson', source['source'], source['sha256']))['features']
        self.epfl = {item['properties']['id']: (item['properties']['geometry_type'],
                                               make_valid(project(shape(item['geometry'])))) for item in epfl}
        self.register_land = union_all([geometry for kind, geometry in self.epfl.values() if kind != 'water'])
        self.register_tree = STRtree(cells(self.register_land))
        self.register_cells = list(self.register_tree.geometries)
        self.epfl_water = [geometry for kind, geometry in self.epfl.values() if kind == 'water']
        qualities = defaultdict(set)
        for row in csv.DictReader(pinned(*ENTRIES).decode('utf-8').splitlines()):
            if row['geometry_id'] and row['qualities'].startswith('['):
                qualities[row['geometry_id']].update(ast.literal_eval(row['qualities']))
        self.religious = {gid: sorted(values & RELIGIOUS.keys()) for gid, values in qualities.items() if values & RELIGIOUS.keys()}
        areas = json.loads((ROOT / 'data/production-areas.geojson').read_text())['features']
        self.coverage = union_all([project(shape(item['geometry'])) for item in areas
                                   if item['properties']['name'] in SESTIERI])
        water = json.loads(check_output(['node', str(ROOT / 'scripts/modern-water.mjs')]))['water']
        self.modern_water = union_all([make_valid(project(shape(geometry))) for geometry in water])

    def way(self, identifier):
        return self.project(shape(self.ways[str(identifier)]['geometry']))

    def register_share(self, geometry):
        cover = sum(geometry.intersection(self.register_cells[i]).area
                    for i in self.register_tree.query(geometry, predicate='intersects'))
        return cover / geometry.area if geometry.area else 0

    def slots(self, event_id, state):
        return set(self.events[event_id]['effect'][state])


def event_record(context, event_id, surface_id, kind, first, last, note):
    event = context.events[event_id]
    primary = event.get('primaryRecord') or event['secondarySources'][0]
    return dict(id=surface_id, event=event_id, kind=kind, first=first, last=last, area=event['area'][0],
                title=event['title'], earliest=event['earliest'], latest=event['latest'], dateGrade=event['dateGrade'],
                source=dict(title=primary['title'], url=primary['url']), note=note)


def event_surfaces(context, surface):
    """Dated water and land from the event list that the 1846–1913 editions need."""
    added = []
    water_note = {
        'en': 'The 1808 register maps this reach as water. The dated event list fills it after this edition, so the canal stays open here.',
        'it': 'Il catasto del 1808 indica questo tratto come acqua. L’elenco degli eventi datati ne colloca l’interramento dopo questa edizione, quindi qui il canale resta aperto.',
    }
    for event in context.events.values():
        before = set(event['effect']['before'])
        slots = sorted(before & set(PARCEL_EDITIONS))
        if event['kind'] != 'canal-fill' or not slots or event['latest'] < 1808:
            continue
        after = [context.way(way) for ref in event['geometryRef'] if ref['type'] == 'osm' and ref['role'] == 'after'
                 for way in ref.get('ways', []) if str(way) in context.ways]
        if not after:
            raise ValueError(f'No mapped course for {event["id"]}')
        course = union_all([geometry.buffer(12 if geometry.geom_type == 'LineString' else 3) for geometry in after])
        named = [context.epfl[item['id']][1] for ref in event['geometryRef'] if ref['type'] == 'epfl-1808'
                 for item in ref['features']]
        # A named 1808 polygon is the reach itself. Without one, take the 1808 water under the present street.
        reach = union_all(named) if named else union_all(
            [part for part in context.epfl_water if part.intersects(course)]).intersection(course)
        if reach.area < MIN_AREA:
            raise ValueError(f'No 1808 water on the course of {event["id"]}')
        surface(f'{event["id"]}-before', 'water', slots[0], slots[-1], reach, True)
        added.append(event_record(context, event['id'], f'{event["id"]}-before', 'water', slots[0], slots[-1], water_note))
    # The Rio Novo was cut in 1932–33 through ground that the 1808 register maps as land.
    novo = context.way(178854210).buffer(14, cap_style='flat')
    novo_land = context.modern_water.intersection(novo).intersection(context.register_land)
    surface('rio-novo-cut-before', 'land', 2, 5, novo_land)
    added.append(event_record(context, 'rio-novo-cut', 'rio-novo-cut-before', 'land', 2, 5, {
        'en': 'The Rio Novo was cut in 1932–33. Along its present course this ground is the part that the 1808 register maps as land, so it stays land before the cut.',
        'it': 'Il Rio Novo fu scavato nel 1932–33. Lungo il tracciato attuale questo terreno è la parte che il catasto del 1808 indica come terraferma, quindi prima dello scavo resta terra.'}))
    # The reopened end of the Rio de la Crea was a street from 1834–35 until 1998–2012.
    crea = context.events['rio-de-la-crea-reopened']
    reach, = (ref for ref in crea['geometryRef'] if ref['type'] == 'polygon')
    surface('rio-de-la-crea-reopened-before', 'land', 2, 6, context.project(Polygon(reach['coordinates'])))
    added.append(event_record(context, 'rio-de-la-crea-reopened', 'rio-de-la-crea-reopened-before', 'land', 2, 6, {
        'en': 'This end of the Rio de la Crea was filled in 1834–35 and reopened between 1998 and 2012, so it is a street until then.',
        'it': 'Questo tratto del Rio de la Crea fu interrato nel 1834–35 e riaperto tra il 1998 e il 2012: fino ad allora è una calle.'}))
    SURFACES.write_text(json.dumps(added, ensure_ascii=False, indent=1) + '\n')
    return [row['id'] for row in added]


def bespoke_walls(buildings):
    """Ask the atlas modules which modern stock walls carry their own treatment."""
    walls = [item['properties'] for item in buildings
             if item['properties']['tier'] == 'wall' and item['properties']['building_id'].startswith('osm-')
             and item['properties']['last'] >= 2]
    with NamedTemporaryFile('w', suffix='.json', dir=ROOT) as staging:
        json.dump(walls, staging)
        staging.flush()
        keep = json.loads(check_output(['node', str(ROOT / 'scripts/period-city-bespoke.mjs'), staging.name]))
    eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
    return {eras.index(era): rows for era, rows in keep.items()}


def variants(props):
    return props.get('ordinary_variants', [{'first': props['first'], 'last': props['last']}])


def active(props, edition):
    return any(variant['first'] <= edition <= variant['last'] for variant in variants(props))


def retire(buildings, retired):
    """Remove (building_id, edition) pairs across all tiers, like omit_stock."""
    for item in buildings:
        props = item['properties']
        editions = retired.get(props['building_id'])
        if not editions or not any(active(props, edition) for edition in editions):
            continue
        revised = []
        for variant in variants(props):
            start = variant['first']
            for edition in sorted(e for e in editions if variant['first'] <= e <= variant['last']):
                if start < edition:
                    revised.append(dict(variant, first=start, last=edition - 1))
                start = edition + 1
            if start <= variant['last']:
                revised.append(dict(variant, first=start))
        props['ordinary_variants'] = revised


class Evidence:
    """Notes and source lists that the tiles reference by key (data/period-city/tile-evidence.json)."""

    def __init__(self):
        self.records = {}
        self.keys = {}
        self.references = {}
        self.events = {}

    def key(self, prefix, kind, note, sources):
        sources = {attribute: sorted({self.source(item) for item in sources.get(attribute, [])}) for attribute in ATTRIBUTES}
        signature = json.dumps([kind, note, sources], sort_keys=True, ensure_ascii=False)
        if signature not in self.keys:
            self.keys[signature] = f'{prefix}{sum(key.startswith(prefix) for key in self.records)}'
            self.records[self.keys[signature]] = dict(kind=kind, note=note, sources=sources)
        return self.keys[signature]

    def source(self, identifier):
        if identifier in REGISTRY:
            return REGISTRY[identifier]
        # The reader registers each recorded event's source under this prefix (src/pipeline-evidence.js).
        if identifier.startswith(EVENT_REFERENCE) and identifier[len(EVENT_REFERENCE):] in self.events:
            return identifier
        if identifier not in REFERENCES:
            raise ValueError(f'Unregistered pipeline source: {identifier}')
        self.references[identifier] = identifier
        return identifier

    def event(self, record):
        primary = record.get('primaryRecord') or record['secondarySources'][0]
        self.events[record['id']] = dict(
            title=record['title'], earliest=record['earliest'], latest=record['latest'], dateGrade=record['dateGrade'],
            note={'en': record['dateNote'], 'it': record['dateNote']} if isinstance(record.get('dateNote'), str) else record.get('dateNote'),
            source=dict(title=primary['title'], url=primary['url']), inspected=bool(primary.get('inspected')))
        return record['id']

    def write(self, catalogue):
        references = {}
        for identifier in sorted(self.references):
            en, it = REFERENCES[identifier]
            url = catalogue.get(identifier)
            url = url['url'] if isinstance(url, dict) else url
            references[identifier] = dict(title={'en': en, 'it': it}, url=url)
        EVIDENCE.write_text(json.dumps(dict(
            records=self.records, references=references, events=dict(sorted(self.events.items()))),
            ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '\n')


def grades(values, **changes):
    return {f'{attribute}_grade': changes.get(attribute, values[attribute]) for attribute in ATTRIBUTES}


def materialize(buildings, identifiers):
    """Expand dated variants of the named IDs into separate runs so they can take new properties."""
    revised = []
    for item in buildings:
        props = item['properties']
        if props['building_id'] not in identifiers or 'ordinary_variants' not in props:
            revised.append(item)
            continue
        base = {key: value for key, value in props.items() if key != 'ordinary_variants'}
        revised.extend(dict(item, properties={**base, **variant}) for variant in props['ordinary_variants'])
    buildings[:] = revised


def restyle(buildings, plan):
    """Give the planned editions of each ID new properties and a new height, across all tiers."""
    materialize(buildings, set(plan))
    revised = []
    for item in buildings:
        props = item['properties']
        target = plan.get(props['building_id'])
        if not target:
            revised.append(item)
            continue
        editions, changes, height = target
        start = props['first']
        while start <= props['last']:
            inside = start in editions
            end = start
            while end + 1 <= props['last'] and (end + 1 in editions) == inside:
                end += 1
            segment = dict(props, first=start, last=end)
            if inside:
                # The pipeline evidence supersedes a district review of the placeholder massing.
                for key in ('ordinary_review', 'wall_height'):
                    segment.pop(key, None)
                tier = props['tier']
                old = props['height'] if tier == 'wall' else props['base'] - (0.95 if tier == 'ridge' else 0)
                shift = height - old
                segment['height_grade'] = changes['height_grade']
                if tier == 'wall':
                    segment.update(changes, height=height)
                else:
                    segment.update({key: value for key, value in changes.items()
                                    if key.endswith('_grade') or key in ('evidence_id', 'event_ids')},
                                   base=round(props['base'] + shift, 2), height=round(props['height'] + shift, 2))
            revised.append(dict(item, properties=segment))
            start = end + 1
    buildings[:] = revised


def modern_heights(buildings, bespoke, reviewed, special, evidence):
    """Replace the placeholder heights of 1997 and Today with the pipeline values."""
    with gzip.open(DATA / 'city-1997.geojson.gz', 'rt') as source:
        collection = json.load(source)
    city1997 = {item['id']: item['properties'] for item in collection['features']}
    with gzip.open(DATA / 'today-heights.json.gz', 'rt') as source:
        today = json.load(source)
    # The 1997 pipeline leaves out the stock that its post-1997 inventory dates after the edition.
    absent = {identifier: row['id'] for row in json.loads((DATA / 'post-1997.json').read_text())['entries']
              if row['action'] == 'omit' for identifier in row['buildingIds']}
    plans = {6: {}, 7: {}}
    kept = {6: {}, 7: {}}
    omitted = {}
    fallback = set()
    for item in buildings:
        props = item['properties']
        identifier = props['building_id']
        if props['tier'] != 'wall' or props.get('height_source') != STOCK_SOURCE or not identifier.startswith('osm-'):
            continue
        for edition in (6, 7):
            # Listed domestic façades follow the new height. Other individual treatments keep theirs,
            # including the Rialto pilot finishes with their roof textures and the audited Giudecca walls.
            individual = [reason for reason in bespoke.get(edition, {}).get(identifier, [])
                          if reason not in ('domestic-facade:historic', 'domestic-facade:block')]
            if not active(props, edition) or identifier in plans[edition]:
                continue
            if edition == 6 and identifier in absent:
                omitted[identifier] = absent[identifier]
                continue
            reason = ('individual:' + ','.join(individual) if individual else
                      'signed-review' if (edition, identifier) in reviewed else
                      'special:' + special[edition][identifier] if identifier in special.get(edition, {}) else
                      'no-today-estimate' if identifier not in today else None)
            if reason:
                kept[edition][identifier] = reason
                continue
            row = today_row(today, identifier, props['height'])
            tall_median = identifier in city1997 and city1997[identifier]['height_source'] in MEDIANS and \
                row['source'] == 'osm-render-height'
            if edition == 6 and identifier in city1997 and not tall_median:
                record = city1997[identifier]
                height = round(record['height'], 2)
                values = grades(record['grades'], height='C')
                key = evidence.key('y', 'city-1997', record['note'], record['sources'])
                method, kind = record['height_source'], record['type']
            else:
                if edition == 6 and not tall_median:
                    fallback.add(identifier)
                height = round(row['height'], 2)
                values = grades({attribute: 'C' for attribute in ATTRIBUTES})
                en, it = TODAY_NOTES[row['source']]
                if edition == 6 and not tall_median:
                    en = 'The 1997 pipeline has no entry for this component, so the Today estimate is carried back. ' + en
                    it = 'La pipeline del 1997 non contiene questo elemento: si riporta la stima odierna. ' + it
                surveyed = row['source'].startswith(('arpav', 'ctrn'))
                key = evidence.key('t', 'city-today', {'en': en, 'it': it}, {
                    attribute: ['arpav-ctrn-edifici'] if attribute == 'height' and surveyed else ['openstreetmap']
                    for attribute in ATTRIBUTES})
                method, kind = row['source'], row['type']
            plans[edition][identifier] = (dict(height_source=MODERN_SOURCES[edition], height_method=method,
                                               facade_type=modern_facade(kind, method), evidence_id=key, **values), height)
    for edition in (6, 7):
        restyle(buildings, {identifier: ({edition}, changes, height)
                            for identifier, (changes, height) in plans[edition].items()})
    return dict(applied={edition: len(plans[edition]) for edition in (6, 7)},
                kept={edition: dict(sorted(kept[edition].items())) for edition in (6, 7)},
                omitted=dict(sorted(omitted.items()))), \
        sorted(fallback), dict(collection['sources'])


GROUND = {'land', 'reclaimed', 'garden', 'rail', 'road', 'canopy-projection', 'deck'}
CONSTRUCTIONS = {'macello-san-giobbe': (241097126, 492743857), 'ala-napoleonica-built': (410344936,)}
DEMOLITION_SITES = {'granai-di-terranova-demolished': 180833795, 'santa-croce-church-demolished': 174476472,
                    'san-basilio-demolished': 172447978}
# Where the present site polygon misses the demolished building, the 1808 Sommarioni name its parcels:
# geometry 15982 "Chiesa di San Basilio" and 15983 "Campanile della Chiesa suddetta".
DEMOLISHED_PARCELS = {'san-basilio-demolished': ('15982', '15983')}
STREET_CUTS = {'strada-nova-cut': ((163084742, 5), (744568914, 5), (639439410, 5)),
               'via-xxii-marzo-cut': ((465403738, 0), (1101581806, 4))}


def edition_water(context, periods, edition):
    ground, water = [], []
    for item in periods:
        props = item['properties']
        if not props['first'] <= edition <= props['last'] or item['geometry']['type'] not in ('Polygon', 'MultiPolygon'):
            continue
        if props['kind'] in GROUND:
            ground.append(make_valid(context.project(shape(item['geometry']))))
        elif props['kind'] == 'water':
            water.append(make_valid(context.project(shape(item['geometry']))))
    return union_all([context.modern_water.difference(union_all(ground)), *water])


def integrate_parcels(buildings, periods, context, masks, omitted, bespoke, extra, special, building, evidence):
    """Replace the 1846–1913 stock inside the six sestieri with the 1808 parcel volumes."""
    project = context.project
    with gzip.open(DATA / 'parcels-1846.geojson.gz', 'rt') as source:
        collection = json.load(source)
    parcels = [(item['properties'], make_valid(project(shape(item['geometry'])))) for item in collection['features']]
    with gzip.open(DATA / 'today-heights.json.gz', 'rt') as source:
        today = json.load(source)
    religious = [(props, geometry) for props, geometry in parcels if geometry_id(props['id']) in context.religious]
    church_tree = STRtree([geometry for _, geometry in religious])
    parcel_tree = STRtree([geometry for _, geometry in parcels])

    # Dated event footprints in the 1846–1913 editions.
    removals = defaultdict(list)
    for event_id, way in DEMOLITION_SITES.items():
        removals[event_id] = [context.way(way)]
    for event_id in ('campo-manin-san-paternian', 'santa-lucia-church-demolished'):
        removals[event_id] = [context.epfl[item['id']][1] for ref in context.events[event_id]['geometryRef']
                              if ref['type'] == 'epfl-1808' for item in ref['features']]
    # The traced c. 1886 yard extent clears the houses for the first station. It has no building footprint.
    station, = (ref for ref in context.events['santa-lucia-first-station']['geometryRef'] if ref['type'] == 'repo')
    cannaregio = json.loads((ROOT / station['file']).read_text())['features']
    removals['santa-lucia-first-station'] = [project(shape(item['geometry'])) for item in cannaregio
                                             if item['properties']['id'] in station['ids']]
    sites = {event_id: union_all([context.way(way) for way in ways]) for event_id, ways in CONSTRUCTIONS.items()}
    for event_id in sites:
        removals[event_id] = [sites[event_id]]
    cuts = {event_id: union_all([context.way(way).buffer(width, cap_style='flat') if width else context.way(way)
                                 for way, width in ways]) for event_id, ways in STREET_CUTS.items()}
    for event_id in [*removals, *cuts]:
        evidence.event(context.events[event_id])

    pieces = defaultdict(list)
    others = defaultdict(list)
    stock_heights = {}
    for item in buildings:
        props = item['properties']
        if props['tier'] != 'wall':
            continue
        geometry = None
        for edition in PARCEL_EDITIONS:
            if not active(props, edition):
                continue
            geometry = geometry or make_valid(project(shape(item['geometry'])))
            if props.get('height_source') == STOCK_SOURCE and props['building_id'].startswith('osm-'):
                pieces[props['building_id'], edition].append(geometry)
                stock_heights[props['building_id']] = props['height']
            else:
                others[edition].append(geometry)

    classes = defaultdict(dict)
    plan = {}
    for (identifier, edition), geometries in sorted(pieces.items()):
        footprint = union_all(geometries)
        anchor = footprint.representative_point()
        site = next((event_id for event_id, geometry in sites.items() if edition in context.slots(event_id, 'after')
                     and footprint.intersection(geometry).area >= 0.5 * footprint.area), None)
        church = max(((footprint.intersection(religious[i][1]).area, i)
                      for i in church_tree.query(footprint, predicate='intersects')), default=(0, None))
        host = max(((footprint.intersection(parcels[i][1]).area, i)
                    for i in parcel_tree.query(footprint, predicate='intersects')), default=(0, None))
        tall = identifier in today and today_row(today, identifier, stock_heights[identifier])['height'] >= MONUMENT_HEIGHT
        if not context.coverage.contains(anchor):
            kind = 'outside-1808-coverage'
        elif context.register_share(footprint) < REGISTER_SHARE:
            kind = 'post-1808-ground'
        elif identifier in bespoke.get(edition, {}) or (edition, identifier) in extra:
            kind = 'bespoke'
        elif identifier in special.get(edition, {}):
            kind = 'special:' + special[edition][identifier]
        elif site and identifier in today:
            kind = 'event:' + site
        elif church[0] >= CHURCH_SHARE * footprint.area and identifier in today:
            kind = 'persisted:' + religious[church[1]][0]['id']
        elif tall and footprint.area <= TOWER_AREA:
            kind = 'persisted:tower'
        elif tall and host[0] >= CHURCH_SHARE * footprint.area:
            kind = 'persisted:' + parcels[host[1]][0]['id']
        else:
            kind = 'retired'
        classes[edition][identifier] = kind
        if kind.startswith(('event:', 'persisted:')):
            row = today_row(today, identifier, stock_heights[identifier])
            surveyed = row['source'].startswith(('arpav', 'ctrn'))
            height_ids = ['arpav-ctrn-edifici'] if surveyed else ['openstreetmap']
            if kind.startswith('event:'):
                event = context.events[site]
                note = {language: f'{event["title"][language]} ({event["earliest"]}–{event["latest"]}). ' + text
                        for language, text in (
                            ('en', 'The dated site contains this modern outline, which supplies the footprint from that date. Its height is the Today estimate, assuming the building persisted.'),
                            ('it', 'Il sito datato contiene questa sagoma moderna, che fornisce la pianta da quella data. L’altezza è la stima odierna, nell’ipotesi che l’edificio sia rimasto.'))}
                key = evidence.key('e', 'event', note, {
                    'position': ['openstreetmap'], 'footprint': ['openstreetmap'], 'height': height_ids,
                    'roof': ['openstreetmap'], 'appearance': ['openstreetmap'], 'date': [EVENT_REFERENCE + site]})
                changes = dict(height_source=EVENT_SOURCE, height_method=row['source'], event_ids=site,
                               facade_type=modern_facade(row['type'], row['source']), evidence_id=key,
                               **grades({attribute: 'C' for attribute in ATTRIBUTES}, date=event['dateGrade']))
            else:
                parcel = kind.split(':', 1)[1]
                if parcel == 'tower':
                    note = {
                        'en': 'This slender modern outline rises at least 20 m and lies on ground that the 1808 register maps as built. It is carried back as a tower that predates this edition, with its Today height. The atlas draws no house façade on it.',
                        'it': 'Questa sagoma moderna, snella e alta almeno 20 m, sorge su un terreno che il catasto del 1808 indica come edificato. È riportata a questa edizione come torre preesistente, con l’altezza odierna. L’atlante non vi disegna una facciata domestica.',
                    }
                elif geometry_id(parcel) in context.religious:
                    note = {
                        'en': 'The 1808 register records a church, bell tower or chapel on the parcel that contains this modern outline, so the component is carried back to this edition. Its height is the Today estimate, assuming the structure persisted. The atlas draws no house façade on it.',
                        'it': 'Il catasto del 1808 registra una chiesa, un campanile o una cappella sulla particella che contiene questa sagoma moderna: l’elemento è quindi riportato a questa edizione. L’altezza è la stima odierna, nell’ipotesi che la struttura sia rimasta. L’atlante non vi disegna una facciata domestica.',
                    }
                else:
                    note = {
                        'en': 'This modern outline rises at least 20 m and lies inside one 1808 parcel. The storey rule for housing does not apply to such a building, so it is carried back with its Today height, assuming it persisted.',
                        'it': 'Questa sagoma moderna, alta almeno 20 m, ricade in una sola particella del 1808. La regola dei piani per l’edilizia abitativa non vale per un edificio simile, che è quindi riportato con l’altezza odierna nell’ipotesi che sia rimasto.',
                    }
                key = evidence.key('c', 'persisted', note, {
                    'position': ['epfl-1808', 'openstreetmap'], 'footprint': ['epfl-1808', 'openstreetmap'],
                    'height': height_ids, 'roof': ['epfl-1808'], 'appearance': ['epfl-1808'], 'date': ['epfl-1808']})
                monument = parcel != 'tower' and geometry_id(parcel) not in context.religious
                changes = dict(height_source=PERSISTED_SOURCE, height_method=row['source'],
                               facade_type=modern_facade(row['type'], row['source']) if monument else 'none', evidence_id=key,
                               **({} if parcel == 'tower' else {'parcel_id': parcel}),
                               **grades({attribute: 'C' for attribute in ATTRIBUTES}))
            editions, previous, _ = plan.get(identifier, (set(), changes, 0))
            if previous != changes:
                raise ValueError(f'Different pipeline treatments for {identifier}')
            plan[identifier] = (editions | {edition}, changes, round(row['height'], 2))

    retire(buildings, {identifier: {edition for edition in PARCEL_EDITIONS if classes[edition].get(identifier) == 'retired'}
                       for identifier in {i for rows in classes.values() for i, kind in rows.items() if kind == 'retired'}})
    restyle(buildings, plan)

    # Cut parcels around everything else that stands in each edition, and out of its water.
    cutters = {}
    for edition in PARCEL_EDITIONS:
        kept = [union_all(geometries) for (identifier, e), geometries in pieces.items()
                if e == edition and classes[edition][identifier] != 'retired']
        street = [geometry for event_id, geometry in cuts.items() if edition in context.slots(event_id, 'after')]
        parts = [*others[edition], *kept, *omitted.get(edition, []), *street,
                 *cells(masks[edition]), *cells(edition_water(context, periods, edition))]
        cutters[edition] = STRtree([part for geometry in parts for part in polygons(make_valid(geometry))])

    removed = defaultdict(set)
    for event_id, geometries in removals.items():
        site_tree = STRtree(geometries)
        for props, geometry in parcels:
            if any(geometry.intersection(geometries[i]).area >= 0.5 * geometry.area
                   for i in site_tree.query(geometry, predicate='intersects')):
                removed[props['id']].add(event_id)
    for event_id, gids in DEMOLISHED_PARCELS.items():
        for props, _ in parcels:
            if geometry_id(props['id']) in gids:
                removed[props['id']].add(event_id)

    emitted = defaultdict(int)
    for props, geometry in parcels:
        identifier = props['id']
        gid = geometry_id(identifier)
        runs = []
        for edition in range(max(2, props['first']), min(5, props['last']) + 1):
            # A parcel cites a demolition while it still stands, and a street cut once the cut applies.
            cited = frozenset(event_id for event_id in removed[identifier]
                              if edition in context.slots(event_id, 'before'))
            if any(edition in context.slots(event_id, 'after') for event_id in removed[identifier]):
                visible = None
            else:
                tree = cutters[edition]
                nearby = tree.geometries.take(tree.query(geometry, predicate='intersects'))
                visible = geometry.difference(union_all(nearby)) if len(nearby) else geometry
                cited |= {event_id for event_id, cut in cuts.items()
                          if edition in context.slots(event_id, 'after') and geometry.intersects(cut)}
            if runs and runs[-1][1] == edition - 1 and runs[-1][3] == cited and (
                    (visible is None and runs[-1][2] is None) or
                    (visible is not None and runs[-1][2] is not None and visible.equals(runs[-1][2]))):
                runs[-1] = (runs[-1][0], edition, runs[-1][2], cited)
            else:
                runs.append((edition, edition, visible, cited))
        note = props['note']
        if gid in context.religious:
            labels = context.religious[gid]
            note = {
                'en': note['en'] + ' The 1808 register lists this parcel as ' + ', '.join(RELIGIOUS[q][0] for q in labels) +
                      '. The atlas draws no house façade on it.',
                'it': note['it'] + ' Il catasto del 1808 registra questa particella come ' + ', '.join(RELIGIOUS[q][1] for q in labels) +
                      '. L’atlante non vi disegna una facciata domestica.',
            }
        key = evidence.key('p', 'parcel', note, props['sources'])
        lon, lat = context.geographic(*geometry.centroid.coords[0])
        common = dict(height_source=PARCEL_SOURCE, facade_type='none' if gid in context.religious else props['type'],
                      evidence_id=key, ridge_deg=ridge_bearing(lon, lat, props['ridge_deg']),
                      **grades(props['grades']))
        for first, last, visible, cited in runs:
            if visible is None:
                continue
            dated = {'event_ids': ','.join(sorted(cited))} if cited else {}
            # Small register polygons such as shops and stair towers stay whole. Cut remainders need 18 m².
            for part in substantial(visible, PARCEL_MIN_AREA if visible.equals(geometry) else MIN_AREA):
                building(first, last, part, props['height'], tone(identifier), identifier, part.representative_point(),
                         base=props.get('base', 0), wall_decimals=7, **common, **dated)
                emitted[first, last] += 1

    summary = {
        'byEdition': classes,
        'restyled': {identifier: (sorted(editions), changes['height_source'], height)
                     for identifier, (editions, changes, height) in plan.items()},
        'classes': {str(edition): dict(sorted(
            {kind.split(':')[0]: sum(1 for value in rows.values() if value.split(':')[0] == kind.split(':')[0])
             for kind in rows.values()}.items())) for edition, rows in sorted(classes.items())},
        'kept': kept_stock(classes),
        'removedParcels': {identifier: sorted(events) for identifier, events in sorted(removed.items()) if events},
        'parcelRuns': sum(emitted.values()),
    }
    return summary


def kept_stock(classes):
    """Stock walls the 1846–1913 integration kept, by class. Outside the six sestieri, one list covers all four editions."""
    outside = sorted({identifier for rows in classes.values() for identifier, kind in rows.items()
                      if kind == 'outside-1808-coverage'})
    editions = {}
    for edition, rows in sorted(classes.items()):
        groups = defaultdict(dict)
        for identifier, kind in sorted(rows.items()):
            if kind in ('retired', 'outside-1808-coverage'):
                continue
            group, _, detail = kind.partition(':')
            groups[group][identifier] = detail or True
        editions[str(edition)] = {group: rows if any(value is not True for value in rows.values()) else sorted(rows)
                                  for group, rows in sorted(groups.items())}
    return {'outside-1808-coverage': outside, **editions}


def write_overrides(parcels, bespoke, modern, carried_back, event_water, omitted, held):
    """Record how the bake treated each override (data/period-city/bake-overrides.json)."""
    eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
    OVERRIDES.write_text(json.dumps(dict(
        note='Written by scripts/city-geography.py. See docs/period-city.md.',
        stockClasses=parcels['classes'],
        keptStock=parcels['kept'],
        bespokeWalls={eras[edition]: rows for edition, rows in sorted(bespoke.items())},
        removedParcels=parcels['removedParcels'],
        omittedStockMasks={eras[edition]: count for edition, count in sorted(omitted.items())},
        heldWallVariants=[[eras[edition], identifier] for edition, identifier in held],
        eventSurfaces=event_water,
        pipelineHeights={eras[edition]: count for edition, count in sorted(modern['applied'].items())},
        modernKept={eras[edition]: rows for edition, rows in sorted(modern['kept'].items())},
        omittedIn1997=modern['omitted'],
        carriedBackTo1997=carried_back,
        parcelWalls=parcels['parcelRuns'],
        frozenDraws=parcels['frozenDraws'],
    ), ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '\n')


DRAWS = ROOT / 'public' / 'reviews' / 'building-draws.json'
FROZEN_NOTE = {
    'en': 'These rows were drawn from the modern-outline tiles. The 1808 parcels replaced their walls in this edition, so the rows are frozen historical samples. Each maps to the wall now drawn at its anchor, where one exists.',
    'it': 'Queste righe sono state estratte dalle tessere con le sagome moderne. In questa edizione i lotti del 1808 ne hanno sostituito i muri: le righe restano come campioni storici congelati. Ciascuna rimanda al muro ora disegnato nel suo punto di riferimento, se esiste.',
}


def freeze_draws(buildings, classes, project):
    """Mark fixed draws whose stock wall the parcels retired, with the parcel at each anchor as successor."""
    eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
    parcel_walls = defaultdict(list)
    for item in buildings:
        props = item['properties']
        if props['tier'] == 'wall' and props.get('height_source') == PARCEL_SOURCE and props['base'] == 0:
            for edition in range(max(2, props['first']), min(5, props['last']) + 1):
                parcel_walls[edition].append((props['building_id'], make_valid(project(shape(item['geometry'])))))
    trees = {edition: STRtree([geometry for _, geometry in rows]) for edition, rows in parcel_walls.items()}
    draws = json.loads(DRAWS.read_text())
    frozen = 0
    for packet in draws['packets']:
        edition = eras.index(packet['eraId'])
        packet.pop('frozen', None)
        if edition not in PARCEL_EDITIONS:
            continue
        rows = {}
        for identifier, lng, lat, *_ in packet['ordinary']:
            if classes[edition].get(identifier) != 'retired':
                continue
            point = project(Point(lng, lat))
            hits = [parcel_walls[edition][i][0] for i in trees[edition].query(point, predicate='intersects')]
            rows[identifier] = sorted(hits)[0] if hits else None
        if rows:
            packet['frozen'] = dict(note=FROZEN_NOTE, successors=rows)
            frozen += len(rows)
    DRAWS.write_text(json.dumps(draws, ensure_ascii=False, separators=(',', ':')) + '\n')
    return frozen
