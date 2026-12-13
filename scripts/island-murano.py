"""The dated geometry of the Murano island area (research/notes/city/islands-murano.md).

Writes the block groups, kept and removed outlines, dated water, site locators and detailed-site clearances of
research/data/islands/murano.json, keeping each edition's grades, sources and notes written there by hand, and the 1997
check of each Today outline against the CTR raster (research/data/islands/murano-1997.json).

- 1846 to 1913: one block group, the built land of the undated 1:5000 Pianta di Murano (c. 1870–1890, Wikimedia
  Commons, CC0), fitted to the canals and standing churches with an affine transform, within today's blocks between
  streets and canals, with the edges it fronts. The fit's error allows blocks, not single buildings, and the bake
  renders the group as row units along that frontage.
- c. 1729: the same blocks within 30 m of a canal bank, which the de' Barbari woodcut of 1500 shows built and the plan
  still draws built.
- 1500: the same bank strips with lower estimated rows. The woodcut has not been fitted.
- In every edition from 1500 to 1913, the buildings a dated source shows standing are groups of their own outlines.
- 1997: every Today outline that the 1994 CTR raster (element 128093) draws hatched and outlined.
- Before 1997, Sacca San Mattia and Sacca Serenella are water.

uv run --python 3.13 --with 'shapely==2.2.0' --with numpy --with scipy --with pillow --with rasterio \
  --with mapbox-vector-tile python scripts/island-murano.py
"""

import gzip
from io import BytesIO
import json
import math
from pathlib import Path
import sys
from urllib.request import Request, urlopen

from affine import Affine
import mapbox_vector_tile
import numpy as np
from PIL import Image
import rasterio.features
from scipy import ndimage
from shapely import affinity, line_merge, make_valid, transform, union_all
from shapely.geometry import Polygon, mapping, shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from period_city.islands import area_polygons, geographic, project  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache' / 'island-murano'
OUTPUT = ROOT / 'research' / 'data' / 'islands' / 'murano.json'
STOCK = ROOT / 'research' / 'data' / 'period-city' / 'island-stock.geojson.gz'
PLAN = 'https://upload.wikimedia.org/wikipedia/commons/8/8e/Pianta_di_Murano_sec._XIX.jpg'
CTR = ('https://idt2-geoserver.regione.veneto.it/geoserver/wms?service=WMS&version=1.3.0&request=GetMap&layers=rv:ctrr'
       '&styles=&crs=EPSG:4326&bbox={s},{w},{n},{e}&width=2600&height=2600&format=image/png')
# Four quadrants of the CTR raster at 0.39 m per pixel: south, west, north and east bounds.
CTR_TILES = {'sw': (45.4495, 12.3400, 45.45875, 12.3530), 'se': (45.4495, 12.3530, 45.45875, 12.3660),
             'nw': (45.45875, 12.3400, 45.4680, 12.3530), 'ne': (45.45875, 12.3530, 45.4680, 12.3660)}
# Plan pixels (full 1,989 × 1,724 image) against the bake's metric frame. Canal corners and junctions are read on the
# OpenStreetMap water of public/modern/14; the churches at their standing outlines.
CONTROLS = {
    'rio-dei-vetrai-junction': ((1090, 975), (1790, 2875)),
    'rio-dei-vetrai-mouth': ((818, 1555), (1545, 2395)),
    'canal-grande-east-bank-north': ((1352, 1000), (2010, 2852)),
    'canal-grande-east-bank-south': ((1325, 1372), (1985, 2562)),
    'east-strip-south-west-corner': ((1455, 1295), (2088, 2617)),
    'east-strip-knee': ((1600, 1215), (2210, 2692)),
    'san-donato-canal-branch': ((1577, 745), (2165, 3112)),
    'santa-maria-degli-angeli': ((722, 632), (1468, 3183)),
    'san-pietro-martire': ((1045, 1070), (1763, 2789)),
    'santi-maria-e-donato': ((1520, 752), (2127, 3054)),
    'three-canal-junction': ((1425, 968), (2050, 2890)),
}
# The island on the plan, leaving out the title, the key and the lettering in the lagoon.
PLAN_ISLAND = Polygon([(470, 545), (850, 390), (1290, 200), (1500, 230), (1850, 470), (1860, 700), (1640, 1250),
                       (1520, 1320), (1330, 1400), (830, 1580), (640, 1560), (500, 1250), (480, 900)])
# Slack for the fit and for outlines whose representative point lies behind the plan's frontage, in metres.
GROW = 6
BANK = 30
# The north shore of Murano before Sacca San Mattia: the centre line of the San Mattia canal and of the water north of
# the Fondamenta San Giovanni dei Battuti, in the metric frame. The plan of c. 1880 puts its north shore here.
SAN_MATTIA_SHORE = [(1100, 3405), (1300, 3415), (1500, 3433), (1625, 3437), (1725, 3395), (1825, 3378), (1890, 3400),
                    (1920, 3470), (1935, 3540), (1975, 3565), (2050, 3555), (2130, 3530), (2250, 3480), (2450, 3480)]
# Sacca Serenella: the made ground west of the Canale di Serenella.
SERENELLA = Polygon([(1000, 2650), (1285, 2650), (1290, 2800), (1462, 2830), (1462, 3110), (1000, 3130)])
# The CTR raster hatches a building inside its outline. An outline stands in 1997 when at least 15% of the raster inside it
# is ink, which a single line crossing it does not reach; the raster and the 2010 outlines sit up to about a metre apart,
# so the outline's own edge is not required. Below 4% inside and 15% along the edge the raster draws nothing there;
# anything between, such as a line crossing a modern outline or an unhatched structure, is disputed and held.
CTR_INSIDE, CTR_EDGE, CTR_EMPTY = 0.15, 0.15, 0.04
# Streets narrower than this many metres either side of their centre line part today's blocks.
STREET = 1.0
# The Today outlines of Santi Maria e Donato and its bell tower, which the landmark model draws in every edition
# (src/murano-donato-editions.js); the sacristy and baptistery chapel built on the north side in the restoration of
# 1866–1873 (Rahtgens 1903, pp. 13 and 21); and the stone lighthouse of 1934–1936.
DONATO = ['island-ctrn-ef6d8d25-56d5-484d-a67e-e9b436a64686', 'island-ctrn-3567e97f-0279-465a-bab6-c0f4db536e13']
DONATO_NORTH = 'island-ctrn-d993b7d3-b36b-4544-a02e-33a29f6fb9ec'
LIGHTHOUSE = 'island-ctrn-3419252e-66e1-4c17-8485-ef7af05410d8'
REMOVE = {'1997': [*DONATO, LIGHTHOUSE]}
OSM = 'https://www.openstreetmap.org/copyright'
OUTLINES = ('Regione del Veneto, Edifici del Veneto (CTRN building layer, 2010 update), WFS request over Murano',
            'https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=rv:edifici_veneto_feb2022&bbox=45.4505,12.3430,45.4635,12.3650,urn:ogc:def:crs:EPSG::4326&outputFormat=application/json&count=2000')
SOURCES = {
    'plan': ('pianta-di-murano-c1880', 'Pianta di Murano, 1:5000, undated (c. 1870–1890), photograph on Wikimedia Commons',
             'https://commons.wikimedia.org/wiki/File:Pianta_di_Murano_sec._XIX.jpg'),
    'barbari': ('de-barbari-murano', 'Jacopo de’ Barbari, view of Venice (1497–1500), Murano section, Correr impression, photograph on Wikimedia Commons',
                'https://commons.wikimedia.org/wiki/File:Jacopo_de%27_barbari,_veduta_di_venezia_a_volo_d%27uccello,_1497-1500,_xilografia_(museo_correr)_05_murano.jpg'),
    'bordone': ('bordone-isolario-1528', 'Benedetto Bordone, Isolario (1528, 1534 printing), Murano woodcut and text, p. XXX verso', 'https://archive.org/details/ARes28207/page/n82/mode/1up'),
    'osm': ('osm-copyright', 'OpenStreetMap contributors, ODbL 1.0', OSM),
    'outlines': ('edifici-veneto-murano', *OUTLINES),
    'corner': ('corner-1758-murano', 'Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (1758), Murano',
               'https://archive.org/details/notiziestoriched00corn/page/n693/mode/1up'),
    'moschini': ('moschini-1819', 'Giannantonio Moschini, Itinéraire de la ville de Venise et des îles circonvoisines (1819), Murano',
                 'https://archive.org/details/itinrairedelavi00moscgoog'),
    'baedeker': ('baedeker-1886-murano', 'Karl Baedeker, Italy, part I: Northern Italy, 7th edition (1886), Murano, p. 283',
                 'https://archive.org/details/italy01karl/page/n394/mode/1up'),
    'zanetti1863': ('zanetti-1863', 'Vincenzo Zanetti, Del monastero e della chiesa di Santa Maria degli Angeli di Murano (1863)',
                    'https://archive.org/details/delmonasteroedel00zane'),
    'zanetti1881': ('zanetti-1881', 'Vincenzo Zanetti, Il Museo civico-vetrario di Murano (1881)', 'https://archive.org/details/ilmuseocivicovet00zane'),
    'wiki-pietro': ('wikipedia-san-pietro-martire', 'Wikipedia (it), Chiesa di San Pietro Martire (Venezia)',
                    'https://it.wikipedia.org/wiki/Chiesa_di_San_Pietro_Martire_(Venezia)'),
    'wiki-angeli': ('wikipedia-santa-maria-degli-angeli', 'Wikipedia (it), Chiesa di Santa Maria degli Angeli (Murano)',
                    'https://it.wikipedia.org/wiki/Chiesa_di_Santa_Maria_degli_Angeli_(Murano)'),
    'wiki-mula': ('wikipedia-palazzo-da-mula', 'Wikipedia (it), Palazzo da Mula', 'https://it.wikipedia.org/wiki/Palazzo_da_Mula'),
    'wiki-murano': ('wikipedia-murano', 'Wikipedia (it), Murano', 'https://it.wikipedia.org/wiki/Murano'),
    'museo': ('museo-del-vetro-dossier', 'Fondazione Musei Civici di Venezia, Museo del Vetro, Dossier (2021)',
              'https://www.visitmuve.it/wp-content/uploads/2025/10/DOWNLOADS-Dossier-Museo-del-Vetro-ITA-luglio-2021.pdf'),
}
# The buildings a dated source shows standing, each drawn as a group of its own 2010 outline in the editions the source
# supports: its stock ID, façade type, storeys, the editions, the sources and the note. Their heights are placeholders.
DATED = {
    'san-pietro-martire': ('island-ctrn-e4f4cd78-2754-4104-a7d1-8097cf2a850c', 'none', 5, ('c1729', '1846', 'c1863', 'c1886', '1913'),
                           ('corner', 'wiki-pietro', 'moschini', 'baedeker', 'outlines'),
                           {'en': 'San Pietro Martire, rebuilt after the fire of 1474 and finished by 1509–1511 (Corner; Wikipedia), reopened as the parish church in 1813 (Moschini, 1819) and described by Baedeker in 1886. The 2010 outline stands for the church of 1511; its height is a placeholder.',
                            'it': 'San Pietro Martire, ricostruita dopo l’incendio del 1474 e finita entro il 1509–1511 (Corner; Wikipedia), riaperta come parrocchiale nel 1813 (Moschini, 1819) e descritta da Baedeker nel 1886. La sagoma del 2010 sta per la chiesa del 1511; l’altezza è provvisoria.'}),
    'santa-maria-degli-angeli': ('island-ctrn-a281cdfa-a3ee-484e-9d51-203a20a3a14c', 'none', 4, ('c1729', '1846', 'c1863', 'c1886', '1913'),
                                 ('corner', 'wiki-angeli', 'zanetti1863', 'baedeker', 'outlines'),
                                 {'en': 'Santa Maria degli Angeli, rebuilt from 1495 and reconsecrated in 1529; its monastery was pulled down in 1832–1834 and the church kept, closed in 1848 and reopened in July 1863 (Zanetti, 1863). The 2010 outline stands for the church of 1529; its height is a placeholder.',
                                  'it': 'Santa Maria degli Angeli, ricostruita dal 1495 e riconsacrata nel 1529; il monastero fu demolito nel 1832–1834 e la chiesa conservata, chiusa nel 1848 e riaperta nel luglio 1863 (Zanetti, 1863). La sagoma del 2010 sta per la chiesa del 1529; l’altezza è provvisoria.'}),
    'palazzo-da-mula': ('island-ctrn-26fbabf0-a588-4405-b560-58aecc26b759', 'palazzo', 3, ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'),
                        ('wiki-mula', 'zanetti1881', 'plan', 'outlines'),
                        {'en': 'Palazzo Da Mula, a twelfth-century house given its Gothic loggia in the fourteenth century and standing in 1881 (Zanetti) and on the plan of about 1880. The 2010 outline is carried back by persistence; its height is a placeholder.',
                         'it': 'Palazzo Da Mula, casa del XII secolo con la loggia gotica del XIV, esistente nel 1881 (Zanetti) e nella pianta del 1880 circa. La sagoma del 2010 è riportata indietro per persistenza; l’altezza è provvisoria.'}),
    'palazzo-giustinian': ('island-ctrn-0995e8b1-346d-4456-b0b4-e018b3c5962d', 'palazzo', 3, ('c1729', '1846', 'c1863', 'c1886', '1913'),
                           ('museo', 'baedeker', 'outlines'),
                           {'en': 'Palazzo Giustinian, rebuilt for the bishops of Torcello after 1689 to Antonio Gaspari’s design, the town hall from 1840 and the museum from 1861 (Museo del Vetro; Baedeker, 1886). The end of the rebuilding is not dated, so c. 1729 carries it at C; the Gothic house before 1689 has no recorded form and is not drawn in 1500.',
                            'it': 'Palazzo Giustinian, ricostruito per i vescovi di Torcello dopo il 1689 su progetto di Antonio Gaspari, municipio dal 1840 e museo dal 1861 (Museo del Vetro; Baedeker, 1886). La fine della ricostruzione non è datata, perciò il 1729 circa lo riporta con grado C; la casa gotica anteriore al 1689 non ha forma documentata e non è disegnata nel 1500.'}),
    'santa-chiara': ('island-ctrn-1711384a-af4d-4d27-9bc6-63336454e071', 'none', 4, ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'),
                     ('barbari', 'corner', 'wiki-murano', 'zanetti1881', 'outlines'),
                     {'en': 'Santa Chiara, first San Nicolò della Torre (Corner), labelled on the woodcut of 1500, a glassworks from 1826 and “ora ad uso di vetraria” in 1881 (Zanetti). The 2010 outline at its recorded site is carried back by persistence; its height is a placeholder.',
                      'it': 'Santa Chiara, dapprima San Nicolò della Torre (Corner), segnata sulla xilografia del 1500, vetreria dal 1826 e «ora ad uso di vetraria» nel 1881 (Zanetti). La sagoma del 2010 nel sito documentato è riportata indietro per persistenza; l’altezza è provvisoria.'}),
}
DATED_GRADES = {'position': 'C', 'footprint': 'C', 'height': 'D', 'roof': 'D', 'appearance': 'C', 'date': 'C'}
# Being rebuilt in 1500, so marked by a locator on their present outline and not drawn.
REBUILDING = {
    'san-pietro-martire': {'en': 'San Pietro Martire being rebuilt: the church burnt in 1474 and the rebuilding allowed in 1477 was finished by 1509–1511, its bell tower built in 1498–1502 (Corner; Wikipedia). No source gives its form in 1500, so the church is not drawn.',
                           'it': 'San Pietro Martire in ricostruzione: la chiesa bruciò nel 1474 e la ricostruzione consentita nel 1477 fu finita entro il 1509–1511, il campanile costruito nel 1498–1502 (Corner; Wikipedia). Nessuna fonte ne dà la forma nel 1500, perciò la chiesa non è disegnata.'},
    'santa-maria-degli-angeli': {'en': 'Santa Maria degli Angeli being rebuilt: a lead foundation plate is dated 1495 and the church was reconsecrated in 1529 (Wikipedia). No source gives its form in 1500, so the church and its monastery are not drawn.',
                                 'it': 'Santa Maria degli Angeli in ricostruzione: una lamina di fondazione in piombo è datata 1495 e la chiesa fu riconsacrata nel 1529 (Wikipedia). Nessuna fonte ne dà la forma nel 1500, perciò chiesa e monastero non sono disegnati.'},
}
BLOCK_TEXT = {
    'woodcut': ({'en': 'De’ Barbari shows dense canal banks in 1500 and Bordone describes houses with gardens in 1528. Only the bank strips still marked built on the plan of about 1880 are used. The woodcut is unfitted, so the rows, their spacing and their heights are estimates.',
                 'it': 'De’ Barbari mostra rive fitte di case nel 1500 e Bordone descrive case con orti nel 1528. Sono usate solo le fasce lungo i canali ancora edificate nella pianta del 1880 circa. La xilografia non è georeferenziata, quindi le file, gli intervalli e le altezze sono stime.'},
                ('barbari', 'bordone', 'plan', 'osm')),
    'plan': ({'en': 'The built land of the undated plan of Murano at 1:5000, of about 1870–1890, within today’s blocks between streets and canals. The plan is fitted to the canals and standing churches with an affine transform over 11 control points; held out one at a time, they fall a median 20 m and at most 47 m from their place, which allows blocks, not single buildings. Its holder and print date are not known, so it is used at C; the houses’ storeys are a placeholder.',
              'it': 'Il costruito della pianta non datata di Murano in scala 1:5000, del 1870–1890 circa, entro gli isolati odierni fra calli e canali. La pianta è adattata ai canali e alle chiese esistenti con una trasformazione affine su 11 punti di controllo; esclusi uno alla volta, cadono in mediana a 20 m e al massimo a 47 m dalla loro posizione, il che consente isolati, non singoli edifici. Il detentore e la data di stampa non sono noti, perciò è usata con grado C; i piani delle case sono provvisori.'},
             ('plan', 'osm')),
    'banks': ({'en': 'The blocks within 30 m of a canal bank where the plan of about 1880 still draws built land. The de’ Barbari woodcut shows building along every bank of the Canal Grande, the Rio dei Vetrai and the canal of San Donato in 1500, so the bank frontage is bracketed by the two at C. The number of storeys is an estimate.',
               'it': 'Gli isolati entro 30 m da una riva di canale dove la pianta del 1880 circa disegna ancora terreno costruito. La xilografia di de’ Barbari mostra edifici lungo ogni riva del Canal Grande, del Rio dei Vetrai e del canale di San Donato nel 1500, perciò il fronte lungo le rive è delimitato dalle due fonti con grado C. Il numero dei piani è ipotetico.'},
              ('barbari', 'plan', 'osm')),
}
BLOCK_GRADES = {'position': 'C', 'footprint': 'C', 'height': 'D', 'roof': 'D', 'appearance': 'C', 'date': 'C'}

# The plans of the two landmark models (src/murano-donato-editions.js) in each model's frame, metres east and north
# before its bearing turns them clockwise about its anchor: every triangle of every state projected to the ground and
# joined with the 2010 outline of the building it replaces, straightened and grown by 0.25 m. No island wall enters them.
SITES = {
    'murano-donato': ((12.357391, 45.4574686), 89.7, [[-12.86, 0.24], [-6.54, 0.5], [-5.64, 2.55], [-3.68, 4.4], [-1.22, 5.35], [1.17, 5.35], [3.99, 4.19], [6.28, 1.77], [6.83, 0.51], [18.12, 0.49], [18.16, -18.44], [16.96, -18.67], [16.9, -25.3], [12.86, -25.4], [12.74, -37.97], [12.02, -38.34], [-1.46, -38.35], [-12.82, -37.98], [-12.86, 0.24]]),
    'murano-lighthouse': ((12.3545967, 45.4527992), 0, [[3.5, 0.0], [3.23, 1.34], [2.47, 2.47], [1.34, 3.23], [0.0, 3.5], [-1.34, 3.23], [-2.47, 2.47], [-3.23, 1.34], [-3.5, 0.0], [-3.23, -1.34], [-2.47, -2.47], [-1.34, -3.23], [-0.0, -3.5], [1.34, -3.23], [2.47, -2.47], [3.23, -1.34], [3.5, 0.0]]),
    'murano-donato-campanile': ((12.3569369, 45.4572362), 19.14, [[5.16, -4.72], [-5.08, -4.88], [-5.08, 4.87], [5.07, 4.88], [5.16, -4.72]]),
}
# The dated water of the two Sacche, as the reader names it (src/island-evidence.js).
SURFACE_TEXT = {
    'sacca-san-mattia': (
        {'en': 'Lagoon before Sacca San Mattia', 'it': 'Laguna prima della Sacca San Mattia'},
        {'en': 'Water north of the San Mattia canal, which the plan of about 1880, fitted to the canals, puts within 30 m of Murano’s north shore. The frame of October 1955 first shows an embanked enclosure here, partly filled; when the filling began is not known. The medieval islet of San Mattia lay in this water and is not drawn until a historical fit places it.',
         'it': 'Acqua a nord del canale di San Mattia, che la pianta del 1880 circa, adattata ai canali, pone entro 30 m dalla riva nord di Murano. Il fotogramma dell’ottobre 1955 mostra qui per la prima volta un recinto arginato, in parte colmato; non si sa quando iniziò la colmata. L’isoletta medievale di San Mattia si trovava in quest’acqua e non è disegnata finché un adattamento storico non la colloca.'}),
    'sacca-serenella': (
        {'en': 'Lagoon before Sacca Serenella', 'it': 'Laguna prima della Sacca Serenella'},
        {'en': 'Water west of the Canale di Serenella: the made ground was begun between the World Wars, and the plan of about 1880 draws lagoon here. The polygon takes in the canals round the Sacca.',
         'it': 'Acqua a ovest del canale di Serenella: la colmata fu iniziata tra le due guerre, e la pianta del 1880 circa disegna qui laguna. Il poligono comprende i canali attorno alla sacca.'}),
}


def fetch(url, path):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with urlopen(Request(url, headers={'User-Agent': 'vx-atlas-research/1.0'}), timeout=180) as response:
            path.write_bytes(response.read())
    return path.read_bytes()


def fit():
    plan = np.array([pixel for pixel, _ in CONTROLS.values()], float)
    frame = np.array([metric for _, metric in CONTROLS.values()], float)

    def solve(rows):
        coefficients, *_ = np.linalg.lstsq(np.c_[plan[rows], np.ones(len(rows))], frame[rows], rcond=None)
        return coefficients

    every = list(range(len(plan)))
    coefficients = solve(every)
    held = [float(np.linalg.norm(np.r_[plan[i], 1] @ solve([j for j in every if j != i]) - frame[i])) for i in every]
    residuals = np.linalg.norm(np.c_[plan, np.ones(len(plan))] @ coefficients - frame, axis=1)
    record = dict(rms=round(float(np.sqrt((residuals ** 2).mean())), 1), heldOutMedian=round(float(np.median(held)), 1),
                  heldOutP90=round(float(np.percentile(held, 90)), 1), heldOutMax=round(max(held), 1))
    return coefficients, record


def plan_built(coefficients):
    """The plan's built land in the metric frame: its pink fill and the red outlines that close around buildings."""
    image = np.asarray(Image.open(BytesIO(fetch(PLAN, CACHE / 'pianta-di-murano.jpg'))).convert('RGB')).astype(int)
    red, green, blue = image[..., 0], image[..., 1], image[..., 2]
    fill = ((red - green) > 28) & ((blue - green) > -40) & (red > 150)
    line = ((red - green) > 45) & (red > 140)
    built = ndimage.binary_closing(fill | ndimage.binary_closing(line, structure=np.ones((7, 7))), structure=np.ones((5, 5)))
    holes = ndimage.binary_fill_holes(built) & ~built
    labels, count = ndimage.label(holes)
    sizes = ndimage.sum(holes, labels, range(1, count + 1))
    built |= np.isin(labels, np.where(sizes < 400)[0] + 1)
    built = ndimage.binary_opening(built, structure=np.ones((3, 3)))
    labels, count = ndimage.label(built)
    sizes = ndimage.sum(built, labels, range(1, count + 1))
    built = np.isin(labels, np.where(sizes >= 60)[0] + 1)
    parts = [shape(geometry) for geometry, value in rasterio.features.shapes(built.astype(np.uint8), mask=built) if value == 1]
    pixels = union_all(parts).intersection(PLAN_ISLAND)
    (a, d), (b, e), (c, f) = coefficients
    return affinity.affine_transform(pixels, [a, b, d, e, c, f])


def modern_layer(name):
    """The features of a layer of the pinned OpenStreetMap z14 tiles over Murano, in the metric frame."""
    rows = []
    for x in (8753, 8754):
        for y in (5863, 5864):
            layer = mapbox_vector_tile.decode((ROOT / f'public/modern/14/{x}/{y}.pbf').read_bytes()).get(name, {})
            for item in layer.get('features', []):
                def metric(points, x=x, y=y):
                    lon = (x + points[:, 0] / 4096) / 2 ** 14 * 360 - 180
                    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + 1 - points[:, 1] / 4096) / 2 ** 14))))
                    return np.c_[(lon - 12.33) * 78100, (lat - 45.43) * 111100]
                rows.append((item['properties'], make_valid(transform(shape(item['geometry']), metric))))
    return rows


def modern_blocks(ground):
    """Today's blocks: the island's ground less its water, its campi and a band along each street."""
    water = union_all([geometry for _, geometry in modern_layer('water')])
    streets = [geometry.buffer(STREET) if geometry.geom_type.endswith('LineString') else geometry
               for props, geometry in modern_layer('transportation') if props.get('class') in ('path', 'service', 'track', 'bridge')]
    return ground.difference(water).difference(union_all(streets)), water


def check_1994(features):
    """Each Today outline's share of ink inside it and along its edge on the 1994 CTR raster, read as one mosaic so an
    outline across a tile seam is read whole, and whether it stands in 1997, is held as disputed or is absent."""
    grey = {key: np.asarray(Image.open(BytesIO(fetch(CTR.format(s=s, w=w, n=n, e=e), CACHE / f'ctr-{key}.png'))).convert('L')) < 128
            for key, (s, w, n, e) in CTR_TILES.items()}
    ink = np.block([[grey['nw'], grey['ne']], [grey['sw'], grey['se']]])
    west, south, east, north = 12.3400, 45.4495, 12.3660, 45.4680
    frame = Affine((east - west) / ink.shape[1], 0, west, 0, -(north - south) / ink.shape[0], north)

    def share(geometry):
        mask = rasterio.features.geometry_mask([mapping(transform(geometry, lambda points: np.array([geographic(*p) for p in points])))],
                                               ink.shape, frame, invert=True)
        return round(float((ink & mask).sum() / max(mask.sum(), 1)), 3)
    checked = {}
    for item in features:
        footprint = make_valid(project(shape(item['geometry'])))
        inner = footprint.buffer(-0.8)
        inside, edge = share(footprint if inner.is_empty else inner), share(footprint.boundary.buffer(0.6))
        decision = 'carried' if inside >= CTR_INSIDE else \
            'absent' if inside < CTR_EMPTY and edge < CTR_EDGE else 'disputed'
        checked[item['properties']['id']] = {'inside': inside, 'edge': edge, 'decision': decision}
    return checked


def site_clearance(anchor, bearing, ring):
    """A model plan in longitude and latitude, by the scene's spherical Mercator scale at the anchor."""
    turn, scale = math.radians(bearing), 6378137 * math.cos(math.radians(anchor[1]))
    north = math.log(math.tan(math.pi / 4 + math.radians(anchor[1]) / 2))
    points = []
    for x, y in ring:
        east, up = x * math.cos(turn) + y * math.sin(turn), -x * math.sin(turn) + y * math.cos(turn)
        points.append((anchor[0] + math.degrees(east / scale), math.degrees(2 * math.atan(math.exp(north + up / scale)) - math.pi / 2)))
    return {'type': 'MultiPolygon', 'coordinates': [[[[round(lon, 8), round(lat, 8)] for lon, lat in points]]]}


def geojson(geometry):
    """A metric polygon as a GeoJSON MultiPolygon in longitude and latitude, rounded to six decimals."""
    polygons = [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'Polygon' and part.area > 0]
    rounded = [[[[round(x, 6), round(y, 6)] for x, y in (geographic(*point) for point in ring.coords)]
                for ring in (polygon.exterior, *polygon.interiors)] for polygon in polygons]
    return {'type': 'MultiPolygon', 'coordinates': rounded}


def lines(geometry):
    """A metric line geometry as a GeoJSON MultiLineString in longitude and latitude, rounded to six decimals."""
    parts = [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'LineString' and part.length >= 3]
    return {'type': 'MultiLineString', 'coordinates': [[[round(x, 6), round(y, 6)] for x, y in (geographic(*point) for point in part.coords)]
                                                       for part in parts]}


def frontage(group, blocks):
    """The edges of a block group that lie on today's blocks' edges, so face a street, canal, campo or the lagoon, and
    not those the plan's garden or a dated building cuts through a block."""
    edges = group.boundary.intersection(blocks.boundary.buffer(1.0))
    edges = line_merge(edges) if edges.geom_type == 'MultiLineString' else edges
    return edges.simplify(0.5)


def dump(data):
    """The input with one geometry per line, so the file stays readable and small."""
    compact = []

    def placeholder(value):
        if isinstance(value, dict) and value.get('type') in ('MultiPolygon', 'MultiLineString'):
            compact.append(json.dumps(value, separators=(',', ':')))
            return f'@geometry{len(compact) - 1}@'
        if isinstance(value, dict):
            return {key: placeholder(item) for key, item in value.items()}
        if isinstance(value, list):
            return [placeholder(item) for item in value]
        return value

    text = json.dumps(placeholder(data), ensure_ascii=False, indent=1)
    for index, geometry in enumerate(compact):
        text = text.replace(f'"@geometry{index}@"', geometry)
    return text + '\n'


def source_list(keys):
    return [{'id': SOURCES[key][0], 'title': SOURCES[key][1], 'url': SOURCES[key][2]} for key in keys]


def main():
    ground = union_all(area_polygons()['murano'])
    inside = ground.buffer(-0.5)
    with gzip.open(STOCK, 'rt') as source:
        stock = [item for item in json.load(source)['features'] if item['properties']['area'] == 'murano']
    outlines = {item['properties']['id']: make_valid(project(shape(item['geometry']))) for item in stock}
    coefficients, record = fit()
    north = Polygon([*SAN_MATTIA_SHORE, (2450, 4100), (1100, 4100)])
    san_mattia = ground.buffer(5).intersection(north)
    serenella = ground.buffer(5).intersection(SERENELLA)
    sacche = union_all([san_mattia, serenella])
    blocks, water = modern_blocks(ground)
    # The dated buildings stand as groups of their own outlines, so the block groups leave them out.
    dated = union_all([outlines[identifier].buffer(0.3) for identifier, *_ in DATED.values()])
    plan = plan_built(coefficients).buffer(GROW, join_style='mitre').intersection(blocks).difference(sacche).difference(dated)
    plan = union_all([part for part in getattr(plan, 'geoms', [plan]) if part.area >= 40]).simplify(1).intersection(inside).difference(dated)
    banks = plan.intersection(water.intersection(ground.buffer(-1)).buffer(BANK).simplify(1))
    banks = union_all([part for part in getattr(banks, 'geoms', [banks]) if part.area >= 40])
    checked = check_1994(stock)
    held = sorted(identifier for identifier, row in checked.items() if row['decision'] != 'carried')
    data = json.loads(OUTPUT.read_text())
    data = {'area': data['area'], 'note': data['note'],
            'sites': {identifier: {'clearance': site_clearance(*site)} for identifier, site in SITES.items()},
            'editions': data['editions']}
    water_surfaces = [{'id': identifier, 'kind': 'water', 'label': SURFACE_TEXT[identifier][0], 'note': SURFACE_TEXT[identifier][1],
                       'geometry': geojson(geometry)}
                      for identifier, geometry in (('sacca-san-mattia', san_mattia), ('sacca-serenella', serenella))]
    for era, entry in data['editions'].items():
        gardens = [item for item in entry.get('surfaces', []) if item['kind'] == 'garden']
        for key in ('builtExtent', 'keep', 'remove', 'height', 'blockGroups', 'surfaces'):
            entry.pop(key, None)
        if era == '1997':
            # The few outlines the raster draws whose representative point lies off the registered ground, such as a shed
            # on the lighthouse bank, are kept by ID.
            entry['builtExtent'] = geojson(inside)
            entry['remove'] = sorted(set(REMOVE['1997']) | set(held))
            entry['keep'] = sorted(identifier for identifier, outline in outlines.items()
                                   if identifier not in entry['remove'] and not inside.covers(outline.representative_point()))
            entry['height'] = {'rule': 'today'}
            continue
        groups = []
        kind = {'1500': 'woodcut', 'c1729': 'banks'}.get(era, 'plan')
        note, keys = BLOCK_TEXT[kind]
        land = plan if kind == 'plan' else banks
        groups.append({'id': 'plan-blocks' if kind == 'plan' else 'banks-blocks',
                       'geometry': geojson(land), 'frontage': lines(frontage(land, blocks)),
                       'storeys': 2 if era == '1500' else 3, 'type': 'casa',
                       'grades': {**BLOCK_GRADES, 'position': 'D'} if era == '1500' else BLOCK_GRADES,
                       'sources': source_list(keys), 'note': note})
        for name, (identifier, facade, storeys, eras, keys, note) in DATED.items():
            if era in eras:
                groups.append({'id': name, 'geometry': geojson(outlines[identifier].intersection(inside)), 'storeys': storeys,
                               'type': facade, 'whole': True, 'grades': DATED_GRADES, 'sources': source_list(keys), 'note': note})
        entry['blockGroups'] = groups
        entry['surfaces'] = list(water_surfaces)
        if era == '1500':
            entry['surfaces'] += [{'id': f'{name}-rebuilding', 'kind': 'site-locator',
                                   'label': {'en': f'{label} being rebuilt', 'it': f'{label} in ricostruzione'}, 'note': note,
                                   'grades': {'position': 'C', 'footprint': 'N', 'height': 'N', 'roof': 'N', 'appearance': 'N', 'date': 'C'},
                                   'geometry': geojson(outlines[DATED[name][0]].intersection(inside))}
                                  for name, label, note in (('san-pietro-martire', 'San Pietro Martire', REBUILDING['san-pietro-martire']),
                                                            ('santa-maria-degli-angeli', 'Santa Maria degli Angeli', REBUILDING['santa-maria-degli-angeli']))]
        entry['surfaces'].extend(gardens)
    OUTPUT.write_text(dump(data))
    counts = {decision: sum(row['decision'] == decision for row in checked.values()) for decision in ('carried', 'disputed', 'absent')}
    (OUTPUT.parent / 'murano-1997.json').write_text(json.dumps({
        'method': 'research/notes/city/islands-murano.md#1997',
        'note': {'en': f'Each Today outline of Murano against the CTR raster of 1994 (element 128093), read through the regional WMS at 0.39 m a pixel as one mosaic. inside is the share of ink within the outline shrunk by 0.8 m, edge the share within 0.6 m of its edge. An outline is carried to 1997 at C with at least {CTR_INSIDE:.0%} inside, the raster’s hatching, which a single line crossing it does not reach; below {CTR_EMPTY:.0%} inside and {CTR_EDGE:.0%} along its edge the raster draws nothing there and it is absent; anything between is disputed and held.',
                 'it': f'Ogni sagoma odierna di Murano confrontata con il raster CTR del 1994 (elemento 128093), letto dal WMS regionale a 0,39 m per pixel come un unico mosaico. inside è la quota d’inchiostro entro la sagoma ristretta di 0,8 m, edge entro 0,6 m dal suo bordo. Una sagoma è riportata al 1997 con grado C con almeno il {CTR_INSIDE:.0%} all’interno, il tratteggio del raster, che una singola linea che la attraversa non raggiunge; sotto il {CTR_EMPTY:.0%} all’interno e il {CTR_EDGE:.0%} lungo il bordo il raster non vi disegna nulla ed è assente; ogni caso intermedio è controverso e resta in sospeso.'},
        'counts': counts, 'outlines': dict(sorted(checked.items()))}, ensure_ascii=False, indent=1) + '\n')
    print(json.dumps(dict(fit=record, planBlocksM2=round(plan.area), bankBlocksM2=round(banks.area), check1994=counts,
                          sanMattiaM2=round(san_mattia.area), serenellaM2=round(serenella.area), outlines=len(stock)), indent=1))


if __name__ == '__main__':
    main()
