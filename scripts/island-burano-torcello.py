"""The block groups of the Burano–Torcello island area (research/notes/city/islands-burano-torcello.md).

Writes the `blockGroups` of research/data/islands/burano-torcello.json, keeping everything else in it, which is written
by hand: each edition's kept outlines, surfaces, landmark states, grades, sources and notes, and the site clearances.

- 1846 to 1913: Burano's built land at block scale. Paoletti (1837, p. 128) and Venezia e le sue lagune (1847, p. 507)
  call the tongue of land on which Burano sits, divided by a canal, crammed with buildings. No plan of the island of
  those dates is open, so the group is today's blocks between Burano's canals, fondamente and calli, less today's
  parks, gardens and pitches, which no source places, with the edges those blocks front. The bake renders it as row
  units along that frontage.
- c. 1729: the same blocks, carried back on Paoletti's statement that Burano always remained very populous; and on
  Mazzorbo the row of houses on the water of the Tironi–Sandi view of about 1779, on the south bank of the Canale di
  Mazzorbo east of Santa Caterina's convent.
- 1500: none; the woodcut draws the islands only at the horizon. Mazzorbo from 1846 and Torcello in every edition:
  none; the accounts give scattered houses and orchards, and a few damaged buildings on Torcello's square, without
  positions.

uv run --python 3.13 --with 'shapely==2.2.0' --with numpy --with mapbox-vector-tile python scripts/island-burano-torcello.py
"""

import gzip
import json
from pathlib import Path
import re
import sys

import mapbox_vector_tile
import numpy as np
from shapely import line_merge, make_valid, set_precision, transform, union_all
from shapely.geometry import Point, box, shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from period_city.islands import ROW_DEPTH, area_polygons, geographic, project  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'research' / 'data' / 'islands' / 'burano-torcello.json'
STOCK = ROOT / 'research' / 'data' / 'period-city' / 'island-stock.geojson.gz'
# The pinned OpenStreetMap z14 tiles over Burano and Mazzorbo.
TILES = ((8756, 5862), (8757, 5862), (8756, 5861), (8757, 5861))
# Streets narrower than this many metres either side of their centre line part today's blocks.
STREET = 1.0
# Today's open ground, which no source of 1729 to 1913 places a house on.
OPEN_LANDCOVER = {'grass', 'farmland', 'wood', 'wetland'}
OPEN_LANDUSE = {'pitch', 'cemetery'}
# Mazzorbo's row of houses on the water in the view of about 1779: the south bank of the Canale di Mazzorbo from east of
# Santa Caterina's convent, whose walled garden the view draws at the water, to the 1930s houses by the bridge to Burano
# (research/data/islands/burano-torcello-events.json, bt-mazzorbo-1930s-houses), in the bake's metric frame.
MAZZORBO_ROW = box(5960, 6200, 6250, 6500)
SOURCES = {
    'paoletti': ('paoletti-1837-mazzorbo-burano', 'Paoletti, Il fiore di Venezia, vol. I (1837), pp. 127–128',
                 'https://archive.org/details/ilfioredivenezia01paol/page/n152/mode/2up'),
    'lagune': ('venezia-e-le-sue-lagune-1847-burano', 'Venezia e le sue lagune (1847), vol. II, part 2, pp. 507–509',
               'https://archive.org/details/veneziaelesuelag22corr/page/n538/mode/2up'),
    'molmenti': ('molmenti-mantovani-1904-burano', 'Molmenti and Mantovani, Le isole della laguna veneta (1904), Mazzorbo – Burano',
                 'https://archive.org/details/leisoledellalagu08molmuoft/page/n113/mode/2up'),
    'rio-di-mezzo': ('burano-rio-di-mezzo-1904', 'Burano – Rio di Mezzo (photograph in Le isole della laguna veneta, 1904)',
                     'https://commons.wikimedia.org/wiki/File:Le_isole_della_laguna_veneta_(1904)_(14595969277).jpg'),
    'tironi': ('tironi-sandi-mazzorbo', 'Antonio Sandi after Francesco Tironi, Mazzorbo (about 1779)',
               'https://commons.wikimedia.org/wiki/File:Antonio_Sandi,_Mazzorbo,_incisione_tratta_da_disegno_di_Francesco_Tironi.jpg'),
    'osm': ('osm-copyright', 'OpenStreetMap contributors, ODbL 1.0', 'https://www.openstreetmap.org/copyright'),
}
BURANO_EXTENT = {
    'en': 'Paoletti (1837) and Venezia e le sue lagune (1847) call the tongue of land on which Burano sits, divided by a canal, crammed with buildings, and give the island almost 8,000 inhabitants in 1837. Neither gives a plan, and no plan of the island of these dates is open, so the group is today’s blocks between Burano’s canals, fondamente and calli in the pinned OpenStreetMap tiles, less today’s parks, gardens and pitches, which no source places a house on. When Burano’s built land reached today’s extent is not established, so the extent is C.',
    'it': 'Paoletti (1837) e Venezia e le sue lagune (1847) dicono la lingua di terra su cui siede Burano, divisa da un canale, gremita di fabbriche, e nel 1837 l’isola conta quasi 8.000 abitanti. Nessuno dei due dà una pianta, e non c’è una pianta aperta dell’isola di queste date, perciò il gruppo è formato dagli isolati odierni fra i canali, le fondamente e le calli di Burano nelle tessere OpenStreetMap fissate, meno i parchi, gli orti e i campi da gioco odierni, su cui nessuna fonte pone case. Non è accertato quando il costruito di Burano raggiunse l’estensione odierna, perciò l’estensione ha grado C.',
}
BLOCK_TEXT = {
    'burano': ({'en': f'{BURANO_EXTENT["en"]} The 1904 photographs of the Rio di Mezzo, the Piazzetta and the Rio dei Cappuccini show houses of two and three storeys under tiled pitched roofs, so the houses are three storeys, give or take one, from type (C).',
                'it': f'{BURANO_EXTENT["it"]} Le fotografie del 1904 del Rio di Mezzo, della Piazzetta e del Rio dei Cappuccini mostrano case di due e tre piani sotto tetti a falde di coppi, perciò le case hanno tre piani, uno in più o in meno, per tipo (C).'},
               ('paoletti', 'lagune', 'molmenti', 'rio-di-mezzo', 'osm')),
    'burano-1729': ({'en': f'{BURANO_EXTENT["en"]} No view or plan shows Burano about 1729; the extent is carried back from 1837 on Paoletti’s statement that Burano, though not large, always remained very populous, with no change to the island recorded in between (C). The convents of San Mauro, San Vito and the Cappuccine stood within it at positions not established, and are not drawn. No source gives the houses’ storeys at this date, so the three storeys are a placeholder.',
                     'it': f'{BURANO_EXTENT["it"]} Nessuna veduta o pianta mostra Burano verso il 1729; l’estensione è riportata indietro dal 1837 sull’affermazione di Paoletti che Burano, benché non molto estesa, si conservò sempre popolatissima, senza alcun cambiamento dell’isola registrato nel frattempo (C). I monasteri di San Mauro, San Vito e delle Cappuccine sorgevano al suo interno in posizioni non accertate e non sono disegnati. Nessuna fonte dà i piani delle case a questa data, perciò i tre piani sono provvisori.'},
                    ('paoletti', 'lagune', 'osm')),
    'mazzorbo': ({'en': 'The Tironi–Sandi view of Mazzorbo, of about 1779, draws a row of low houses with tall chimneys on the water of a canal, beyond the domed bell tower of Santa Caterina and the walled garden of its convent. The view is not fitted. Its viewpoint, looking along the Canale di Mazzorbo with Santa Caterina on the right, puts the row on the canal’s south bank east of the convent, where today’s fondamenta runs to the 1930s houses by the bridge to Burano, so its position is C. The row is B at the view’s date and is carried back to about 1729 at C; the two storeys are the view’s, from type.',
                  'it': 'La veduta Tironi–Sandi di Mazzorbo, del 1779 circa, disegna una fila di case basse con alti camini sull’acqua di un canale, oltre il campanile a cupola di Santa Caterina e l’orto murato del suo monastero. La veduta non è adattata. Il punto di vista, lungo il canale di Mazzorbo con Santa Caterina a destra, pone la fila sulla riva sud del canale a est del monastero, dove corre la fondamenta odierna fino alle case degli anni Trenta presso il ponte per Burano, perciò la posizione ha grado C. La fila è B alla data della veduta ed è riportata al 1729 circa con grado C; i due piani sono quelli della veduta, per tipo.'},
                 ('tironi', 'paoletti', 'osm')),
}
GRADES = {
    'burano': {'position': 'C', 'footprint': 'C', 'height': 'C', 'roof': 'C', 'appearance': 'C', 'date': 'C'},
    'burano-1729': {'position': 'C', 'footprint': 'C', 'height': 'D', 'roof': 'D', 'appearance': 'C', 'date': 'C'},
    'mazzorbo': {'position': 'C', 'footprint': 'C', 'height': 'C', 'roof': 'C', 'appearance': 'C', 'date': 'C'},
}


def modern_layer(name):
    """The features of a layer of the pinned OpenStreetMap z14 tiles over Burano and Mazzorbo, in the metric frame."""
    rows = []
    for x, y in TILES:
        layer = mapbox_vector_tile.decode((ROOT / f'public/modern/14/{x}/{y}.pbf').read_bytes()).get(name, {})
        for item in layer.get('features', []):
            def metric(points, x=x, y=y):
                lon = (x + points[:, 0] / 4096) / 2 ** 14 * 360 - 180
                lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + 1 - points[:, 1] / 4096) / 2 ** 14))))
                return np.c_[(lon - 12.33) * 78100, (lat - 45.43) * 111100]
            rows.append((item['properties'], make_valid(transform(shape(item['geometry']), metric))))
    return rows


def island(lon, lat):
    """The registered polygon of the island that holds a point."""
    point = project(Point(lon, lat))
    return next(polygon for polygon in area_polygons()['burano-torcello'] if polygon.covers(point))


def parts(geometry, least=40):
    """The polygons of a geometry of at least `least` square metres."""
    return union_all([part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'Polygon' and part.area >= least])


def geojson(geometry):
    """A metric polygon as a GeoJSON MultiPolygon in longitude and latitude on a six-decimal grid, kept valid on it."""
    snapped = set_precision(transform(geometry, lambda points: np.c_[geographic(points[:, 0], points[:, 1])]), 1e-6)
    polygons = [part for part in getattr(snapped, 'geoms', [snapped]) if part.geom_type == 'Polygon' and not part.is_empty]
    value = {'type': 'MultiPolygon', 'coordinates': [[[[round(x, 6), round(y, 6)] for x, y in ring.coords]
                                                      for ring in (polygon.exterior, *polygon.interiors)] for polygon in polygons]}
    assert project(shape(value)).is_valid
    return value


def lines(geometry):
    """A metric line geometry as a GeoJSON MultiLineString in longitude and latitude, rounded to six decimals."""
    pieces = [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'LineString' and part.length >= 3]
    return {'type': 'MultiLineString', 'coordinates': [[[round(x, 6), round(y, 6)] for x, y in (geographic(*point) for point in part.coords)]
                                                       for part in pieces]}


def frontage(group, blocks):
    """The edges of a group that lie on today's blocks' edges, so face a canal, calle, campo or the lagoon, and not those
    that today's open ground or a dated building cuts through a block."""
    edges = group.boundary.intersection(blocks.boundary.buffer(STREET))
    edges = line_merge(edges) if edges.geom_type == 'MultiLineString' else edges
    return edges.simplify(0.5)


def dump(data):
    """The input as it is written by hand, two spaces deep with each coordinate pair on one line, and each block group's
    geometry and frontage on one line, so the file stays readable and small."""
    compact = []

    def placeholder(value, inside=False):
        if inside and isinstance(value, dict) and value.get('type') in ('MultiPolygon', 'MultiLineString'):
            compact.append(json.dumps(value, separators=(',', ':')))
            return f'@geometry{len(compact) - 1}@'
        if isinstance(value, dict):
            return {key: placeholder(item, inside or key == 'blockGroups') for key, item in value.items()}
        if isinstance(value, list):
            return [placeholder(item, inside) for item in value]
        return value

    text = json.dumps(placeholder(data), ensure_ascii=False, indent=2) + '\n'
    text = re.sub(r'\[\n\s+(-?[\d.]+),\n\s+(-?[\d.]+)\n\s+\]', r'[\1, \2]', text)
    for index, geometry in enumerate(compact):
        text = text.replace(f'"@geometry{index}@"', geometry)
    return text


def group(identifier, kind, land, front, storeys):
    note, keys = BLOCK_TEXT[kind]
    return {'id': identifier, 'geometry': geojson(land), 'frontage': lines(front), 'storeys': storeys, 'type': 'casa',
            'grades': GRADES[kind], 'sources': [dict(zip(('id', 'title', 'url'), SOURCES[key])) for key in keys], 'note': note}


def main():
    data = json.loads(OUTPUT.read_text())
    burano = island(12.4170, 45.4855)
    mazzorbo = island(12.4085, 45.4855)
    water = union_all([geometry for _, geometry in modern_layer('water')])
    streets = union_all([geometry.buffer(STREET) if geometry.geom_type.endswith('LineString') else geometry
                         for props, geometry in modern_layer('transportation') if props.get('class') in ('path', 'service', 'track', 'bridge')])
    open_ground = union_all([geometry for props, geometry in modern_layer('landcover') if props.get('class') in OPEN_LANDCOVER] +
                            [geometry for props, geometry in modern_layer('landuse') if props.get('class') in OPEN_LANDUSE])
    # The detailed sites' models and the dated buildings the input keeps draw their own walls, so no group stands on them.
    sites = union_all([make_valid(project(shape(site['clearance']))) for site in data['sites'].values()])
    with gzip.open(STOCK, 'rt') as source:
        outlines = {item['properties']['id']: make_valid(project(shape(item['geometry']))) for item in json.load(source)['features']
                    if item['properties']['area'] == 'burano-torcello'}
    kept = union_all([outlines[identifier].buffer(0.3) for entry in data['editions'].values() if entry.get('builtExtent') is None
                      for identifier in entry.get('keep', [])])
    taken = union_all([sites, kept])

    blocks = burano.difference(water).difference(streets)
    # A margin round them keeps the six-decimal rounding of the geometry off them.
    clear = taken.buffer(0.25)
    built = parts(parts(blocks.difference(open_ground).difference(taken)).simplify(1).intersection(burano.buffer(-0.5)).difference(clear))
    burano_front = frontage(built, blocks)

    shore = mazzorbo.boundary.intersection(water.buffer(2)).intersection(MAZZORBO_ROW)
    shore = line_merge(shore) if shore.geom_type == 'MultiLineString' else shore
    row = parts(mazzorbo.intersection(shore.buffer(ROW_DEPTH, cap_style='flat')).intersection(MAZZORBO_ROW).simplify(0.5)
                .intersection(mazzorbo.buffer(-0.5)).difference(clear))
    row_front = row.boundary.intersection(shore.buffer(STREET)).simplify(0.5)

    for era, entry in data['editions'].items():
        entry.pop('blockGroups', None)
        groups = []
        if era == 'c1729':
            groups = [group('burano-blocks', 'burano-1729', built, burano_front, 3),
                      group('mazzorbo-canal-row', 'mazzorbo', row, row_front, 2)]
        elif era in ('1846', 'c1863', 'c1886', '1913'):
            groups = [group('burano-blocks', 'burano', built, burano_front, 3)]
        if groups:
            # The groups follow the landmark states, before the grades, as the schema lists them.
            ordered = {}
            for key, value in entry.items():
                if key == 'grades':
                    ordered['blockGroups'] = groups
                ordered[key] = value
            entry.clear()
            entry.update(ordered)
    OUTPUT.write_text(dump(data))
    print(json.dumps(dict(buranoM2=round(built.area), buranoParts=len(getattr(built, 'geoms', [built])),
                          buranoFrontageM=round(burano_front.length), buranoLandM2=round(burano.area),
                          mazzorboRowM2=round(row.area), mazzorboFrontageM=round(row_front.length)), indent=1))


if __name__ == '__main__':
    main()
