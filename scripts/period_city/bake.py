"""Wire the citywide building pipelines into the city bake.

Editions 0–1 (1500 and c. 1729) replace the modern stock inside the six sestieri with the block-group
roof units (research/data/period-city/blocks-1500.geojson.gz and blocks-c1729.geojson.gz). Editions 2–5
(1846–1913) replace it with the EPFL 1808 parcel volumes (research/data/period-city/parcels-1846.geojson.gz)
and apply the dated events. Edition 6 takes the 17 September 1997 heights and edition 7 the Today
height lookup. Walls with their own evidence keep their geometry and properties. Stock kept where no
1808 parcel exists takes the storey rule of the parcel pipeline. research/notes/city/period-city.md lists every override.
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
from shapely.geometry import LineString, Point, Polygon, mapping, shape

from .slots import BAKED, ERA, SLOT, between, following, preceding

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'research' / 'data' / 'period-city'
CACHE = ROOT / '.cache'
EVIDENCE = DATA / 'tile-evidence.json'
SURFACES = DATA / 'event-surfaces.json'
OVERRIDES = DATA / 'bake-overrides.json'

PARCEL_EDITIONS = (2, 3, 4, 5)
PARCEL_SOURCE = 'epfl-1808-parcels'
BLOCK_FILES = {0: 'blocks-1500.geojson.gz', 1: 'blocks-c1729.geojson.gz'}
BLOCK_EDITIONS = tuple(BLOCK_FILES)
BLOCK_SOURCE = 'period-city-blocks'
MODERN_SOURCES = {6: 'period-city-1997', 7: 'period-city-today'}
PERSISTED_SOURCE = 'period-city-persisted'
EVENT_SOURCE = 'period-city-event'
# Modern stock kept where no 1808 parcel or block exists, with the storey rule of the parcel pipeline.
TYPOLOGY_SOURCE = 'period-city-typology'
# Modern stock kept for its listed or pilot façade in 1500–1913, with the height of the 1808 record beneath it.
KEPT_SOURCE = 'period-city-kept'
# The lost buildings of Piazza San Marco traced for 1500 and c. 1729 (research/data/period-city/san-marco-lost-buildings.json).
TRACED_SOURCE = 'period-city-traced'
PIPELINE_SOURCES = {PARCEL_SOURCE, BLOCK_SOURCE, PERSISTED_SOURCE, EVENT_SOURCE, TYPOLOGY_SOURCE, KEPT_SOURCE, TRACED_SOURCE,
                    *MODERN_SOURCES.values()}
STOREY = 3.1
TYPOLOGY = ['trincanato-venezia-minore-1948', 'gianighian-pavanini-dietro-i-palazzi-1984']
# The parcel pipeline calls a footprint of at least 800 m² institutional unless it is tall with a long frontage.
# The 1500 blocks keep such massing at the 1808 estimate, and so does the storey rule here.
INSTITUTIONAL_AREA = 800
STOCK_SOURCE = 'atlas-modern-massing'
SESTIERI = {'Cannaregio', 'Castello', 'Dorsoduro', 'San Marco', 'San Polo', 'Santa Croce'}
# On San Giorgio Maggiore the modern outlines stand in for the earlier complex in 1500, and Palladio's church
# (OSM way 138804537) is dated by the event list from c. 1729 (san-marco-1500 and san-marco-c1886 final reviews).
SAN_GIORGIO = 'Isola di San Giorgio Maggiore'
SAN_GIORGIO_CHURCH = ('san-giorgio-maggiore-church', 138804537)
# The present campanile, completed in 1791 after the earlier tower fell in 1774 (Levi 1890, §67, p. 42).
SAN_GIORGIO_TOWER = ('san-giorgio-campanile-rebuilt', {'osm-3978244592-6130e9187370a4aa', 'osm-7772233822-b93d68e722cba9d2'})
SAN_GIORGIO_TOWER_NOTES = {
    'before': (' The present campanile was completed on 24 December 1791, after the earlier tower fell on 27 February 1774. Levi (1890) describes that tower, rebuilt on the same model after a storm brought down its predecessor in 1442, as a tall pointed tower with four bays (“eccelsa torre a punta con quattro campate”), and identifies it in Jacopo de’ Barbari’s view of 1500. Neither gives its height or footprint, so this outline is the present tower’s and stands in for the earlier one: its footprint, height, roof and appearance are proxies.',
               ' Il campanile attuale fu ultimato il 24 dicembre 1791, dopo il crollo della torre precedente il 27 febbraio 1774. Levi (1890) descrive quella torre, rifatta sullo stesso modello dopo che un turbine aveva abbattuto la precedente nel 1442, come un’«eccelsa torre a punta con quattro campate» e la riconosce nella veduta di Jacopo de’ Barbari del 1500. Nessuno dei due ne dà l’altezza o la sagoma: questa è la sagoma della torre attuale e rappresenta quella precedente, quindi sagoma, altezza, copertura e aspetto sono approssimazioni.'),
    'after': (' It is the campanile completed on 24 December 1791 to Benedetto Buratti’s design, after the earlier tower fell in 1774 (Levi 1890). Levi gives its overall height as about 63 m and reports alterations during the nineteenth century. The 68.8 m apex and cap carried back from the 1970 survey, and the appearance, are graded D for these earlier editions.',
              ' È il campanile ultimato il 24 dicembre 1791 su disegno di Benedetto Buratti, dopo il crollo della torre precedente nel 1774 (Levi 1890). Levi indica circa 63 m di altezza complessiva e riferisce modifiche durante l’Ottocento. La punta a 68,8 m e la cuspide riportate dal rilievo del 1970, insieme all’aspetto, hanno grado D per queste edizioni precedenti.'),
}
SAN_GIORGIO_1500 = {
    'en': ' On San Giorgio Maggiore these modern outlines stand in for the earlier Benedictine complex that the 1500 woodcut shows, which Palladio’s church and the later monastery replaced. Their footprint, height, roof and appearance are proxies (D), as the site record grades them.',
    'it': ' Su San Giorgio Maggiore queste sagome moderne rappresentano il precedente complesso benedettino raffigurato nella xilografia del 1500, sostituito dalla chiesa di Palladio e dal monastero successivo. Sagoma, altezza, copertura e aspetto sono approssimazioni (D), come nella scheda del sito.',
}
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
# Register qualities of public buildings that are not housing. The storey rule and house façades do not describe them.
INSTITUTIONAL = {
    'TEATRO': ('theatre', 'teatro'), 'ZECCA': ('mint', 'zecca'), 'CASERMA': ('barracks', 'caserma'),
    'SCUOLA': ('school or confraternity hall', 'scuola'), 'LOGGIA': ('loggia', 'loggia'),
    'OSPEDALE': ('hospital', 'ospedale'), 'CARCERE': ('prison', 'carcere'), 'PRIGIONE': ('prison', 'prigione'),
    'UFFICI': ('offices', 'uffici'), 'ARCHIVIO': ('archive', 'archivio'), 'LICEO': ('school', 'liceo'),
}
# Small structures and piers by their OpenStreetMap tags, as scripts/period_city/modern.py classes them. Their
# outlines lie off the 1808 register land, and the housing storey rule does not describe them.
SMALL_STRUCTURES = {'hut', 'shed', 'kiosk', 'garage', 'garages', 'roof', 'carport', 'toilets', 'service',
                    'boathouse', 'greenhouse', 'cabin', 'container'}
# Piers and modern industrial works that the storey rule and the kept-tall rule do not describe
# (giudecca-1500-independent-final.json).
MODERN_WORKS = {'pier', 'storage_tank', 'silo', 'chimney'}


def small_structure(row):
    """Whether the matched or containing OSM outline tags a pier or a small structure."""
    for tags in (row.get('tags', {}), row.get('container', {}).get('tags', {})):
        if tags.get('man_made') in MODERN_WORKS or {tags.get('building'), tags.get('building:part')} & SMALL_STRUCTURES:
            return True
    return False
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
    # The block exports cite the woodcut, Ughi's plan, the 1808 register, OSM and CTRN under several keys.
    'de-barbari-1500': '1500', 'barbari-1500': '1500', 'barbari-1500-dorsoduro-blocks': '1500',
    'barbari-1500-marcuola-frontage': '1500', 'wood': '1500',
    'ughi-c1729': 'c1729', 'c1729': 'c1729', 'rialto-ughi': 'c1729', 'sp1729-ughi': 'c1729',
    'ughi-c1729-santa-croce-blocks': 'c1729',
    # The Baedeker plan of 1913, which the Stazione Marittima cut cites (EVENT_CUTS).
    '1913': '1913',
    'epfl-1808-dorsoduro-block-controls': 'cadastre-1808', 'epfl-1808-marcuola-frontage-control': 'cadastre-1808',
    'epfl-1808-santa-croce-block-controls': 'cadastre-1808', 'sp1729-epfl': 'cadastre-1808', 'cadoro-epfl': 'cadastre-1808',
    'osm': 'today', 'cadoro-osm': 'today', 'osm-giudecca-controls': 'today',
    'ctrn': 'arpav-ctrn-edifici', 'ct-rn': 'arpav-ctrn-edifici',
    'san-marco-bellini-1496': 'san-marco-bellini-1496',
}
EVENT_REFERENCE = 'period-city-event-'
REFERENCES = {
    'ASVE_MA_003229': ('Austrian cadastre, San Marco II', 'Catasto austriaco, San Marco II'),
    'mase-1998-07-09': ('MASE colour orthophoto, 9 July 1998', 'Ortofoto a colori MASE, 9 luglio 1998'),
    'people-mover-piazzale-roma': ('People Mover, Piazzale Roma station', 'People Mover, stazione di Piazzale Roma'),
    'people-mover-tronchetto': ('People Mover, Tronchetto station', 'People Mover, stazione del Tronchetto'),
    'catastici-1740-study': ('Study of the 1740 land register linkage', 'Studio sul collegamento dei catastici del 1740'),
    'citywide-dated-events': ('Atlas register of dated changes', 'Registro dell’atlante dei cambiamenti datati'),
    'wood-study': ('Juergen Schulz, Jacopo de’ Barbari’s View of Venice (1978)',
                   'Juergen Schulz, Jacopo de’ Barbari’s View of Venice (1978)'),
    'frari-history': ('Basilica dei Frari, official site', 'Basilica dei Frari, sito ufficiale'),
}
# A theatre hall whose shorter predecessor stood on part of the 1808 outline in an edition (research/data/period-city/events.json).
THEATRE_PREDECESSORS = {'teatro-san-cassiano-rebuilt': {1: {
    'en': 'In this edition a shorter theatre stood on part of this outline: the Tron theatre, first recorded in 1581 and opened for opera in 1637, was lengthened over two houses for a deeper stage in 1763, to the hall the 1808 register names. No source maps the shorter theatre, so the site is marked and no building is drawn.',
    'it': 'In questa edizione su parte di questa sagoma sorgeva un teatro più corto: il teatro Tron, documentato dal 1581 e aperto all’opera nel 1637, fu allungato su due case nel 1763 per un palcoscenico più profondo, fino alla sala registrata nel catasto del 1808. Nessuna fonte mostra la pianta del teatro più corto: si segna il sito e non si disegna alcun edificio.'}}}
# Façade types of the modern height pipeline, mapped onto src/facade-types.js. 'none' draws no type façade.
MODERN_FACADES = {'casa': 'casa', 'palazzo': 'palazzo', 'industrial': 'industrial', 'commercial': 'institutional',
                  'pavilion': 'none', 'church': 'none', 'tower': 'none'}
TODAY_NOTES = {
    'arpav-ctrn-edifici': (
        'A CTRN survey record located inside this outline supplies the eaves elevation. The survey dates from 2007 or earlier with later updates, so the measurement carried forward to Today is graded C.',
        'Un record del rilievo CTRN situato entro questa sagoma fornisce la quota di gronda. Il rilievo risale al 2007 o prima, con aggiornamenti successivi: la misura riportata a oggi ha grado C.'),
    'osm-height': (
        'An explicit OpenStreetMap height on a matching outline supplies the height. OpenStreetMap usually measures from the ground and can include the roof, so the value is graded C.',
        'Un’altezza esplicita di OpenStreetMap su una sagoma corrispondente fornisce l’altezza. OpenStreetMap misura di solito dal suolo e può includere il tetto: il valore ha grado C.'),
    'osm-levels': (
        'The OpenStreetMap storey count is converted at 3.71 m per storey, calibrated on 346 surveyed buildings. Seventy-six held-out buildings give a mean error of 2.53 m.',
        'Il numero di piani di OpenStreetMap è convertito a 3,71 m per piano, tarati su 346 edifici rilevati. Settantasei edifici di controllo danno un errore medio di 2,53 m.'),
    'ctrn-block-median': (
        'The height is the median surveyed eaves of the matched neighbours in the same block.',
        'L’altezza è la mediana delle gronde rilevate degli edifici vicini dello stesso isolato.'),
    'ctrn-type-median': (
        'The height is the median surveyed eaves of this building type, in this area where available and otherwise citywide. Churches, towers, small structures and industrial buildings never take the housing median of their block.',
        'L’altezza è la mediana delle gronde rilevate per questo tipo edilizio, nella stessa zona se disponibile, altrimenti in tutta la città. Chiese, torri, piccoli manufatti ed edifici industriali non ricevono mai la mediana abitativa del loro isolato.'),
    'osm-roof-height': (
        'OpenStreetMap tags this part’s height together with its own roof, so the eaves are the tagged height less the tagged roof, inferred and graded C.',
        'OpenStreetMap indica l’altezza di questa parte insieme al suo tetto, perciò la gronda è l’altezza indicata meno il tetto indicato, dedotta e di grado C.'),
    'osm-render-height': (
        'The height pipeline has only a neighbourhood median for this tall component, or it keeps its mapped silhouette. The atlas keeps the height that the OpenStreetMap extract renders from its tags.',
        'Per questo elemento alto la pipeline delle altezze dispone solo di una mediana di zona, oppure l’elemento conserva la sua sagoma cartografata. L’atlante mantiene l’altezza che l’estratto OpenStreetMap ricava dai suoi attributi.'),
}
MEDIANS = ('ctrn-block-median', 'ctrn-type-median')
# An outline that OpenStreetMap tags as a roof, such as a ferry platform shelter, is a roof on open supports. The wall
# keeps only this top band below the eaves, so the roof stands over open ground (san-marco-today-independent-final.json).
ROOF_FASCIA = 0.5
OPEN_SUPPORTS = {
    'en': ' OpenStreetMap tags this outline as a roof, such as a ferry platform shelter, so it is drawn as a roof on open supports. The supports are not drawn.',
    'it': ' OpenStreetMap indica questa sagoma come una copertura, per esempio la pensilina di un pontile, perciò è disegnata come un tetto su sostegni aperti. I sostegni non sono disegnati.',
}


# Domes that OpenStreetMap tags on a stock part: the part's height includes the dome, so the wall stops at the dome's
# seat and a tapered metal cap rises to the tagged height. The curvature is not modelled
# (san-polo-1997-independent-final.json). Way 815455016 v2 (2023-01-19): height 26, roof:height 4.5, roof:shape dome,
# roof:material metal. © OpenStreetMap contributors, ODbL 1.0.
DOMES = {'osm-1388430950-e98c7e7b8d7dc461': dict(way=815455016, version=2, height=26, rise=4.5, colour='#8d918c')}
DOME_NOTE = {
    'en': ' OpenStreetMap way {way} v{version} tags a metal dome {rise:g} m high on this {height:g} m part, so the wall stops at {seat:g} m and a tapered metal cap rises to {height:g} m. The dome’s curvature is not modelled.',
    'it': ' L’elemento lineare {way} v{version} di OpenStreetMap indica una cupola metallica alta {rise_it} m su questa parte di {height_it} m: il muro si ferma a {seat_it} m e una copertura metallica rastremata sale fino a {height_it} m. La curvatura della cupola non è modellata.',
}


# OpenStreetMap parts whose way tags their own roof, with the San Marco parts' reasoning for each edition before 1997
# (research/data/period-city/tagged-roofs.json, san-marco-*-independent-final-recheck-i4.json, bakeCorrections[0]).
TAGGED_ROOFS = json.loads((DATA / 'tagged-roofs.json').read_text())
ROOF_SHAPES = {'gabled': ('gabled', 'a due falde'), 'hipped': ('hipped', 'a padiglione'),
               'skillion': ('single-pitch', 'a una falda'), 'pyramidal': ('pyramidal', 'a piramide')}
# The roof-bake form of each tagged shape (scripts/roofscape-build.py). A pyramidal roof is a tapered cap.
ROOF_FORMS = {'gabled': 'gable', 'hipped': 'hip', 'skillion': 'lean-to'}
# Churches and bell towers rebuilt or built after an edition, which the present stock would otherwise draw there, and
# what stands in each edition before their dated event (research/data/period-city/church-rebuilds.json;
# san-marco-1500-independent-final-recheck-i5.json and i5-followups-recheck.json, bakeCorrections[0]).
CHURCH_REBUILDS = json.loads((DATA / 'church-rebuilds.json').read_text())
EARLIER, OMITTED = 'earlier', 'omitted'
# The nave eaves of the atlas type for Venetian parish churches of the eleventh to thirteenth centuries.
CHURCH_TYPE_EAVES = json.loads((DATA / 'medieval-landmarks.json').read_text())['churchType']['naveEavesM']
# A church parcel of the 1808 register stands with the church that a construction event treats as earlier when this
# share of it lies inside the present outline (san-marco-1500-independent-final-recheck-i6.json, bakeCorrections[0]).
CHURCH_PARCEL_SHARE = 0.5
# The register qualities of a parcel that is only church, and how near the present outline another polygon of a church
# parcel's register entry lies to stand with it (Carryback.parcel_sites).
CHURCH_QUALITIES = {'CHIESA', 'CAPPELLA', 'ORATORIO', 'ANDITO DI CHIESA', 'SACRESTIA DI ORATORIO'}
CHURCH_TOUCH = 2
# The register qualities of a parcel that is the church, with its sacred places and sacristy. A church parcel listed with
# anything else says what the register lists (cannaregio-1500-independent-final-recheck-i7.json, bakeCorrections[1]).
CHURCH_ONLY = {'CHIESA', 'LUOGHI', 'SACRESTIA'}
OTHER_QUALITIES = {
    'CASA': ('house', 'casa'), 'PORZIONE DI CASA': ('part of a house', 'porzione di casa'),
    'LUOGHI': ('sacred places', 'luoghi sacri'), 'LUOGO': ('premises', 'luogo'), 'SACRESTIA': ('sacristy', 'sacrestia'),
    'MONASTERO': ('monastery', 'monastero'), 'CONVENTO': ('convent', 'convento'), 'CORTILE': ('courtyard', 'cortile'),
    'CORTE': ('court', 'corte'), 'GIARDINO': ('garden', 'giardino'), 'LOCALE': ('rooms', 'locali'),
    'BOTTEGA': ('shop', 'bottega'), 'CIMITERO': ('cemetery', 'cimitero'), 'MAGAZZINO': ('storehouse', 'magazzino'),
}
# How the card of a church parcel names it when the register does not list it as the church alone.
OTHER_PARCEL = {'en': 'this 1808 parcel', 'it': 'questa particella del 1808'}


def register_labels(qualities):
    """The register qualities of a parcel in words, in English and Italian."""
    words = [{**RELIGIOUS, **INSTITUTIONAL, **OTHER_QUALITIES}.get(q, (q.lower(), q.lower())) for q in sorted(qualities)]
    join = lambda items, conjunction: items[0] if len(items) == 1 else ', '.join(items[:-1]) + f' {conjunction} ' + items[-1]
    return {'en': join([en for en, _ in words], 'and'), 'it': join([it for _, it in words], 'e')}
# The citywide bell-tower rule (research/data/period-city/bell-towers.json; the I8 bake): the 1808 bell-tower parcels with a source
# of their own, the modern outlines that are bell towers, and the standing towers that no modern outline draws.
BELL_TOWERS = json.loads((DATA / 'bell-towers.json').read_text())
TOWERS = BELL_TOWERS['parcels']
TOWER_OUTLINES = BELL_TOWERS['outlines']
TOWER_QUALITIES = {'CAMPANILE', 'TORRE'}
# A shop at the foot of a tower does not make the parcel anything else (San Giovanni Elemosinario, 14856).
TOWER_SHARED = {'BOTTEGA'}
# A tower parcel this close to a drawn bell-tower outline is the same tower, offset by the registration of the 1808 outline.
TOWER_TOUCH = 1
FLAT_TOP = {'flat_cap': True, 'gable_across_rise': 0}
# The card of a carried-back bell tower whose height is printed, not measured (bell-towers.json, outlines.height).
PRINTED_TOWER = {
    'en': 'This modern outline lies on ground that the 1808 register maps as built, and is carried back as the bell tower that stood there. The atlas draws no house façade on it.',
    'it': 'Questa sagoma moderna sorge su un terreno che il catasto del 1808 indica come edificato, ed è riportata indietro come il campanile che vi sorgeva. L’atlante non vi disegna una facciata domestica.',
}
# The roof shapes that OpenStreetMap tags on bell towers, in words.
TOWER_ROOFS = {'pyramidal': ('pyramidal', 'a piramide'), 'dome': ('domed', 'a cupola'), 'onion': ('onion', 'a cipolla'),
               'gabled': ('gabled', 'a due falde'), 'hipped': ('hipped', 'a padiglione')}


def church_entry(site, identifier, edition):
    """What stands of a part of a rebuilt church or tower in an edition before its event: the event's entry, with the
    part's own entry under `parts` and the edition's own text and grades under `editions` (church-rebuilds.json)."""
    entry = CHURCH_REBUILDS['events'][site]
    merged = {**entry, **entry.get('parts', {}).get(identifier, {})}
    return {**merged, **merged.get('editions', {}).get(ERA[edition], {}), 'treatment': merged['treatment'][ERA[edition]]}


def comma(value):
    return f'{value:g}'.replace('.', ',')

def il_percent(share):
    """'il 12%' or 'l’87%': the Italian article follows how the number is read."""
    return ('l’' if share in (1, 8, 11) or 80 <= share <= 89 else 'il ') + f'{share}%'


def levi_page(row):
    """One reference per scanned leaf, shared by towers described on the same page."""
    return 'levi-1890-' + row['leviUrl'].split('/page/')[1].split('/')[0]


def carried_tower(slots, identifier, edition):
    """Whether a bell-tower outline stands in 1500 or c. 1729 although the edition's roof units leave its ground open or
    its church was rebuilt after the edition: its entry lists the edition under `carried`, on a positive reading of the 1500
    woodcut (bell-tower-readings-1500.json) or a dated source, and no dated event of its own puts its construction after the
    edition (bell-towers.json). The guard reads only the outline's own `event`, so an outline listed under `carried` must
    link there any dated construction or completion of the tower, even one that church-rebuilds.json already applies to
    its church, such as San Salvador's. `slots` is Context.slots."""
    row = TOWER_OUTLINES.get(identifier, {})
    return ERA[edition] in row.get('carried', ()) and not ('event' in row and edition in slots(row['event'], 'before'))


def tower_record(gid, edition, height, sources, events, volume=False):
    """The record of a bell-tower parcel of the 1808 register in an edition under the citywide tower rule
    (bell-towers.json): its height, grade changes, note, sources and drawing properties. A standing tower with a CTRN
    record stands at its eaves, carried back (C), unless the edition stands it in for an earlier form (D). A printed shaft
    height stands as its entry grades it. Any other tower is a placeholder at the parcel's storey estimate (D). The top
    is flat at the eaves with the roof D, or a pyramidal cap where the entry gives Levi's pointed tower its overall height.
    The walls are plain, so the appearance is D. `volume` draws a standing tower that no modern outline draws."""
    entry = TOWERS.get(gid, {})
    era = ERA[edition]
    state = {**entry, **entry.get('editions', {}).get(era, {})}
    name = state.get('name')
    survey = state.get('ctrn')
    standin = bool(state.get('standin'))
    grades_ = {'height': 'D', 'roof': 'D', 'appearance': 'D'}
    en = [f'The 1808 register lists this parcel as {name["en"]}’s bell tower.' if name else
          'The 1808 register lists this parcel as a bell tower.']
    it = [f'Il catasto del 1808 registra questa particella come campanile di {name["it"]}.' if name else
          'Il catasto del 1808 registra questa particella come campanile.']
    if volume and edition >= 6:
        en.append('No modern outline draws the standing tower, so it is drawn on its 1808 outline.')
        it.append('Nessuna sagoma moderna disegna il campanile in piedi, perciò è disegnato sulla sua sagoma del 1808.')
    if 'note' in entry:
        en.append(entry['note']['en'])
        it.append(entry['note']['it'])
    if era in entry.get('editions', {}) and 'note' in entry['editions'][era]:
        en.append(entry['editions'][era]['note']['en'])
        it.append(entry['editions'][era]['note']['it'])
    sources = dict(sources)
    levi = [levi_page(entry)] if 'leviUrl' in entry else ['levi-1890'] if 'levi' in entry else []
    dated = [EVENT_REFERENCE + entry['event']] if 'event' in entry else []
    for event_id in dated:
        events.append(event_id[len(EVENT_REFERENCE):])
    drawing = dict(FLAT_TOP)
    if survey:
        height = survey['eaves']
        sources['height'] = ['arpav-ctrn-edifici', *levi, *dated]
        if standin:
            en.append(f'Its walls stand at the eaves of CTRN survey record {survey["record"]}, {height:g} m.')
            it.append(f'I suoi muri stanno alla gronda del record del rilievo CTRN {survey["record"]}, {comma(height)} m.')
        else:
            grades_['height'] = state.get('grades', {}).get('height', 'C')
            en.append(f'CTRN survey record {survey["record"]} puts the eaves of the standing tower at {height:g} m, and the walls stand at that height, on the assumption that the tower persisted. The historical height is graded {grades_["height"]}.')
            it.append(f'Il record del rilievo CTRN {survey["record"]} pone la gronda del campanile in piedi a {comma(height)} m, e i muri stanno a quell’altezza, nell’ipotesi che il campanile sia rimasto. L’altezza storica ha grado {grades_["height"]}.')
    elif 'height' in state:
        height = state['height']
        sources['height'] = [*levi, *dated, *state.get('heightSources', [])]
        grades_['height'] = state.get('grades', {}).get('height', 'D')
    else:
        sources['height'] = ['epfl-1808']
        en.append(f'No source gives the wall height of this tower in this edition, so it stands at the parcel’s storey estimate of {height:g} m as a placeholder, graded D.')
        it.append(f'Nessuna fonte dà l’altezza della canna in questa edizione, perciò sta alla stima dei piani della particella, {comma(height)} m, come valore provvisorio, di grado D.')
    cap = state.get('cap') if survey and not standin else None
    if cap:
        drawing = dict(flat_cap=True, taper_rise=round(cap - height, 2))
        grades_['roof'] = 'C'
        # A dated view shows the spire where Levi does not call the tower pointed (San Barnaba).
        spire = state.get('capNote') or {
            'en': f'Levi’s pointed tower is drawn with a pyramidal spire from the eaves to his {cap:g} m; the spire’s form is inferred, so the roof is graded C.',
            'it': f'Il campanile a punta di Levi è disegnato con una cuspide piramidale dalla gronda ai suoi {comma(cap)} m; la forma della cuspide è dedotta, perciò la copertura ha grado C.'}
        en.append(spire['en'])
        it.append(spire['it'])
    else:
        en.append('The tower’s top is not drawn: the walls end flat at their height, so the roof is graded D.' +
                  (f' {entry["roof"]["en"]}' if 'roof' in entry else ''))
        it.append('La sommità del campanile non è disegnata: i muri finiscono piani alla loro altezza, perciò la copertura ha grado D.' +
                  (f' {entry["roof"]["it"]}' if 'roof' in entry else ''))
    en.append('The walls are plain, and the housing typologies do not describe a bell tower, so the appearance is graded D.')
    it.append('I muri sono semplici, e le tipologie abitative non descrivono un campanile, perciò l’aspetto ha grado D.')
    grades_.update(state.get('grades', {}))
    sources.update(roof=[*levi, *(state.get('capCites', []) if cap else [])] or ['epfl-1808'], appearance=['epfl-1808'])
    # A dated source that the card cites without its event dating the tower, such as San Moisè's raising.
    cited = [EVENT_REFERENCE + event_id for event_id in entry.get('cites', [])]
    events.extend(entry.get('cites', []))
    if dated or cited:
        sources['date'] = sorted({*sources.get('date', []), *dated, *cited})
    return round(height, 2), grades_, {'en': ' '.join(en), 'it': ' '.join(it)}, sources, drawing


def roof_note(entry):
    """The reasoning for the eaves of a part that tags its own roof, in English and Italian
    (scripts/period_city/modern.py, tagged_roofs)."""
    roof, height = entry['roof'], entry['height']
    shape, shape_it = ROOF_SHAPES[roof['shape']]
    comma = lambda value: f'{value:g}'.replace('.', ',')
    en = (f'OpenStreetMap way {roof["way"]} v{roof["version"]} tags this part {roof["total"]:g} m high with a '
          f'{roof["rise"]:g} m {shape} roof, so its height includes the roof. ')
    it = (f'La way {roof["way"]} v{roof["version"]} di OpenStreetMap indica questa parte alta {comma(roof["total"])} m con '
          f'un tetto {shape_it} di {comma(roof["rise"])} m, perciò la sua altezza comprende il tetto. ')
    if entry['source'] == 'arpav-ctrn-edifici':
        share = round(100 * roof['recordShare'])
        en += (f'CTRN survey record {entry["sourceId"]}, centred in the part with {share}% of it inside, gives eaves of '
               f'{height:g} m, so the wall stands at the eaves and the tagged roof rises above it.')
        it += (f'Il record {entry["sourceId"]} del rilievo CTRN, centrato nella parte e per {il_percent(share)} al suo interno, dà '
               f'una gronda di {comma(height)} m: il muro sta alla gronda e il tetto indicato sale sopra di essa.')
    else:
        en += (f'No survey record measures the part on its own, so the wall stands at the tagged height less the roof, '
               f'{height:g} m, inferred and graded C, and the tagged roof rises above it.')
        it += (f'Nessun record del rilievo misura la parte da sola, perciò il muro sta all’altezza indicata meno il tetto, '
               f'{comma(height)} m, dedotta e di grado C, e il tetto indicato sale sopra di essa.')
    return dict(en=en, it=it)


def way_source(roof):
    """The source ID of the OpenStreetMap way version that tags a part's roof."""
    return f'osm-way-{roof["way"]}-v{roof["version"]}'


def cite_tagged_roofs(evidence):
    """Register the way versions and the sources that the tagged-roof records cite."""
    for part in TAGGED_ROOFS['parts'].values():
        way_id = way_source(part)
        evidence.cite(way_id, f'OpenStreetMap · way {part["way"]} v{part["version"]}',
                      f'https://www.openstreetmap.org/way/{part["way"]}/history/{part["version"]}')
    # The way versions that the pinned extract drew for the bell-tower outlines (bell-towers.json, outlines).
    for row in TOWER_OUTLINES.values():
        if 'osm' in row:
            evidence.cite(way_source(row['osm']), f'OpenStreetMap · way {row["osm"]["way"]} v{row["osm"]["version"]}',
                          f'https://www.openstreetmap.org/way/{row["osm"]["way"]}/history/{row["osm"]["version"]}')
    for row in [*TOWERS.values(), *TOWER_OUTLINES.values()]:
        if 'leviUrl' in row:
            leaf = row['leviUrl'].split('/page/')[1].split('/')[0]
            evidence.cite(levi_page(row), f'Cesare Augusto Levi, I campanili di Venezia (1890), {leaf}', row['leviUrl'])
    for identifier, source in {**TAGGED_ROOFS['sources'], **CHURCH_REBUILDS['sources'], **BELL_TOWERS['sources']}.items():
        evidence.cite(identifier, source['title'], source['url'])



def roof_props(roof):
    """The wall properties that draw the roof a part tags on itself (scripts/roofscape-build.py)."""
    if roof['shape'] == 'pyramidal':
        return dict(taper_rise=roof['rise'])
    props = dict(roof_rise=roof['rise'], roof_form=ROOF_FORMS[roof['shape']])
    if roof['shape'] == 'skillion':
        # roof:direction is the compass bearing the slope faces, so the roof rises towards the opposite side.
        high = (float(roof['direction']) + 180) % 360
        props['roof_high_side'] = min((('north', 0), ('east', 90), ('south', 180), ('west', 270), ('north', 360)),
                                      key=lambda side: abs(high - side[1]))[0]
    if roof.get('orientation') == 'across':
        props['gable_across_rise'] = roof['rise']
    return props


def drop_caps(buildings, plan):
    """Remove the roof and ridge tiers of the named IDs in the named editions, where the wall stands without a roof."""
    revised = []
    for item in buildings:
        props = item['properties']
        editions = plan.get(props['building_id'], set())
        if props['tier'] not in ('roof', 'ridge') or not editions & set(between(props['first'], props['last'])):
            revised.append(item)
            continue
        start = props['first']
        for edition in [*between(props['first'], props['last']), following(props['last'])]:
            if edition > props['last'] or edition in editions:
                if start < edition:
                    revised.append(dict(item, properties=dict(props, first=start, last=preceding(edition))))
                start = following(edition)
    buildings[:] = revised


def ridges_to_rise(buildings):
    """Fit the overview cap and ridge tiers of a wall with a tagged roof rise to the top of that roof, as its roof mesh
    does: the ridge reaches the top, and a roof lower than the cap's 0.95 m lowers the cap and leaves no ridge."""
    rises = {(props['building_id'], props['first'], props['last']): (props['height'], props['roof_rise'])
             for item in buildings if (props := item['properties'])['tier'] == 'wall' and props.get('roof_rise') is not None}
    revised = []
    for item in buildings:
        props = item['properties']
        key = (props['building_id'], props['first'], props['last'])
        if props['tier'] in ('roof', 'ridge') and key in rises:
            height, rise = rises[key]
            top = round(height + rise, 2)
            if props['tier'] == 'roof':
                props['height'] = min(props['height'], top)
            elif top > props['base']:
                props['height'] = top
            else:
                continue
        revised.append(item)
    buildings[:] = revised


def roof_only(row):
    """Whether the matched OSM outline, or the classed outline containing the component, is tagged as a roof."""
    tags = row.get('tags') or row.get('container', {}).get('tags', {})
    return 'roof' in (tags.get('building'), tags.get('building:part'))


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
        self.block_ways = {item['properties']['id']: shape(item['geometry']) for item in
                           json.loads((DATA / 'blocks-osm-references.geojson').read_text())['features']}
        source = json.loads((ROOT / 'public/cadastre/source.json').read_text())
        epfl = json.loads(pinned('epfl-1808.geojson', source['source'], source['sha256']))['features']
        self.epfl = {item['properties']['id']: (item['properties']['geometry_type'],
                                               make_valid(project(shape(item['geometry'])))) for item in epfl}
        self.register_land = union_all([geometry for kind, geometry in self.epfl.values() if kind != 'water'])
        self.register_tree = STRtree(cells(self.register_land))
        self.register_cells = list(self.register_tree.geometries)
        self.epfl_water = [geometry for kind, geometry in self.epfl.values() if kind == 'water']
        qualities = defaultdict(set)
        # The register names some bell towers only in the owner column, with no quality, such as San Bartolomeo's (15886).
        named = set()
        for row in csv.DictReader(pinned(*ENTRIES).decode('utf-8').splitlines()):
            if row['geometry_id'] and row['qualities'].startswith('['):
                qualities[row['geometry_id']].update(ast.literal_eval(row['qualities']))
            if row['geometry_id'] and row['qualities'] in ('', '[]') and \
                    row['owner_transcription'].lower().startswith('campanile'):
                named.add(row['geometry_id'])
        self.religious = {gid: sorted(values & RELIGIOUS.keys()) for gid, values in qualities.items() if values & RELIGIOUS.keys()}
        self.qualities = qualities
        # Parcels that the register lists as a bell tower or tower, with at most a shop at its foot (bell-towers.json).
        self.towers = {gid for gid, values in qualities.items() if values & TOWER_QUALITIES and
                       values <= TOWER_QUALITIES | TOWER_SHARED} | {gid for gid in named if not qualities.get(gid)}
        self.institutional = {gid: sorted(values & INSTITUTIONAL.keys()) for gid, values in qualities.items()
                              if values & INSTITUTIONAL.keys() and gid not in self.religious}
        areas = json.loads((ROOT / 'research/data/production-areas.geojson').read_text())['features']
        # The plans of the landmark models that each edition draws, which scripts/city-geography.py sets
        # (research/data/period-city/landmark-cutouts.json).
        self.landmark_models = {}
        self.coverage = union_all([project(shape(item['geometry'])) for item in areas
                                   if item['properties']['name'] in SESTIERI])
        self.san_giorgio = union_all([project(shape(item['geometry'])) for item in areas
                                      if item['properties']['name'] == SAN_GIORGIO])
        water = json.loads(check_output(['node', str(ROOT / 'scripts/modern-water.mjs')]))['water']
        self.modern_water = union_all([make_valid(project(shape(geometry))) for geometry in water])

    def way(self, identifier):
        return self.project(shape(self.ways[str(identifier)]['geometry']))

    def course(self, identifier):
        """A pinned OSM way: the bake's event ways, then the shapes pinned for the block export."""
        if str(identifier) in self.ways:
            return self.way(identifier)
        if f'way/{identifier}' in self.block_ways:
            return self.project(self.block_ways[f'way/{identifier}'])
        return None

    def register_share(self, geometry):
        cover = sum(geometry.intersection(self.register_cells[i]).area
                    for i in self.register_tree.query(geometry, predicate='intersects'))
        return cover / geometry.area if geometry.area else 0

    def slots(self, event_id, state):
        return set(self.events[event_id]['effect'][state])


def linked_sources(event):
    """The records an event's card cites: its primary record if it has a link, then every secondary source with a link,
    in the order of the event list (research/data/period-city/events.json)."""
    return [dict(title=record['title'], url=record['url'])
            for record in [event.get('primaryRecord'), *event['secondarySources']] if record and record.get('url')]


def basis(event):
    """What an event's date rests on, under the dated-change rule (test/dated-change-rule.test.js): a primary record,
    linked or not, two independent secondary sources with no corroboration pending, or neither yet."""
    if event.get('primaryRecord'):
        return 'primary'
    independent = sum(1 for source in event['secondarySources'] if source.get('independent'))
    return 'independent' if 'corroborationPending' not in event and independent >= 2 else 'pending'


def primary_fields(event):
    """Whether an event's primary record has a link, and the record itself where it has none: the card cites it by its
    title and its note, which says who cites it and whether it was inspected, in English and Italian."""
    record = event.get('primaryRecord')
    if not record:
        return {}
    if record.get('url'):
        return dict(primaryLinked=True)
    if not isinstance(record['note'], dict):
        raise ValueError(f'{event["id"]}: a primary record without a link needs its note in English and Italian')
    return dict(primaryLinked=False, primaryRecord=dict(title=record['title'], note=record['note'], inspected=record['inspected']))


def event_record(context, event_id, surface_id, kind, first, last, note):
    event = context.events[event_id]
    return dict(id=surface_id, event=event_id, kind=kind, first=first, last=last, area=event['area'][0],
                title=event['title'], earliest=event['earliest'], latest=event['latest'], dateGrade=event['dateGrade'],
                sources=linked_sources(event), basis=basis(event), **primary_fields(event), note=note)


def event_surfaces(context, surface):
    """Dated water and land from the event list that the 1500–1913 editions need."""
    added = []
    water_note = {
        'en': 'The 1808 register maps this reach as water. The dated event list fills it after this edition, so the canal stays open here.',
        'it': 'Il catasto del 1808 indica questo tratto come acqua. L’elenco degli eventi datati ne colloca l’interramento dopo questa edizione, quindi qui il canale resta aperto.',
    }
    unmapped = []
    for event in context.events.values():
        before = set(event['effect']['before'])
        slots = sorted(before & {*BLOCK_EDITIONS, *PARCEL_EDITIONS})
        if event['kind'] != 'canal-fill' or not slots or event['latest'] < 1808:
            continue
        named = [context.epfl[item['id']][1] for ref in event['geometryRef'] if ref['type'] == 'epfl-1808'
                 for item in ref['features']]
        # A named 1808 polygon is the reach itself, less the canals it runs on that are still open, which were
        # never filled. Without one, take the 1808 water under the present street.
        if named:
            reach = union_all(substantial(union_all(named).difference(context.modern_water)))
        else:
            after = [context.course(way) for ref in event['geometryRef'] if ref['type'] == 'osm' and ref['role'] == 'after'
                     for way in ref.get('ways', [])]
            after = [geometry for geometry in after if geometry is not None]
            if not after:
                # Fills between 1808 and 1846 without a pinned course draw no water in 1500 and c. 1729.
                if set(slots) & set(PARCEL_EDITIONS):
                    raise ValueError(f'No mapped course for {event["id"]}')
                unmapped.append(event['id'])
                continue
            course = union_all([geometry.buffer(12 if geometry.geom_type == 'LineString' else 3) for geometry in after])
            reach = union_all([part for part in context.epfl_water if part.intersects(course)]).intersection(course)
        if reach.area < MIN_AREA:
            raise ValueError(f'No 1808 water on the course of {event["id"]}')
        surface(f'{event["id"]}-before', 'water', slots[0], slots[-1], reach, True)
        added.append(event_record(context, event['id'], f'{event["id"]}-before', 'water', slots[0], slots[-1], water_note))
    # The sacche behind the Fondamente Nove were filled from 1588. The 1500 woodcut shows the shore about 100 m behind
    # today's quay: the band that research/data/period-city/medieval-edges.json removes in c. 1200 and c. 1346.
    band, = (zone for zone in json.loads((DATA / 'medieval-edges.json').read_text())['zones']
             if zone['id'] == 'fondamente-nove-band')
    slots = sorted(context.slots('fondamente-nove-sacche-filled', 'before'))
    surface('fondamente-nove-sacche-filled-before', 'water', slots[0], slots[-1], context.project(shape(band['geometry'])), True)
    # The footprint rests on the 1500 woodcut and on the band of the medieval edges (cannaregio-1500-independent-final.json).
    added.append(dict(event_record(context, 'fondamente-nove-sacche-filled', 'fondamente-nove-sacche-filled-before', 'water',
                                   slots[0], slots[-1], {
        'en': 'The quay and the sacche behind it were built and filled from 1588. The 1500 woodcut shows the shore about 100 m behind today’s quay, so this band is lagoon. It is the 100 m band of the atlas’s medieval edges.',
        'it': 'La fondamenta e le sacche retrostanti furono costruite e interrate dal 1588. La xilografia del 1500 mostra la riva circa 100 m dietro la fondamenta attuale: questa fascia è quindi laguna. È la fascia di 100 m dei margini medievali dell’atlante.'}),
        footprintSourceIds=['1500'], band='research/data/period-city/medieval-edges.json#fondamente-nove-band'))
    # The block export masks the 1808 halls of the theatres before their construction. No source maps the houses that
    # stood there before, so each hall is a site locator, in the manner of the site before La Fenice (research/notes/city/period-city.md).
    for event in sorted(context.events.values(), key=lambda row: row['id']):
        if event['kind'] != 'construction' or not event['id'].startswith('teatro-'):
            continue
        halls = [context.epfl[item['id']][1] for ref in event['geometryRef'] if ref['type'] == 'epfl-1808'
                 and ref['role'] == 'after' for item in ref['features']]
        slots = sorted(set(event['effect']['before']) & set(BLOCK_EDITIONS))
        if not halls or not slots:
            continue
        houses = {
            'en': 'The 1808 register names this hall as a theatre, built after this edition. No source shows the houses that stood here before it, so the site is marked and no building is drawn.',
            'it': 'Il catasto del 1808 indica questa sala come teatro, costruito dopo questa edizione. Nessuna fonte mostra le case che vi sorgevano prima: si segna il sito e non si disegna alcun edificio.'}
        notes = [(slot, THEATRE_PREDECESSORS.get(event['id'], {}).get(slot, houses)) for slot in slots]
        runs = []
        for slot, note in notes:
            if runs and runs[-1][2] == note and runs[-1][1] == preceding(slot):
                runs[-1][1] = slot
            else:
                runs.append([slot, slot, note])
        for index, (first, last, note) in enumerate(runs):
            site = f'{event["id"]}-site' + (f'-{ERA[first]}' if index else '')
            surface(site, 'site-locator', first, last, union_all(halls))
            added.append(dict(event_record(context, event['id'], site, 'site-locator', first, last, note),
                              grades=dict(position='C', footprint='D', height='D', roof='D', appearance='D', date=event['dateGrade'])))
    # The Rio Novo was cut in 1932–33 through ground that the 1808 register maps as land.
    novo = context.way(178854210).buffer(14, cap_style='flat')
    # The dated western water outline includes two short inlets beyond the centreline buffer.
    # One metre covers the quantisation of the modern z14 water. Keep the 1808 water at Tre Ponti.
    western = json.loads((ROOT / 'research/data/district-work/santa-croce-1997-west-and-housing.json').read_text())
    west = next(item for item in western['features'] if item['properties']['id'] == 'santa-croce-rio-novo-west-1997')
    course = novo.union(context.project(shape(west['geometry'])).buffer(1))
    novo_land = context.modern_water.intersection(course).intersection(context.register_land)
    surface('rio-novo-cut-before', 'land', 0, 5, novo_land)
    added.append(event_record(context, 'rio-novo-cut', 'rio-novo-cut-before', 'land', 0, 5, {
        'en': 'The Rio Novo was cut in 1932–33. Along its present course this ground is the part that the 1808 register maps as land, so it stays land before the cut. At Tre Ponti the 1808 water polygons 19795 and 17407 retain their water.',
        'it': 'Il Rio Novo fu scavato nel 1932–33. Lungo il tracciato attuale questo terreno è la parte che il catasto del 1808 indica come terraferma, quindi prima dello scavo resta terra. Ai Tre Ponti le aree d’acqua 19795 e 17407 del catasto del 1808 rimangono acqua.'}))
    # The reopened end of the Rio de la Crea was a street from 1834–35 until 1998–2012.
    crea = context.events['rio-de-la-crea-reopened']
    reach, = (ref for ref in crea['geometryRef'] if ref['type'] == 'polygon')
    surface('rio-de-la-crea-reopened-before', 'land', 2, 6, context.project(Polygon(reach['coordinates'])))
    added.append(event_record(context, 'rio-de-la-crea-reopened', 'rio-de-la-crea-reopened-before', 'land', 2, 6, {
        'en': 'This end of the Rio de la Crea was filled in 1834–35 and reopened between 1998 and 2012, so it is a street until then.',
        'it': 'Questo tratto del Rio de la Crea fu interrato nel 1834–35 e riaperto tra il 1998 e il 2012: fino ad allora è una calle.'}))
    SURFACES.write_text(json.dumps(added, ensure_ascii=False, indent=1) + '\n')
    return dict(surfaces=[row['id'] for row in added], withoutCourse=sorted(unmapped))


def bespoke_walls(buildings):
    """Ask the atlas modules which modern stock walls carry their own treatment."""
    walls = [item['properties'] for item in buildings
             if item['properties']['tier'] == 'wall' and item['properties']['building_id'].startswith('osm-')]
    with NamedTemporaryFile('w', suffix='.json', dir=ROOT) as staging:
        json.dump(walls, staging)
        staging.flush()
        table = json.dumps([[era, slot] for era, _, slot, _ in BAKED])
        keep = json.loads(check_output(['node', str(ROOT / 'scripts/period-city-bespoke.mjs'), staging.name, table]))
    # The walls whose card falls back to the district record, by edition. The flag is not a treatment.
    district = {(SLOT[era], identifier) for era, rows in keep.items() for identifier, reasons in rows.items()
                if DISTRICT_RECORD in reasons}
    return {SLOT[era]: {identifier: [reason for reason in reasons if reason != DISTRICT_RECORD]
                        for identifier, reasons in rows.items()} for era, rows in keep.items()}, district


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
                    revised.append(dict(variant, first=start, last=preceding(edition)))
                start = following(edition)
            if start <= variant['last']:
                revised.append(dict(variant, first=start))
        props['ordinary_variants'] = revised


class Evidence:
    """Notes and source lists that the tiles reference by key (research/data/period-city/tile-evidence.json)."""

    def __init__(self):
        self.records = {}
        self.keys = {}
        self.references = {}
        self.events = {}
        # Sources that a traced packet catalogues itself: identifier -> (title, url).
        self.cited = {}

    def key(self, prefix, kind, note, sources, notes=None):
        sources = {attribute: sorted({self.source(item) for item in sources.get(attribute, [])}) for attribute in ATTRIBUTES}
        return self.registered(prefix, kind, note, sources, notes)

    def registered(self, prefix, kind, note, sources, notes=None):
        """The key of a record. `notes` gives an attribute its own reasoning in place of the shared note."""
        signature = json.dumps([kind, note, sources, notes], sort_keys=True, ensure_ascii=False)
        if signature not in self.keys:
            self.keys[signature] = f'{prefix}{sum(key.startswith(prefix) for key in self.records)}'
            self.records[self.keys[signature]] = dict(kind=kind, note=note, sources=sources, **({'notes': notes} if notes else {}))
        return self.keys[signature]

    def cite(self, identifier, title, url):
        """Register a source that a traced packet catalogues, so its walls can cite it."""
        self.cited[identifier] = (title, url)

    def amended(self, key, addition):
        """The key of a record with the same kind and sources, and the given sentences added to its note."""
        record = self.records[key]
        return self.registered(key.rstrip('0123456789'), record['kind'],
                               {language: text + addition[language] for language, text in record['note'].items()},
                               record['sources'])

    def source(self, identifier):
        if identifier in REGISTRY:
            return REGISTRY[identifier]
        # The reader registers each recorded event's source under this prefix (src/pipeline-evidence.js).
        if identifier.startswith(EVENT_REFERENCE) and identifier[len(EVENT_REFERENCE):] in self.events:
            return identifier
        if identifier in self.cited:
            self.references[identifier] = identifier
            return identifier
        if identifier not in REFERENCES:
            raise ValueError(f'Unregistered pipeline source: {identifier}')
        self.references[identifier] = identifier
        return identifier

    def event(self, record):
        primary = record.get('primaryRecord') or {}
        self.events[record['id']] = dict(
            title=record['title'], earliest=record['earliest'], latest=record['latest'], dateGrade=record['dateGrade'],
            note={'en': record['dateNote'], 'it': record['dateNote']} if isinstance(record.get('dateNote'), str) else record.get('dateNote'),
            sources=linked_sources(record), basis=basis(record), **primary_fields(record),
            inspected=bool(primary.get('url') and primary.get('inspected')))
        return record['id']

    def write(self, catalogue):
        references = {}
        for identifier in sorted(self.references):
            if identifier in self.cited:
                title, url = self.cited[identifier]
                references[identifier] = dict(title={'en': title, 'it': title}, url=url)
                continue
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
    """Give the planned editions of each ID new properties and a new height, across all tiers.
    A plan maps an ID to (editions, changes, height), or to {edition: (changes, height)} when they differ by edition."""
    plan = {identifier: target if isinstance(target, dict) else {edition: target[1:] for edition in target[0]}
            for identifier, target in plan.items()}
    materialize(buildings, set(plan))
    revised = []
    for item in buildings:
        props = item['properties']
        target = plan.get(props['building_id'])
        if not target:
            revised.append(item)
            continue
        start = props['first']
        while start <= props['last']:
            planned = target.get(start)
            end = start
            while following(end) <= props['last'] and target.get(following(end)) == planned:
                end = following(end)
            segment = dict(props, first=start, last=end)
            if planned:
                changes, height = planned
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
            start = following(end)
    buildings[:] = revised


# Kept 1997 and Today walls whose earlier massing gives way to the pipeline: listed domestic façades and the Rialto
# pilot finishes follow the new height, and so does the stock with a dated first edition, which is ordinary by 1997.
FOLLOWS_PIPELINE = (('domestic-facade:historic', 'domestic-facade:block', 'domestic-facade:rialto'), 'dated-stock')
# In 1500–1913 a roof fitting leaves the height free as well: it samples the roof height (src/roof-fitting-placement.js).
HEIGHT_FREE = (*FOLLOWS_PIPELINE[0], 'roof-fitting')
# The Bovolo finish record marks the courtyard. Its model merges the stair and the palace wall (src/bovolo.js).
FINISH_RECORDS = {'osm-19269730-81d2e2beac69b1ba'}
# Kept walls whose frontage is fitted to the surveyed eaves of the present building take their Today height, like
# dated stock: the 1913 Camerlenghi frontage (src/camerlenghi-frontage.js).
SURVEY_FITTED = ('camerlenghi-1913-frontage',)
# The Doge's Palace pieces that stand in 1500–1913. scripts/city-geography.py gives them their own values in every edition.
PALACE = 'doges-palace'
# The flag that scripts/period-city-bespoke.mjs gives a kept wall whose card falls back to the district record.
DISTRICT_RECORD = 'district-record'
FACADE = ('its listed or pilot façade', 'la sua facciata schedata o pilota')
KEPT_FOR = {
    'facade': FACADE,
    'roof-fitting': ('the chimney depicted on its roof', 'il comignolo raffigurato sul suo tetto'),
    'held': ('the hold of its district audit', 'la sospensione decisa dalla verifica del sestiere'),
    'finish': ('its finish record', 'la sua scheda sulla finitura'),
    'card': ('its evidence card', 'la sua scheda'),
    'frontage': ('its frontage', 'il suo fronte'),
    'relief': ('its relief', 'il suo rilievo'),
    'model': ('the model it carries', 'il modello che sostiene'),
}
# Landmark silhouettes and domes keep their mapped massing and take the pipeline evidence for that height.
SILHOUETTE = 'landmark-silhouette'
# A kept wall whose massing agrees this closely with a measured or tagged estimate publishes that estimate's grade.
AGREEMENT = 0.5
# Treatments whose own reader record describes the wall. Such a wall takes only the agreeing height grade.
OWN_RECORDS = ('evidence-record', 'card', 'frontage', 'appearance-record', 'roof-fitting', 'landmark-anchor',
               'ordinary-review', 'giudecca-1913-disposition', 'grassi-garden-disposition')
KEPT_NOTE = ('This wall keeps the massing that its own record is fitted to. The estimate below agrees with that height within 0.5 m. ',
             'Questo muro conserva la volumetria a cui è adattata la sua scheda. La stima seguente concorda con quell’altezza entro 0,5 m. ')
CARRIED_TO_1997 = {
    'fallback': ('The 1997 pipeline has no entry for this component, so the Today estimate is carried back. ',
                 'La pipeline del 1997 non contiene questo elemento: si riporta la stima odierna. '),
    'tall': ('This tall component is carried back to 1997 from its modern outline, assuming it persisted. ',
             'Questo elemento alto è riportato al 1997 dalla sua sagoma moderna, nell’ipotesi che sia rimasto. '),
}


def kept_reason_1997_today(identifier, edition, bespoke, reviewed, special, today):
    """Why a 1997 or Today stock wall keeps its earlier massing, if it does."""
    individual = [reason for reason in bespoke.get(edition, {}).get(identifier, [])
                  if reason not in FOLLOWS_PIPELINE[0]]
    if individual:
        return 'individual:' + ','.join(individual)
    # The 1997 pipeline supersedes the placeholder height of the signed reviews (research/notes/city/period-city.md).
    if (edition, identifier) in reviewed and edition != 6:
        return 'signed-review'
    kind = special.get(edition, {}).get(identifier)
    if kind and kind != FOLLOWS_PIPELINE[1]:
        return 'special:' + kind
    return 'no-today-estimate' if identifier not in today else None


def agreeing_estimate(height, row, match, storey):
    """The pipeline method whose estimate agrees with a kept height: the lookup row, or the matched OSM tags."""
    tags = (match or {}).get('tags', {})
    try:
        levels = float(tags.get('building:levels', ''))
    except ValueError:
        levels = None
    try:
        tagged = float(tags.get('height', ''))
    except ValueError:
        tagged = None
    for method, value in ((row and row['source'], row and row['height']), ('osm-height', tagged),
                          ('osm-levels', levels and levels * storey)):
        if method and value and abs(value - height) <= AGREEMENT:
            return method


def modern_heights(buildings, bespoke, reviewed, special, carryback):
    """Replace the placeholder heights of 1997 and Today with the pipeline values."""
    evidence = carryback.evidence
    with gzip.open(DATA / 'city-1997.geojson.gz', 'rt') as source:
        collection = json.load(source)
    city1997 = {item['id']: item['properties'] for item in collection['features']}
    with gzip.open(DATA / 'today-heights.json.gz', 'rt') as source:
        today = json.load(source)
    with gzip.open(DATA / 'osm-tags.json.gz', 'rt') as source:
        tags = json.load(source)
    storey = json.loads((DATA / 'modern-summary.json').read_text())['calibration']['storeyHeightM']
    # The 1997 pipeline leaves out the stock that its post-1997 inventory dates after the edition.
    absent = {identifier: row['id'] for row in json.loads((DATA / 'post-1997.json').read_text())['entries']
              if row['action'] == 'omit' for identifier in row['buildingIds']}
    plans = {6: {}, 7: {}}
    kept = {6: {}, 7: {}}
    omitted = {}
    fallback = set()
    cite_tagged_roofs(evidence)
    capless = {}
    for item in buildings:
        props = item['properties']
        identifier = props['building_id']
        if props['tier'] != 'wall' or props.get('height_source') != STOCK_SOURCE or not identifier.startswith('osm-'):
            continue
        for edition in (6, 7):
            if not active(props, edition) or identifier in plans[edition]:
                continue
            if edition == 6 and identifier in absent:
                omitted[identifier] = absent[identifier]
                continue
            reason = kept_reason_1997_today(identifier, edition, bespoke, reviewed, special, today)
            silhouette = reason == 'special:' + SILHOUETTE
            if reason and not silhouette:
                kept[edition][identifier] = reason
                method = agreeing_estimate(props['height'], today.get(identifier), tags.get(identifier), storey)
                if method:
                    # The kept massing stays with the grade of the estimate it agrees with. A wall without its own
                    # reader record also takes that estimate's evidence.
                    survey = dict(height_source_id=today[identifier]['sourceId'], survey_eaves_m=today[identifier]['height']) \
                        if method == 'arpav-ctrn-edifici' and today[identifier].get('sourceId') else {}
                    changes = dict(height_source=MODERN_SOURCES[edition], height_method=method, height_grade='C', **survey)
                    own = any(treatment in reason for treatment in OWN_RECORDS)
                    # A signed 1997 review shows only the height of the pipeline record (src/pipeline-evidence.js).
                    if not own or (edition, identifier) in reviewed:
                        en, it = TODAY_NOTES[method]
                        changes['evidence_id'] = evidence.key(
                            't' if edition == 7 else 'y', 'city-today' if edition == 7 else 'city-1997',
                            {'en': KEPT_NOTE[0] + en, 'it': KEPT_NOTE[1] + it}, {
                                attribute: ['arpav-ctrn-edifici'] if attribute == 'height' and
                                method.startswith(('arpav', 'ctrn')) else ['openstreetmap'] for attribute in ATTRIBUTES})
                    if not own:
                        changes.update(grades({attribute: 'C' for attribute in ATTRIBUTES},
                                              **({'footprint': 'B'} if edition == 7 else {})))
                    elif (edition, identifier) in reviewed:
                        # A signed review takes the pipeline grade wherever it grades D (scripts/ordinary_review.py).
                        values = city1997[identifier]['grades'] if edition == 6 and identifier in city1997 else \
                            {attribute: 'C' for attribute in ATTRIBUTES}
                        changes.update(grades(values, height='C', **({'footprint': 'B'} if edition == 7 else {})))
                    plans[edition][identifier] = (changes, props['height'])
                    kept[edition][identifier] = f'{reason} (height C: {method})'
                continue
            row = today_row(today, identifier, props['height'])
            tall_median = identifier in city1997 and city1997[identifier]['height_source'] in MEDIANS and \
                row['source'] == 'osm-render-height'
            if silhouette:
                # The silhouette keeps its tagged massing, which the pipeline row states when it measured the same height.
                row = row if abs(row['height'] - props['height']) <= 0.5 else dict(
                    row, height=props['height'], source='osm-render-height')
            if edition == 6 and identifier in city1997 and not tall_median and not silhouette:
                record = city1997[identifier]
                height = round(record['height'], 2)
                values = grades(record['grades'], height='C')
                key = evidence.key('y', 'city-1997', record['note'], record['sources'])
                method, kind = record['height_source'], record['type']
                source_id = record.get('height_source_id')
                roof = record.get('roof')
            else:
                height = round(row['height'], 2)
                # A Today outline is the mapped standing building (research/notes/city/period-city-modern.md).
                values = grades({attribute: 'C' for attribute in ATTRIBUTES}, **({'footprint': 'B'} if edition == 7 else {}))
                en, it = TODAY_NOTES[row['source']]
                if 'match' in row:
                    # An OpenStreetMap height that includes the roof gives way to the CTRN record covering the outline.
                    tagged, share, eaves = row['match']['taggedHeight'], round(100 * row['match']['coverShare']), row['height']
                    en = f'OpenStreetMap tags this outline {tagged:g} m, a height that includes the roof. CTRN survey record {row["sourceId"]}, which covers {share}% of the outline, gives eaves of {eaves:g} m, so the eaves are used. The survey dates from 2007 or earlier with later updates, so the measurement carried forward to Today is graded C.'
                    it = (f'OpenStreetMap indica per questa sagoma {tagged:g} m, un’altezza che comprende il tetto. Il record {row["sourceId"]} del rilievo CTRN, che copre {il_percent(share)} della sagoma, dà una gronda di {eaves:g} m, perciò si usa la gronda. Il rilievo risale al 2007 o prima, con aggiornamenti successivi: la misura riportata a oggi ha grado C.'
                          .replace(f'{tagged:g} m', f'{tagged:g} m'.replace('.', ',')).replace(f'{eaves:g} m', f'{eaves:g} m'.replace('.', ',')))
                roof = row.get('roof')
                if roof:
                    # A part that tags its own roof stands at its eaves with the tagged roof above
                    # (research/data/period-city/tagged-roofs.json).
                    note = roof_note(row)
                    en, it = note['en'], note['it']
                    if row['source'] == 'arpav-ctrn-edifici':
                        en += ' The survey dates from 2007 or earlier with later updates, so the measurement carried forward to Today is graded C.'
                        it += ' Il rilievo risale al 2007 o prima, con aggiornamenti successivi: la misura riportata a oggi ha grado C.'
                if edition == 6:
                    carried = 'tall' if tall_median or silhouette else 'fallback'
                    if carried == 'fallback':
                        fallback.add(identifier)
                    en, it = CARRIED_TO_1997[carried][0] + en, CARRIED_TO_1997[carried][1] + it
                surveyed = row['source'].startswith(('arpav', 'ctrn'))
                key = evidence.key('t' if edition == 7 else 'y', 'city-today' if edition == 7 else 'city-1997',
                                   {'en': en, 'it': it}, {
                    attribute: (['arpav-ctrn-edifici', *(['osm-2026-11-15-tags'] if 'match' in row else [])]
                                if attribute == 'height' and surveyed else ['openstreetmap'])
                    + ([way_source(roof)] if roof and attribute in ('height', 'roof') else [])
                    for attribute in ATTRIBUTES})
                method, kind = row['source'], row['type']
                source_id = row.get('sourceId')
            survey = {}
            # A CTRN height names the survey record that supplied it (scripts/check-sampled-eaves.mjs).
            if method == 'arpav-ctrn-edifici' and source_id:
                survey = dict(height_source_id=str(source_id), survey_eaves_m=height)
            if roof_only(tags.get(identifier, {})):
                key = evidence.amended(key, OPEN_SUPPORTS)
                survey['base'] = round(max(0, height - ROOF_FASCIA), 2)
            if identifier in DOMES and abs(height - DOMES[identifier]['height']) <= AGREEMENT:
                dome = DOMES[identifier]
                height = round(dome['height'] - dome['rise'], 2)
                italian = {f'{name}_it': f'{value:g}'.replace('.', ',') for name, value in
                           (('rise', dome['rise']), ('height', dome['height']), ('seat', height))}
                addition = {language: text.format(seat=height, **dome, **italian) for language, text in DOME_NOTE.items()}
                # The tagged way supplies the height and the cap, and the roof row explains the cap.
                way = f'osm-way-{dome["way"]}-v{dome["version"]}'
                evidence.cite(way, f'OpenStreetMap · way {dome["way"]} v{dome["version"]}',
                              f'https://www.openstreetmap.org/way/{dome["way"]}/history/{dome["version"]}')
                record = evidence.records[key]
                key = evidence.registered(key.rstrip('0123456789'), record['kind'],
                                          {language: text + addition[language] for language, text in record['note'].items()},
                                          dict(record['sources'], height=[evidence.source(way)], roof=[evidence.source(way)]),
                                          {'roof': {language: text.strip() for language, text in addition.items()}})
                survey.update(taper_rise=dome['rise'], taper_colour=dome['colour'])
            if roof:
                roofless = TAGGED_ROOFS['sanMarco'].get(identifier, {}).get('roofless')
                if roofless and ERA[edition] in roofless['editions']:
                    # La Fenice's west stage range after the fire of January 1996: an open perimeter without a roof
                    # (city-geography.py, open_shells). Its record gives the modern eaves estimate and the fire evidence
                    # in place of the tagged-roof reasoning.
                    record = evidence.records[key]
                    tagged_note = roof_note(dict(roof=roof, height=height, source=method, sourceId=source_id))
                    if not all(tagged_note[language] in record['note'][language] for language in ('en', 'it')):
                        raise ValueError(f'No tagged-roof note to replace for {identifier}')
                    key = evidence.registered('y', record['kind'], {
                        language: text.replace(tagged_note[language], roofless[language])
                        for language, text in record['note'].items()},
                        dict(record['sources'], **{attribute: sorted({*record['sources'][attribute],
                                                                      *(evidence.source(item) for item in roofless['sources'])})
                                                   for attribute in ('height', 'roof')}))
                    survey['roofless'] = True
                    capless.setdefault(identifier, set()).add(edition)
                else:
                    survey.update(roof_props(roof))
            plans[edition][identifier] = (dict(height_source=MODERN_SOURCES[edition], height_method=method,
                                               facade_type='none' if silhouette else modern_facade(kind, method),
                                               evidence_id=key, **survey, **values), height)
    # A reviewed tower survey can identify the shaft more precisely than the citywide stock match.
    surveyed = {identifier: {edition: plans[edition][identifier] for edition in (6, 7) if identifier in plans[edition]}
                for identifier, row in TOWER_OUTLINES.items() if row.get('ctrn')}
    for identifier, by_edition in surveyed.items():
        for edition, (changes, height) in by_edition.items():
            plans[edition][identifier] = carryback.tower_outline(identifier, edition, changes, height, surveyed)
    # The Arsenale precinct record leaves the use of 32 walls beside the Arsenale open and no dated photograph shows
    # whether the Galeazze sheds were roofed, so the reader grades their appearance and that roof D
    # (research/data/district-work/castello-arsenale-precinct.json). The tiles carry the same grades.
    arsenale = json.loads((ROOT / 'research/data/district-work/castello-arsenale-precinct.json').read_text())
    for edition in (6, 7):
        for row in arsenale['open']:
            for identifier, attribute in [*((i, 'appearance') for i in row.get('ids', [])),
                                          *((i, 'roof') for i in row.get('roofIds', []))]:
                if identifier in plans[edition]:
                    plans[edition][identifier][0][attribute + '_grade'] = 'D'
    for edition in (6, 7):
        restyle(buildings, {identifier: ({edition}, changes, height)
                            for identifier, (changes, height) in plans[edition].items()})
    drop_caps(buildings, capless)
    return dict(applied={edition: len(plans[edition]) for edition in (6, 7)},
                kept={edition: dict(sorted(kept[edition].items())) for edition in (6, 7)},
                omitted=dict(sorted(omitted.items()))), \
        sorted(fallback), dict(collection['sources'])


GROUND = {'land', 'reclaimed', 'garden', 'rail', 'road', 'canopy-projection', 'deck'}
CONSTRUCTIONS = {'macello-san-giobbe': (241097126, 492743857), 'ala-napoleonica-built': (410344936,),
                 'cotonificio-veneziano': (138843454,), 'san-vio-chapel-built': (1131683701,),
                 # The houses built over the demolished church stand from 1846 (research/data/period-city/events.json).
                 'santa-marina-demolished': (491800818, 491800819),
                 # Later Santa Croce landmarks that the 1500 roof units replace before their dates
                 # (public/reviews/district-audits/santa-croce-1500-independent-final.json).
                 'san-simeon-piccolo-rebuilt': (138841179, 816952444, 816952443),
                 'san-nicola-da-tolentino-built': (138841815, 817545723, 817545727),
                 'ca-pesaro-built': (343543714,),
                 # Santa Croce palaces dated by published sources (santa-croce-1500-independent-final-recheck.json).
                 'palazzo-soranzo-cappello-built': (138841367,),
                 'palazzo-mocenigo-san-stae-enlarged': (138841555,),
                 # Outside the 1808 cadastre on the Giudecca (giudecca-1500-independent-final.json).
                 'zitelle-church-built': (138803385,)}
DEMOLITION_SITES = {'granai-di-terranova-demolished': 180833795, 'santa-croce-church-demolished': 174476472,
                    'san-basilio-demolished': 172447978}
# Where the present site polygon misses the demolished building, the 1808 Sommarioni name its parcels:
# geometry 15982 "Chiesa di San Basilio" and 15983 "Campanile della Chiesa suddetta".
DEMOLISHED_PARCELS = {'san-basilio-demolished': ('15982', '15983')}
# The railway's own ground clears the 1808 houses lying mostly inside it, as the traced c. 1886 yard does for the first
# station: the 1846 formation from the bridge's opening, and the c. 1863 yard that Ettling draws from its reclamation
# (event ID -> the feature of its geometryRef; public/reviews/district-audits/continuity-route-2026-12.json,
# port-railway-through-water-and-houses).
RAIL_CLEARANCES = {'railway-bridge-1846': 'railway-1846', 'santa-lucia-rail-yard': 'cannaregio-santa-lucia-first-rail-yard'}
# Ground that a dated event cleared, which cuts the parcels in its later editions like a street. In each edition the
# card of each parcel it cuts takes a sentence, and its footprint cites the plan that shows the cut and that the sentence
# names. scripts/city-geography.py adds them: event ID -> (geometry, {edition: {'en': ..., 'it': ..., 'plans': [...]}}).
EVENT_CUTS = {}


def cut_details(cited, edition):
    """The sentences and plans, in an edition, of the event cuts a parcel cites (EVENT_CUTS)."""
    return [EVENT_CUTS[event_id][1][edition] for event_id in sorted(cited & EVENT_CUTS.keys()) if edition in EVENT_CUTS[event_id][1]]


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


TALL_TYPES = {'church', 'tower'}
# A cut block unit must be at least 3 m wide to stand.
CUT_HALF_WIDTH = 1.5
# src/ordinary-facades.js draws a façade on an edge with 1.35 m of open ground in front of it.
FACADE_CLEARANCE = 1.5
ARSENALE_BASINS = {'castello-darsena-novissima-c1729', 'castello-darsena-nuova-c1729', 'castello-darsena-vecchia-c1729'}
BASIN_SHARE = 0.4
STOREY_NOTES = {
    'outside-1808-coverage': (
        'The 1808 cadastre does not map this ground, so the modern outline is kept.',
        'Il catasto del 1808 non copre quest’area: si mantiene la sagoma moderna.'),
    'post-1808-ground': (
        'Most of this outline stands on ground that the 1808 cadastre does not map as land, so no 1808 parcel replaces it.',
        'La sagoma ricade per lo più su un terreno che il catasto del 1808 non indica come terraferma: nessuna particella del 1808 la sostituisce.'),
}


def inside_model(context, geometry, edition):
    """Whether a church, bell-tower or chapel parcel lies mostly inside a landmark model of the edition, which draws
    that church, so none of the parcel stands (continuity-route-2026-12.json, circular-landmark-masks)."""
    model = context.landmark_models.get(edition)
    return model is not None and geometry.intersection(model).area >= 0.5 * geometry.area


def church_remainders(parts):
    """The cut parts of a church, bell-tower or chapel parcel that stand. A part that opening by the 3 m width (an inward
    offset of CUT_HALF_WIDTH grown back by as much) reduces to less than half is mostly a strip along the carried-back
    church: an offset between the 1808 and modern outlines, not a building (castello-1846-independent-final-recheck.json)."""
    return [part for part in parts if part.buffer(-CUT_HALF_WIDTH).buffer(CUT_HALF_WIDTH).area >= 0.5 * part.area]


def drawn_towers(pieces, classes, editions):
    """The footprints of the bell-tower outlines that each edition draws, or whose atlas model it draws in their place,
    such as the Carmini campanile of 1846 (bell-towers.json, outlines)."""
    shapes = {}
    for (identifier, _), geometries in sorted(pieces.items()):
        if identifier in TOWER_OUTLINES:
            shapes.setdefault(identifier, union_all(geometries))
    rows = defaultdict(list)
    for identifier, footprint in sorted(shapes.items()):
        for edition in editions:
            kind = classes[edition].get(identifier)
            if (kind and kind != 'retired') or ERA[edition] in TOWER_OUTLINES[identifier].get('models', []):
                rows[edition].append(footprint)
    return {edition: union_all(rows[edition]) if rows[edition] else Polygon() for edition in editions}


def close_shaft(geometry, upper):
    """A shaft outline with the hole that the upper part's footprint fills closed. Only a hole that the upper part covers at
    least half of is closed, and any opening inside the upper part's own footprint stays open."""
    closed = union_all([Polygon(part.exterior, [ring for ring in part.interiors
                                                if Polygon(ring).intersection(upper).area < 0.5 * Polygon(ring).area])
                        for part in polygons(geometry)])
    openings = [Polygon(ring) for part in polygons(upper) for ring in part.interiors]
    return closed.difference(union_all(openings)) if openings else closed


def fill_shafts(buildings, pieces, classes, editions, project):
    """A shaft outline keeps the hole that OpenStreetMap cuts for the upper part mapped above it (bell-towers.json, shaft).
    In an edition that draws the shaft but not that part, such as the Madonna dell'Orto in 1500 before its upper part of about 1503, the shaft
    stands whole: the hole is closed (close_shaft) in the footprint pieces that cut the roof units and in the shaft's walls."""
    uppers = {}
    for identifier, row in TOWER_OUTLINES.items():
        shaft = row.get('shaft')
        filled = {edition for edition in editions if shaft and classes[edition].get(shaft, 'retired') != 'retired'
                  and classes[edition].get(identifier, 'retired') == 'retired'}
        if filled:
            uppers[shaft] = (identifier, filled)
    footprints = {props['building_id']: shape(item['geometry']) for item in buildings
                  if (props := item['properties'])['tier'] == 'wall' and props['building_id'] in {u for u, _ in uppers.values()}}
    materialize(buildings, set(uppers))
    revised = []
    replaced = defaultdict(list)
    for item in buildings:
        props = item['properties']
        upper, filled = uppers.get(props['building_id'], (None, ()))
        if props['tier'] != 'wall' or not any(props['first'] <= edition <= props['last'] for edition in filled):
            revised.append(item)
            continue
        start = props['first']
        while start <= props['last']:
            end = start
            while following(end) <= props['last'] and (following(end) in filled) == (start in filled):
                end = following(end)
            geometry = mapping(close_shaft(shape(item['geometry']), footprints[upper])) if start in filled else item['geometry']
            revised.append(dict(item, geometry=geometry, properties=dict(props, first=start, last=end)))
            for edition in between(start, end) if start in filled else ():
                replaced[props['building_id'], edition].append(make_valid(project(shape(geometry))))
            start = following(end)
    buildings[:] = revised
    pieces.update(replaced)


def tower_parcel_drawn(context, parcel, geometry, edition, towers):
    """Why an 1808 bell-tower parcel draws no wall in an edition, if it does not: a standing tower drawn as a volume of
    its own, or a drawn bell-tower outline on it, which is the same tower offset by the registration (bell-towers.json)."""
    gid = geometry_id(parcel)
    # Geometry 15780 includes a tower and a prison; only its identified tower component is eligible.
    if gid not in context.towers and parcel not in TOWERS.get(gid, {}).get('components', ()):
        return None
    if ERA[edition] in BELL_TOWERS['volumes'].get(gid, []):
        return 'tower-volume'
    if not towers[edition].is_empty and geometry.distance(towers[edition]) <= TOWER_TOUCH:
        return 'tower-drawn'
    return None


def stock_pieces(buildings, editions, project):
    """The footprint pieces of each modern stock wall by edition, the stock heights and the footprints of other walls."""
    pieces = defaultdict(list)
    others = defaultdict(list)
    stock_heights = {}
    for item in buildings:
        props = item['properties']
        if props['tier'] != 'wall':
            continue
        geometry = None
        for edition in editions:
            if not active(props, edition):
                continue
            geometry = geometry or make_valid(project(shape(item['geometry'])))
            if props.get('height_source') == STOCK_SOURCE and props['building_id'].startswith('osm-'):
                pieces[props['building_id'], edition].append(geometry)
                stock_heights[props['building_id']] = props['height']
            else:
                others[edition].append(geometry)
    return pieces, others, stock_heights


def sample_draws():
    """The grades of the titled draws of the Santa Croce 1913 fixed-sample audit, by (edition, ID)."""
    audit = json.loads((ROOT / 'public/reviews/district-audits/santa-croce-1913.json').read_text())
    return {(5, row['id']): row['grades'] for row in audit['ordinary'] if 'title' in row}


class Carryback:
    """Classify modern stock walls against the 1808 register and give the kept ones pipeline values."""

    def __init__(self, context, evidence):
        self.context = context
        self.evidence = evidence
        project = context.project
        with gzip.open(DATA / 'parcels-1846.geojson.gz', 'rt') as source:
            collection = json.load(source)
        self.parcels = [(item['properties'], make_valid(project(shape(item['geometry'])))) for item in collection['features']]
        with gzip.open(DATA / 'today-heights.json.gz', 'rt') as source:
            self.today = json.load(source)
        self.religious = [(props, geometry) for props, geometry in self.parcels if geometry_id(props['id']) in context.religious]
        self.parcel_shapes = {props['id']: geometry for props, geometry in self.parcels}
        self.church_tree = STRtree([geometry for _, geometry in self.religious])
        self.parcel_tree = STRtree([geometry for _, geometry in self.parcels])
        self.sites = {event_id: union_all([context.way(way) for way in ways]) for event_id, ways in CONSTRUCTIONS.items()}
        # The rebuilt churches and towers, each bell tower ahead of the church outline that contains it, and the
        # footprints of their parts that stand in no form before the event, by edition.
        self.church_sites = {event_id: union_all([
            *(context.way(way) for ref in context.events[event_id]['geometryRef'] for way in ref.get('ways', [])),
            *(context.project(Polygon(ref['coordinates'])) for ref in context.events[event_id]['geometryRef']
              if ref['type'] == 'polygon'),
            # A demolished church is mapped by its 1808 parcel, such as San Severo's (san-severo-demolished).
            *(context.epfl[item['id']][1] for ref in context.events[event_id]['geometryRef']
              if ref['type'] == 'epfl-1808' for item in ref['features'])]) for event_id in CHURCH_REBUILDS['events']}
        # A church or tower left out of an edition keeps that edition's 1808 roof units off its whole present outline.
        self.church_omitted = defaultdict(list)
        for event_id, entry in CHURCH_REBUILDS['events'].items():
            for era, treatment in entry['treatment'].items():
                if treatment == OMITTED and SLOT[era] in BLOCK_EDITIONS:
                    self.church_omitted[SLOT[era]].append(self.church_sites[event_id])
        # A part that keeps its own carry-back says why on its card, before its church's event.
        self.kept = {identifier: (event_id, reason) for event_id, entry in CHURCH_REBUILDS['events'].items()
                     for identifier, reason in entry.get('keep', {}).items()}
        # The rebuilt church whose present outline holds most of each 1808 church parcel, with that share. A bell-tower
        # parcel is a tower, not part of the church (TOWERS).
        self.parcel_sites, self.parcel_basis = {}, {}
        # A parcel's own reading of its register entries, where the general sentence would mislead
        # (cannaregio-1500-independent-final-recheck-i7.json, bakeCorrections[1] and [2]).
        notes = {parcel: reason for entry in CHURCH_REBUILDS['events'].values()
                 for parcel, reason in entry.get('parcelNotes', {}).items()}
        for props, geometry in self.religious:
            gid = geometry_id(props['id'])
            if gid in context.towers:
                continue
            share, site = max(((geometry.intersection(site_geometry).area / (geometry.area or 1), event_id)
                               for event_id, site_geometry in self.church_sites.items()), default=(0, None))
            if share >= CHURCH_PARCEL_SHARE:
                self.parcel_sites[props['id']] = site
                listed = context.qualities.get(gid, set())
                if props['id'] in notes:
                    self.parcel_basis[props['id']] = dict(notes[props['id']], part=OTHER_PARCEL)
                elif listed - CHURCH_ONLY:
                    labels = register_labels(listed)
                    self.parcel_basis[props['id']] = {
                        'en': f'The register lists this parcel as {labels["en"]}, not as a church alone. It lies mostly inside the present church, so it stands with the earlier church.',
                        'it': f'Il catasto registra questa particella come {labels["it"]}, non solo come chiesa. Ricade per lo più nella chiesa attuale, perciò sta con la chiesa precedente.',
                        'part': OTHER_PARCEL}
                else:
                    self.parcel_basis[props['id']] = {
                        'en': 'The parcel lies mostly inside the present church, so it stands with the earlier church.',
                        'it': 'La particella ricade per lo più nella chiesa attuale, perciò sta con la chiesa precedente.'}
        # Another polygon of the same register entry that the register lists only as church, against that church, is
        # part of it too, such as the 15.5 m strip of San Lio's church parcel outside the present outline.
        entries = {geometry_id(parcel): site for parcel, site in self.parcel_sites.items()}
        for props, geometry in self.religious:
            gid = geometry_id(props['id'])
            site = entries.get(gid)
            if props['id'] not in self.parcel_sites and site and context.qualities.get(gid, set()) <= CHURCH_QUALITIES and \
                    geometry.distance(self.church_sites[site]) <= CHURCH_TOUCH:
                self.parcel_sites[props['id']] = site
                self.parcel_basis[props['id']] = {
                    'en': 'The parcel is another polygon of the register entry of a church parcel that lies mostly inside the present church; the register lists it only as church, and it lies against the church, so it stands with the earlier church.',
                    'it': 'La particella è un altro poligono della voce di catasto di una particella della chiesa che ricade per lo più nella chiesa attuale; il catasto la registra solo come chiesa, e confina con la chiesa, perciò sta con la chiesa precedente.'}
        # A parcel that the register ties to a church although it lies mostly outside the present outline, listed with
        # the register's reason (church-rebuilds.json, parcels), such as San Maurizio's annexed rooms.
        for event_id, entry in CHURCH_REBUILDS['events'].items():
            for parcel, reason in entry.get('parcels', {}).items():
                self.parcel_sites[parcel] = event_id
                self.parcel_basis[parcel] = {
                    'en': f'{reason["en"]} So it stands with the church.', 'it': f'{reason["it"]} Perciò sta con la chiesa.'}
        # The parcels that the register ties to a church outside its present outline, with the register's reason.
        self.listed_parcels = {parcel: reason for entry in CHURCH_REBUILDS['events'].values()
                               for parcel, reason in entry.get('parcels', {}).items()}
        # The 1808 bell-tower parcels left out of each edition because a tower outline or volume draws the tower.
        self.towers_left_out = defaultdict(set)
        # The editions of each bell-tower outline drawn with a flat top in place of its house roof (bell-towers.json).
        self.capless = defaultdict(set)
        self.church = context.way(SAN_GIORGIO_CHURCH[1])
        # Parcels removed by dated events, with the editions after each removal (set by integrate_parcels).
        self.demolished = {}
        with gzip.open(DATA / 'osm-tags.json.gz', 'rt') as source:
            self.small = {identifier for identifier, row in json.load(source).items() if small_structure(row)}
        # Piers and small structures that the storey rule no longer carries back, by edition.
        self.small_omitted = defaultdict(set)
        # Dated stock that first stands with a dated construction, by stock ID (set by scripts/city-geography.py).
        self.stock_events = {}
        # Kept walls inside a dated construction site, by (ID, edition) after the event (set by kind).
        self.site_walls = {}
        # (edition, ID) pairs of kept walls whose card falls back to the district record (set by scripts/city-geography.py).
        self.district = set()
        # Grades of the fixed-sample audit draws that a click routes to their audit (src/review-reader.js), by
        # (edition, ID). The Santa Croce 1913 audit grades its four titled draws on direct evidence.
        self.sample_draws = sample_draws()
        cite_tagged_roofs(evidence)

    def kind(self, identifier, edition, footprint, stock_height, bespoke, extra, special):
        """The class of a stock wall in an edition with 1808 parcels or blocks.

        A church, tower or monument carried back in its present form to an edition before its dated construction or
        rebuilding stands as the earlier church, or as a stand-in for the earlier tower, or not at all
        (research/data/period-city/church-rebuilds.json). Nothing else changes in those editions or after the event."""
        kind = self.stock_kind(identifier, edition, footprint, stock_height, bespoke, extra, special)
        # Off the 1808 records the storey rule keeps a church, a tower or a part of at least 20 m at its Today height.
        present = kind.startswith('persisted:') or kind in STOREY_NOTES and self.keeps_today(identifier, stock_height)
        site = present and self.church_site(identifier, edition, footprint)
        if not site:
            # After its event, a church whose entry says so cites the event, which dates its first edition.
            after = present and self.church_after(identifier, edition, footprint)
            return 'event:' + after if after else kind
        if church_entry(site, identifier, edition)['treatment'] == OMITTED:
            # The edition's 1808 roof units stay off its footprint too (integrate_blocks).
            self.church_omitted[edition].append(footprint)
            return 'retired'
        return 'event:' + site

    def church_site(self, identifier, edition, footprint):
        """The rebuilt church or tower whose outline holds most of a wall, if the edition comes before its dated event and
        the wall is not a bell tower that keeps its own carry-back (research/data/period-city/church-rebuilds.json)."""
        site = next((event_id for event_id, geometry in self.church_sites.items()
                     if footprint.intersection(geometry).area >= 0.5 * footprint.area), None)
        # A bell tower that the edition carries back as itself keeps its own carry-back too (bell-towers.json, carried).
        if site is None or edition not in self.context.slots(site, 'before') or \
                identifier in CHURCH_REBUILDS['events'][site].get('keep', {}) or \
                carried_tower(self.context.slots, identifier, edition):
            return None
        return site

    def church_after(self, identifier, edition, footprint):
        """The rebuilt church whose outline holds most of a wall, if the edition comes after its event, up to 1913, and its
        entry has the wall cite the event then (church-rebuilds.json, citeAfter), as Santa Maria della Fava and its apse do."""
        site = next((event_id for event_id, geometry in self.church_sites.items()
                     if footprint.intersection(geometry).area >= 0.5 * footprint.area), None)
        if site and CHURCH_REBUILDS['events'][site].get('citeAfter') and edition in self.context.slots(site, 'after') and \
                edition <= 5:
            return site
        return None

    def parcel_church(self, parcel, edition):
        """The rebuilt church whose present outline holds most of a church parcel of the 1808 register, if the edition
        comes before its event and the church stands there as the earlier church or a stand-in. The parcel then takes the
        church's before-state (san-marco-1500- and san-marco-c1729-independent-final-recheck-i6.json)."""
        site = self.parcel_sites.get(parcel)
        if site is None or edition not in self.context.slots(site, 'before') or \
                church_entry(site, parcel, edition)['treatment'] == OMITTED:
            return None
        return site

    def keeps_today(self, identifier, stock_height):
        """Whether the storey rule keeps a wall at its Today height (Carryback.storey_estimate)."""
        if identifier not in self.today:
            return False
        row = today_row(self.today, identifier, stock_height)
        return row['type'] in TALL_TYPES or row['height'] >= MONUMENT_HEIGHT

    def stock_kind(self, identifier, edition, footprint, stock_height, bespoke, extra, special):
        """The class of a stock wall in an edition with 1808 parcels or blocks, before any church rebuilding."""
        context, today, parcels, religious = self.context, self.today, self.parcels, self.religious
        anchor = footprint.representative_point()
        site = next((event_id for event_id, geometry in self.sites.items()
                     if footprint.intersection(geometry).area >= 0.5 * footprint.area), None)
        church = max(((footprint.intersection(religious[i][1]).area, i)
                      for i in self.church_tree.query(footprint, predicate='intersects')
                      if edition not in self.demolished.get(religious[i][0]['id'], ())), default=(0, None))
        host = max(((footprint.intersection(parcels[i][1]).area, i)
                    for i in self.parcel_tree.query(footprint, predicate='intersects')
                    if edition not in self.demolished.get(parcels[i][0]['id'], ())), default=(0, None))
        tall = identifier in today and today_row(today, identifier, stock_height)['height'] >= MONUMENT_HEIGHT
        individual = identifier in bespoke.get(edition, {}) or (edition, identifier) in extra or \
            identifier in special.get(edition, {})
        # Stock inside a dated construction site stands from that date, and not before it, even on ground made after 1808
        # or outside the cadastre.
        if site and identifier in today and not individual:
            return 'event:' + site if edition in context.slots(site, 'after') else 'retired'
        # A wall kept for its own treatment keeps the site's dated construction too, as kept_pipeline gives it
        # (i4-followups-recheck.json: San Simeon Piccolo lost its 1718–38 rebuilding in 1913).
        if site and identifier in today and edition in context.slots(site, 'after'):
            self.site_walls[identifier, edition] = site
        # Outside the six sestieri, an outline that lies mostly on land the 1808 register maps is still covered by it,
        # such as the Santa Chiara block inside the Stazione Marittima area (santa-croce-1846-independent-final.json).
        register = context.register_share(footprint)
        if not context.coverage.contains(anchor) and register < REGISTER_SHARE:
            return 'outside-1808-coverage'
        if register < REGISTER_SHARE:
            return 'post-1808-ground'
        if identifier in bespoke.get(edition, {}) or (edition, identifier) in extra:
            return 'bespoke'
        if identifier in special.get(edition, {}):
            return 'special:' + special[edition][identifier]
        if church[0] >= CHURCH_SHARE * footprint.area and identifier in today:
            return 'persisted:' + religious[church[1]][0]['id']
        if tall and footprint.area <= TOWER_AREA:
            return 'persisted:tower'
        if tall and host[0] >= CHURCH_SHARE * footprint.area:
            return 'persisted:' + parcels[host[1]][0]['id']
        return 'retired'

    def carried(self, kind, identifier, stock_height, edition):
        """Changes and height for a stock wall carried back by a dated site or as a church, tower or monument."""
        context, evidence = self.context, self.evidence
        row = today_row(self.today, identifier, stock_height)
        surveyed = row['source'].startswith(('arpav', 'ctrn'))
        height_ids = ['arpav-ctrn-edifici'] if surveyed else ['openstreetmap']
        if kind.startswith('event:'):
            site = kind.split(':', 1)[1]
            if edition in context.slots(site, 'before'):
                return self.earlier(site, identifier, edition, row)
            event = context.events[site]
            evidence.event(event)
            # An event whose source qualifies its date says so on the card (santa-croce-1500-independent-final-recheck.json).
            qualified = event.get('cardNote', {})
            span = str(event['earliest']) if event['earliest'] == event['latest'] else f'{event["earliest"]}–{event["latest"]}'
            note = {language: f'{event["title"][language]} ({span}). ' +
                    (qualified[language] + ' ' if language in qualified else '') + text
                    for language, text in (
                        ('en', 'The dated site contains this modern outline, which supplies the footprint from that date. Its height is the Today estimate, assuming the building persisted.'),
                        ('it', 'Il sito datato contiene questa sagoma moderna, che fornisce la pianta da quella data. L’altezza è la stima odierna, nell’ipotesi che l’edificio sia rimasto.'))}
            key = evidence.key('e', 'event', note, {
                'position': ['openstreetmap'], 'footprint': ['openstreetmap'], 'height': height_ids,
                'roof': ['openstreetmap'], 'appearance': ['openstreetmap'], 'date': [EVENT_REFERENCE + site]})
            changes = dict(height_source=EVENT_SOURCE, height_method=row['source'], event_ids=site,
                           facade_type=modern_facade(row['type'], row['source']), evidence_id=key,
                           **grades({attribute: 'C' for attribute in ATTRIBUTES}, date=event['dateGrade']))
            return self.tagged(identifier, edition, row, changes, round(row['height'], 2))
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
        monument = parcel != 'tower' and geometry_id(parcel) not in context.religious
        # The 1808 register attests a building on the parcel, not this tall one before 1808. Without a dated record
        # of its construction, the date of a monument carried back to 1500 or c. 1729 is unknown
        # (santa-croce-1500-independent-final.json).
        undated = monument and edition in BLOCK_EDITIONS
        # A part that keeps its own carry-back before its church's rebuilding says why (church-rebuilds.json, keep).
        kept = self.kept.get(identifier)
        if kept and edition in context.slots(kept[0], 'before'):
            note = {language: f'{text} {kept[1][language]}' for language, text in note.items()}
        if undated:
            note = {
                'en': note['en'] + ' No record dates it before the 1808 register, so its date in this edition is unknown.',
                'it': note['it'] + ' Nessun documento lo data prima del catasto del 1808: la sua data in questa edizione è ignota.',
            }
        key = evidence.key('c', 'persisted', note, {
            'position': ['epfl-1808', 'openstreetmap'], 'footprint': ['epfl-1808', 'openstreetmap'],
            'height': height_ids, 'roof': ['epfl-1808'], 'appearance': ['epfl-1808'], 'date': ['epfl-1808']})
        changes = dict(height_source=PERSISTED_SOURCE, height_method=row['source'],
                       facade_type=modern_facade(row['type'], row['source']) if monument else 'none', evidence_id=key,
                       **({} if parcel == 'tower' else {'parcel_id': parcel}),
                       **grades({attribute: 'C' for attribute in ATTRIBUTES}, **({'date': 'D'} if undated else {})))
        return self.tagged(identifier, edition, row, changes, round(row['height'], 2))

    def earlier(self, site, identifier, edition, row, parcel=None, estimate=None):
        """Changes and height for a part of a present church or tower in an edition before its dated rebuilding: the
        earlier church at the nave eaves of the atlas church type, or the present outline standing in for the same or an
        earlier building, with height D (research/data/period-city/church-rebuilds.json). The other attributes are C unless the
        entry grades them. A church parcel of the 1808 register on the site of an earlier church stands with it, and `parcel`
        gives the reason (Carryback.parcel_church, parcel_basis)."""
        evidence, event = self.evidence, self.context.events[site]
        evidence.event(event)
        entry = church_entry(site, identifier, edition)
        treatment = entry['treatment']
        span = str(event['earliest']) if event['earliest'] == event['latest'] else f'{event["earliest"]}–{event["latest"]}'
        reference = EVENT_REFERENCE + site
        dated = {'en': f' The dated change that followed: {event["title"]["en"]} ({span}).',
                 'it': f' Il cambiamento datato che seguì: {event["title"]["it"]} ({span}).'}
        if treatment == EARLIER:
            outline = entry.get('outline') or {
                'en': 'The outline is the present church’s, an approximation of the earlier one, and the roof is the generic roof.',
                'it': 'La sagoma è quella della chiesa attuale, un’approssimazione di quella precedente, e il tetto è quello generico.',
            }
            part = {'en': 'this part of the present outline', 'it': 'questa parte della sagoma attuale'}
            if parcel:
                part = parcel.get('part') or {'en': 'this part of the 1808 register’s church parcel',
                                              'it': 'questa parte della particella della chiesa del catasto del 1808'}
                # The parcel's own outline, with the reason the entry grades the footprint or roof D where it does.
                graded = [attribute for attribute in ('footprint', 'roof') if entry.get('grades', {}).get(attribute) == 'D']
                which = {'en': ' and '.join({'footprint': 'the footprint', 'roof': 'the generic roof'}[a] for a in graded),
                         'it': ' e '.join({'footprint': 'la sagoma', 'roof': 'il tetto generico'}[a] for a in graded)}
                plural = len(graded) > 1
                outline = {
                    'en': f'{parcel["en"]} The outline is the 1808 parcel’s, an approximation of the earlier church, and the roof is the generic roof.' +
                          (f' The 1808 parcel does not establish the earlier church’s form, so {which["en"]} {"are" if plural else "is"} graded D.' if graded else ''),
                    'it': f'{parcel["it"]} La sagoma è quella della particella del 1808, un’approssimazione della chiesa precedente, e il tetto è quello generico.' +
                          (f' La particella del 1808 non stabilisce la forma della chiesa precedente, perciò {which["it"]} {"hanno" if plural else "ha"} grado D.' if graded else ''),
                }
            keeps = parcel and parcel.get('keepHeight') and estimate is not None
            height_text = {
                'en': f' The register’s house on the parcel is the only evidence for its height, so {part["en"]} keeps its 1808 eaves estimate of {estimate:g} m, graded C. ',
                'it': f' La casa che il catasto registra sulla particella è l’unica prova della sua altezza, perciò {part["it"]} mantiene la stima della gronda del 1808, {comma(estimate)} m, di grado C. ',
            } if keeps else {
                'en': f' No source gives the earlier church’s height, so {part["en"]} takes {CHURCH_TYPE_EAVES:g} m, the nave eaves of the atlas type for Venetian parish churches of the eleventh to thirteenth centuries (Dorigo; the atlas model of San Nicolò al Lido), graded C. ',
                'it': f' Nessuna fonte dà l’altezza della chiesa precedente, perciò {part["it"]} prende {CHURCH_TYPE_EAVES:g} m, la gronda della navata del tipo dell’atlante per le chiese parrocchiali veneziane dei secoli XI–XIII (Dorigo; il modello dell’atlante di San Nicolò al Lido), di grado C. ',
            }
            note = {language: entry['earlier'][language] + dated[language] + height_text[language] + outline[language]
                    for language in ('en', 'it')}
            mapped = ['epfl-1808'] if parcel else ['openstreetmap']
            key = evidence.key('e', 'event', note, {
                'position': mapped, 'footprint': mapped,
                'height': ['epfl-1808'] if keeps else ['dorigo-1995', 'atlas-san-nicolo-lido'], 'roof': ['dorigo-1995'],
                'appearance': ['dorigo-1995'], 'date': [reference, *entry.get('sources', [])]})
            return dict(height_source=EVENT_SOURCE, height_method='epfl-1808-estimate' if keeps else 'atlas-church-type',
                        event_ids=site, facade_type='none', evidence_id=key,
                        **grades({attribute: 'C' for attribute in ATTRIBUTES}, **entry.get('grades', {}))), \
                estimate if keeps else CHURCH_TYPE_EAVES
        if 'standinHeight' in entry:
            note = {lang: ' '.join((entry['earlier'][lang], dated[lang].strip(), entry['heightNote'][lang]))
                    for lang in ('en', 'it')}
            key = evidence.key('e', 'event', note, {
                'position': ['openstreetmap'], 'footprint': ['openstreetmap'], 'height': entry['sources'],
                'roof': entry['sources'], 'appearance': ['openstreetmap'], 'date': [reference, *entry['sources']]})
            return dict(height_source=EVENT_SOURCE, height_method='historic-height-proxy', event_ids=site, facade_type='none',
                        evidence_id=key, **grades({a: 'C' for a in ATTRIBUTES}, **({'height': 'D'} | entry.get('grades', {})))), entry['standinHeight']
        surveyed = row['source'].startswith(('arpav', 'ctrn'))
        note = {
            'en': entry['earlier']['en'] + dated['en'] + ' The present outline stands in for it at its present height, which no source gives for this edition, so the height is graded D.',
            'it': entry['earlier']['it'] + dated['it'] + ' La sagoma attuale ne fa le veci all’altezza attuale, che nessuna fonte indica per questa edizione, perciò l’altezza ha grado D.',
        }
        key = evidence.key('e', 'event', note, {
            'position': ['openstreetmap'], 'footprint': ['openstreetmap'],
            'height': ['arpav-ctrn-edifici'] if surveyed else ['openstreetmap'], 'roof': ['openstreetmap'],
            'appearance': ['openstreetmap'], 'date': [reference, *entry.get('sources', [])]})
        return dict(height_source=EVENT_SOURCE, height_method=row['source'], event_ids=site, facade_type='none',
                    evidence_id=key, **grades({attribute: 'C' for attribute in ATTRIBUTES}, height='D',
                                              **entry.get('grades', {}))), round(row['height'], 2)

    def off_church(self, site, footprint, changes):
        """A kept wall that takes an earlier church's record although most of it lies off the church and its 1808 parcels
        says so on its card, with the register's listing of the other parcels, and grades its footprint D
        (san-marco-1500- and san-marco-c1729-independent-final-recheck-i7.json, San Bartolomeo's kept wall)."""
        church = union_all([self.church_sites[site], *(self.parcel_shapes[parcel] for parcel, event_id in self.parcel_sites.items()
                                                      if event_id == site and parcel in self.parcel_shapes)])
        share = footprint.intersection(church).area / footprint.area
        if share >= 0.5:
            return changes
        rest = footprint.difference(church)
        listed = set()
        for index in self.parcel_tree.query(rest, predicate='intersects'):
            props, geometry = self.parcels[index]
            if rest.intersection(geometry).area >= 0.1 * rest.area:
                listed |= self.context.qualities.get(geometry_id(props['id']), set())
        labels = register_labels(listed) if listed else {'en': 'unlisted ground', 'it': 'terreno non registrato'}
        percent = round(100 * share)
        addition = {
            'en': f' Only {percent}% of this kept wall lies on the church or its 1808 parcel; the rest lies on parcels the register lists as {labels["en"]}. It stands at the earlier church’s height as an approximation, and its footprint is graded D.',
            'it': f' Solo il {percent}% di questo muro conservato cade sulla chiesa o sulla sua particella del 1808; il resto cade su particelle che il catasto registra come {labels["it"]}. Sta all’altezza della chiesa precedente come approssimazione, e la sagoma ha grado D.'}
        return dict(changes, evidence_id=self.evidence.amended(changes['evidence_id'], addition), footprint_grade='D')

    def tower_outline(self, identifier, edition, changes, height, plan):
        """A bell-tower outline carried back or standing in, under the citywide tower rule (bell-towers.json).
        - Height: where its pinned way tags a roof, the walls stand at the tagged height less the roof; a printed height
          stands where no survey record measures the tower (Santa Maria Margherita); a tower without a measured, tagged
          or printed height is a placeholder (D).
        - Top: a tagged pyramidal roof rises above the eaves where the tower is carried back as itself (roof C);
          otherwise the walls end flat, with the roof D and a roof row that says so.
        - The outline's own text, edition grades and dated event apply."""
        evidence, context = self.evidence, self.context
        row = TOWER_OUTLINES[identifier]
        own = row.get('editions', {}).get(ERA[edition], {})
        record = evidence.records[changes['evidence_id']]
        sources = {attribute: list(values) for attribute, values in record['sources'].items()}
        en, it = [record['note']['en']], [record['note']['it']]
        if 'height' in row:
            # The carry-back's sentence on the Today height gives way to the printed height (Santa Margherita).
            en, it = [PRINTED_TOWER['en']], [PRINTED_TOWER['it']]
        if row.get('ctrn') and edition in (6, 7):
            # The modern stock note describes its previous height estimate.
            en, it = [], []
        for text in (row.get('note'), own.get('note')):
            if text:
                en.append(text['en'])
                it.append(text['it'])
        update = dict(own.get('grades', {}))
        changes, notes = dict(changes), dict(record.get('notes') or {})
        method, tagged = changes.get('height_method'), row.get('osm')
        cap = None
        survey = row.get('ctrn')
        if survey and 'editions' in survey and ERA[edition] not in survey['editions']:
            survey = None
        if survey:
            height = survey['eaves']
            changes.update(height_method='arpav-ctrn-edifici', height_source_id=survey['record'], survey_eaves_m=height)
            for field, prop in [('base', 'survey_foot_m'), ('height', 'survey_height_m')]:
                if field in survey:
                    changes[prop] = survey[field]
            sources['height'] = [evidence.source('arpav-ctrn-edifici')]
            measurement = {
                'en': f'CTRN survey record {survey["record"]} gives eaves of {height:g} m on this tower. The walls use that modern measurement as an estimate for this edition.',
                'it': f'Il record CTRN {survey["record"]} dà una gronda di {comma(height)} m sul campanile. I muri usano questa misura moderna come stima per l’edizione.'}
            en.append(measurement['en'])
            it.append(measurement['it'])
            update.setdefault('height', 'C')
            notes['height'] = {lang: ' '.join(parts) for lang, parts in [('en', en), ('it', it)]}
            if tagged and 'roofHeight' in tagged:
                way = evidence.source(way_source(tagged))
                sources['roof'] = sorted({*sources['roof'], way})
                if tagged['roofShape'] == 'pyramidal' and changes.get('height_source') != EVENT_SOURCE and update.get('roof') != 'D':
                    cap = tagged['roofHeight']
        elif 'height' in row:
            height = row['height']
            update.setdefault('height', 'C')
            sources['height'] = [evidence.source('levi-1890')]
            changes['height_method'] = 'printed-height'
        elif tagged and method in ('osm-height', 'osm-render-height') and abs(height - tagged['height']) < 0.01 and \
                'roofHeight' in tagged:
            way = evidence.source(way_source(tagged))
            sources['height'] = sorted({*sources['height'], way})
            sources['roof'] = sorted({*sources['roof'], way})
            eaves = round(tagged['height'] - tagged['roofHeight'], 2)
            shape_en, shape_it = TOWER_ROOFS.get(tagged['roofShape'], (tagged['roofShape'], tagged['roofShape']))
            article = 'an' if f'{tagged["roofHeight"]:g}'.startswith(('8', '11', '18')) else 'a'
            en.append(f'OpenStreetMap way {tagged["way"]} v{tagged["version"]} tags this tower {tagged["height"]:g} m high with {article} {tagged["roofHeight"]:g} m {shape_en} roof, so the walls stand at the eaves, {eaves:g} m.')
            it.append(f'La way {tagged["way"]} v{tagged["version"]} di OpenStreetMap indica questo campanile alto {comma(tagged["height"])} m con un tetto {shape_it} di {comma(tagged["roofHeight"])} m, perciò i muri stanno alla gronda, {comma(eaves)} m.')
            # An upper part stands from the ground on its own footprint. Where another outline of the tower draws its shaft
            # in this edition, the card names it; otherwise the part stands for the whole tower (round 2, finding 9).
            if 'minHeight' in tagged and edition in plan.get(row.get('shaft'), {}):
                en.append(f'The way maps the upper part of the tower, from {tagged["minHeight"]:g} m; the other outline, {row["shaft"]}, draws the tower’s shaft, so this part is drawn from the ground on its own footprint.')
                it.append(f'La way disegna la parte superiore del campanile, da {comma(tagged["minHeight"])} m; l’altra sagoma, {row["shaft"]}, ne disegna la canna, perciò questa parte è disegnata da terra sulla propria sagoma.')
            elif 'minHeight' in tagged:
                en.append(f'The way maps the upper part of the tower, from {tagged["minHeight"]:g} m; no other outline draws the shaft below it in this edition, so this outline stands for the whole tower.')
                it.append(f'La way disegna la parte superiore del campanile, da {comma(tagged["minHeight"])} m; nessun’altra sagoma ne disegna la canna sottostante in questa edizione, perciò questa sagoma rappresenta l’intero campanile.')
            height = eaves
            # The tagged cap belongs to the tower as it stands; a stand-in for an earlier form or a D roof leaves it out.
            if tagged['roofShape'] == 'pyramidal' and changes.get('height_source') != EVENT_SOURCE and update.get('roof') != 'D' \
                    and changes.get('height_grade') != 'D':
                cap = tagged['roofHeight']
        elif method in MEDIANS:
            update['height'] = 'D'
            en.append('No survey record or tag gives this tower’s height, so it stands at the median surveyed eaves of towers as a placeholder, graded D.')
            it.append('Nessun record del rilievo né attributo dà l’altezza di questo campanile, perciò sta alla mediana delle gronde rilevate dei campanili come valore provvisorio, di grado D.')
        elif method in ('osm-height', 'osm-render-height'):
            en.append('OpenStreetMap gives a tower’s overall height, which can run to the top of its cap or spire, so the flat top may stand above the eaves.')
            it.append('OpenStreetMap dà l’altezza complessiva di un campanile, che può arrivare alla sommità della cuspide, perciò la sommità piana può stare sopra la gronda.')
        if update.get('roof') == 'D':
            for prop in ('taper_rise', 'roof_rise', 'roof_form', 'roof_high_side'):
                changes.pop(prop, None)
            cap = None
        if cap:
            update['roof'] = 'C'
            notes['roof'] = {
                'en': f'The tagged pyramidal roof rises {cap:g} m above the eaves; it is carried back with the tower, on the assumption that it persisted, so the roof is graded C.',
                'it': f'Il tetto a piramide indicato sale di {comma(cap)} m sopra la gronda; è riportato indietro con il campanile, nell’ipotesi che sia rimasto, perciò la copertura ha grado C.'}
            changes.update(taper_rise=cap)
            changes.pop('gable_across_rise', None)
            self.capless[identifier].add(edition)
        elif not any(key in changes for key in ('roof_rise', 'taper_rise')):
            update['roof'] = 'D'
            notes['roof'] = {
                'en': 'The tower’s cap or spire is not drawn: the walls end flat at their height, so the roof is graded D.',
                'it': 'La cuspide o la copertura del campanile non è disegnata: i muri finiscono piani alla loro altezza, perciò la copertura ha grado D.'}
            changes['gable_across_rise'] = 0
            self.capless[identifier].add(edition)
        # The tower's own dated construction, after it (San Giovanni Grisostomo's, completed in 1590).
        if 'event' in row and edition in context.slots(row['event'], 'after'):
            event = context.events[row['event']]
            evidence.event(event)
            span = str(event['earliest']) if event['earliest'] == event['latest'] else f'{event["earliest"]}–{event["latest"]}'
            en.append(f'{event["title"]["en"]} ({span}) dates the tower.')
            it.append(f'{event["title"]["it"]} ({span}) data il campanile.')
            sources['date'] = sorted({*sources['date'], EVENT_REFERENCE + row['event']})
            changes['event_ids'] = ','.join(sorted({*filter(None, str(changes.get('event_ids') or '').split(',')), row['event']}))
            update['date'] = event['dateGrade']
        # Every D grade is named on the card: a stand-in's appearance that its entry grades D without saying so.
        if {**changes, **{f'{a}_grade': g for a, g in update.items()}}.get('appearance_grade') == 'D' and \
                'appearance' not in ' '.join(en) and 'appearance' not in notes:
            notes['appearance'] = {
                'en': 'No source describes the tower’s surfaces in this edition, so the appearance is graded D.',
                'it': 'Nessuna fonte descrive le superfici del campanile in questa edizione, perciò l’aspetto ha grado D.'}
        citations = [*row.get('cites', []), *own.get('cites', [])]
        if 'leviUrl' in row:
            citations.append(levi_page(row))
        for attribute in ('height', 'roof'):
            sources[attribute] = sorted({*sources[attribute], *(evidence.source(ref) for ref in citations)})
        # A tower carried back on the woodcut or a dated source cites them for its date: the 1500 woodcut in 1500,
        # Levi's page in each edition it lists and the edition's own `dated` views (bell-towers.json, carried).
        if carried_tower(context.slots, identifier, edition):
            dated = [*([levi_page(row)] if 'leviUrl' in row else []), *own.get('dated', []),
                     *(['de-barbari-1500'] if ERA[edition] == '1500' else [])]
            sources['date'] = sorted({*sources['date'], *(evidence.source(ref) for ref in dated)})
        notes.update(row.get('notes', {}))
        notes.update(own.get('notes', {}))
        key = evidence.registered(changes['evidence_id'].rstrip('0123456789'), record['kind'],
                                  {'en': ' '.join(en), 'it': ' '.join(it)}, sources, notes or None)
        changes.update(evidence_id=key, **{f'{attribute}_grade': grade for attribute, grade in update.items()})
        return changes, round(height, 2)

    def tower_outlines(self, plan, editions):
        """Apply the citywide tower rule to the bell-tower outlines that the plan carries back or stands in, in the given
        editions, including one that the storey rule keeps at its Today height off the 1808 land. An outline standing as the
        earlier church's nave, or kept at a roof unit's height, is not a tower there."""
        for identifier in TOWER_OUTLINES:
            for edition, (changes, height) in sorted(plan.get(identifier, {}).items()):
                if edition in editions and changes.get('height_source') in (PERSISTED_SOURCE, EVENT_SOURCE, TYPOLOGY_SOURCE) and \
                        changes.get('height_method') != 'atlas-church-type':
                    plan[identifier][edition] = self.tower_outline(identifier, edition, changes, height, plan)

    def tagged(self, identifier, edition, row, changes, height):
        """A part whose OpenStreetMap way tags its own roof stands at its eaves, the Today row, with the tagged roof
        above, and its record says so. The San Marco parts add their reasoning for the edition
        (research/data/period-city/tagged-roofs.json)."""
        roof = row.get('roof')
        if not roof:
            return changes, height
        evidence = self.evidence
        record = evidence.records[changes['evidence_id']]
        prefix = changes['evidence_id'].rstrip('0123456789')
        part = TAGGED_ROOFS['sanMarco'].get(identifier, {})
        addition, carry = roof_note(row), part.get('carryBack', {})
        note = {language: ' '.join(text for text in (record['note'][language], addition[language], carry.get(language))
                                   if text) for language in ('en', 'it')}
        way = evidence.source(way_source(roof))
        sources = dict(record['sources'], roof=sorted({*record['sources']['roof'], way}),
                       height=sorted({*record['sources']['height'], way,
                                      *(evidence.source(item) for item in carry.get('sources', []))}))
        key = evidence.registered(prefix, record['kind'], note, sources, record.get('notes'))
        return dict(changes, evidence_id=key, **roof_props(roof)), height

    def facade_host(self, edition, host, kept_for=FACADE):
        """Changes and height for a wall kept for its listed or pilot façade or another treatment: the 1808 parcel or
        roof unit that covers most of it supplies the height and grades, as the parcel pipeline does in 1997 and Today."""
        block = edition in BLOCK_EDITIONS
        parcel = host['id'][len('roof-'):-len(host['block_id']) - 1] if block else host['id']
        record = 'roof unit carried back from the 1808 cadastre' if block else '1808 parcel'
        record_it = 'l’unità di tetto desunta dal catasto del 1808' if block else 'la particella del 1808'
        note = {
            'en': f'This modern outline is kept for {kept_for[0]}, so it stands in place of the {record} that covers the largest part of it. Its height is that record’s estimate, and its roof, appearance and date are inferred as for that record.',
            'it': f'Questa sagoma moderna è mantenuta per {kept_for[1]}, e sostituisce {record_it} che ne copre la parte maggiore. L’altezza è la stima di quel record; copertura, aspetto e data sono dedotti come per quel record.',
        }
        sources = host['sources']
        values = grades({attribute: 'C' for attribute in ATTRIBUTES}, height=host['grades']['height'],
                        date=host['grades']['date'])
        return self.kept_record('b' if block else 'p', 'block' if block else 'parcel', note, {
            'position': ['openstreetmap'], 'footprint': ['openstreetmap'], 'height': sources['height'],
            'roof': sources['roof'], 'appearance': sources['appearance'], 'date': sources['date']},
            dict(height_source=KEPT_SOURCE, height_method=BLOCK_SOURCE if block else PARCEL_SOURCE, parcel_id=parcel,
                 **values), host['height'], kept_for)

    def facade_today(self, identifier, stock_height, kept_for=FACADE):
        """Changes and height for a wall kept for its listed façade that lies mostly off the 1808 records: its Today
        height, assuming the building persisted."""
        row = today_row(self.today, identifier, stock_height)
        surveyed = row['source'].startswith(('arpav', 'ctrn'))
        note = {
            'en': f'This modern outline is kept for {kept_for[0]}. Less than half of it lies on 1808 parcels or roof units, so its height is the Today estimate, assuming the building persisted, and its roof and appearance are inferred from its type.',
            'it': f'Questa sagoma moderna è mantenuta per {kept_for[1]}. Meno della metà ricade su particelle o unità di tetto del 1808: l’altezza è quindi la stima odierna, nell’ipotesi che l’edificio sia rimasto, e copertura e aspetto sono dedotti dal tipo.',
        }
        changes, height = self.kept_record('c', 'persisted', note, {
            'position': ['openstreetmap'], 'footprint': ['openstreetmap'],
            'height': ['arpav-ctrn-edifici'] if surveyed else ['openstreetmap'], 'roof': TYPOLOGY, 'appearance': TYPOLOGY,
            'date': ['epfl-1808']}, dict(height_source=KEPT_SOURCE, height_method=row['source'],
                                        **grades({attribute: 'C' for attribute in ATTRIBUTES})),
            round(row['height'], 2), kept_for)
        return self.tagged(identifier, None, row, changes, height)

    def dated_stock(self, identifier, stock_height, kept_for=FACADE, site=None):
        """Changes and height for stock with a dated first edition, or a kept wall inside a dated construction site: its
        Today height, assuming the building persisted, and the date of its dated construction where the event list has
        one."""
        context, evidence = self.context, self.evidence
        row = today_row(self.today, identifier, stock_height)
        surveyed = row['source'].startswith(('arpav', 'ctrn'))
        site = site or self.stock_events.get(identifier)
        if site:
            event = context.events[site]
            evidence.event(event)
            date = dict(sources=[EVENT_REFERENCE + site], grade=event['dateGrade'], ids={'event_ids': site},
                        en=f'{event["title"]["en"]} ({event["earliest"]}–{event["latest"]}) dates it.',
                        it=f'{event["title"]["it"]} ({event["earliest"]}–{event["latest"]}) ne fissa la data.')
        else:
            date = dict(sources=['epfl-1808'], grade='C', ids={}, en='The 1808 register shows it standing.',
                        it='Il catasto del 1808 lo registra come esistente.')
        note = {
            'en': 'This modern outline stands for a building that first appears in an earlier edition of the atlas. Its height is the Today estimate, assuming the building persisted. ' + date['en'],
            'it': 'Questa sagoma moderna rappresenta un edificio che compare in un’edizione precedente dell’atlante. L’altezza è la stima odierna, nell’ipotesi che l’edificio sia rimasto. ' + date['it'],
        }
        changes, height = self.kept_record('c', 'persisted', note, {
            'position': ['openstreetmap'], 'footprint': ['openstreetmap'],
            'height': ['arpav-ctrn-edifici'] if surveyed else ['openstreetmap'], 'roof': ['openstreetmap'],
            'appearance': ['openstreetmap'], 'date': date['sources']},
            dict(height_source=PERSISTED_SOURCE, height_method=row['source'],
                 facade_type=modern_facade(row['type'], row['source']), **date['ids'],
                 **grades({attribute: 'C' for attribute in ATTRIBUTES}, date=date['grade'])),
            round(row['height'], 2), kept_for)
        return self.tagged(identifier, None, row, changes, height)

    def kept_record(self, prefix, kind, note, sources, changes, height, kept_for):
        """Register the record of a kept wall's pipeline estimate and return its changes and height.

        A wall kept for its listed façade, or dated stock, takes the estimate under the record's own prefix. A wall kept
        for a roof fitting, a finish record, or its card, frontage, hold, model or relief takes it under prefix f, and so
        the keys of the other records do not shift. The treatment is fitted to the estimate's height
        (san-marco-1913-independent-final-recheck-i3.json)."""
        key = self.evidence.key(prefix if kept_for == FACADE else 'f', kind, note, sources)
        return dict(changes, evidence_id=key), height

    def storey_rule(self, kind, identifier, edition, footprint, stock_height):
        """Changes and height for stock kept where no 1808 parcel or block exists.

        A church, a tower or a component that rises at least 20 m keeps its Today height. Other outlines take the
        parcel pipeline's storey rule for a footprint without comparable surveyed neighbours: two storeys below
        50 m², three below 180 m² and four above, at 3.1 m each. The comparable neighbours are 1808 buildings,
        which these outlines are not. In 1500 housing above two storeys is one storey lower, as for the blocks.
        """
        changes, height = self.storey_estimate(kind, identifier, edition, footprint, stock_height)
        context, evidence = self.context, self.evidence
        if not context.san_giorgio.contains(footprint.representative_point()):
            return changes, height
        record = evidence.records[changes['evidence_id']]
        if edition == 0:
            changes.update(evidence_id=evidence.amended(changes['evidence_id'], SAN_GIORGIO_1500),
                           **grades({attribute: 'D' for attribute in ATTRIBUTES}, position='C', date='C'))
        elif identifier in SAN_GIORGIO_TOWER[1]:
            changes.update(self.campanile(changes['evidence_id'], edition))
        elif footprint.intersection(self.church).area >= 0.5 * footprint.area and \
                edition in context.slots(SAN_GIORGIO_CHURCH[0], 'after'):
            event = context.events[SAN_GIORGIO_CHURCH[0]]
            evidence.event(event)
            sources = dict(record['sources'], date=[EVENT_REFERENCE + SAN_GIORGIO_CHURCH[0]])
            note = {language: text + addition for (language, text), addition in zip(record['note'].items(), (
                f' It lies inside the outline of Palladio’s church, which the dated event list places in {event["earliest"]}–{event["latest"]}.',
                f' Ricade nella sagoma della chiesa di Palladio, che l’elenco degli eventi datati colloca nel {event["earliest"]}–{event["latest"]}.'))}
            changes.update(evidence_id=evidence.registered(changes['evidence_id'].rstrip('0123456789'), record['kind'], note, sources),
                           event_ids=SAN_GIORGIO_CHURCH[0], date_grade='C')
        return changes, height

    def campanile(self, key, edition):
        """Date evidence of the San Giorgio campanile: a proxy for the earlier tower before 1791, the present tower after
        (the 1970 model from 1846, scripts/city-geography.py)."""
        context, evidence = self.context, self.evidence
        site = SAN_GIORGIO_TOWER[0]
        event = context.events[site]
        evidence.event(event)
        record = evidence.records[key]
        before = edition in context.slots(site, 'before')
        addition = SAN_GIORGIO_TOWER_NOTES['before' if before else 'after']
        note = {language: text + addition[index] for index, (language, text) in enumerate(record['note'].items())}
        sources = dict(record['sources'], date=[EVENT_REFERENCE + site])
        if not before:
            for attribute in ('height', 'roof'):
                sources[attribute] = sorted({*sources[attribute], EVENT_REFERENCE + site})
        values = ({attribute: 'D' for attribute in ATTRIBUTES} | {'position': 'C', 'date': 'C'}) if before else \
            {'position': 'C', 'footprint': 'C', 'height': 'D', 'roof': 'D', 'appearance': 'D', 'date': event['dateGrade']}
        return dict(evidence_id=evidence.registered(key.rstrip('0123456789'), record['kind'], note, sources),
                    event_ids=site, **grades(values))

    def storey_estimate(self, kind, identifier, edition, footprint, stock_height):
        """The storey rule's changes and height, before the San Giorgio site record adjusts them."""
        evidence = self.evidence
        row = today_row(self.today, identifier, stock_height) if identifier in self.today else None
        reason_en, reason_it = STOREY_NOTES[kind]
        grade = grades({attribute: 'C' for attribute in ATTRIBUTES}, appearance='D', date='D')
        if row and (row['type'] in TALL_TYPES or row['height'] >= MONUMENT_HEIGHT):
            surveyed = row['source'].startswith(('arpav', 'ctrn'))
            note = {
                'en': f'{reason_en} It is a church or tower, or rises at least 20 m, and the storey rule describes housing, so it keeps its Today height, assuming it persisted.',
                'it': f'{reason_it} È una chiesa o una torre, o supera i 20 m, e la regola dei piani descrive le abitazioni: mantiene quindi l’altezza odierna, nell’ipotesi che sia rimasto.',
            }
            key = evidence.key('k', 'kept-tall', note, {
                **{attribute: ['openstreetmap'] for attribute in ATTRIBUTES},
                'height': ['arpav-ctrn-edifici'] if surveyed else ['openstreetmap']})
            changes = dict(height_source=TYPOLOGY_SOURCE, height_method=row['source'],
                           facade_type='none' if row['type'] in TALL_TYPES else modern_facade(row['type'], row['source']),
                           evidence_id=key, **grade)
            return changes, round(row['height'], 2)
        area = footprint.area
        storeys = 2 if area < 50 else 3 if area < 180 else 4
        note = {
            'en': f'{reason_en} Its height follows the storey rule of the 1808 parcel pipeline for a footprint without comparable surveyed neighbours: {storeys} storeys at 3.1 m each (two below 50 m², three below 180 m², four above).',
            'it': f'{reason_it} L’altezza segue la regola dei piani della pipeline particellare del 1808 per una sagoma senza confronti rilevati vicini: {storeys} piani di 3,1 m (due sotto i 50 m², tre sotto i 180 m², quattro oltre).',
        }
        if edition == 0 and storeys > 2 and area < INSTITUTIONAL_AREA:
            storeys -= 1
            note = {
                'en': note['en'] + f' In 1500, as for the block roof units, housing above two storeys is modeled one storey lower: {storeys} storeys.',
                'it': note['it'] + f' Nel 1500, come per le unità di tetto degli isolati, le abitazioni oltre i due piani sono ridotte di un piano: {storeys} piani.',
            }
        key = evidence.key('s', 'typology', note, {
            **{attribute: ['openstreetmap'] for attribute in ATTRIBUTES}, 'height': TYPOLOGY})
        changes = dict(height_source=TYPOLOGY_SOURCE, height_method='footprint-area', evidence_id=key, **grade,
                       **({'facade_type': modern_facade(row['type'], row['source'])} if row else {}))
        return changes, round(storeys * STOREY, 2)


def kept_reason(identifier, edition, bespoke, extra, special):
    """Why a stock wall keeps its own massing, if it does."""
    return (','.join(bespoke[edition][identifier]) if identifier in bespoke.get(edition, {}) else
            'held' if (edition, identifier) in extra else
            'special:' + special[edition][identifier] if identifier in special.get(edition, {}) else None)


def kept_heights(carryback, classes, pieces, stock_heights, bespoke, extra, special, plan, exceptions=None):
    """Plan pipeline heights for the stock walls kept where no 1808 parcel or block exists. Walls with their own
    treatment keep their massing, and piers and small structures retire. Returns the exceptions by edition with the
    reason."""
    exceptions = exceptions or defaultdict(dict)
    for (identifier, edition), geometries in sorted(pieces.items()):
        kind = classes[edition].get(identifier)
        if kind not in STOREY_NOTES:
            continue
        reason = kept_reason(identifier, edition, bespoke, extra, special)
        if reason =='special:' + FOLLOWS_PIPELINE[1]:
            plan[identifier][edition] = carryback.dated_stock(identifier, stock_heights[identifier])
            continue
        if reason:
            exceptions[edition][identifier] = reason
            continue
        # A pier or small structure has no dated record before the 1881 ferry pontoons, and none of these outlines
        # is shown on a dated plan or photograph, so it is not carried back (castello-1913-independent-final.json).
        if identifier in carryback.small:
            classes[edition][identifier] = 'retired'
            carryback.small_omitted[edition].add(identifier)
            continue
        plan[identifier][edition] = carryback.storey_rule(kind, identifier, edition, union_all(geometries),
                                                          stock_heights[identifier])
    return exceptions


def follows_pipeline(identifier, edition, bespoke, special):
    """Whether a kept 1500–1913 wall keeps only a listed or pilot façade, or a dated first edition, so that its height
    and grades follow the pipeline as they do in 1997 and Today."""
    reasons = bespoke.get(edition, {}).get(identifier)
    if reasons:
        return all(reason in FOLLOWS_PIPELINE[0] for reason in reasons)
    return special.get(edition, {}).get(identifier) == FOLLOWS_PIPELINE[1]


def height_free(identifier, edition, bespoke):
    """Whether a kept 1500–1913 wall's treatments leave its height free, so that it follows the pipeline: listed façades,
    roof fittings and the Bovolo finish record (san-marco-1500-independent-final-recheck.json)."""
    reasons = bespoke.get(edition, {}).get(identifier, [])
    return bool(reasons) and all(reason in HEIGHT_FREE or (reason == 'frontage' and identifier in FINISH_RECORDS)
                                 for reason in reasons)


def kept_treatment(identifier, edition, bespoke, special):
    """What a kept wall is kept for, in English and Italian."""
    reasons = bespoke.get(edition, {}).get(identifier, [])
    if identifier in FINISH_RECORDS:
        reasons = [reason for reason in reasons if reason != 'frontage'] + ['finish']
    kind = special.get(edition, {}).get(identifier)
    if kind and kind != FOLLOWS_PIPELINE[1]:
        reasons = [*reasons, 'relief' if kind.endswith('-relief') else 'frontage' if kind.endswith('-frontage') else 'model']
    phrases = list(dict.fromkeys(KEPT_FOR['facade' if reason.startswith('domestic-facade:') else reason]
                                 for reason in reasons if reason.startswith('domestic-facade:') or reason in KEPT_FOR))
    # Dated stock and walls kept only for a listed façade keep the façade wording of their records.
    if not phrases:
        return FACADE
    return ' and '.join(en for en, _ in phrases), ' e '.join(it for _, it in phrases)


def audited(buildings):
    """(ID, edition) pairs of stock walls that keep a district audit of their own wall in that edition."""
    return {(item['properties']['building_id'], edition) for item in buildings if item['properties']['tier'] == 'wall'
            for variant in variants(item['properties']) if variant.get('ordinary_review')
            for edition in between(variant['first'], variant['last'])}


def kept_pipeline(carryback, classes, pieces, stock_heights, bespoke, special, hosts, plan, reviewed):
    """Plan pipeline values for the kept walls of the 1500–1913 editions. A wall with a listed or pilot façade, a roof
    fitting or the Bovolo finish record takes the height and grades of the 1808 parcel or roof unit that covers most of
    it, and keeps its treatment. Dated stock takes its Today height. A wall kept for its card, frontage, hold, model or
    relief whose card would fall back to the district record takes the estimate too, and its treatment is fitted to that
    height (Carryback.kept_record), except a fixed-sample audit draw, which keeps the massing and grades of its audit.
    `hosts(edition, footprint)` gives the record that covers the largest part of the wall and the share of the wall that
    1808 records cover."""
    for (identifier, edition), geometries in sorted(pieces.items()):
        # A wall with a whole-wall audit in the edition keeps the massing that the audit describes.
        if classes[edition].get(identifier, '').split(':')[0] not in ('bespoke', 'special') or (identifier, edition) in reviewed:
            continue
        if special.get(edition, {}).get(identifier) == PALACE:
            continue
        footprint = union_all(geometries)
        follows = follows_pipeline(identifier, edition, bespoke, special)
        if not follows:
            # A wall kept for a roof fitting or the Bovolo finish record follows the pipeline too. So does a wall kept
            # for its card, frontage, hold, model or relief where the reader has no record of its own: its treatment is
            # fitted to the estimate (san-marco-1913-independent-final-recheck-i3.json). Off the register land the
            # storey-rule exceptions keep the wall as it is.
            free = height_free(identifier, edition, bespoke)
            # A special wall kept for a model, relief or frontage has no reader record of its own unless the reader
            # lists a treatment for it, which the bespoke flag then decides.
            district = (edition, identifier) in carryback.district or identifier not in bespoke.get(edition, {}) and \
                special.get(edition, {}).get(identifier) not in (None, FOLLOWS_PIPELINE[1])
            if not free and not district or carryback.context.register_share(footprint) < REGISTER_SHARE:
                continue
            # A click on a fixed-sample audit draw opens its audit, which grades the outline on direct evidence. The wall
            # keeps the massing the audit describes, with the audit's grades, so the grade inspection agrees with the card.
            draw = carryback.sample_draws.get((edition, identifier))
            if draw:
                plan[identifier][edition] = dict(height_source=STOCK_SOURCE, **grades(draw)), stock_heights[identifier]
                continue
            follows = free
        stock_height = stock_heights[identifier]
        kept_for = kept_treatment(identifier, edition, bespoke, special)
        # A kept wall inside a dated construction site stands for that construction. Its 1808 cover leaves out the
        # parcels the event retires, so it is not measured against them.
        site = carryback.site_walls.get((identifier, edition))
        if special.get(edition, {}).get(identifier) in (FOLLOWS_PIPELINE[1], *SURVEY_FITTED) or \
                (not follows and identifier in carryback.stock_events) or site:
            plan[identifier][edition] = carryback.dated_stock(identifier, stock_height, kept_for, site)
            continue
        host, share = hosts(edition, footprint)
        # A kept wall inside a church rebuilt after the edition, or on the 1808 parcel of such a church, stands as the
        # earlier church where the 1808 estimate would stand taller, and keeps its own treatment (church-rebuilds.json;
        # san-marco-1500- and san-marco-c1729-independent-final-recheck-i6.json). Off the 1808 records a wall at its
        # Today height inside the church stands as the earlier church, or stands in at that height where the church does.
        hosted = bool(host) and share >= REGISTER_SHARE
        church = carryback.church_site(identifier, edition, footprint)
        if hosted and host['height'] <= CHURCH_TYPE_EAVES:
            church = None
        treatment = church and church_entry(church, identifier, edition)['treatment']
        if not church and hosted and host['height'] > CHURCH_TYPE_EAVES:
            parcel = host['id'][len('roof-'):-len(host['block_id']) - 1] if edition in BLOCK_EDITIONS else host['id']
            church = carryback.parcel_church(parcel, edition)
            treatment = church and church_entry(church, parcel, edition)['treatment']
        if treatment == EARLIER or (treatment and treatment != OMITTED and not hosted and identifier in carryback.today):
            row = today_row(carryback.today, identifier, stock_height) if identifier in carryback.today else None
            changes, height = carryback.earlier(church, identifier, edition, row)
            changes = carryback.off_church(church, footprint, changes)
            plan[identifier][edition] = {**{k: v for k, v in changes.items() if k != 'facade_type'},
                                         'height_source': KEPT_SOURCE}, height
            continue
        if hosted:
            plan[identifier][edition] = carryback.facade_host(edition, host, kept_for)
        elif identifier in carryback.today:
            # Mostly off the 1808 records, the wall takes its Today height, assuming the building persisted.
            plan[identifier][edition] = carryback.facade_today(identifier, stock_height, kept_for)


def restyled_runs(plan):
    """The editions, source and height of each restyled ID, for the review downloads."""
    runs = {}
    for identifier, editions in plan.items():
        groups = defaultdict(list)
        for edition, (changes, height) in sorted(editions.items()):
            groups[changes['height_source'], height].append(edition)
        runs[identifier] = [(group, source, height) for (source, height), group in groups.items()]
    return runs


def integrate_parcels(buildings, periods, context, carryback, masks, omitted, bespoke, extra, special, building, evidence):
    """Replace the 1846–1913 stock inside the six sestieri with the 1808 parcel volumes."""
    project = context.project
    parcels = carryback.parcels
    sites = carryback.sites

    # Dated event footprints in the 1846–1913 editions.
    removals = defaultdict(list)
    for event_id, way in DEMOLITION_SITES.items():
        removals[event_id] = [context.way(way)]
    # Demolitions that name the 1808 features they remove. A polygon cut from a registered outline clears only that
    # part, so it cuts the parcels in the editions after the demolition, like a street.
    cleared = {}
    for event_id, event in context.events.items():
        if event['kind'] != 'demolition':
            continue
        refs = [ref for ref in event.get('geometryRef', []) if ref.get('role') == 'before']
        features = [context.epfl[item['id']][1] for ref in refs if ref['type'] == 'epfl-1808' for item in ref['features']]
        if features:
            removals[event_id] = features
        parts = [context.project(Polygon(ref['coordinates'])) for ref in refs if ref['type'] == 'polygon']
        if parts:
            cleared[event_id] = union_all(parts)
    # The traced c. 1886 yard extent clears the houses for the first station. It has no building footprint.
    station, = (ref for ref in context.events['santa-lucia-first-station']['geometryRef'] if ref['type'] == 'repo')
    cannaregio = json.loads((ROOT / station['file']).read_text())['features']
    removals['santa-lucia-first-station'] = [project(shape(item['geometry'])) for item in cannaregio
                                             if item['properties']['id'] in station['ids']]
    for event_id, feature_id in RAIL_CLEARANCES.items():
        ref, = (ref for ref in context.events[event_id]['geometryRef'] if ref['type'] == 'repo' and feature_id in ref['ids'])
        # The bake writes public/city/revisions.geojson, so it reads that file's features from this run.
        items = periods if ref['file'] == 'public/city/revisions.geojson' else json.loads((ROOT / ref['file']).read_text())['features']
        removals[event_id] = [project(make_valid(shape(item['geometry']))) for item in items
                              if item['properties']['id'] == feature_id]
    for event_id in sites:
        removals[event_id] = [*removals.get(event_id, []), sites[event_id]]
    cuts = {event_id: union_all([context.way(way).buffer(width, cap_style='flat') if width else context.way(way)
                                 for way, width in ways]) for event_id, ways in STREET_CUTS.items()}
    cuts.update(cleared)
    cuts.update({event_id: geometry for event_id, (geometry, *_) in EVENT_CUTS.items()})
    for event_id in [*removals, *cuts]:
        evidence.event(context.events[event_id])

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
    # A demolished church no longer carries the modern stock on its parcel back as the church.
    carryback.demolished = {identifier: set().union(*(context.slots(event_id, 'after') for event_id in events))
                            for identifier, events in removed.items()}

    pieces, others, stock_heights = stock_pieces(buildings, PARCEL_EDITIONS, project)
    classes = defaultdict(dict)
    plan = defaultdict(dict)
    for (identifier, edition), geometries in sorted(pieces.items()):
        kind = carryback.kind(identifier, edition, union_all(geometries), stock_heights[identifier], bespoke, extra, special)
        classes[edition][identifier] = kind
        if kind.startswith(('event:', 'persisted:')):
            plan[identifier][edition] = carryback.carried(kind, identifier, stock_heights[identifier], edition)
    fill_shafts(buildings, pieces, classes, PARCEL_EDITIONS, project)
    exceptions = kept_heights(carryback, classes, pieces, stock_heights, bespoke, extra, special, plan)

    def host(edition, footprint):
        cover = [(footprint.intersection(parcels[i][1]).area, i)
                 for i in carryback.parcel_tree.query(footprint, predicate='intersects')
                 if edition not in carryback.demolished.get(parcels[i][0]['id'], ())]
        area, index = max(cover, default=(0, None))
        return (parcels[index][0], sum(area for area, _ in cover) / footprint.area) if index is not None else (None, 0)
    kept_pipeline(carryback, classes, pieces, stock_heights, bespoke, special, host, plan, audited(buildings))

    retire(buildings, {identifier: {edition for edition in PARCEL_EDITIONS if classes[edition].get(identifier) == 'retired'}
                       for identifier in {i for rows in classes.values() for i, kind in rows.items() if kind == 'retired'}})

    # Cut parcels around everything else that stands in each edition, and out of its water.
    cutters = {}
    for edition in PARCEL_EDITIONS:
        kept = [union_all(geometries) for (identifier, e), geometries in pieces.items()
                if e == edition and classes[edition][identifier] != 'retired']
        street = [geometry for event_id, geometry in cuts.items() if edition in context.slots(event_id, 'after')]
        parts = [*others[edition], *kept, *omitted.get(edition, []), *street,
                 *cells(masks[edition]), *cells(edition_water(context, periods, edition))]
        cutters[edition] = STRtree([part for geometry in parts for part in polygons(make_valid(geometry))])

    # Stock carried back as a church, tower or monument in each edition, and all stock outlines, by edition.
    carried = {edition: STRtree([union_all(geometries) for (identifier, e), geometries in sorted(pieces.items())
                                 if e == edition and (classes[edition][identifier].startswith('persisted:') or
                                                      classes[edition][identifier][len('event:'):] in CHURCH_REBUILDS['events'])])
               for edition in PARCEL_EDITIONS}
    outlines = {edition: [(identifier, union_all(geometries)) for (identifier, e), geometries in sorted(pieces.items())
                          if e == edition] for edition in PARCEL_EDITIONS}
    outline_trees = {edition: STRtree([geometry for _, geometry in rows]) for edition, rows in outlines.items()}
    emitted = defaultdict(int)
    dropped = defaultdict(set)
    standing = defaultdict(dict)
    towers = drawn_towers(pieces, classes, PARCEL_EDITIONS)
    for props, geometry in parcels:
        identifier = props['id']
        gid = geometry_id(identifier)
        religious, institutional = context.religious.get(gid), context.institutional.get(gid)
        # A tower that the register names only in its owner column is a bell tower too (bell-towers.json).
        if gid in context.towers and not religious:
            religious = ['CAMPANILE']
        # The storey rule describes housing. A church, tower or public building keeps a measured height, takes the
        # Today height of the modern outline that matches it both ways where it still stands, or is a placeholder (D).
        storey_rule = (religious or institutional) and not props['note']['en'].startswith('Height carried back from CTRN')
        runs = []
        for edition in between(max(2, props['first']), min(5, props['last'])):
            # A parcel cites a demolition while it still stands, and a street cut once the cut applies.
            cited = frozenset(event_id for event_id in removed[identifier]
                              if edition in context.slots(event_id, 'before'))
            if any(edition in context.slots(event_id, 'after') for event_id in removed[identifier]):
                visible = None
            elif religious and inside_model(context, geometry, edition):
                dropped['landmarkModel'].add(identifier)
                visible = None
            else:
                tree = cutters[edition]
                nearby = tree.geometries.take(tree.query(geometry, predicate='intersects'))
                visible = geometry.difference(union_all(nearby)) if len(nearby) else geometry
                cited |= {event_id for event_id, cut in cuts.items()
                          if edition in context.slots(event_id, 'after') and geometry.intersects(cut)}
                # Where a carried-back church or tower covers at least half of its religious parcel, the uncovered
                # remainder is a registration offset between the 1808 outline and the modern one, not a building.
                tower = carried[edition]
                near = tower.geometries.take(tower.query(geometry, predicate='intersects'))
                if religious and len(near) and geometry.intersection(union_all(near)).area >= 0.5 * geometry.area:
                    dropped['religiousRemainder'].add(identifier)
                    visible = None
                # No bell tower is drawn twice (bell-towers.json).
                drawn_tower = tower_parcel_drawn(context, identifier, geometry, edition, towers)
                if visible is not None and drawn_tower:
                    dropped['bellTowerDrawn'].add(identifier)
                    carryback.towers_left_out[edition].add(identifier)
                    visible = None
            if storey_rule and visible is not None and edition not in standing[identifier]:
                rows = outlines[edition]
                area, index = max(((geometry.intersection(rows[i][1]).area, i)
                                   for i in outline_trees[edition].query(geometry, predicate='intersects')), default=(0, None))
                if index is not None and rows[index][0] in carryback.today and area >= 0.8 * geometry.area and \
                        area >= 0.8 * rows[index][1].area:
                    standing[identifier][edition] = rows[index][0]
            if runs and runs[-1][1] == preceding(edition) and runs[-1][3] == cited and \
                    cut_details(cited, edition) == cut_details(cited, runs[-1][1]) and (
                    (visible is None and runs[-1][2] is None) or
                    (visible is not None and runs[-1][2] is not None and visible.equals(runs[-1][2]))):
                runs[-1] = (runs[-1][0], edition, runs[-1][2], cited)
            else:
                runs.append((edition, edition, visible, cited))
        note = props['note']
        labels = [RELIGIOUS[q] for q in religious or []] + [INSTITUTIONAL[q] for q in institutional or []]
        if labels:
            note = {
                'en': note['en'] + ' The 1808 register lists this parcel as ' + ', '.join(en for en, _ in labels) +
                      '. The atlas draws no house façade on it.',
                'it': note['it'] + ' Il catasto del 1808 registra questa particella come ' + ', '.join(it for _, it in labels) +
                      '. L’atlante non vi disegna una facciata domestica.',
            }
        height, height_grade, method, changed, drawing = props['height'], props['grades']['height'], {}, {}, {}
        if storey_rule:
            match = sorted(set(standing[identifier].values()))
            if gid in context.towers:
                # A bell tower on a parcel of its own follows the citywide tower rule (bell-towers.json). 1846–1913 share
                # one record.
                dated = []
                height, changed, note, sources, drawing = tower_record(gid, 2, height, props['sources'], dated)
                for event_id in dated:
                    evidence.event(context.events[event_id])
                height_grade = changed['height']
                dropped['bellTower'].add(identifier)
            elif len(match) == 1:
                row = today_row(carryback.today, match[0], stock_heights[match[0]])
                height, height_grade = round(row['height'], 2), 'C'
                method = {'height_method': row['source']}
                note = {
                    'en': note['en'] + ' The storey rule describes housing, so the height is the Today estimate of the modern outline that matches this parcel both ways, assuming the building persisted.',
                    'it': note['it'] + ' La regola dei piani descrive le abitazioni: l’altezza è quindi la stima odierna della sagoma moderna che corrisponde alla particella in entrambi i sensi, nell’ipotesi che l’edificio sia rimasto.',
                }
                sources = dict(props['sources'], height=['arpav-ctrn-edifici'] if row['source'].startswith(('arpav', 'ctrn'))
                               else ['openstreetmap'])
            else:
                height_grade = 'D'
                note = {
                    'en': note['en'] + ' The storey rule describes housing and does not describe this building, so its height is a placeholder.',
                    'it': note['it'] + ' La regola dei piani descrive le abitazioni e non questo edificio: l’altezza è quindi provvisoria.',
                }
                sources = props['sources']
            if not changed:
                dropped['storeyRuleTodayHeight' if len(match) == 1 else 'storeyRulePlaceholder'].add(identifier)
        else:
            sources = props['sources']
        lon, lat = context.geographic(*geometry.centroid.coords[0])
        common = dict(height_source=PARCEL_SOURCE, facade_type='none' if labels else props['type'],
                      ridge_deg=ridge_bearing(lon, lat, props['ridge_deg']), **method, **drawing,
                      **grades(props['grades'], **{**changed, 'height': height_grade}))
        for first, last, visible, cited in runs:
            if visible is None:
                continue
            dated = {'event_ids': ','.join(sorted(cited))} if cited else {}
            # Small register polygons such as shops and stair towers stay whole. Cut remainders need 18 m² and, as for
            # the block roof units, a width of about 3 m: a thinner strip along a kept wall or a canal is an offset
            # between the 1808 and modern outlines.
            whole = visible.equals(geometry)
            parts = [part for part in substantial(visible, PARCEL_MIN_AREA if whole else MIN_AREA)
                     if whole or not part.buffer(-CUT_HALF_WIDTH).is_empty]
            if religious and not whole:
                parts = church_remainders(parts)
            if not parts:
                dropped['narrowRemainder'].add(identifier)
                continue
            # A remnant that draws less than half of its parcel says so: the eaves are those estimated for the whole parcel.
            remnant = sum(part.area for part in parts) < 0.5 * geometry.area
            text = {
                'en': note['en'] + ' Other walls, landmarks or water cover most of this 1808 parcel here. This wall draws the remainder, with the height estimated for the whole parcel.',
                'it': note['it'] + ' Altri muri, monumenti o acque coprono qui la maggior parte di questa particella del 1808. Questo muro ne disegna il resto, con l’altezza stimata per l’intera particella.',
            } if remnant else note
            if remnant:
                dropped['remnant'].add(identifier)
            details = cut_details(cited, first)
            for detail in details:
                text = {language: f'{text[language]} {detail[language]}' for language in text}
            plans = sorted({plan for detail in details for plan in detail['plans']})
            cut = dict(sources, footprint=[*sources['footprint'], *plans]) if plans else sources
            key = evidence.key('w', 'tower', text, cut) if gid in context.towers else evidence.key('p', 'parcel', text, cut)
            for part in parts:
                building(first, last, part, height, tone(identifier), identifier, part.representative_point(),
                         base=props.get('base', 0), wall_decimals=7, evidence_id=key, **common, **dated)
                emitted[first, last] += 1

    carryback.tower_outlines(plan, PARCEL_EDITIONS)
    summary = {
        'byEdition': classes,
        'plan': plan,
        'storeyRuleExceptions': exceptions,
        'removedParcels': {identifier: sorted(events) for identifier, events in sorted(removed.items()) if events},
        'parcelRuns': sum(emitted.values()),
        'parcelAdjustments': {kind: len(identifiers) for kind, identifiers in sorted(dropped.items())},
    }
    return summary


def integrate_blocks(buildings, periods, context, carryback, masks, omitted, bespoke, extra, special, building, evidence):
    """Replace the 1500 and c. 1729 stock inside the six sestieri with the block-group roof units.

    The units are cut around the walls that stay, the masks of each edition (dated water, landmark sites and
    the footprints of later or omitted stock) and the edition water. A group outline is drawn only where the
    group has no roof units: the Giudecca traces and the restored predecessors of the Trinità and the Dogana.
    """
    project = context.project
    units, traces, catalogue = {}, {}, {}
    for edition, name in BLOCK_FILES.items():
        with gzip.open(DATA / name, 'rt') as source:
            collection = json.load(source)
        catalogue.update(collection['sources'])
        roofed = {item['properties']['block_id'] for item in collection['features'] if item['properties']['kind'] == 'roof-unit'}
        units[edition] = [(item['properties'], make_valid(project(shape(item['geometry']))))
                          for item in collection['features']
                          if item['properties']['kind'] == 'roof-unit' or item['properties']['id'] not in roofed]
        traces[edition] = union_all([geometry for props, geometry in units[edition] if props['kind'] == 'block-group'])
    trees = {edition: STRtree([geometry for _, geometry in rows]) for edition, rows in units.items()}
    # The traced c. 1729 Arsenale basins are approximate and do not mask the units (research/notes/city/period-city-blocks.md).
    basins = union_all([project(shape(item['geometry'])) for item in
                        json.loads((ROOT / 'research/data/district-work/castello.json').read_text())['features']
                        if item['properties']['id'] in ARSENALE_BASINS])
    basin_units = {}

    pieces, others, stock_heights = stock_pieces(buildings, BLOCK_EDITIONS, project)
    classes = defaultdict(dict)
    plan = defaultdict(dict)
    exceptions = defaultdict(dict)
    for (identifier, edition), geometries in sorted(pieces.items()):
        footprint = union_all(geometries)
        if identifier in bespoke.get(edition, {}) or (edition, identifier) in extra or identifier in special.get(edition, {}):
            kind = ('bespoke' if identifier in bespoke.get(edition, {}) or (edition, identifier) in extra
                    else 'special:' + special[edition][identifier])
            # Off the land of the 1808 register such a wall would otherwise take the storey rule.
            if context.register_share(footprint) < REGISTER_SHARE:
                exceptions[edition][identifier] = kept_reason(identifier, edition, bespoke, extra, special)
        elif footprint.intersection(traces[edition]).area >= 0.5 * footprint.area:
            # A traced group without roof units stands here, such as the Giudecca frontages.
            kind = 'retired'
        else:
            kind = carryback.kind(identifier, edition, footprint, stock_heights[identifier], bespoke, extra, special)
            # A church, tower or monument is carried back only where the edition's roof units show built ground.
            # The block export leaves later constructions, such as the Procuratie Nuove in 1500, open. Off the register
            # land, as on the Giudecca, no roof unit exists and a dated construction stands from its date. A bell tower
            # that the woodcut or a dated source shows standing is carried back all the same (bell-towers.json, carried).
            if kind.startswith(('event:', 'persisted:')) and context.register_share(footprint) >= REGISTER_SHARE and \
                    not carried_tower(context.slots, identifier, edition) and sum(
                    footprint.intersection(trees[edition].geometries[i]).area
                    for i in trees[edition].query(footprint, predicate='intersects')) < 0.5 * footprint.area:
                kind = 'retired'
        classes[edition][identifier] = kind
        if kind.startswith(('event:', 'persisted:')):
            plan[identifier][edition] = carryback.carried(kind, identifier, stock_heights[identifier], edition)
    # Before the roof units are cut, a shaft drawn without its upper part closes the hole it keeps for that part.
    fill_shafts(buildings, pieces, classes, BLOCK_EDITIONS, context.project)
    exceptions = kept_heights(carryback, classes, pieces, stock_heights, bespoke, extra, special, plan, exceptions)

    def host(edition, footprint):
        rows = units[edition]
        cover = [(footprint.intersection(rows[i][1]).area, i) for i in trees[edition].query(footprint, predicate='intersects')
                 if rows[i][0]['kind'] == 'roof-unit']
        area, index = max(cover, default=(0, None))
        return (rows[index][0], sum(area for area, _ in cover) / footprint.area) if index is not None else (None, 0)
    kept_pipeline(carryback, classes, pieces, stock_heights, bespoke, special, host, plan, audited(buildings))
    retire(buildings, {identifier: {edition for edition in BLOCK_EDITIONS if classes[edition].get(identifier) == 'retired'}
                       for identifier in {i for rows in classes.values() for i, kind in rows.items() if kind == 'retired'}})

    # Cut the units around everything else that stands in each edition, and out of its water. Each cutter keeps
    # its category so that the summary can say why a unit draws no wall.
    cutters = {}
    for edition in BLOCK_EDITIONS:
        kept = [union_all(geometries) for (identifier, e), geometries in pieces.items()
                if e == edition and classes[edition][identifier] != 'retired']
        # A wall with its own façade keeps the open modern lane or campo in front of it: the units are cut back
        # where they reach into modern open space within the clearance that src/ordinary-facades.js needs.
        stock = [union_all(geometries) for (_, e), geometries in pieces.items() if e == edition]
        stock_tree = STRtree(stock)
        for (identifier, e), geometries in pieces.items():
            if e != edition or classes[edition][identifier].split(':')[0] not in ('bespoke', 'special'):
                continue
            wall = union_all(geometries)
            apron = wall.buffer(FACADE_CLEARANCE, join_style='mitre')
            kept.append(apron.difference(union_all(stock_tree.geometries.take(stock_tree.query(apron, predicate='intersects')))))
        parts = [('walls', geometry) for geometry in [*others[edition], *kept]] + \
                [('masks', geometry) for geometry in [*omitted.get(edition, []), *carryback.church_omitted[edition],
                                                      *cells(masks[edition])]] + \
                [('water', geometry) for geometry in cells(edition_water(context, periods, edition))]
        rows = [(category, part) for category, geometry in parts for part in polygons(make_valid(geometry))]
        cutters[edition] = ([category for category, _ in rows], STRtree([part for _, part in rows]))

    emitted = defaultdict(int)
    hidden = defaultdict(lambda: defaultdict(int))
    parcel_records = {props['id']: props for props, _ in carryback.parcels}
    parcel_areas = {props['id']: geometry.area for props, geometry in carryback.parcels}
    parcel_shapes = {props['id']: geometry for props, geometry in carryback.parcels}
    towers = drawn_towers(pieces, classes, BLOCK_EDITIONS)
    for edition in BLOCK_EDITIONS:
        categories, tree = cutters[edition]
        omitted_churches = union_all(carryback.church_omitted[edition])
        # The rebuilt churches and towers whose present outlines stand in the edition.
        drawn_sites = {kind.split(':', 1)[1] for kind in classes[edition].values() if kind.startswith('event:')}
        for props, geometry in units[edition]:
            identifier = props['id']
            group = props['kind'] == 'block-group'
            parcel = None if group else identifier[len('roof-'):-len(props['block_id']) - 1]
            # Where the export's mask for a later construction took most of the 1808 parcel, the parcel belongs to
            # that building, such as the Procuratie Nuove in 1500, and its remaining strips are not drawn.
            later = [event_id for event_id in props['events'] if context.events[event_id]['kind'] == 'construction'
                     and edition in context.slots(event_id, 'before')]
            if later and parcel in parcel_areas and geometry.area < 0.5 * parcel_areas[parcel]:
                hidden[edition]['later-construction'] += 1
                continue
            # A church, bell-tower or chapel parcel that lies mostly inside a church or tower that the edition leaves out
            # belongs to that later building, so none of it stands (research/data/period-city/church-rebuilds.json).
            if parcel in parcel_shapes and context.religious.get(geometry_id(parcel)) and not omitted_churches.is_empty and \
                    parcel_shapes[parcel].intersection(omitted_churches).area >= 0.5 * parcel_areas[parcel]:
                hidden[edition]['later-construction'] += 1
                continue
            if parcel in parcel_shapes and context.religious.get(geometry_id(parcel)) and \
                    inside_model(context, parcel_shapes[parcel], edition):
                hidden[edition]['landmark-model'] += 1
                continue
            # A church parcel that lies mostly inside a present church standing as the earlier church stands with it.
            # Where the present outline stands in for the church, the parcel is that church, which the outline draws, so
            # none of it stands (san-marco-1500- and san-marco-c1729-independent-final-recheck-i6.json, bakeCorrections[0]).
            church = carryback.parcel_church(parcel, edition) if parcel else None
            listed = None
            if church and church_entry(church, parcel, edition)['treatment'] != EARLIER:
                if parcel in carryback.listed_parcels:
                    listed = carryback.listed_parcels[parcel]
                elif church in drawn_sites:
                    hidden[edition]['church-stand-in'] += 1
                    continue
                church = None
            # No bell tower is drawn twice (bell-towers.json).
            drawn_tower = parcel and tower_parcel_drawn(context, parcel, geometry, edition, towers)
            if drawn_tower:
                hidden[edition][drawn_tower] += 1
                carryback.towers_left_out[edition].add(identifier)
                continue
            nearby = tree.query(geometry, predicate='intersects')
            visible = geometry.difference(union_all(tree.geometries.take(nearby))) if len(nearby) else geometry
            # A cut remainder narrower than about 3 m would stand as a thin wall along the edge of a kept building,
            # a landmark site or a canal, where the 1808 outline and the modern one disagree by a metre or two. The
            # pieces of a unit that the export's event masks already split are held to the same width.
            whole = visible.equals(geometry) and geometry.geom_type == 'Polygon'
            parts = [part for part in substantial(visible, PARCEL_MIN_AREA if whole else MIN_AREA)
                     if whole or not part.buffer(-CUT_HALF_WIDTH).is_empty]
            religious = context.religious.get(geometry_id(parcel)) if parcel else None
            # A tower that the register names only in its owner column is a bell tower too (bell-towers.json).
            if parcel and geometry_id(parcel) in context.towers and not religious:
                religious = ['CAMPANILE']
            if religious and not whole:
                parts = church_remainders(parts)
            if not parts:
                cover = defaultdict(float)
                for index in nearby:
                    cover[categories[index]] += geometry.intersection(tree.geometries[index]).area
                hidden[edition][max(cover, key=cover.get) if cover else 'sliver'] += 1
                continue
            note = props['note']
            if listed:
                # A parcel the register ties to a church that stands in for itself here is drawn as the 1808 unit
                # (san-marco-c1729-independent-final-recheck-i7.json, bakeCorrections[2]).
                note = {
                    'en': f'{note["en"]} {listed["en"]} In this edition the church stands in its present outline, which does not take in these rooms, so they are drawn as the 1808 roof unit at its storey estimate.',
                    'it': f'{note["it"]} {listed["it"]} In questa edizione la chiesa sta nella sua sagoma attuale, che non comprende questi locali, perciò sono disegnati come unità di tetto del 1808 alla stima dei piani.'}
            height = props['height']
            basin = geometry.intersection(basins).area / geometry.area
            if basin >= BASIN_SHARE:
                basin_units[f'{edition}/{identifier}'] = round(basin, 2)
                note = {
                    'en': note['en'] + f' {round(basin * 100)}% of this 1808 building lies inside the traced c. 1729 Arsenale basins. '
                                       'Whether it stood in this edition needs a dated plan of the Arsenale.',
                    'it': note['it'] + f' Il {round(basin * 100)}% di questo edificio del 1808 ricade nelle darsene dell’Arsenale tracciate per il 1729 circa. '
                                       'Per stabilire se esistesse in questa edizione serve una pianta datata dell’Arsenale.',
                }
            if religious and not listed:
                note = {
                    'en': note['en'] + ' The 1808 register lists this parcel as ' + ', '.join(RELIGIOUS[q][0] for q in religious) +
                          '. The atlas draws no house façade on it.',
                    'it': note['it'] + ' Il catasto del 1808 registra questa particella come ' + ', '.join(RELIGIOUS[q][1] for q in religious) +
                          '. L’atlante non vi disegna una facciata domestica.',
                }
            if religious:
                # The 1500 storey reduction describes housing, so a church, tower or chapel keeps the 1808 estimate.
                record = parcel_records.get(parcel)
                if edition == 0 and record and record['height'] - props.get('base', 0) > height - props.get('base', 0):
                    height = record['height']
                    note = {
                        'en': note['en'] + ' It is not housing, so it keeps the 1808 eaves estimate.',
                        'it': note['it'] + ' Non è un’abitazione: mantiene la stima della gronda del 1808.',
                    }
            for event_id in props['events']:
                evidence.event(context.events[event_id])
            sources, changed, events = props['sources'], {}, set(props['events'])
            # A bell tower on a parcel of its own follows the citywide tower rule (bell-towers.json).
            drawing, method = {}, {}
            tower = parcel and geometry_id(parcel) in context.towers
            if tower:
                dated = []
                height, changed, note, sources, drawing = tower_record(geometry_id(parcel), edition, height, sources, dated)
                for event_id in dated:
                    evidence.event(context.events[event_id])
            if church:
                changes, height = carryback.earlier(church, parcel, edition, None, parcel=carryback.parcel_basis[parcel],
                                                    estimate=height)
                key, events = changes['evidence_id'], events | {church}
                unit_grades = {attribute: value for attribute, value in changes.items() if attribute.endswith('_grade')}
                method = {'height_method': changes['height_method']}
            else:
                key = evidence.key('w' if tower else 'b', 'tower' if tower else 'block-group' if group else 'block', note, sources)
                unit_grades = grades(props['grades'], **changed)
            lon, lat = context.geographic(*geometry.centroid.coords[0])
            common = dict(height_source=BLOCK_SOURCE, evidence_id=key, ridge_deg=ridge_bearing(lon, lat, props['ridge_deg']),
                          **unit_grades, **method, **drawing)
            # Group outlines take the height fallback of src/facade-types.js.
            if not group:
                common['facade_type'] = 'none' if religious else props['type']
            if events:
                common['event_ids'] = ','.join(sorted(events))
            for part in parts:
                building(edition, edition, part, height, tone(identifier), identifier, part.representative_point(),
                         base=props.get('base', 0), wall_decimals=7, **common)
                emitted[edition] += 1

    carryback.tower_outlines(plan, BLOCK_EDITIONS)
    return {
        'byEdition': classes,
        'plan': plan,
        'storeyRuleExceptions': exceptions,
        'blockWalls': dict(sorted(emitted.items())),
        'blocksWithoutWall': {edition: dict(sorted(rows.items())) for edition, rows in sorted(hidden.items())},
        'arsenaleBasinOverlap': dict(sorted(basin_units.items())),
        'sources': catalogue,
    }


def stock_classes(classes):
    """Count the stock walls of each edition by class."""
    return {str(edition): dict(sorted(
        {kind.split(':')[0]: sum(1 for value in rows.values() if value.split(':')[0] == kind.split(':')[0])
         for kind in rows.values()}.items())) for edition, rows in sorted(classes.items())}


def kept_stock(classes):
    """Stock walls the 1500–1913 integrations kept, by class. Outside the six sestieri, one list covers all six editions."""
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


def write_overrides(classes, blocks, parcels, bespoke, modern, carried_back, event_water, omitted, held, frozen, trimmed,
                    small, islands, c1600):
    """Record how the bake treated each override (research/data/period-city/bake-overrides.json)."""
    OVERRIDES.write_text(json.dumps(dict(
        note='Written by scripts/city-geography.py. See research/notes/city/period-city.md.',
        stockClasses=stock_classes(classes),
        keptStock=kept_stock(classes),
        blockWalls={ERA[edition]: count for edition, count in blocks['blockWalls'].items()},
        blocksWithoutWall={ERA[edition]: rows for edition, rows in blocks['blocksWithoutWall'].items()},
        arsenaleBasinOverlap=blocks['arsenaleBasinOverlap'],
        storeyRuleExceptions={ERA[edition]: dict(sorted(rows.items())) for edition, rows in
                              sorted({**blocks['storeyRuleExceptions'], **parcels['storeyRuleExceptions']}.items())},
        bespokeWalls={ERA[edition]: rows for edition, rows in sorted(bespoke.items())},
        removedParcels=parcels['removedParcels'],
        omittedStockMasks={ERA[edition]: count for edition, count in sorted(omitted.items())},
        heldWallVariants=[[ERA[edition], identifier] for edition, identifier in held],
        eventSurfaces=event_water,
        registerTrimmedTraces=trimmed,
        pipelineHeights={ERA[edition]: count for edition, count in sorted(modern['applied'].items())},
        modernKept={ERA[edition]: rows for edition, rows in sorted(modern['kept'].items())},
        omittedIn1997=modern['omitted'],
        openAirOmitted=modern['openAir'],
        carriedBackTo1997=carried_back,
        parcelWalls=parcels['parcelRuns'],
        parcelAdjustments=parcels['parcelAdjustments'],
        smallStructuresOmitted={ERA[edition]: len(identifiers) for edition, identifiers in sorted(small.items())},
        frozenDraws=frozen,
        islands=islands,
        c1600=c1600,
    ), ensure_ascii=False, separators=(',', ':'), sort_keys=True) + '\n')


DRAWS = ROOT / 'public' / 'reviews' / 'building-draws.json'
FROZEN_NOTE = {
    'en': 'These rows were drawn from the modern-outline tiles. The 1808 parcels replaced their walls in this edition, so the rows are frozen historical samples. Each maps to the wall now drawn at its anchor, where one exists.',
    'it': 'Queste righe sono state estratte dalle tessere con le sagome moderne. In questa edizione i lotti del 1808 ne hanno sostituito i muri: le righe restano come campioni storici congelati. Ciascuna rimanda al muro ora disegnato nel suo punto di riferimento, se esiste.',
}
FROZEN_BLOCK_NOTE = {
    'en': 'These rows were drawn from the modern-outline tiles. The block-group roof units, carried back from the 1808 cadastre, replaced their walls in this edition, so the rows are frozen historical samples. Each maps to the wall now drawn at its anchor, where one exists.',
    'it': 'Queste righe sono state estratte dalle tessere con le sagome moderne. In questa edizione le unità di tetto degli isolati, desunte dal catasto del 1808, ne hanno sostituito i muri: le righe restano come campioni storici congelati. Ciascuna rimanda al muro ora disegnato nel suo punto di riferimento, se esiste.',
}

# 1997 and Today rows whose wall no longer stands in that edition: a CTRN survey wall that gave way to the stock
# outline carrying its eaves, or stock that the post-1997 inventory dates later.
FROZEN_MODERN_NOTE = {
    'en': 'These rows were drawn from earlier tiles. Their walls no longer stand in this edition: the CTRN survey walls gave way to the mapped outlines that now carry their eaves, and stock built after 1997 left the 1997 edition. The rows are frozen samples. Each maps to the wall now drawn at its anchor, where one exists.',
    'it': 'Queste righe sono state estratte da tessere precedenti. I loro muri non compaiono più in questa edizione: i muri del rilievo CTRN hanno lasciato il posto alle sagome cartografate che ora ne portano le gronde, e gli edifici costruiti dopo il 1997 sono usciti dall’edizione del 1997. Le righe restano come campioni congelati. Ciascuna rimanda al muro ora disegnato nel suo punto di riferimento, se esiste.',
}
FROZEN_MODERN_LABEL = {'en': 'Frozen sample, wall no longer drawn', 'it': 'Campione congelato, muro non più disegnato'}
MODERN_EDITIONS = (6, 7)


def freeze_draws(buildings, classes, project):
    """Mark fixed draws whose stock wall the parcels or blocks retired, with the wall at each anchor as successor."""
    sources = {PARCEL_SOURCE: PARCEL_EDITIONS, BLOCK_SOURCE: BLOCK_EDITIONS}
    replacements = defaultdict(list)
    standing = defaultdict(set)
    for item in buildings:
        props = item['properties']
        if props['tier'] != 'wall':
            continue
        for edition in MODERN_EDITIONS:
            if active(props, edition):
                standing[edition].add(props['building_id'])
                if props['base'] == 0:
                    replacements[edition].append((props['building_id'], make_valid(project(shape(item['geometry'])))))
        if props.get('height_source') in sources and props['base'] == 0:
            for edition in sources[props['height_source']]:
                if props['first'] <= edition <= props['last']:
                    replacements[edition].append((props['building_id'], make_valid(project(shape(item['geometry'])))))
    trees = {edition: STRtree([geometry for _, geometry in rows]) for edition, rows in replacements.items()}
    draws = json.loads(DRAWS.read_text())
    market = json.loads((ROOT / 'research/data/district-work/san-polo-market-1997.json').read_text())
    market_row = (market['editionIndex'], market['stockId'])
    frozen = 0
    for packet in draws['packets']:
        edition = SLOT[packet['eraId']]
        packet.pop('frozen', None)
        if edition not in (*BLOCK_EDITIONS, *PARCEL_EDITIONS, *MODERN_EDITIONS):
            continue
        rows = {}
        for identifier, lng, lat, *_ in packet['ordinary']:
            # The chooser resolves the 1997 market row to the two market roofs (src/app.js).
            if edition in MODERN_EDITIONS and (identifier in standing[edition] or (edition, identifier) == market_row):
                continue
            if edition not in MODERN_EDITIONS and classes[edition].get(identifier) != 'retired':
                continue
            point = project(Point(lng, lat))
            hits = [replacements[edition][i][0] for i in trees[edition].query(point, predicate='intersects')]
            rows[identifier] = sorted(hits)[0] if hits else None
        if rows:
            note = FROZEN_BLOCK_NOTE if edition in BLOCK_EDITIONS else FROZEN_NOTE if edition in PARCEL_EDITIONS \
                else FROZEN_MODERN_NOTE
            packet['frozen'] = dict(note=note, successors=rows,
                                    **({'label': FROZEN_MODERN_LABEL} if edition in MODERN_EDITIONS else {}))
            frozen += len(rows)
    DRAWS.write_text(json.dumps(draws, ensure_ascii=False, separators=(',', ':')) + '\n')
    return frozen
