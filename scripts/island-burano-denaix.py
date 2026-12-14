"""Burano's ordinary houses from Denaix's survey of 1809–1811 (research/notes/registers/islands-burano-torcello.md#denaixs-survey-of-18091811).

Sheet 13 of Augusto Denaix's military survey of the lagoon (Università di Padova, Phaidra o:329315) holds a plan of
Burano, Mazzorbo and Torcello. Its scan states CC BY-NC-SA 4.0 and the owner has not decided whether the atlas may trace
from it, so it is a presence check only, as on the Lido: nothing of the sheet's own geometry is copied. Each of today's
blocks of Burano, between its streets and canals, is read on the sheet through an affine fit to the canals and San
Martino, as built (house parcels), mixed (house parcels beside ground that reaches an edge, or unresolved), garden (gardens,
orchards, fields and convent grounds) or open (boatyards, battery ground and bare shore). The built blocks form one
block group, which replaces the conjectural canal rows in c. 1729, carried back, and in 1846, c. 1863, c. 1886 and 1913,
carried forward. The mixed blocks are held open, because the bake fronts a whole block. c. 1600 reverts the group to
1500's conjectural rows (research/data/period-city/c1600-build.json).

uv run --python 3.13 --with 'shapely==2.2.0' --with numpy --with mapbox-vector-tile --with pyproj==3.8.0 \
  python scripts/island-burano-denaix.py
"""

import json
import math
from pathlib import Path
import sys

import mapbox_vector_tile
import numpy as np
from shapely import make_valid, transform, union_all
from shapely.geometry import Point, box, shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from period_city.islands import area_polygons, geographic  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / 'research' / 'data' / 'islands' / 'burano-torcello.json'
# Sheet pixels of the full scan (10,377 × 7,524) against the bake's metric frame: canal mouths and junctions read on the
# OpenStreetMap water of public/modern/14, and San Martino at the centre of its site clearance.
CONTROLS = {
    'pontinello-north-mouth': ((3777, 5075), (6864, 6370)),
    'pontinello-junction': ((3750, 5425), (6825, 6205)),
    'arch-canal-zuecca-junction': ((3344, 5462), (6675, 6162)),
    'san-martino': ((3930, 5835), (6931, 6014)),
    'east-canal-bend': ((4227, 5669), (7072, 6090)),
    'zuecca-south-mouth': ((3775, 6037), (6860, 5917)),
}
# Burano's island and the box its blocks are read in, in the metric frame.
SAN_MARTINO = (6931, 6014)
FRAME = (6450, 5880, 7200, 6450)
STREET = 1.0
CANAL = 12
SMALLEST = 40
# The reading of each of today's blocks on the sheet, by a point inside the block (its representative point).
READING = {
    'built': [
        (6827.7, 6358.1), (6967.0, 6335.5), (6953.0, 6333.3), (6849.4, 6328.1), (6829.8, 6328.0), (6803.8, 6317.3),
        (6970.6, 6312.3), (6730.9, 6309.8), (6921.7, 6308.5), (6895.0, 6301.9), (6990.6, 6296.7), (6970.9, 6294.1),
        (6900.9, 6286.3), (6943.9, 6285.9), (6965.1, 6276.2), (6891.4, 6272.9), (6913.4, 6268.4), (6737.8, 6268.3),
        (6996.3, 6266.9), (7038.0, 6266.0), (6856.7, 6264.8), (6965.0, 6256.2), (6701.2, 6251.1), (6681.1, 6246.7),
        (6837.8, 6229.2), (6668.9, 6221.9), (6802.5, 6220.0), (6655.5, 6203.5), (6758.3, 6203.3), (6706.1, 6202.8),
        (6722.3, 6197.6), (6897.1, 6195.1), (6738.9, 6193.8), (6869.0, 6191.0), (6662.7, 6189.2), (6678.0, 6185.4),
        (6698.9, 6183.8), (6699.9, 6167.1), (6898.1, 6163.0), (6689.9, 6161.5), (6770.5, 6156.1), (6721.3, 6146.9),
        (6694.9, 6138.0), (6715.1, 6132.7), (6626.5, 6125.8), (6650.0, 6125.8), (6700.2, 6119.5), (6830.1, 6118.9),
        (6711.3, 6111.7), (6690.1, 6108.4), (7088.6, 6081.2), (7038.6, 6077.5), (6739.7, 6076.4), (7048.1, 6075.2),
        (6786.6, 6074.6), (7004.6, 6074.1), (7073.6, 6069.8), (7060.6, 6068.2), (6991.8, 6064.9), (6749.0, 6064.1),
        (7044.9, 6062.6), (6768.1, 6059.8), (6722.8, 6054.2), (7053.0, 6051.0), (6733.8, 6048.9), (7033.8, 6046.1),
        (6750.8, 6044.9), (7005.1, 6035.6), (6728.3, 6030.6), (7039.9, 6029.3), (7018.2, 6028.4), (6997.5, 6028.2),
        (6775.3, 6026.5), (6749.7, 6024.5), (6827.9, 6020.9), (7016.8, 6018.2), (6734.8, 6012.3), (6844.1, 6010.3),
        (6864.7, 6006.8), (6844.5, 5992.6), (6872.6, 5988.6), (6738.0, 5986.4), (6861.7, 5964.8), (6883.6, 5963.7),
        (6908.7, 5935.6),
    ],
    # Blocks where the sheet draws houses beside gardens, fields, the convent garden, yards or open shore that reach a
    # street, canal or the shore, or where the reading at an edge is unresolved within the fit's error. The bake fronts a
    # whole block, so these are held open until their frontages are read edge by edge.
    'mixed': [
        (6845.0, 6357.2), (6893.0, 6315.6), (6776.5, 6314.5), (6941.1, 6314.5), (7005.6, 6297.5), (7030.2, 6279.6),
        (6828.7, 6265.2), (6779.6, 6263.8), (6657.0, 6254.1), (6795.5, 6183.1), (6636.0, 6151.9), (6802.2, 6149.3),
        (6946.7, 6134.9), (6735.2, 6133.2), (6773.4, 6115.9), (6689.9, 6088.5), (6841.4, 6069.3), (7011.8, 6007.5),
        (6821.0, 5959.9), (6803.1, 5943.9),
    ],
    'garden': [
        (6590.4, 6355.7), (6786.0, 6354.1), (6733.6, 6350.2), (6582.2, 6321.9), (6657.6, 6318.5), (6750.9, 6309.7),
        (6548.7, 6291.9), (7046.7, 6286.5), (6588.7, 6284.5), (6509.0, 6249.0), (6618.5, 6247.1), (6947.3, 6229.9),
        (7081.7, 6217.4), (7061.4, 6212.3), (7100.5, 6209.4), (6976.1, 6207.8), (7110.8, 6151.1), (7132.5, 6133.5),
        (7043.0, 6131.4), (7099.0, 6130.6), (7097.0, 6112.3), (7110.6, 6090.1), (6633.1, 6080.2), (7099.9, 6039.2),
        (7081.6, 6037.1), (7070.1, 6034.3), (6661.9, 6033.6), (7058.9, 6025.3), (6710.3, 6018.4), (7049.8, 6010.4),
        (6982.0, 5984.7), (6752.2, 5971.3), (6954.8, 5943.2), (6958.9, 5925.7),
    ],
    'open': [
        (6661.2, 6388.2), (6613.4, 6380.6), (6606.8, 6373.8), (6693.9, 6355.2), (6903.2, 6341.0), (6860.1, 6325.8),
        (7073.3, 6135.3), (6609.6, 6130.3), (7132.8, 6094.2), (7125.5, 6073.4), (7109.3, 6063.8), (7102.0, 6022.4),
        (6988.7, 6008.5), (6736.5, 5970.4), (6877.1, 5933.9),
    ],
    # San Martino's block, which the landmark model and its site clearance hold.
    'site': [(6924.6, 5997.8)],
}
GROUP = 'denaix-blocks'
REPLACES = {'c1729': 'parish-rows', '1846': 'canal-rows', 'c1863': 'canal-rows', 'c1886': 'canal-rows', '1913': 'canal-rows'}
GRADES = {'position': 'C', 'footprint': 'C', 'height': 'D', 'roof': 'D', 'appearance': 'D', 'date': 'C'}
DENAIX = {'id': 'denaix-sheet-13-burano', 'title': 'Denaix, Carta topografica idrografica militare della Laguna di Venezia (1809–1811), sheet 13: Burano, Torcello e Mazzorbo, Università di Padova, Phaidra',
          'url': 'https://phaidra.unipd.it/detail/o:329315'}
PAOLETTI = {'id': 'burano-torcello-il-fiore-di-venezia-vol-i-pp-127-128-mazzorbo-and-burano', 'title': 'Paoletti, Il fiore di Venezia, vol. I (1837), pp. 127–128 (Mazzorbo and Burano)',
            'url': 'https://archive.org/details/ilfioredivenezia01paol/page/n152/mode/2up'}
GUIDE = {'id': 'burano-torcello-venezia-e-le-sue-lagune-vol-ii-part-2-pp-507-509-burano-mazzorbo-torcello', 'title': 'Venezia e le sue lagune, vol. II, part 2, pp. 507–509 (Burano, Mazzorbo, Torcello)',
         'url': 'https://archive.org/details/veneziaelesuelag22corr/page/n538/mode/2up'}
OSM = {'id': 'osm-copyright', 'title': 'OpenStreetMap contributors, ODbL 1.0', 'url': 'https://www.openstreetmap.org/copyright'}
MOLMENTI = {'id': 'burano-torcello-le-isole-della-laguna-veneta-chapter-mazzorbo-burano',
            'title': 'Molmenti e Mantovani, Le isole della laguna veneta (1904), chapter “Mazzorbo – Burano”',
            'url': 'https://archive.org/details/leisoledellalagu08molmuoft/page/n113/mode/2up'}
# In 1913 the block at the canal end of the Corte dei Vigneri, whose fronts F. Trombini's photograph of 1904 shows with two
# and three storeys (Molmenti and Mantovani, p. 111), is a group of its own at three storeys, so no unit there has one.
VIGNERI = (6722.3, 6197.6)
VIGNERI_GROUP = 'corte-dei-vigneri'
VIGNERI_NOTE = {
    'en': 'The block at the canal end of the Corte dei Vigneri, one of the blocks Denaix’s survey of 1809–1811 draws built. F. Trombini’s photograph of the court, published in 1904 (Molmenti and Mantovani, p. 111), shows its canal-end fronts. On the west, the house at the corner of the court has two storeys, a tall outer chimney stack, a ground-floor door and a shuttered upper window, and a front farther left shows three storeys of windows. On the east are houses with chimneys and ground-floor doors, their upper walls and roofs partly cropped or hidden. Where visible, the fronts are plastered with shuttered windows, and the roofs pitched and tiled. So its rows take three storeys, one more or one fewer, carried to 1913 at C, under pitched roofs with the row-house façade. The fronts’ own eaves and the placement of their doors and windows are held: today’s survey draws each side of the court as one outline, 70 m and 45 m long, so the photographed houses cannot be told apart on it, and island walls take their type’s façade.',
    'it': 'L’isolato allo sbocco sul canale della corte dei Vigneri, uno di quelli che il rilievo di Denaix del 1809–1811 disegna costruiti. La fotografia della corte di F. Trombini, pubblicata nel 1904 (Molmenti e Mantovani, p. 111), ne mostra i fronti verso il canale. A ovest, la casa all’angolo della corte ha due piani, un alto camino esterno, una porta al pianterreno e una finestra con imposte al piano superiore, e un fronte più a sinistra mostra tre piani di finestre. A est vi sono case con camini e porte al pianterreno, con i muri superiori e i tetti in parte tagliati o nascosti. Dove si vedono, i fronti sono intonacati con finestre con imposte, e i tetti a falde in coppi. Perciò le sue file hanno tre piani, uno in più o in meno, riportati al 1913 con grado C, sotto tetti a falde con la facciata della casa a schiera. Le gronde e la disposizione di porte e finestre dei singoli fronti sono tenute in sospeso: il rilievo odierno disegna ciascun lato della corte come un’unica sagoma, lunga 70 m e 45 m, perciò le case fotografate non vi si distinguono, e i muri delle isole prendono la facciata del loro tipo.'}


def note(direction, fit):
    """The group's bilingual note, for the editions it is carried back to or forward to."""
    method = (f'Augusto Denaix’s military survey of the lagoon, carried out in 1809–1811, draws Burano on sheet 13 with its houses as '
              f'parcels along the canals and streets, and gardens, orchards, fields, boatyards and batteries round its edge. Each of '
              f'today’s blocks between streets and canals is read on the sheet, fitted to the canals and San Martino over '
              f'{fit["points"]} points (held out one at a time, a median {fit["heldOutMedian"]:.0f} m and at most {fit["heldOutMax"]:.0f} m '
              f'from their place). The blocks it draws built form this group; gardens, fields and yards stay open, and so do blocks whose gardens reach a '
              f'street, canal or the shore, because the group fronts whole blocks. The sheet is '
              f'used as a presence check, so the group follows today’s block edges, not the survey’s own.')
    metodo = (f'Il rilievo militare della laguna di Augusto Denaix, eseguito nel 1809–1811, disegna Burano nel foglio 13 con le case '
              f'come particelle lungo canali e calli, e orti, frutteti, campi, cantieri e batterie lungo i margini. Ogni isolato '
              f'odierno fra calli e canali è letto sul foglio, adattato ai canali e a San Martino su {fit["points"]} punti (esclusi uno '
              f'alla volta, cadono in mediana a {fit["heldOutMedian"]:.0f} m e al massimo a {fit["heldOutMax"]:.0f} m dalla loro '
              f'posizione). Gli isolati che disegna costruiti formano questo gruppo; orti, campi e cortili restano liberi, come gli isolati i cui '
              f'orti raggiungono una calle, un canale o la riva, perché il gruppo occupa i fronti di isolati interi. Il foglio '
              f'serve come verifica di presenza, perciò il gruppo segue i margini degli isolati odierni, non quelli del rilievo.')
    if direction == 'back':
        return {'en': f'{method} No dated change between about 1729 and 1810 is recorded in these blocks, so they are carried back at C. Paoletti calls the island always very populous. The two storeys are nominal.',
                'it': f'{metodo} Nessun cambiamento datato fra il 1729 circa e il 1810 è registrato in questi isolati, perciò sono riportati indietro con grado C. Paoletti dice l’isola sempre popolatissima. I due piani sono nominali.'}
    return {'en': f'{method} No dated growth after 1810 is recorded, so the evidenced core of 1809–1811 is carried forward at C, as the 1837 and 1847 accounts of a crowded island allow; how far building spread after 1810 is unresolved, and the blocks the sheet draws unbuilt stay open. The two storeys are nominal.',
            'it': f'{metodo} Nessuna crescita datata dopo il 1810 è registrata, perciò il nucleo documentato del 1809–1811 è riportato avanti con grado C, come consentono le descrizioni del 1837 e del 1847 di un’isola gremita; quanto l’abitato si estese dopo il 1810 non è accertato, e gli isolati che il foglio disegna non costruiti restano liberi. I due piani sono nominali.'}


def fit():
    """The affine fit from sheet pixels to the metric frame, with each point held out in turn."""
    sheet = np.array([pixel for pixel, _ in CONTROLS.values()], float)
    frame = np.array([metric for _, metric in CONTROLS.values()], float)

    def solve(rows):
        coefficients, *_ = np.linalg.lstsq(np.c_[sheet[rows], np.ones(len(rows))], frame[rows], rcond=None)
        return coefficients

    every = list(range(len(sheet)))
    residuals = np.linalg.norm(np.c_[sheet, np.ones(len(sheet))] @ solve(every) - frame, axis=1)
    held = [float(np.linalg.norm(np.r_[sheet[i], 1] @ solve([j for j in every if j != i]) - frame[i])) for i in every]
    return dict(points=len(sheet), rms=round(float(np.sqrt((residuals ** 2).mean())), 1), heldOutMedian=round(float(np.median(held)), 1),
                heldOutP90=round(float(np.percentile(held, 90)), 1), heldOutMax=round(max(held), 1))


def modern_layer(name):
    """A layer of the pinned OpenStreetMap z14 tiles over the frame, in the metric frame."""
    def tile_x(lon):
        return int((lon + 180) / 360 * 2 ** 14)

    def tile_y(lat):
        return int((1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * 2 ** 14)
    (west, south), (east, north) = geographic(*FRAME[:2]), geographic(*FRAME[2:])
    rows = []
    for x in range(tile_x(west), tile_x(east) + 1):
        for y in range(tile_y(north), tile_y(south) + 1):
            for item in mapbox_vector_tile.decode((ROOT / f'public/modern/14/{x}/{y}.pbf').read_bytes()).get(name, {}).get('features', []):
                def metric(points, x=x, y=y):
                    lon = (x + points[:, 0] / 4096) / 2 ** 14 * 360 - 180
                    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + 1 - points[:, 1] / 4096) / 2 ** 14))))
                    return np.c_[(lon - 12.33) * 78100, (lat - 45.43) * 111100]
                rows.append((item['properties'], make_valid(transform(shape(item['geometry']), metric))))
    return rows


def burano_blocks():
    """Today's blocks of Burano: the island's ground less its water and a band along each street, in parts of 40 m² or more."""
    water = union_all([geometry for _, geometry in modern_layer('water')])
    land = union_all(area_polygons()['burano-torcello']).intersection(box(*FRAME)).difference(water)
    # Burano's canals part it into islets; closing them joins Burano, which the wider channel keeps apart from Mazzorbo.
    closed = land.buffer(CANAL, join_style='mitre')
    island = next(part for part in getattr(closed, 'geoms', [closed]) if part.covers(Point(SAN_MARTINO)))
    streets = union_all([geometry.buffer(STREET) if geometry.geom_type.endswith('LineString') else geometry
                         for props, geometry in modern_layer('transportation') if props.get('class') in ('path', 'service', 'track', 'bridge')])
    blocks = land.intersection(island).difference(streets)
    return [part for part in getattr(blocks, 'geoms', [blocks]) if part.geom_type == 'Polygon' and part.area >= SMALLEST]


def read(blocks):
    """Each block's reading, checking that every block is read once and every reading falls in one block."""
    readings = []
    for block in blocks:
        found = [kind for kind, points in READING.items() for point in points if block.covers(Point(point))]
        if len(found) != 1:
            raise SystemExit(f'block at {block.representative_point().wkt} has readings {found}: read it again on the sheet')
        readings.append(found[0])
    if sum(map(len, READING.values())) != len(blocks):
        raise SystemExit(f'{sum(map(len, READING.values()))} readings for {len(blocks)} blocks: read the sheet again')
    return readings


def geojson(geometry):
    polygons = [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'Polygon' and part.area > 0]
    rounded = [[[[round(x, 7), round(y, 7)] for x, y in (geographic(*point) for point in ring.coords)]
                for ring in (polygon.exterior, *polygon.interiors)] for polygon in polygons]
    return {'type': 'MultiPolygon', 'coordinates': rounded}


def group_text(group):
    """A block group as it sits in the input, eight spaces in, with its geometry on one line."""
    text = json.dumps({**group, 'geometry': '@geometry@'}, ensure_ascii=False, indent=2)
    text = text.replace('"@geometry@"', json.dumps(group['geometry'], separators=(',', ':')))
    return '\n'.join('        ' + line for line in text.split('\n'))


def splice(text, era, old, new):
    """The input text with edition `era`'s block group `old` replaced by `new`, leaving every other line as it is."""
    start = text.index(f'\n    "{era}": {{')
    head = text.index(f'\n        {{\n          "id": "{old}",', start)
    tail = text.index('\n        }', head + 1) + len('\n        }')
    return text[:head + 1] + group_text(new) + text[tail:]


def insert_after(text, era, after, new):
    """The input text with block group `new` placed after edition `era`'s group `after`, or replacing its earlier copy."""
    if any(row['id'] == new['id'] for row in json.loads(text)['editions'][era]['blockGroups']):
        return splice(text, era, new['id'], new)
    start = text.index(f'\n    "{era}": {{')
    head = text.index(f'\n        {{\n          "id": "{after}",', start)
    tail = text.index('\n        }', head + 1) + len('\n        }')
    return text[:tail] + ',\n' + group_text(new) + text[tail:]


def main():
    record = fit()
    blocks = burano_blocks()
    readings = read(blocks)
    built = union_all([block for block, reading in zip(blocks, readings) if reading == 'built']).simplify(0.3)
    vigneri = next(block for block, reading in zip(blocks, readings) if reading == 'built' and block.covers(Point(VIGNERI)))
    rest = union_all([block for block, reading in zip(blocks, readings) if reading == 'built' and block is not vigneri]).simplify(0.3)
    text = INPUT.read_text()
    for era, old in REPLACES.items():
        back = era == 'c1729'
        group = {'id': GROUP, 'geometry': geojson(rest if era == '1913' else built), 'storeys': 2, 'type': 'casa-a-schiera', 'grades': GRADES,
                 'sources': [DENAIX, PAOLETTI, OSM] if back else [DENAIX, PAOLETTI, GUIDE, OSM],
                 'note': note('back' if back else 'forward', record), 'depth': 9}
        current = json.loads(text)['editions'][era]['blockGroups']
        text = splice(text, era, GROUP if any(row['id'] == GROUP for row in current) else old, group)
    text = insert_after(text, '1913', GROUP, {'id': VIGNERI_GROUP, 'geometry': geojson(vigneri.simplify(0.3)), 'storeys': 3, 'type': 'casa-a-schiera',
                                              'grades': {**GRADES, 'height': 'C'}, 'sources': [DENAIX, MOLMENTI, OSM],
                                              'note': VIGNERI_NOTE, 'depth': 9})
    json.loads(text)
    INPUT.write_text(text)
    counts = {kind: sum(reading == kind for reading in readings) for kind in READING}
    areas = {kind: round(sum(block.area for block, reading in zip(blocks, readings) if reading == kind)) for kind in READING}
    print(json.dumps(dict(fit=record, blocks=counts, areaM2=areas, groupM2=round(built.area)), indent=1))


if __name__ == '__main__':
    main()
