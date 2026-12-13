"""The five island production areas in the city bake (research/notes/city/islands-bake.md).

Today draws the island stock of scripts/island-stock.py. Every earlier edition draws an island outline only where the
area's dated input, research/data/islands/<area>.json, places it, so an area without input stands empty before Today.
The input also carries the edition's dated land and water, which join the surface revisions, a storey rule or cap,
landmark states, grades and sources.
"""

from hashlib import sha256
import gzip
import json
import math
from math import atan2, degrees, hypot
from pathlib import Path
import re

from shapely import STRtree, line_merge, make_valid, prepare, transform, union_all, voronoi_polygons
from shapely.geometry import MultiPoint, box, shape

from .slots import ERA, ERAS, SLOT, SLOTS

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'research' / 'data'
INPUTS = DATA / 'islands'
STOCK = DATA / 'period-city' / 'island-stock.geojson.gz'
AREAS = ('murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands')
MIN_AREA = 18
# The water around each island area that the model shows (scripts/lagoon-context.py), in metres.
MARGIN = 330
STOREY = 3.1
ATTRIBUTES = ('position', 'footprint', 'height', 'roof', 'appearance', 'date')
GRADES = {'A', 'B', 'C', 'D'}
# The editions an area's dated input can supply. Today always draws the island stock. c. 1600 is built back from c. 1729
# after the bake, in the island areas as in the city (scripts/period_city/c1600.py).
INPUT_EDITIONS = tuple(era for era in ERAS if era != 'today')
# Kinds of the surface revisions (public/city/revisions.geojson) that the style draws as dated ground or water.
# A site locator marks a documented building whose footprint is not established, without drawing one. Paved ground is
# the edition's paving, which the citywide paving draws on the islands only from these surfaces.
SURFACE_KINDS = {'water', 'land', 'reclaimed', 'garden', 'paved', 'site-locator'}
HEIGHT_RULES = {'storey-rule', 'today'}
# The city's calibrated storey height for OpenStreetMap storey counts (research/data/period-city/modern-summary.json).
LEVEL_HEIGHT = json.loads((DATA / 'period-city' / 'modern-summary.json').read_text())['calibration']['storeyHeightM']
ENTRY_KEYS = {'builtExtent', 'keep', 'remove', 'height', 'heights', 'surfaces', 'blockGroups', 'landmarks', 'grades', 'sources', 'note'}
# A block group is massing where the evidence is at block scale: a polygon on the edition's land, drawn as one wall with
# its storeys, a period façade type and a generated roof, as the city's block-group roof units are
# (research/notes/city/islands-bake.md#block-groups).
BLOCK_KEYS = {'id', 'geometry', 'storeys', 'type', 'grades', 'sources', 'note', 'frontage', 'depth', 'whole'}
# A block group is drawn as a typological rendering of its built land: a band of row houses along the streets, canals
# and quays it faces, after the Venetian row house (Trincanato, Venezia minore), split into roof units along the frontage,
# with the block's interior left open (research/notes/city/islands-bake.md#block-groups). The 12 m depth is illustrative
# and the 8–12 m widths a nominal spacing between subdivision points; no dimension was taken from Trincanato's plates.
ROW_DEPTH = 12
ROW_WIDTHS = (8, 9, 10, 11, 12)
ROW_SOURCE = 'trincanato-venezia-minore-1948'
# The façade types of src/facade-types.js, and `none` for a church, tower or works that takes no house façade.
FACADE_TYPES = {'casa', 'casa-a-schiera', 'palazzetto', 'palazzo', 'institutional', 'industrial', 'none'}
BLOCK_SOURCE = 'period-city-blocks'
SLUG = r'[a-z0-9]+(?:-[a-z0-9]+)*'
# The pipeline sources of the Today island stock (scripts/island-stock.py).
SOURCES = {
    'veneto-edifici-2010': ('Regione del Veneto, Edifici del Veneto (CTRN building layer, 2010 update)',
                            'https://idt2.regione.veneto.it/geoportal/catalog/search/resource/details.page?uuid=r_veneto%3Aedifici_veneto'),
    'osm-islands-2026-12-11': ('OpenStreetMap building outlines, 11 December 2026', 'https://www.openstreetmap.org/copyright'),
    'mase-lidar-2008': ('MASE PST LiDAR, Veneto coast, 2 m DSM and DTM, February 2008',
                        'https://gn.mase.gov.it/portale/distribuzione-dati-pst'),
}


def project(geometry):
    """The city bake's metric frame (scripts/city-geography.py, metric)."""
    return transform(geometry, lambda x, y: ((x - 12.33) * 78100, (y - 45.43) * 111100), interleaved=False)


def geographic(x, y):
    return x / 78100 + 12.33, y / 111100 + 45.43


CITY = project(box(12.306, 45.421, 12.374, 45.4512))


def area_polygons():
    """Each island area's polygons from research/data/production-areas.geojson, in the metric frame."""
    areas = {area: [] for area in AREAS}
    for item in json.loads((DATA / 'production-areas.geojson').read_text())['features']:
        if item['properties']['areaId'] in areas:
            areas[item['properties']['areaId']].append(make_valid(project(shape(item['geometry']))))
    return areas


def area_owner(geometry, rows, tree):
    """The island area whose registered polygons a footprint overlaps most, or None where it overlaps none. `rows` are
    (area, polygon) pairs in the metric frame and `tree` an STRtree over the polygons."""
    shares = {}
    for index in tree.query(geometry, predicate='intersects'):
        area, polygon = rows[index]
        shares[area] = shares.get(area, 0) + geometry.intersection(polygon).area
    shares = {area: share for area, share in shares.items() if share > 0}
    return min(shares, key=lambda area: (-shares[area], area)) if shares else None


def link(url):
    """A link without its fragment or trailing slash, so `…/record#top` and `…/record/` match `…/record`."""
    return str(url).split('#', 1)[0].rstrip('/')


def restricted_sources():
    """The links the research directory marks restricted, such as the island sheets of the Austrian cadastre, whose
    readings stay unpublished until the archive's clearance covers them (AGENTS.md)."""
    return {link(entry['url']) for path in sorted((ROOT / 'research/directory/sources').glob('*.json'))
            for entry in json.loads(path.read_text()) if entry.get('rights') == 'restricted' or entry.get('public') is False}


def polygonal(value):
    """A valid, non-empty Polygon or MultiPolygon in the metric frame from a GeoJSON object, or None."""
    if not isinstance(value, dict) or value.get('type') not in ('Polygon', 'MultiPolygon'):
        return None
    try:
        geometry = project(shape(value))
    except (KeyError, IndexError, TypeError, ValueError, AttributeError):
        return None
    return geometry if geometry.is_valid and not geometry.is_empty and geometry.area > 0 else None


def context(area, areas, stock_ids, restricted):
    """What an area's dated input may touch: its own registered polygons widened by the model's water margin, the
    ground it may not draw over (the city rectangle and the other island areas), its stock IDs and the restricted links.
    The area's own ground stays open where the city rectangle covers it, as at Certosa and the west tip of the Vignole."""
    ground = union_all(areas[area])
    own = ground.buffer(MARGIN)
    others = union_all([CITY, *(polygon for other, items in areas.items() if other != area for polygon in items)]).difference(ground)
    return dict(own=own, others=others, stock=stock_ids, restricted=restricted)


def validate(data, area, scope):
    """Check an area's dated input against the schema of research/notes/city/islands-bake.md. `scope` comes from
    context(). Nothing in the file reaches the bake's masks or the published files unless every check passes."""
    problems = []
    if not isinstance(data, dict) or data.get('area') != area:
        problems.append(f'area must be {area}')
        data = {}
    editions = data.get('editions')
    if not isinstance(editions, dict):
        problems.append('editions must be an object')
        editions = {}

    def text(value):
        return isinstance(value, str) and value.strip() != ''

    def cited(where, item, what):
        # Every entry and block group is a dated claim, so it carries its grades, its sources and its note.
        grades = item.get('grades')
        if not isinstance(grades, dict) or set(grades) != set(ATTRIBUTES) or not set(grades.values()) <= GRADES:
            problems.append(f'{where}: {what} grades must give A–D for each of {", ".join(ATTRIBUTES)}')
        sources = item.get('sources')
        if not isinstance(sources, list) or not sources:
            problems.append(f'{where}: {what} must cite its sources')
            sources = []
        for source in sources:
            if not isinstance(source, dict) or not all(text(source.get(key)) for key in ('id', 'title', 'url')) or \
                    not str(source.get('url')).startswith('https://'):
                problems.append(f'{where}: each source needs an id, a title and an https link')
            elif source.get('rights') == 'restricted' or source.get('public') is False or \
                    link(source['url']) in {link(url) for url in scope['restricted']}:
                problems.append(f'{where}: source {source["id"]} is restricted and cannot be published')
        note = item.get('note')
        if not isinstance(note, dict) or not (text(note.get('en')) and text(note.get('it'))):
            problems.append(f'{where}: {what} needs an English and an Italian note')

    def owned(geometry, where, what):
        if not scope['own'].covers(geometry):
            problems.append(f'{where}: {what} leaves the area and the water around it')
        if geometry.intersection(scope['others']).area > 0:
            problems.append(f'{where}: {what} reaches the city or another island area')

    sites = data.get('sites', {})
    if not isinstance(sites, dict):
        problems.append('sites must map landmark ids to their clearances')
        sites = {}
    for identifier, site in sites.items():
        clearance = polygonal(site.get('clearance')) if isinstance(site, dict) and set(site) == {'clearance'} else None
        if clearance is None or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', str(identifier)):
            problems.append(f'{area}/sites: each site needs a slug id and only a valid polygonal clearance')
        else:
            owned(clearance, f'{area}/sites', f'clearance {identifier}')

    for era, entry in editions.items():
        where = f'{area}/{era}'
        if era not in INPUT_EDITIONS:
            problems.append(f'{where}: not an edition the input can supply')
            continue
        if not isinstance(entry, dict):
            problems.append(f'{where}: an edition must be an object')
            continue
        if unknown := set(entry) - ENTRY_KEYS:
            problems.append(f'{where}: unknown keys {sorted(unknown)}')
        if entry.get('builtExtent') is not None:
            extent = polygonal(entry['builtExtent'])
            if extent is None:
                problems.append(f'{where}: builtExtent must be a valid GeoJSON Polygon or MultiPolygon')
            else:
                owned(extent, where, 'builtExtent')
        for key in ('keep', 'remove'):
            ids = entry.get(key, [])
            if not isinstance(ids, list) or not all(isinstance(item, str) for item in ids):
                problems.append(f'{where}: {key} must be a list of building IDs')
            elif unknown := sorted(set(ids) - scope['stock']):
                problems.append(f'{where}: {key} names IDs outside the {area} stock: {", ".join(unknown[:5])}')
        rule = entry.get('height', {'rule': 'storey-rule'})
        cap = rule.get('storeyCap', 1) if isinstance(rule, dict) else None
        if not isinstance(rule, dict) or rule.get('rule') not in HEIGHT_RULES or set(rule) - {'rule', 'storeyCap'} or \
                isinstance(cap, bool) or not isinstance(cap, int) or cap < 1:
            problems.append(f'{where}: height needs a rule of {sorted(HEIGHT_RULES)} and an optional whole storeyCap')
        # A building's own height: finite metres, its grade, its reasoning and the entry's sources that give it. A source
        # that describes the building, such as a catalogue record, may also give it its own appearance grade and reasoning.
        heights = entry.get('heights', {})
        listed = entry.get('sources')
        entry_sources = {source.get('id') for source in listed if isinstance(source, dict)} if isinstance(listed, list) else set()
        if not isinstance(heights, dict) or not all(
                isinstance(value, dict) and set(value) - {'appearance', 'rule'} == {'metres', 'grade', 'note', 'sources'} and
                ('rule' not in value or value['rule'] == 'storey-rule' and value['grade'] == 'D') and
                ('appearance' not in value or isinstance(value['appearance'], dict) and
                 set(value['appearance']) == {'grade', 'note'} and value['appearance']['grade'] in GRADES and
                 isinstance(value['appearance']['note'], dict) and text(value['appearance']['note'].get('en')) and
                 text(value['appearance']['note'].get('it'))) and
                isinstance(value['metres'], (int, float)) and not isinstance(value['metres'], bool) and
                math.isfinite(value['metres']) and value['metres'] > 0 and value['grade'] in GRADES and
                isinstance(value['note'], dict) and text(value['note'].get('en')) and text(value['note'].get('it')) and
                isinstance(value['sources'], list) and value['sources'] and
                all(isinstance(item, str) for item in value['sources']) and set(value['sources']) <= entry_sources
                for value in heights.values()):
            problems.append(f'{where}: heights must map building IDs to finite metres, a grade, a bilingual note and the '
                            f'entry sources that give them, with an optional appearance grade and bilingual note')
        elif unknown := sorted(set(heights) - scope['stock']):
            problems.append(f'{where}: heights names IDs outside the {area} stock: {", ".join(unknown[:5])}')
        surfaces = entry.get('surfaces', [])
        if not isinstance(surfaces, list):
            problems.append(f'{where}: surfaces must be a list')
            surfaces = []
        for surface in surfaces:
            geometry = polygonal(surface.get('geometry')) if isinstance(surface, dict) else None
            if geometry is None or surface.get('kind') not in SURFACE_KINDS or \
                    not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', str(surface.get('id', ''))):
                problems.append(f'{where}: each surface needs a slug id, a valid polygonal geometry and a kind of '
                                f'{sorted(SURFACE_KINDS)}')
            else:
                owned(geometry, where, f'surface {surface["id"]}')
                for key in ('label', 'note'):
                    if key in surface and not (isinstance(surface[key], dict) and text(surface[key].get('en')) and text(surface[key].get('it'))):
                        problems.append(f'{where}: surface {surface["id"]} needs an English and an Italian {key}')
                # A surface may grade itself; an attribute that does not apply to flat ground, such as its height, is N.
                if 'grades' in surface and not (isinstance(surface['grades'], dict) and set(surface['grades']) == set(ATTRIBUTES)
                                                and set(surface['grades'].values()) <= GRADES | {'N'}):
                    problems.append(f'{where}: surface {surface["id"]} grades must give A–D or N for each of {", ".join(ATTRIBUTES)}')
        landmarks = entry.get('landmarks', {})
        if not isinstance(landmarks, dict) or not all(text(key) and text(value) for key, value in landmarks.items()):
            problems.append(f'{where}: landmarks must map landmark ids to states')
        cited(where, entry, 'an entry')
        groups = entry.get('blockGroups', [])
        if not isinstance(groups, list):
            problems.append(f'{where}: blockGroups must be a list')
            groups = []
        named, drawn = set(), []
        for group in groups:
            if not isinstance(group, dict) or set(group) - BLOCK_KEYS or not re.fullmatch(SLUG, str(group.get('id', ''))) or \
                    group['id'] in named:
                problems.append(f'{where}: each block group needs a unique slug id and only the keys {sorted(BLOCK_KEYS)}')
                continue
            named.add(group['id'])
            label = f'{where}: block group {group["id"]}'
            geometry = polygonal(group.get('geometry'))
            if geometry is None:
                problems.append(f'{label} needs a valid polygonal geometry')
            else:
                owned(geometry, where, f'block group {group["id"]}')
                drawn.append(geometry)
            storeys = group.get('storeys')
            if isinstance(storeys, bool) or not isinstance(storeys, int) or not 1 <= storeys <= 8:
                problems.append(f'{label} needs a whole number of storeys from 1 to 8')
            if group.get('type') not in FACADE_TYPES:
                problems.append(f'{label} needs a façade type of {sorted(FACADE_TYPES)}')
            depth = group.get('depth', ROW_DEPTH)
            if isinstance(depth, bool) or not isinstance(depth, (int, float)) or not 4 <= depth <= 30:
                problems.append(f'{label} needs a row depth from 4 to 30 m')
            if not isinstance(group.get('whole', False), bool):
                problems.append(f'{label}: whole must be true or false')
            if 'frontage' in group:
                frontage = group['frontage']
                if not isinstance(frontage, dict) or frontage.get('type') not in ('LineString', 'MultiLineString'):
                    problems.append(f'{label} needs its frontage as a LineString or MultiLineString')
                else:
                    try:
                        lines = project(shape(frontage))
                    except (KeyError, IndexError, TypeError, ValueError, AttributeError):
                        lines = None
                    if lines is None or lines.is_empty or not scope['own'].covers(lines):
                        problems.append(f'{label}: frontage must be valid lines on the area and the water around it')
            cited(where, group, f'block group {group["id"]}')
        # Two groups of one edition would draw the same ground twice.
        if len(drawn) > 1 and sum(item.area for item in drawn) - union_all(drawn).area > 1:
            problems.append(f'{where}: block groups overlap')
    if problems:
        raise ValueError(f'research/data/islands/{area}.json: ' + '; '.join(problems))
    return data


def load_inputs(stock_ids=None):
    """The five areas' dated inputs, each checked against its own area, stock and the restricted links."""
    areas = area_polygons()
    if stock_ids is None:
        with gzip.open(STOCK, 'rt') as source:
            features = json.load(source)['features']
        stock_ids = {area: {item['properties']['id'] for item in features if item['properties']['area'] == area}
                     for area in AREAS}
    restricted = restricted_sources()
    return {area: validate(json.loads((INPUTS / f'{area}.json').read_text()), area,
                           context(area, areas, stock_ids[area], restricted)) for area in AREAS}


def reader_inputs(inputs, path=INPUTS / 'reader-inputs.json'):
    """Write the inputs without their geometry for the reader (src/island-evidence.js): each edition's note and grades,
    and indices into its area's sources and surfaces, which each area lists once. A surface is every key of the input
    but its geometry, so one repeated across editions keeps each edition's own label, note and grades."""
    slim = {}
    for area in AREAS:
        sources, surfaces, editions = [], [], {}

        def index(rows, row):
            if row not in rows:
                rows.append(row)
            return rows.index(row)
        for era, entry in inputs[area]['editions'].items():
            editions[era] = {'note': entry['note'], 'grades': entry['grades'],
                             'sources': [index(sources, source) for source in entry['sources']]}
            if entry.get('surfaces'):
                editions[era]['surfaces'] = [index(surfaces, {key: value for key, value in item.items() if key != 'geometry'})
                                             for item in entry['surfaces']]
        slim[area] = {'sources': sources, 'surfaces': surfaces, 'editions': editions}
    text = json.dumps(slim, ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '\n'
    if path is not None:
        path.write_text(text)
    return text


def clearances(inputs):
    """Each area's detailed-site clearances in the metric frame: the plans of the landmark models that draw those sites
    in every edition, Today included, which no island wall enters."""
    return {area: union_all([make_valid(project(shape(site['clearance']))) for site in inputs[area].get('sites', {}).values()])
            for area in AREAS}


_EXTENTS = {}


def projected(extent):
    """A built extent in the metric frame, prepared once per input object, which is held so its id is not reused."""
    held, geometry = _EXTENTS.get(id(extent), (None, None))
    if held is not extent:
        geometry = make_valid(project(shape(extent)))
        prepare(geometry)
        _EXTENTS[id(extent)] = (extent, geometry)
    return geometry


def stands(entry, identifier, anchor):
    """Whether an island outline stands in an edition entry: kept by ID, or inside the built extent, unless removed."""
    if entry is None or identifier in entry.get('remove', []):
        return False
    if identifier in entry.get('keep', []):
        return True
    extent = entry.get('builtExtent')
    return extent is not None and projected(extent).covers(anchor)


def standing_slots(entries, identifier, anchor):
    """The slots in which an island outline stands: Today always, and each edition whose dated input places it."""
    return [slot for slot in SLOTS if ERA[slot] == 'today' or stands(entries.get(ERA[slot]), identifier, anchor)]


def storey_height(footprint, rule):
    """The storey rule of the parcel pipeline (two storeys below 50 m², three below 180 m², four above) under a cap."""
    storeys = 2 if footprint.area < 50 else 3 if footprint.area < 180 else 4
    return round(min(storeys, rule.get('storeyCap', storeys)) * STOREY, 2)


HEIGHT_NOTES = {
    'lidar-2008': (
        'The height is the 20th percentile of the 2008 LiDAR surface above the terrain, in a band just inside the walls ({cells} paired 2 m cells), the eaves proxy of the atlas’s LiDAR check. No building survey covers the islands; on the Lido the proxy was compared with OpenStreetMap storey counts (research/data/period-city/island-stock-summary.json). The survey dates from February 2008, so the height carried forward to Today is graded C.',
        'L’altezza è il 20° percentile della superficie LiDAR del 2008 sopra il terreno, in una fascia appena dentro i muri ({cells} celle di 2 m), l’indicatore di gronda della verifica LiDAR dell’atlante. Nessun rilievo degli edifici copre le isole; al Lido l’indicatore è stato confrontato con il numero di piani di OpenStreetMap (research/data/period-city/island-stock-summary.json). Il rilievo risale al febbraio 2008: l’altezza riportata a oggi ha grado C.'),
    'osm-height': (
        'An explicit OpenStreetMap height on the matching outline supplies the height. OpenStreetMap usually measures from the ground and can include the roof, so the value is graded C.',
        'Un’altezza esplicita di OpenStreetMap sulla sagoma corrispondente fornisce l’altezza. OpenStreetMap misura di solito dal suolo e può includere il tetto: il valore ha grado C.'),
    'osm-levels': (
        'The OpenStreetMap storey count of the matching outline is converted at the city’s calibrated storey height of {storey} m, graded C.',
        'Il numero di piani OpenStreetMap della sagoma corrispondente è convertito con l’altezza di piano tarata per la città, {storey} m, con grado C.'),
    'storey-rule': (
        'No survey, LiDAR cell or OpenStreetMap tag gives this house a height, so it follows the storey rule of the atlas’s housing typology: {storeys} storeys at 3.1 m (two below 50 m², three below 180 m², four above). The rule describes Venetian housing and was not checked on the islands, so the height is graded D.',
        'Nessun rilievo, cella LiDAR o attributo OpenStreetMap dà un’altezza a questa casa, perciò segue la regola dei piani della tipologia abitativa dell’atlante: {storeys} piani di 3,1 m (due sotto i 50 m², tre sotto i 180 m², quattro oltre). La regola descrive l’edilizia veneziana e non è stata verificata nelle isole: l’altezza ha grado D.'),
    'island-type-median': (
        'No measurement or tag gives this building a height, so it takes the median LiDAR eaves of its building type in this island area, graded C.',
        'Nessuna misura o attributo dà un’altezza a questo edificio, perciò riceve la mediana delle gronde LiDAR del suo tipo edilizio in quest’area insulare, con grado C.'),
    'lagoon-type-median': (
        'No measurement or tag gives this building a height, and its island area has too few LiDAR measurements of its type, so it takes the median LiDAR eaves of its type across the islands, graded D.',
        'Nessuna misura o attributo dà un’altezza a questo edificio e la sua area ha troppo poche misure LiDAR del suo tipo, perciò riceve la mediana delle gronde LiDAR del tipo in tutte le isole, con grado D.'),
    # A named building whose height a dated or printed source gives (scripts/island-stock.py, HEIGHTS), with its own note.
    'dated-height': (
        'The island stock gives this building a height of its own, graded {grade}, from the sources cited, in place of the 2008 LiDAR proxy, an OpenStreetMap tag or the storey rule. {note}',
        'Lo stock delle isole dà a questo edificio un’altezza propria, con grado {grade}, dalle fonti citate, al posto dell’indicatore LiDAR del 2008, di un attributo OpenStreetMap o della regola dei piani. {note}'),
}
OUTLINE_NOTES = {
    'ctrn': (
        'The outline is a footprint of the Regione Veneto building survey (CTRN, updated {updated}), graded B as the city grades its mapped Today outlines.',
        'La sagoma è un’impronta del rilievo degli edifici della Regione Veneto (CTRN, aggiornato al {updated}), con grado B come le sagome cartografate di oggi della città.'),
    'matched': (
        ' An OpenStreetMap outline of the 11 December 2026 extract matches it, but the extract does not say when the building was last observed, so its position and its presence Today are graded C, as in the city.',
        ' Una sagoma OpenStreetMap dell’estratto dell’11 dicembre 2026 vi corrisponde, ma l’estratto non dice quando l’edificio fu osservato l’ultima volta, perciò posizione e presenza oggi hanno grado C, come in città.'),
    'alone': (
        ' No OpenStreetMap outline of the December 2026 extract matches it, so it may have changed since the survey. Its position and its presence Today are graded C.',
        ' Nessuna sagoma OpenStreetMap dell’estratto del dicembre 2026 vi corrisponde, perciò può essere cambiata dopo il rilievo. Posizione e presenza oggi hanno grado C.'),
    'osm': (
        'The outline is an OpenStreetMap building of the 11 December 2026 extract that the 2010 survey does not record. It is mapped, not surveyed: as in the city, the footprint is graded B and its position and presence Today C.',
        'La sagoma è un edificio OpenStreetMap dell’estratto dell’11 dicembre 2026 che il rilievo del 2010 non registra. È cartografata, non rilevata: come in città, la pianta ha grado B, posizione e presenza oggi grado C.'),
}
ROOF_NOTE = ('The roof is generated from the outline and the façade from the building type that OpenStreetMap gives the outline, or from its size.',
             'Il tetto è generato dalla sagoma e la facciata dal tipo edilizio che OpenStreetMap attribuisce alla sagoma, o dalla sua dimensione.')
# The appearance of a wall whose type comes from an outline tagged building=roof (scripts/island-stock.py, open_roof).
OPEN_ROOF_NOTE = (' That outline is tagged as a roof on open sides (building=roof), such as a waterbus-stop shelter, but the island stock draws every outline with closed walls, so the façade is a placeholder, graded D.',
                  ' Quella sagoma è indicata come copertura su lati aperti (building=roof), per esempio la pensilina di un imbarcadero, ma lo stock delle isole disegna ogni sagoma con muri chiusi, perciò la facciata è un segnaposto, con grado D.')

MODEL_REMNANT_NOTE = (' That outline is the church that a detailed site’s model draws, so the part left beside the model’s plan, such as a portico or an annex, takes no type from it: its closed walls are a placeholder, graded D.',
                      ' Quella sagoma è la chiesa che il modello di un sito di dettaglio disegna, perciò la parte rimasta accanto alla pianta del modello, come un portico o un annesso, non ne prende il tipo: i suoi muri chiusi sono un segnaposto, con grado D.')

def today_record(evidence, props, prefix):
    """The evidence key of a Today island wall: the height reasoning, with the outline reasoning per attribute."""
    method = props['method']
    en, it = HEIGHT_NOTES[method]
    values = dict(cells=props.get('lidarCells', 0), storey=f'{LEVEL_HEIGHT:g}', storeys=round(props['height'] / STOREY),
                  grade=props['grades']['height'])
    own = props.get('heightNote', {})
    note = {'en': en.format(**values, note=own.get('en')),
            'it': it.format(**{**values, 'storey': values['storey'].replace('.', ',')}, note=own.get('it'))}
    if props['source'] == 'ctrn':
        state = 'matched' if 'osm' in props else 'alone'
        outline = {language: OUTLINE_NOTES['ctrn'][i].format(updated=props.get('updated') or '2010') + OUTLINE_NOTES[state][i]
                   for i, language in enumerate(('en', 'it'))}
        footprint_sources = ['veneto-edifici-2010', *(['osm-islands-2026-12-11'] if 'osm' in props else [])]
    else:
        outline = {'en': OUTLINE_NOTES['osm'][0], 'it': OUTLINE_NOTES['osm'][1]}
        footprint_sources = ['osm-islands-2026-12-11']
    for identifier, (title, url) in SOURCES.items():
        evidence.cite(identifier, title, url)
    if method == 'dated-height':
        for source in props['heightSources']:
            evidence.cite(source['id'], source['title'], source['url'])
        height_sources = [source['id'] for source in props['heightSources']]
    else:
        height_sources = {'lidar-2008': ['mase-lidar-2008'], 'island-type-median': ['mase-lidar-2008'],
                          'lagoon-type-median': ['mase-lidar-2008'], 'storey-rule': ['trincanato-venezia-minore-1948'],
                          'osm-height': ['osm-islands-2026-12-11'], 'osm-levels': ['osm-islands-2026-12-11']}[method]
    roof = {'en': ROOF_NOTE[0], 'it': ROOF_NOTE[1]}
    appearance = {'en': ROOF_NOTE[0] + OPEN_ROOF_NOTE[0], 'it': ROOF_NOTE[1] + OPEN_ROOF_NOTE[1]} if props.get('openRoof') else roof
    if props.get('modelRemnant'):
        appearance = {'en': ROOF_NOTE[0] + MODEL_REMNANT_NOTE[0], 'it': ROOF_NOTE[1] + MODEL_REMNANT_NOTE[1]}
    sources = {attribute: footprint_sources for attribute in ('position', 'footprint', 'date')}
    sources.update(height=height_sources, roof=['osm-islands-2026-12-11'], appearance=['osm-islands-2026-12-11'])
    if 'apex' in props:
        roof = appearance = props['heightNote']
        sources.update(roof=height_sources, appearance=height_sources)
    # The card is headed by the record's kind, so a named building with its own dated height is not called ordinary.
    return evidence.key(prefix, 'island-height' if method == 'dated-height' else 'city-today', note, sources,
                        {attribute: outline for attribute in ('position', 'footprint', 'date')} |
                        {'roof': roof, 'appearance': appearance})


def dated_record(evidence, entry, rule, own, prefix):
    """The evidence key of an island wall that an area's dated input places in an earlier edition. `own` is the wall's
    own height from the entry's `heights`, whose note and sources replace the height rule's."""
    for source in entry['sources']:
        evidence.cite(source['id'], source['title'], source['url'])
    ids = [source['id'] for source in entry['sources']]
    if own is not None:
        # The card is headed by the record's kind, so a wall with its own dated height is not called a storey-rule house.
        sources = {attribute: ids for attribute in ATTRIBUTES} | {'height': own['sources']}
        notes = {'height': own['note']}
        if 'appearance' in own:
            sources, notes = sources | {'appearance': own['sources']}, notes | {'appearance': own['appearance']['note']}
        # Some retained heights are estimates even when the dated source locates the footprint.
        if own.get('rule') == 'storey-rule':
            sources['height'] = [ROW_SOURCE]
            return evidence.key(prefix, 'typology', entry['note'], sources, notes)
        return evidence.key(prefix, 'island-height', entry['note'], sources, notes)
    if rule.get('rule', 'storey-rule') == 'storey-rule':
        cap = f' capped at {rule["storeyCap"]} storeys' if 'storeyCap' in rule else ''
        cap_it = f' con un massimo di {rule["storeyCap"]} piani' if 'storeyCap' in rule else ''
        height = (f' The height follows the storey rule of the parcel pipeline{cap}.',
                  f' L’altezza segue la regola dei piani della pipeline particellare{cap_it}.')
    else:
        height = (' The height is the Today height, assuming the building persisted.',
                  ' L’altezza è quella odierna, nell’ipotesi che l’edificio sia rimasto.')
    note = {'en': entry['note']['en'] + height[0], 'it': entry['note']['it'] + height[1]}
    kind = 'typology' if rule.get('rule', 'storey-rule') == 'storey-rule' else 'island-persisted'
    return evidence.key('i', kind, note, {attribute: ids for attribute in ATTRIBUTES})


def surfaces(surface, inputs):
    """Add each area's dated land and water to the surface revisions. Water also masks the island walls."""
    record = {area: {'surfaces': {}, 'landmarks': {}} for area in AREAS}
    for area in AREAS:
        for era, entry in inputs[area]['editions'].items():
            for item in entry.get('surfaces', []):
                # Each island surface names its area, so the city style can tell it from the city's own revisions.
                surface(f'{area}-{item["id"]}', item['kind'], SLOT[era], SLOT[era], make_valid(project(shape(item['geometry']))),
                        exclude_buildings=item['kind'] == 'water', area=area)
            if entry.get('surfaces'):
                record[area]['surfaces'][era] = len(entry['surfaces'])
            # The landmark states wait for the island detailed sites, which read them from this record.
            if entry.get('landmarks'):
                record[area]['landmarks'][era] = dict(sorted(entry['landmarks'].items()))
    return record


def ridge_bearing(polygon):
    """The true bearing of a part's long axis, clockwise from north modulo 180, along which its roof ridge runs."""
    corners = list(polygon.minimum_rotated_rectangle.exterior.coords)[:3]
    sides = [(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]), (corners[2][0] - corners[1][0], corners[2][1] - corners[1][1])]
    east, north = max(sides, key=lambda side: hypot(*side))
    return round(degrees(atan2(east, north)) % 180, 1)


def block_record(evidence, group):
    """The evidence key of a block group's walls: its note with how it is drawn, its sources, and for a typological
    rendering the row-house type that shapes its units."""
    for source in group['sources']:
        evidence.cite(source['id'], source['title'], source['url'])
    ids = [source['id'] for source in group['sources']]
    storeys = group['storeys']
    # One storey reads in the singular.
    floors = {'en': f'{storeys} storey' + ('s' if storeys != 1 else ''), 'it': f'{storeys} pian' + ('i' if storeys != 1 else 'o')}
    if group.get('whole'):
        note = {'en': f'{group["note"]["en"]} It is drawn as one mass of {floors["en"]} at 3.1 m, with the façade of its type and a roof generated along its long axis.',
                'it': f'{group["note"]["it"]} È disegnato come un’unica massa di {floors["it"]} di 3,1 m, con la facciata del suo tipo e un tetto generato lungo l’asse maggiore.'}
        return evidence.key('i', 'block-group', note, {attribute: ids for attribute in ATTRIBUTES})
    depth = group.get('depth', ROW_DEPTH)
    note = {'en': f'{group["note"]["en"]} Its built land is rendered typologically, after the Venetian row house of Trincanato’s Venezia minore: a row of roof units along the streets, canals and quays it faces, each with its own pitched roof and of {floors["en"]} give or take one, with the block’s interior left open as courtyards and gardens. The row’s {depth:g} m depth is illustrative and the 8–12 m between its subdivision points a nominal spacing; neither is taken from Trincanato’s plates. The units are not individual buildings, so their footprints are D.',
            'it': f'{group["note"]["it"]} Il costruito è reso per tipologia, secondo la casa a schiera veneziana di Venezia minore di Trincanato: una fila di unità di copertura lungo le calli, i canali e le fondamenta su cui affaccia, ciascuna con il proprio tetto a falde e di {floors["it"]}, uno in più o in meno, con l’interno dell’isolato lasciato aperto come corti e orti. La profondità di {depth:g} m della fila è indicativa e gli 8–12 m fra i punti di suddivisione una spaziatura nominale; nessuna delle due è tratta dalle tavole di Trincanato. Le unità non sono singoli edifici, perciò le loro impronte hanno grado D.'}
    sources = {attribute: ids for attribute in ATTRIBUTES}
    for attribute in ('footprint', 'height', 'roof', 'appearance'):
        sources[attribute] = ids + [ROW_SOURCE]
    return evidence.key('i', 'block-units', note, sources)


def unit_grades(group):
    """A typological unit keeps its group's position, height and date; its footprint is D, and its roof and its
    façade, by type, are C."""
    return {**group['grades'], 'footprint': 'D', 'roof': 'C', 'appearance': 'C'}


def row_units(part, frontage, depth, name):
    """Split a block group's part into roof units along the edges it fronts. Returns (unit name, polygon, ridge bearing)
    for each unit, in the order of the frontage. A part narrower than two row depths is filled; a wider one keeps its
    interior open, and a part of about two houses or less is one unit. A group without a frontage fronts its whole
    boundary; where a group gives its frontage, a part the frontage does not reach has no row: it stays open, unless it is
    narrower than two row depths, when it is filled. Seeds a nominal 8–12 m apart along the frontage, the spacing drawn
    from the hash of the part's name, divide the band into cells, so the same input gives the same units."""
    narrow = part.buffer(-depth).is_empty
    if frontage is None:
        front = part.boundary
    else:
        front = frontage.intersection(part.buffer(1))
        if front.is_empty:
            if not narrow:
                return []
            front = part.boundary
    # Ignore narrow bank fragments before treating a small part as one house. Twice area / perimeter
    # approximates the width of a long strip. Some on Murano were under 2 m wide and over 100 m long.
    if part.area <= 2 * ROW_WIDTHS[-1] * depth:
        if 2 * part.area / part.length < 2:
            return []
        return [(name, part, ridge_bearing(part))]
    # The band ends square where the frontage stops, as a row does against a garden.
    band = part if narrow else part.intersection(front.buffer(depth, cap_style='flat'))
    merged = line_merge(front) if front.geom_type == 'MultiLineString' else front
    lines = [line for line in getattr(merged, 'geoms', [merged]) if line.geom_type == 'LineString' and line.length > 0]
    seeds, bearings = [], []
    for line in lines:
        at, step = 0.0, 0
        while at < line.length:
            width = ROW_WIDTHS[int(sha256(f'{name}-{len(seeds)}'.encode()).hexdigest(), 16) % len(ROW_WIDTHS)]
            middle = min(at + width / 2, line.length)
            point = line.interpolate(middle)
            ahead, behind = line.interpolate(min(middle + 1, line.length)), line.interpolate(max(middle - 1, 0))
            seeds.append(point)
            bearings.append(round(degrees(atan2(ahead.x - behind.x, ahead.y - behind.y)) % 180, 1))
            at += width
            step += 1
    if len(seeds) < 2:
        return [(name, band, ridge_bearing(band))] if not band.is_empty else []
    cells = voronoi_polygons(MultiPoint(seeds), extend_to=band.envelope.buffer(depth * 4))
    units = []
    for cell in cells.geoms:
        index = next(i for i, seed in enumerate(seeds) if cell.covers(seed))
        piece = cell.intersection(band)
        parts = sorted((p for p in getattr(piece, 'geoms', [piece]) if p.geom_type == 'Polygon' and p.area >= MIN_AREA),
                       key=lambda p: -p.area)
        for order, polygon in enumerate(parts):
            units.append((index, order, polygon, bearings[index]))
    return [(f'{name}-u{index + 1}' + (f'-{order + 1}' if order else ''), polygon, bearing)
            for index, order, polygon, bearing in sorted(units, key=lambda unit: unit[:2])]


def unit_storeys(name, storeys):
    """A unit's storeys: the group's, one more or one fewer by the hash of the unit's name, from 1 to 8."""
    return max(1, min(8, storeys + int(sha256(name.encode()).hexdigest(), 16) % 3 - 1))


def block_groups(building, evidence, masks, inputs, record, rows, tree, cleared, walls):
    """Draw each edition's block groups as merged massing on the ground that the edition's island walls, dated water and
    detailed sites leave, each part one wall with the group's storeys, façade type and a ridge along its long axis."""
    # A wall unchanged between consecutive editions is drawn once across them, as the city's walls are.
    walls_by_form = {}
    for area in AREAS:
        record[area]['blockWalls'] = {}
        for era, entry in inputs[area]['editions'].items():
            edition = SLOT[era]
            taken = union_all([masks[edition], cleared[area], *walls.get((area, edition), [])])
            for group in entry.get('blockGroups', []):
                key = block_record(evidence, group)
                geometry = make_valid(project(shape(group['geometry'])))
                frontage = make_valid(project(shape(group['frontage']))) if 'frontage' in group else None
                rest = geometry.difference(taken) if taken.intersects(geometry) else geometry
                parts = sorted((part for part in getattr(rest, 'geoms', [rest]) if part.geom_type == 'Polygon' and part.area >= MIN_AREA),
                               key=lambda part: -part.area)
                for index, part in enumerate(parts):
                    identifier = f'island-block-{area}-{group["id"]}' + (f'-{index + 1}' if index else '')
                    if group.get('whole'):
                        units, grades = [(identifier, part, ridge_bearing(part))], group['grades']
                    else:
                        units, grades = row_units(part, frontage, group.get('depth', ROW_DEPTH), identifier), unit_grades(group)
                    for name, unit, bearing in units:
                        drawn = unit.simplify(0.4)
                        # The wall writer rounds coordinates to six decimals. A narrow notch in a row
                        # can collapse to a doubled edge at that precision. Clean it before roofing.
                        if not group.get('whole') and drawn.minimum_clearance < 0.14:
                            rounded = transform(drawn, lambda x, y: tuple(v.round(6) for v in geographic(x, y)), interleaved=False)
                            if not rounded.is_valid:
                                clean = rounded.buffer(0)
                                drawn = project(max(getattr(clean, 'geoms', [clean]), key=lambda p: p.area))
                        if drawn.is_empty or drawn.area < MIN_AREA:
                            continue
                        if area_owner(drawn, rows, tree) != area:
                            record[area]['detachedFragments'] += 1
                            continue
                        storeys = group['storeys'] if group.get('whole') else unit_storeys(name, group['storeys'])
                        form = (area, name, drawn.wkt, round(storeys * STOREY, 2), key, group['type'], bearing,
                                tuple(grades[attribute] for attribute in ATTRIBUTES))
                        walls_by_form.setdefault(form, (drawn, []))[1].append(edition)
                        record[area]['blockWalls'][era] = record[area]['blockWalls'].get(era, 0) + 1
    for (area, name, _, height, key, facade, bearing, grades), (drawn, editions) in walls_by_form.items():
        editions = sorted(editions)
        runs = [[editions[0]]]
        for edition in editions[1:]:
            runs[-1].append(edition) if edition == runs[-1][-1] + 1 else runs.append([edition])
        for run in runs:
            building(run[0], run[-1], drawn, height, sum(map(ord, name)) % 6, name, drawn.representative_point(),
                     evidence_id=key, facade_type=facade, island_area=area, height_source=BLOCK_SOURCE,
                     height_method='island-block-group', ridge_deg=bearing,
                     **{f'{attribute}_grade': grade for attribute, grade in zip(ATTRIBUTES, grades)})


def stock(building, evidence, masks, inputs, record):
    """Draw the island stock in Today and in each edition whose dated input places it. Returns the bake record."""
    with gzip.open(STOCK, 'rt') as source:
        features = json.load(source)['features']
    rows = [(area, polygon) for area, items in area_polygons().items() for polygon in items]
    tree = STRtree([polygon for _, polygon in rows])
    cleared = clearances(inputs)
    for area in AREAS:
        record[area].update(todayWalls=0, datedWalls={}, detachedFragments=0)
    # The walls each area draws in each edition, which its block groups give way to.
    walls = {}
    for item in features:
        props = item['properties']
        area = props['area']
        entries = inputs[area]['editions']
        footprint = make_valid(project(shape(item['geometry'])))
        anchor = footprint.representative_point()
        # Keep records of towers with a separate cap from renumbering the evidence keys of every later island wall.
        prefix = 'u' if 'apex' in props else 'i'
        for edition in standing_slots(entries, props['id'], anchor):
            part = footprint.difference(masks[edition]) if masks[edition].intersects(footprint) else footprint
            # A detailed site's model draws its own building, so the island walls end where its plan begins.
            part = part.difference(cleared[area]) if cleared[area].intersects(part) else part
            if part.area < MIN_AREA:
                continue
            era = ERA[edition]
            if era == 'today':
                grades = props['grades']
                key = today_record(evidence, props, prefix)
                height = props['height']
                changes = dict(height_source='period-city-today', height_method=props['method'])
                if 'apex' in props:
                    changes.update(flat_cap=True, taper_rise=props['apex'] - height)
                record[area]['todayWalls'] += 1
            else:
                entry = entries[era]
                rule = entry.get('height', {'rule': 'storey-rule'})
                height = props['height'] if rule.get('rule') == 'today' else storey_height(footprint, rule)
                grades = entry['grades']
                # A dated source can give one building its own height, such as a church's or a hotel's.
                own = entry.get('heights', {}).get(props['id'])
                if own is not None:
                    height, grades = own['metres'], dict(grades, height=own['grade'])
                    if 'appearance' in own:
                        grades['appearance'] = own['appearance']['grade']
                key = dated_record(evidence, entry, rule, own, prefix)
                changes = dict(height_source='period-city-typology', height_method='island-dated-input')
                record[area]['datedWalls'][era] = record[area]['datedWalls'].get(era, 0) + 1
            for polygon in getattr(part, 'geoms', [part]):
                if polygon.geom_type != 'Polygon' or polygon.area < MIN_AREA:
                    continue
                drawn = polygon.simplify(0.4)
                # A mask can leave a fragment standing off the island, such as the water side of a house that a dated
                # surface floods. Each drawn fragment keeps a footing on its own area's registered polygons.
                if area_owner(drawn, rows, tree) != area:
                    record[area]['detachedFragments'] += 1
                    continue
                building(edition, edition, drawn, height, sum(map(ord, props['id'])) % 6,
                         props['id'], anchor, evidence_id=key, facade_type=props['facade'], island_area=area,
                         **changes, **{f'{attribute}_grade': grades[attribute] for attribute in ATTRIBUTES})
                walls.setdefault((area, edition), []).append(drawn)
    block_groups(building, evidence, masks, inputs, record, rows, tree, cleared, walls)
    return record
