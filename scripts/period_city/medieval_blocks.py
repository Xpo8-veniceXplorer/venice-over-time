"""Derive the c. 1200 and c. 1346 block groups from the 1500 groups and the medieval research layer.

Each 1500 roof unit is clipped to the edge of built ground of its edition, minus the detailed
sites, dated waterways and open precincts the early editions already model, the working-water
channels of the early landscape, the canals filled between the edition and 1500, and the canal
network of medieval_canals.py. Every surviving unit is placed in a parish core, on reclaimed
ground or in the outskirts. Its walls,
covering, storeys and any open plot are drawn deterministically from the research shares for
that setting. See research/notes/city/period-city-medieval-blocks.md.
"""

import argparse
from collections import Counter, defaultdict
import gzip
from hashlib import sha256
import json
from math import atan2, cos, degrees, radians, sin
from pathlib import Path
from subprocess import check_output
from types import SimpleNamespace

from pyproj import Transformer
from shapely import STRtree, make_valid, normalize, orient_polygons, prepare, set_precision, transform, union_all
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, mapping, shape

from .medieval_landmarks import build_landmarks, landmark_sources, palace_status

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'research' / 'data' / 'period-city'
BLOCKS_1500 = DATA / 'blocks-1500.geojson.gz'
EDGES = DATA / 'medieval-edges.json'
EVENTS = DATA / 'events.json'
LANDMARKS = DATA / 'medieval-landmarks.json'
SITES_SCRIPT = ROOT / 'scripts' / 'period_city' / 'early_sites.mjs'
SOURCE_PAGE = 'https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/main'
TO_METRIC = Transformer.from_crs(4326, 32633, always_xy=True).transform
TO_GEOGRAPHIC = Transformer.from_crs(32633, 4326, always_xy=True).transform

EDITIONS = {'c1200': 1200, 'c1346': 1346}
# Written by scripts/period_city/medieval_canals.py, which runs first.
CANALS = {edition: DATA / f'canals-{edition}.geojson.gz' for edition in EDITIONS}
ATTRIBUTES = ('position', 'footprint', 'height', 'roof', 'appearance', 'date')
GRID = 0.01
# The published edges are simplified by 3 m. Widening them by the same amount keeps the
# 1808 canal fronts whole; blocks never stand in the wide water beyond them.
EDGE_TOLERANCE = 3
SIMPLIFY = 0.2
MIN_UNIT_M2 = 12
# A clipped piece that vanishes under this inward buffer is a sliver, not a house.
SLIVER_M = 0.9
MIN_PASSAGE_HEADROOM = 2.4
FILL_CORRIDOR_M = 2

# Early-site kinds that hold a modeled structure, a dated waterway, marsh or paving.
CUT_KINDS = {'building', 'block', 'water', 'marsh', 'surface'}
# Ground features that are precincts or open ground rather than housing land.
OPEN_GROUND = {
    'medieval-rialto-market-open', 'medieval-arsenale-yard-ground-early', 'medieval-arsenale-yard-ground-late',
    'medieval-olivolo-precinct', 'medieval-zanipolo-site', 'medieval-giudecca-west-convent-ground',
    'medieval-san-giorgio-monastic-ground',
}

# Dated zones that are the precinct of an institution: the state shipyard, hospitals, convents
# and church pads. The Arsenale is modeled as a detailed site. The rest stay open ground,
# since no ordinary houses stood on them.
INSTITUTION_ZONES = {
    'arsenale-vecchio-ground', 'arsenale-nuovo-ground', 'crociferi-islet', 'zanipolo-grant', 'zirada-hospital',
    'santa-croce-giudecca-monastery', 'giudecca-west-convent', 'giudecca-west-church', 'santa-lucia-church',
    'bake-santa-chiara', 'sant-elena-islet',
}

# Masonry storey heights from Dorigo's domus a statio: 30 Roman feet for two storeys and 42 for
# three, at 0.296 m a foot. Timber houses take the atlas typology storey of 3.1 m.
MASONRY_HEIGHT = {1: 4.45, 2: 8.88, 3: 12.43}
TIMBER_STOREY = 3.1
BRICK = {'c1200': 'altinella-brick', 'c1346': 'gothic-brick'}
# Open lots beyond the parish cores. No source gives a share, so these are modeling assumptions.
OPEN_SHARE = {'c1200': {'core': 0, 'outskirts': 0.30}, 'c1346': {'core': 0, 'outskirts': 0.15, 'reclaimed': 0.40}}
# Dorigo's coreRule text: about 7.5 ha a parish, a disc of about 155 m radius.
PARISH_RADIUS_M = 155
DOCUMENTED_OPEN = (
    dict(core='san-moise', editions=('c1200',), share=0.5,
         en='Dorigo records orchards and vineyards along the Canal at San Moisè in 1144.',
         it='Dorigo registra orti e vigne lungo il Canale a San Moisè nel 1144.'),
    dict(core='san-samuele', editions=('c1200', 'c1346'), share=0.5,
         en='Crouzet-Pavan records the fishponds and marsh of San Samuele, and a public piscina still there in 1335.',
         it='Crouzet-Pavan ricorda le peschiere e le paludi di San Samuele e una piscina pubblica ancora presente nel 1335.'),
)
# OpenStreetMap, © OpenStreetMap contributors, ODbL 1.0. Present street on the filled course.
PINNED_OSM = {
    'way/172200633': dict(version=12, coordinates=[
        [12.3299075, 45.4437469], [12.329975, 45.4437123], [12.3300809, 45.4436577], [12.3301643, 45.4436167],
        [12.3302435, 45.4435862], [12.3303311, 45.4435594], [12.3305991, 45.4435058], [12.3308426, 45.443457],
        [12.3309476, 45.4434286], [12.331214, 45.4433566], [12.3312626, 45.4433438], [12.3314763, 45.4432988]]),
}

SETTING_LABELS = {
    'core': ('Parish core', 'Nucleo parrocchiale'),
    'outskirts': ('Outskirts', 'Periferia'),
    'reclaimed': ('Reclaimed ground', 'Terreno bonificato'),
}
MATERIAL_LABELS = {
    'timber': ('timber', 'legno'),
    'altinella-brick': ('small altinella brick', 'piccolo mattone altinella'),
    'gothic-brick': ('Gothic brick', 'mattone gotico'),
    'clay-roof-tile': ('clay tile', 'coppi'),
    'shingle': ('shingle', 'scandole'),
    'straw-thatch': ('straw thatch', 'paglia'),
}


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def metric(geometry):
    return set_precision(make_valid(transform(geometry, TO_METRIC, interleaved=False)), GRID)


def polygons(geometry):
    if geometry.is_empty:
        return []
    if geometry.geom_type == 'Polygon':
        return [geometry]
    if hasattr(geometry, 'geoms'):
        return [part for child in geometry.geoms for part in polygons(child)]
    return []


def draw(edition, identifier, purpose):
    """A uniform number in [0, 1) fixed by the edition, the unit and the purpose."""
    digest = sha256(f'{edition}|{purpose}|{identifier}'.encode()).digest()
    return int.from_bytes(digest[:8], 'big') / 2 ** 64


def midpoint(values):
    low, high = values
    return (low + high) / 200


def lonlat(geometry):
    """WGS 84 GeoJSON geometry at 1e-7 degrees, simplified in metres first."""
    simplified = geometry.simplify(SIMPLIFY, preserve_topology=True)
    geographic = set_precision(transform(simplified, TO_GEOGRAPHIC, interleaved=False), 1e-7)
    parts = [part for part in polygons(make_valid(geographic)) if part.area > 0]
    if not parts:
        return None
    shaped = orient_polygons(normalize(parts[0] if len(parts) == 1 else MultiPolygon(parts)))
    result = mapping(shaped)

    def rounded(ring):
        return [[round(x, 7), round(y, 7)] for x, y in ring]

    if result['type'] == 'Polygon':
        return dict(type='Polygon', coordinates=[rounded(ring) for ring in result['coordinates']])
    return dict(type='MultiPolygon', coordinates=[[rounded(ring) for ring in part] for part in result['coordinates']])


def true_bearing(centre, grid_bearing):
    """Convert a ridge bearing from UTM grid north to true north at the unit."""
    angle = radians(grid_bearing)
    (x0, y0) = TO_GEOGRAPHIC(centre.x, centre.y)
    (x1, y1) = TO_GEOGRAPHIC(centre.x + 10 * sin(angle), centre.y + 10 * cos(angle))
    east = (x1 - x0) * cos(radians(y0))
    return round(degrees(atan2(east, y1 - y0)) % 180, 1)


def export_sites():
    return json.loads(check_output(['node', str(SITES_SCRIPT)], cwd=ROOT, text=True))


def paint(base, zones, edition):
    """Paint the dated zones in file order. The last active zone wins, as in medieval_edges.py."""
    state = {'built': base}
    for zone, geometry in zones:
        value = zone['states'].get(edition)
        if value is None:
            continue
        piece = geometry.intersection(base)
        if piece.is_empty:
            continue
        state = {name: area.difference(piece) for name, area in state.items()}
        state[value] = state[value].union(piece) if value in state else piece
    return state


def event_masks(events, year):
    """Canals open at the edition that were filled before 1500, as corridors around the later street."""
    masks = []
    for event in events:
        if event['earliest'] <= year or 0 not in event['effect']['after']:
            continue
        if event['kind'] != 'canal-fill':
            raise ValueError(f'{event["id"]}: no medieval mask rule for {event["kind"]} events before 1500')
        lines = []
        for ref in event['geometryRef']:
            if ref['type'] != 'osm' or ref['role'] != 'after':
                raise ValueError(f'{event["id"]}: unsupported geometry reference {ref["type"]}/{ref["role"]}')
            for way in ref['ways']:
                pinned = PINNED_OSM.get(f'way/{way}')
                if not pinned:
                    raise ValueError(f'{event["id"]}: way/{way} is not pinned')
                lines.append(metric(LineString(pinned['coordinates'])))
        masks.append((event['id'], union_all(lines).buffer(FILL_CORRIDOR_M, cap_style='flat')))
    return masks


# Storey ranges in the research text for each setting (materialMix.shares[].storeys).
STOREY_RANGE = {
    ('c1200', 'core'): (1, 2), ('c1200', 'outskirts'): (1, 1),
    ('c1346', 'core'): (2, 3), ('c1346', 'outskirts'): (1, 2), ('c1346', 'reclaimed'): (1, 2),
}


def storeys_for(edition, setting, masonry, storeys_1500):
    """Masonry houses take the top of the research range and timber houses the bottom, never above 1500."""
    low, high = STOREY_RANGE[(edition, setting)]
    return max(1, min(high if masonry else low, storeys_1500))


def height_for(storeys, masonry):
    return MASONRY_HEIGHT[storeys] if masonry else round(storeys * TIMBER_STOREY, 2)


def covering(tile, masonry, setting):
    if tile:
        return 'clay-roof-tile'
    # Shingle roofs on masonry walls at San Marco in 1161. Timber houses beyond the cores are
    # the thatched paliadiciae of the deeds.
    return 'shingle' if masonry or setting == 'core' else 'straw-thatch'


def percent(share):
    value = round(share * 100, 1)
    return f'{value:g}'


def italian(number):
    return number.replace('.', ',')


def del_percent(share):
    """'del 12%', 'dell’8%' or 'dello 0%': the Italian article follows how the number is read."""
    whole = int(float(share))
    article = 'dello ' if float(share) == 0 else 'dell’' if whole in (1, 8, 11) or 80 <= whole <= 89 else 'del '
    return f'{article}{italian(share)}%'


def documented_record(rule, name):
    """The documented open ground near a parish church, with the share its plots were drawn from."""
    share = percent(rule['share'])
    return dict(
        en=rule['en'], it=rule['it'], share=rule['share'], label=dict(en=name, it=name),
        reasoning=dict(appearance=dict(
            en=f'Within {PARISH_RADIUS_M} m of {name} the lot is drawn as an open plot, yard or garden from an assumed share '
               f'of {share}% for documented open ground. {rule["en"]} No source gives the share, so it is a modeling assumption.',
            it=f'Entro {PARISH_RADIUS_M} m da {name} il lotto è disegnato libero, come terreno, corte od orto, secondo una quota '
               f'ipotizzata del {italian(share)}% per i terreni liberi documentati. {rule["it"]} Nessuna fonte indica la quota, '
               'che è quindi un’ipotesi di modello.')))


def setting_profiles(edition, mix):
    brick_en, brick_it = MATERIAL_LABELS[BRICK[edition]]
    profiles = {}
    for setting, shares in mix.items():
        masonry, tile, open_share = (percent(shares['masonry']), percent(shares['tile']),
                                     percent(OPEN_SHARE[edition][setting]))
        label_en, label_it = SETTING_LABELS[setting]
        where = {
            'core': (f'Within 100 m of a parish church listed for this edition, or within 60 m of the Rialto–San Marco spine.',
                     'Entro 100 m da una chiesa parrocchiale elencata per questa edizione, o entro 60 m dall’asse Rialto–San Marco.'),
            'reclaimed': ('Ground the research marks as reclaimed in the decades before this edition, with lots laid out and houses sparse.',
                          'Terreno che la ricerca indica come bonificato nei decenni precedenti, con lotti tracciati e case rade.'),
            'outskirts': ('Built ground beyond the parish cores.', 'Suolo edificato oltre i nuclei parrocchiali.'),
        }[setting]
        profiles[setting] = dict(
            label=dict(en=label_en, it=label_it),
            shares=dict(masonry=shares['masonry'], tile=shares['tile'], open=OPEN_SHARE[edition][setting],
                        masonryRange=shares['masonryRange'], tileRange=shares['tileRange'], storeys=shares['storeys']),
            note=dict(
                en=f'{where[0]} Shares for this setting: {masonry}% masonry, {tile}% tiled roofs, {open_share}% open plots.',
                it=f'{where[1]} Quote per questo ambito: {italian(masonry)}% in muratura, {italian(tile)}% con coppi, '
                   f'{italian(open_share)}% lotti liberi.'),
            grades=dict.fromkeys(ATTRIBUTES, 'C'),
            # An open plot has no walls or roof. Its appearance and date reasoning are its own.
            plotGrades=dict(dict.fromkeys(ATTRIBUTES, 'C'), height='N', roof='N'),
            plotReasoning=dict(
                appearance=dict(
                    en=f'The lot is drawn as an open plot, yard or garden from an assumed share of {open_share}% for this setting. '
                       'The research describes scattered settlement beyond the parish cores and houses sparse on newly reclaimed '
                       'lots. No source gives a share, so it is a modeling assumption.',
                    it=f'Il lotto è disegnato libero, come terreno, corte od orto, secondo una quota ipotizzata {del_percent(open_share)} '
                       'per questo ambito. La ricerca descrive un abitato rado oltre i nuclei parrocchiali e case rade sui lotti '
                       'appena bonificati. Nessuna fonte indica la quota, che è quindi un’ipotesi di modello.'),
                date=dict(
                    en='The lot lies inside the dated edge of built ground for this edition. Whether it stood open at this date '
                       'comes from the assumed share, not from a record of the lot.',
                    it='Il lotto si trova entro il limite datato del suolo edificato di questa edizione. Che fosse libero a questa '
                       'data deriva dalla quota ipotizzata, non da un documento sul lotto.'),
            ),
            sources=dict(
                position=['epfl-1808', 'blocks-1500', 'medieval-edges'],
                footprint=['epfl-1808', 'dorigo-1995'],
                height=['dorigo-1995', 'trincanato-venezia-minore-1948', 'gianighian-pavanini-dietro-i-palazzi-1984', 'blocks-1500'],
                roof=['dorigo-1995', 'crouzet-pavan-1997', 'medieval-edges', 'blocks-1500'],
                appearance=['dorigo-1995', 'crouzet-pavan-1995', 'medieval-edges'],
                date=['medieval-edges', 'dorigo-1995', 'crouzet-pavan-1995', 'crouzet-pavan-1997'],
            ),
            reasoning=dict(
                position=dict(
                    en='The unit keeps the position of its 1808 parcel, carried back through the 1500 block group, inside the dated edge of built ground for this edition.',
                    it='L’unità conserva la posizione della particella del 1808, riportata attraverso il gruppo del 1500, entro il limite datato del suolo edificato di questa edizione.'),
                footprint=dict(
                    en='The 1808 parcel stands in for a medieval lot. Dorigo’s deeds describe small plots of 15 to 30 feet a side and domus lots of 60 by 90 Roman feet, the same scale as the parcels. No survey of this date exists.',
                    it='La particella del 1808 sostituisce un lotto medievale. Gli atti citati da Dorigo descrivono piccoli lotti di 15–30 piedi di lato e lotti di domus di 60 per 90 piedi romani, alla stessa scala delle particelle. Non esiste un rilievo di questa data.'),
                height=dict(
                    en=f'The research gives these storeys for this setting: “{shares["storeys"]["en"]}” Masonry houses take the top of that range and timber houses the bottom. No unit has more storeys than its 1500 estimate, so a few fall below the range. Masonry houses take Dorigo’s domus a statio heights: 30 Roman feet (8.9 m) for two storeys and 42 feet (12.4 m) for three. One masonry storey is modeled as 4.45 m, half the two-storey height, which is an assumption. These storeys are taller than the 3.1 m typology storey of the 1500 massing, so a masonry house can stand higher than its 1500 unit. Timber houses take the 3.1 m storey.',
                    it=f'La ricerca indica per questo ambito: “{shares["storeys"]["it"]}” Le case in muratura prendono il valore più alto dell’intervallo e quelle in legno il più basso. Nessuna unità ha più piani della stima del 1500, perciò alcune restano sotto l’intervallo. Le case in muratura prendono le altezze della domus a statio di Dorigo: 30 piedi romani (8,9 m) per due piani e 42 piedi (12,4 m) per tre. Un piano in muratura è modellato a 4,45 m, metà dell’altezza di due piani, come ipotesi. Questi piani sono più alti del piano tipologico di 3,1 m del volume del 1500, perciò una casa in muratura può superare la sua unità del 1500. Le case in legno prendono il piano di 3,1 m.'),
                roof=dict(
                    en=f'The covering is drawn for each unit from the research share for this setting: {tile}% clay tile. Untiled masonry houses, and untiled timber houses in the parish cores, take shingle, as on the masonry house roofed with shingle at San Marco in 1161. Other timber houses take straw thatch. The ridge follows the 1500 frontage. The pitch is inferred from the covering.',
                    it=f'Il manto è estratto per ogni unità dalla quota della ricerca per questo ambito: {italian(tile)}% in coppi. Le case in muratura senza coppi, e quelle in legno dei nuclei parrocchiali, hanno scandole, come la casa in muratura coperta di scandole a San Marco nel 1161. Le altre case in legno hanno tetti di paglia. Il colmo segue il fronte del 1500. La pendenza è desunta dal manto.'),
                appearance=dict(
                    en=f'The wall material is drawn for each unit from the research share for this setting: {masonry}% masonry of {brick_en}, the rest timber. The shares are the midpoints of the research ranges, which the research grades C as modeling assumptions. Colours are the period material colours, not observed ones.',
                    it=f'Il materiale delle pareti è estratto per ogni unità dalla quota della ricerca per questo ambito: {italian(masonry)}% in muratura di {brick_it}, il resto in legno. Le quote sono i valori medi degli intervalli della ricerca, che li classifica C come ipotesi di modello. I colori sono quelli dei materiali d’epoca, non osservati.'),
                date=dict(
                    en='The unit stands because its ground is built in this edition’s dated edge. The zone dates come from records located by parish, not from the fabric of this house.',
                    it='L’unità è presente perché il suo suolo risulta edificato nel limite datato di questa edizione. Le date delle zone derivano da documenti localizzati per parrocchia, non dalla struttura di questa casa.'),
            ),
        )
    return profiles


def build(blocks, edges, events, exported, landmark_data, canals):
    zones = [(zone, metric(shape(zone['geometry']))) for zone in edges['zones']]
    units_1500 = sorted((f for f in blocks['features'] if f['properties']['kind'] == 'roof-unit'),
                        key=lambda f: f['properties']['id'])
    groups_1500 = {f['properties']['id']: f for f in blocks['features'] if f['properties']['kind'] == 'block-group'}
    children = defaultdict(list)
    for unit in units_1500:
        children[unit['properties']['block_id']].append(unit)
    unit_shapes = {f['properties']['id']: metric(shape(f['geometry'])) for f in units_1500}
    group_shapes = {key: metric(shape(f['geometry'])) for key, f in groups_1500.items()}
    cores_by_id = {core['id']: core for core in edges['parishCores']}
    unit_pairs = [(f['properties'], unit_shapes[f['properties']['id']]) for f in units_1500]
    geo = SimpleNamespace(metric=metric, lonlat=lonlat, true_bearing=true_bearing, TO_GEOGRAPHIC=TO_GEOGRAPHIC)

    collections, summary = {}, {}
    for edition, year in EDITIONS.items():
        edge = union_all([metric(shape(edges['edges'][area][edition]['geometry'])) for area in edges['areas']])
        prepare(edge)
        # Repaint the dated zones over the widened edge, so the tolerance never reaches ground a
        # zone makes water, marsh or open at this edition, such as the later land of the research.
        state = paint(edge.buffer(EDGE_TOLERANCE), zones, edition)
        land = union_all([state[name] for name in ('built', 'reclaimed') if name in state])
        reclaimed = state.get('reclaimed', Polygon())
        cores = union_all(
            [metric(Point(core['coordinate'])).buffer(edges['coreRule']['coreRadiusM'])
             for core in edges['parishCores'] if edition in core['editions']] +
            [metric(LineString(spine['construction']['line'])).buffer(spine['construction']['metres'])
             for spine in edges['coreRule']['spines'] if edition in spine['editions']])
        # The parcel holding a listed parish church is the church, not a house. It stays open.
        churches = [(core['id'], metric(Point(core['coordinate']))) for core in edges['parishCores']
                    if edition in core['editions']]
        church_sites = {}
        documented = [(rule, metric(Point(cores_by_id[rule['core']]['coordinate'])).buffer(PARISH_RADIUS_M))
                      for rule in DOCUMENTED_OPEN if edition in rule['editions']]
        for shape_ in [reclaimed, cores]:
            prepare(shape_)

        sites = exported[edition]['sites']
        cuts = [(site['id'], metric(shape(site['geometry']))) for site in sites
                if site['kind'] in CUT_KINDS or site['id'] in OPEN_GROUND]
        cuts += [(zone['id'], geometry) for zone, geometry in zones
                 if zone['id'] in INSTITUTION_ZONES and zone['states'].get(edition) in {'built', 'reclaimed'}]
        channels = [(channel['id'], metric(shape(channel['geometry']))) for channel in exported[edition]['channels']]
        masks = event_masks(events['events'], year)
        # Churches, campanili and palaces keep clear of the site structures and waterways, and the
        # houses are cut around them.
        kinds = {site['id']: site['kind'] for site in sites}
        # Clear the exported canals by the simplification, so a simplified house cannot reach into one.
        network = [('medieval-canals', union_all([metric(shape(f['geometry'])) for f in canals[edition]['features']])
                    .buffer(SIMPLIFY))]
        blocked = union_all([geometry for identifier, geometry in cuts if kinds.get(identifier) in CUT_KINDS] +
                            [geometry for _, geometry in channels + masks + network])
        water = union_all([geometry for identifier, geometry in cuts if kinds.get(identifier) == 'water'] +
                          [geometry for _, geometry in channels])
        landmarks, footprints, landmark_summary = build_landmarks(
            edition, year, landmark_data, edges, unit_pairs, geo, land, blocked, water)
        site_cuts = list(cuts)
        cuts += footprints
        removed = union_all([geometry for _, geometry in cuts + channels + masks + network])
        allowed = land.difference(removed)
        prepare(allowed)
        prepare(removed)

        mix = {}
        for row in edges['materialMix']['shares']:
            if row['edition'] != edition:
                continue
            tile, straw = midpoint(row['tileRoofsPct']), midpoint(row['strawOrShingleRoofsPct'])
            if abs(tile + straw - 1) > 1e-9:
                raise ValueError(f'{edition}/{row["setting"]}: tile and straw midpoints do not sum to 100%')
            storeys_it = {
                'One to two. Domus a statio about 9–10 m to the loggia.':
                    'Da uno a due. La domus a statio arriva a circa 9–10 m alla loggia.',
                'One, ground-floor houses with timber service sheds.':
                    'Uno, case a piano terra con annessi di servizio in legno.',
                'Two to three. A second piano nobile appears from the fourteenth century.':
                    'Da due a tre. Dal Trecento compare un secondo piano nobile.',
                'One to two.': 'Da uno a due.',
                'One to two, on new lots with gaps.': 'Da uno a due, su lotti nuovi con vuoti.',
            }
            mix[row['setting']] = dict(masonry=midpoint(row['masonryHousesPct']), tile=tile,
                                       masonryRange=row['masonryHousesPct'], tileRange=row['tileRoofsPct'],
                                       storeys=dict(en=row['storeys'], it=storeys_it[row['storeys']]))
        profiles = setting_profiles(edition, mix)

        features, groups = [], defaultdict(lambda: dict(units=[], open=[], events=set()))
        dropped = Counter()
        for unit in units_1500:
            props = unit['properties']
            source = unit_shapes[props['id']]
            # Large 1808 institutional massing is a church, convent or public building, not a house.
            if props['type'] == 'institutional':
                dropped['institutional'] += 1
                continue
            reserved = [core for core, point in churches if source.contains(point)]
            if reserved:
                church_sites.update(dict.fromkeys(reserved, props['id']))
                dropped['churchSite'] += 1
                continue
            if allowed.contains(source):
                clipped = source
            elif not allowed.intersects(source):
                dropped['outsideOrCut'] += 1
                continue
            else:
                clipped = make_valid(source.intersection(allowed))
            parts = [part for part in polygons(clipped)
                     if part.area >= MIN_UNIT_M2 and not part.buffer(-SLIVER_M).is_empty]
            if not parts:
                dropped['sliver'] += 1
                continue
            piece = max(parts, key=lambda part: (part.area, part.wkb))
            # A unit mostly in the tolerance band is a strip along the edge, not a house within it.
            if not edge.contains(piece) and piece.intersection(edge).area < piece.area / 2:
                dropped['edgeBand'] += 1
                continue
            hit = [identifier for identifier, mask in masks if mask.intersects(source)]
            centre = piece.representative_point()
            setting = 'core' if cores.contains(centre) else 'reclaimed' if reclaimed.contains(centre) else 'outskirts'
            if setting not in mix:
                setting = 'outskirts'
            identifier = f'{edition}-{props["id"].removeprefix("roof-")}'
            group_id = f'{edition}-{props["block_id"]}'
            open_share = OPEN_SHARE[edition][setting]
            note_rule = None
            for rule, disc in documented:
                if disc.contains(centre):
                    open_share, note_rule = max(open_share, rule['share']), rule['core']
            base_properties = dict(id=identifier, block_id=group_id, area=props['area'], setting=setting)
            if note_rule:
                base_properties['documented'] = note_rule
            if draw(edition, props['id'], 'open') < open_share:
                features.append(dict(type='Feature', geometry=lonlat(piece),
                                     properties=dict(base_properties, kind='open-plot')))
                groups[group_id]['open'].append(piece)
                groups[group_id]['events'].update(hit)
                continue
            setting_mix = mix[setting]
            masonry = draw(edition, props['id'], 'wall') < setting_mix['masonry']
            tile = draw(edition, props['id'], 'roof') < setting_mix['tile']
            storeys = storeys_for(edition, setting, masonry, props['storeys'])
            height = height_for(storeys, masonry)
            if 'base' in props and height - props['base'] < MIN_PASSAGE_HEADROOM:
                dropped['openPassage'] += 1
                continue
            unit_properties = dict(
                base_properties, kind='roof-unit', wall=BRICK[edition] if masonry else 'timber',
                roof=covering(tile, masonry, setting), storeys=storeys, height=height,
                ridge=true_bearing(piece.centroid, props['ridge_deg']), source_storeys=props['storeys'])
            if 'base' in props:
                unit_properties['base'] = props['base']
            if hit:
                unit_properties['events'] = hit
            features.append(dict(type='Feature', geometry=lonlat(piece), properties=unit_properties))
            groups[group_id]['units'].append((piece, unit_properties))
            groups[group_id]['events'].update(hit)

        group_features = []
        for group_id in sorted(groups):
            record = groups[group_id]
            source_id = group_id.removeprefix(f'{edition}-')
            source = groups_1500[source_id]['properties']
            outline = make_valid(group_shapes[source_id].intersection(allowed))
            geometry = lonlat(union_all([part for part in polygons(outline) if part.area >= MIN_UNIT_M2]))
            if geometry is None:
                geometry = lonlat(union_all([piece for piece, _ in record['units']] + record['open']))
            settings = Counter()
            for piece, unit in record['units']:
                settings[unit['setting']] += piece.area
            storeys = [unit['storeys'] for _, unit in record['units']]
            props = dict(
                id=group_id, kind='block-group', area=source['area'], block_1500=source_id,
                setting=(max(sorted(settings), key=settings.get) if settings else 'outskirts'),
                units=len(record['units']), open_plots=len(record['open']),
                storeys=[min(storeys), max(storeys)] if storeys else [0, 0],
                walls=dict(sorted(Counter(unit['wall'] for _, unit in record['units']).items())),
                roofs=dict(sorted(Counter(unit['roof'] for _, unit in record['units']).items())))
            if record['events']:
                props['events'] = sorted(record['events'])
            group_features.append(dict(type='Feature', geometry=geometry, properties=props))

        # Representative groups the block groups replace, with the share of each footprint they cover.
        built = union_all([piece for record in groups.values() for piece, _ in record['units']] +
                          [piece for record in groups.values() for piece in record['open']])
        absorbed = {}
        for site in exported[edition]['absorbed']:
            footprint = metric(shape(site['geometry']))
            # The representative volumes sat in lanes as often as on lots, so allow a 15 m reach.
            absorbed[site['id']] = round(footprint.intersection(built.buffer(15)).area / footprint.area, 3)
        absorbed_groups = defaultdict(list)
        tree = STRtree([metric(shape(f['geometry'])) for f in group_features])
        for site in exported[edition]['absorbed']:
            footprint = metric(shape(site['geometry']))
            for index in tree.query(footprint, predicate='intersects'):
                absorbed_groups[int(index)].append(site['id'])
        for index, ids in absorbed_groups.items():
            group_features[index]['properties']['absorbs'] = sorted(set(ids))

        roofed = [f for f in features if f['properties']['kind'] == 'roof-unit']
        open_plots = [f for f in features if f['properties']['kind'] == 'open-plot']
        by_setting = {}
        for setting in sorted(mix):
            rows = [f['properties'] for f in roofed if f['properties']['setting'] == setting]
            plots = sum(1 for f in open_plots if f['properties']['setting'] == setting)
            if not rows:
                continue
            count = Counter(row['wall'] for row in rows)
            roofs = Counter(row['roof'] for row in rows)
            by_setting[setting] = dict(
                roofUnits=len(rows), openPlots=plots,
                masonryShare=round(count[BRICK[edition]] / len(rows), 4),
                tileShare=round(roofs['clay-roof-tile'] / len(rows), 4),
                shingleShare=round(roofs['shingle'] / len(rows), 4),
                strawShare=round(roofs['straw-thatch'] / len(rows), 4),
                openShare=round(plots / (plots + len(rows)), 4),
                target=dict(masonry=mix[setting]['masonry'], tile=mix[setting]['tile'], open=OPEN_SHARE[edition][setting],
                            masonryRange=mix[setting]['masonryRange'], tileRange=mix[setting]['tileRange']),
                storeys=dict(sorted(Counter(str(row['storeys']) for row in rows).items())))
        by_area = {}
        for area in edges['areas']:
            area_groups = [f for f in group_features if f['properties']['area'] == area]
            area_units = [f for f in roofed if f['properties']['block_id'] in {g['properties']['id'] for g in area_groups}]
            by_area[area] = dict(blockGroups=len(area_groups), roofUnits=len(area_units),
                                 openPlots=sum(g['properties']['open_plots'] for g in area_groups))
        cut_areas = {identifier: round(geometry.intersection(land).area) for identifier, geometry in site_cuts + channels + masks + network
                     if geometry.intersects(land)}
        all_features = sorted(group_features + features, key=lambda f: f['properties']['id'])
        collections[edition] = dict(
            type='FeatureCollection', edition=edition, method='research/notes/city/period-city-medieval-blocks.md',
            sources=dict(sorted({**source_catalogue(blocks, edges),
                                 **landmark_sources(landmark_data, edges, landmarks['records'])}.items())),
            profiles=profiles, landmarks=landmarks,
            documented={rule['core']: documented_record(rule, cores_by_id[rule['core']]['name']) for rule, _ in documented},
            features=all_features)
        summary[edition] = dict(
            blockGroups=len(group_features), roofUnits=len(roofed), openPlots=len(open_plots),
            dropped=dict(sorted(dropped.items())), bySetting=by_setting, byArea=by_area,
            removedM2=dict(sorted(cut_areas.items())), absorbed=dict(sorted(absorbed.items())),
            outlineOnly1500Groups=sorted(key for key in groups_1500 if not children[key]),
            churchSites=dict(sorted(church_sites.items())), landmarks=landmark_summary)
    return collections, summary


def source_catalogue(blocks, edges):
    research = {key: dict(title=value['title'], url=value['url']) for key, value in edges['sources'].items()
                if key in {'dorigo-1995', 'crouzet-pavan-1995', 'crouzet-pavan-1997'}}
    period = {key: dict(title=value['title'], url=value['url']) for key, value in blocks['sources'].items()
              if key in {'epfl-1808', 'trincanato-venezia-minore-1948', 'gianighian-pavanini-dietro-i-palazzi-1984'}}
    return dict(sorted({
        **research, **period,
        'medieval-edges': dict(title='Atlas research layer: edges of built ground, parish cores and material mix, c. 1200 and c. 1346',
                               url=f'{SOURCE_PAGE}/research/data/period-city/medieval-edges.json'),
        'blocks-1500': dict(title='Atlas block groups and roof units for 1500',
                            url=f'{SOURCE_PAGE}/research/data/period-city/blocks-1500.geojson.gz'),
        'citywide-dated-events': dict(title='Atlas register of dated changes',
                                      url=f'{SOURCE_PAGE}/research/data/period-city/events.json'),
        'osm-maddalena': dict(title='OpenStreetMap contributors, Rio Terà de la Maddalena, way 172200633 v12 (ODbL 1.0)',
                              url='https://www.openstreetmap.org/way/172200633/history/12'),
    }.items()))


def palace_rows(edges, exported, landmark_data, collections):
    rows = []
    for palace in edges['palaces']:
        row = dict(id=palace['id'], editions=palace['editions'])
        feature = palace.get('featureId')
        located = palace_status(landmark_data, palace)
        if feature:
            row['featureId'] = feature
            row['modeled'] = {edition: any(site['id'] == feature for site in exported[edition]['sites'])
                              for edition in palace['editions']}
        elif located:
            row.update(located)
            if located['status'] == 'drawn':
                row['modeled'] = {edition: f'{edition}-palace-{palace["id"]}' in collections[edition]['landmarks']['records']
                                  for edition in palace['editions']}
        else:
            row['status'] = 'not located against the 1808 parcels; listed without geometry'
        rows.append(row)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=DATA, help='Directory for the generated exports')
    args = parser.parse_args()
    blocks = json.loads(gzip.decompress(BLOCKS_1500.read_bytes()))
    edges, events, landmark_data = read(EDGES), read(EVENTS), read(LANDMARKS)
    exported = export_sites()
    canals = {edition: json.loads(gzip.decompress(path.read_bytes())) for edition, path in CANALS.items()}
    collections, summary = build(blocks, edges, events, exported, landmark_data, canals)
    args.output.mkdir(parents=True, exist_ok=True)
    for edition, collection in collections.items():
        encoded = json.dumps(collection, sort_keys=True, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
        compressed = gzip.compress(encoded, compresslevel=9, mtime=0)
        (args.output / f'blocks-{edition}.geojson.gz').write_bytes(compressed)
        summary[edition]['gzipBytes'] = len(compressed)
        print(f'{edition}: {summary[edition]["blockGroups"]:,} groups, {summary[edition]["roofUnits"]:,} roof units, '
              f'{summary[edition]["openPlots"]:,} open plots, {len(compressed):,} gzip bytes')
    summary['palaces'] = palace_rows(edges, exported, landmark_data, collections)
    summary['inputs'] = {
        'blocks-1500.geojson.gz': sha256(BLOCKS_1500.read_bytes()).hexdigest(),
        'medieval-edges.json': sha256(EDGES.read_bytes()).hexdigest(),
        'events.json': sha256(EVENTS.read_bytes()).hexdigest(),
        'medieval-landmarks.json': sha256(LANDMARKS.read_bytes()).hexdigest(),
        'earlySites': sha256(json.dumps(exported, sort_keys=True).encode()).hexdigest(),
        **{path.name: sha256(path.read_bytes()).hexdigest() for path in CANALS.values()},
    }
    (args.output / 'medieval-blocks-summary.json').write_text(
        json.dumps(summary, sort_keys=True, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
