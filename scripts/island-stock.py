"""Build the Today stock of the five island production areas (research/notes/city/islands-bake.md).

The pinned OpenFreeMap z14 layer that the city bake reads merges terraced houses into block multipolygons, and on
Burano it holds 228 such parts for 1,060 house numbers. The island stock therefore takes its footprints from the
Regione Veneto building layer (CTRN, 2010 update), a measured survey, and adds the OpenStreetMap outlines that the
survey misses. A building with a dated or printed height takes it first (HEIGHTS). Other heights come from the 2008 MASE
LiDAR where a cell covers the building, then from OpenStreetMap height and storey tags, then from typology rules graded D.
Run with --fetch to refresh the two footprint sources into .cache/.

    uv run --python 3.13 --with 'shapely==2.2.0' --with rasterio python scripts/island-stock.py --fetch --lidar DIR
"""

import argparse
from collections import Counter, defaultdict
import gzip
from io import BytesIO
import json
from pathlib import Path
from statistics import median
import sys
import time
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from shapely import STRtree, make_valid, orient_polygons, set_precision, transform, union_all
from shapely.geometry import LineString, Polygon, mapping, shape
from shapely.ops import polygonize

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from period_city.islands import AREAS, LEVEL_HEIGHT, MIN_AREA, area_owner, area_polygons, geographic, project  # noqa: E402

CACHE = ROOT / '.cache' / 'islands'
OUTPUT = ROOT / 'research' / 'data' / 'period-city' / 'island-stock.geojson.gz'
SUMMARY = ROOT / 'research' / 'data' / 'period-city' / 'island-stock-summary.json'
OVERPASS = 'https://overpass-api.de/api/interpreter'
IDT2 = 'https://idt2-geoserver.regione.veneto.it/geoserver/ows'
CTRN_LAYER = 'rv:edifici_veneto_feb2022'
# An OpenStreetMap outline is added where the survey covers less than this share of it.
SURVEY_COVER = 0.5
# A survey footprint takes the tags of the OpenStreetMap outline that matches it with an intersection over union of
# at least this share.
MATCH = 0.4
STOREY = 3.1
# The share of an OpenStreetMap storey height below which a LiDAR eaves proxy gives way to the storey count.
LIDAR_FLOOR = 0.6
TOWERS = {'tower', 'bell_tower', 'campanile'}
WORSHIP = {'church', 'cathedral', 'chapel', 'basilica', 'religious', 'monastery'}
SMALL = {'hut', 'shed', 'kiosk', 'garage', 'garages', 'roof', 'carport', 'toilets', 'service', 'boathouse',
         'greenhouse', 'cabin', 'container', 'farm_auxiliary'}
INDUSTRIAL = {'industrial', 'warehouse', 'hangar', 'factory', 'manufacture'}
PUBLIC = {'hotel', 'commercial', 'retail', 'school', 'university', 'college', 'kindergarten', 'office', 'hospital',
          'public', 'civic', 'government', 'dormitory'}
# Façade types of src/facade-types.js.
FACADES = {'tower': 'none', 'church': 'none', 'small': 'pavilion', 'industrial': 'industrial', 'public': 'institutional',
           'house': 'casa'}
# The sources of the heights below, with the titles and links of the Lido's dated input (research/data/islands/lido.json).
HEIGHT_SOURCES = {
    'levi-1890-murano': ('Levi, I campanili di Venezia (1890), §151, pp. 95–96, tav. VII O', 'https://archive.org/details/icampanilidivene00levi'),
    'levi-1890': ('Levi, I campanili di Venezia (1890), §§100–101, pp. 72–73', 'https://archive.org/details/icampanilidivene00levi'),
    'nicoletto-2024': ('Nicoletto, L’albergo tra Ottocento e Novecento (Ca’ Foscari, 2024)',
                       'https://unitesi.unive.it/retrieve/090ec1b7-2df9-47e9-9670-9026fbc697ed/tesi%20di%20laurea%20Sofia%20Nicoletto%20874388.pdf'),
    'baedeker-1913-hotels': ('Baedeker, Northern Italy (1913), p. 341', 'https://archive.org/details/northernitalyi00karl/page/341/mode/1up'),
    'osm-islands-2026-12-11': ('OpenStreetMap building outlines, 11 December 2026', 'https://www.openstreetmap.org/copyright'),
}
# Survey outlines on which no roofed building stands Today, by stock ID, with the evidence. The 2010 survey records them,
# but the orthophotos show open ground or trees there, so the build draws no wall (research/notes/city/islands-bake.md).
ABSENT = {
    'island-ctrn-b8d364fe-5910-45b4-b2e5-1f34d7c00a7c': 'The Ottagono Alberoni rampart: tree canopy on the orthophoto of '
    '1994, a roofless pale band running past the outline on those of 2000 and 2006, no clear roof on that of 2012 and bare '
    'ground on that of 2024 (minor-islands-1997-independent.json).',
}
# Survey footprints that took their type from the outline of a church a detailed site's model draws, by stock ID, with
# what is left of them. The model draws the church, so the part beside its plan is another building, such as a portico or
# an annex, and takes no type from that outline: appearance D (research/notes/city/islands-bake.md).
MODEL_REMNANTS = {
    'island-ctrn-e55fecc1-d72b-4b70-b856-4efb5776c127': 'Torcello cathedral: its portico and annexes, beside the cathedral '
    'and Santa Fosca models (burano-torcello-today-independent.json).',
    'island-ctrn-d993b7d3-b36b-4544-a02e-33a29f6fb9ec': 'Santi Maria e Donato, Murano: the part of a footprint typed by the '
    'church outline that is left beside the church model.',
}
# Buildings whose height a dated or printed source gives, or lets be reasoned by type, by stock ID: the height the Lido's
# dated input gives each from 1913 or c. 1729 to 1997, in place of a LiDAR proxy that reads a low part, a storey count
# that conflicts with a dated description, or the storey rule (research/notes/city/islands-bake.md). It comes before
# every measured or typological height, and the wall carries its grade, note and sources.
HEIGHTS = {
    'island-ctrn-b9479446-ec5f-45cc-94c5-f9c72fff1f30': dict(metres=32, apex=46, grade='C', sources=['levi-1890-murano'], note=dict(
        en='Levi (1890, §151) gives the bell tower of San Pietro Martire on Murano an overall height of about 46 m. In plate VII O the square belfry ends about seven tenths of the way up. The model ends the shaft at roughly 32 m and tapers the remaining 14 m to suggest the smaller upper stage and curved cap. The proportions and their survival today are inferred.',
        it='Levi (1890, §151) indica per il campanile di San Pietro Martire a Murano un’altezza complessiva di circa 46 m. Nella tavola VII O la cella quadrata termina a circa sette decimi dell’altezza. Il modello ferma la canna a circa 32 m e rastrema gli ultimi 14 m per suggerire il corpo superiore più stretto e la copertura curva. Le proporzioni e la loro permanenza fino a oggi sono dedotte.')),
    'island-ctrn-c44d9675-c3ae-474c-b8fb-2f3f8648a818': dict(metres=18.6, grade='C', sources=['baedeker-1913-hotels', 'nicoletto-2024'], note=dict(
        en='The Excelsior Palace, built in 1907–1908 to Giovanni Sardi’s design. No source read counts its storeys, so its height is reasoned by type, as in 1913 and 1997: five storeys at the city’s calibrated 3.71 m, like the Hungaria of 1907 and the wings of the Des Bains. The survey outline joins the hotel’s guest range and its lower public rooms, so one height stands for both, and the view-tower is not drawn. The 2008 LiDAR eaves proxy, 6.54 m, reads a courtyard or a low part of the outline.',
        it='L’Excelsior Palace, costruito nel 1907–1908 su progetto di Giovanni Sardi. Nessuna fonte letta ne conta i piani, perciò l’altezza è dedotta dal tipo, come nel 1913 e nel 1997: cinque piani da 3,71 m, l’altezza di piano tarata per la città, come l’Hungaria del 1907 e le ali del Des Bains. La sagoma di rilievo unisce il corpo delle camere e le sale comuni più basse, perciò una sola altezza vale per entrambi, e la torre panoramica non è disegnata. L’indicatore LiDAR di gronda del 2008, 6,54 m, legge una corte o una parte bassa della sagoma.')),
    'island-ctrn-31ff4c39-5c7a-4b2e-a5ab-ff13da9b0345': dict(metres=18.6, grade='C', sources=['nicoletto-2024', 'osm-islands-2026-12-11'], note=dict(
        en='Giovanni Sicher gave the Grand Hotel des Bains its present form in 1924–1926 after the damage of 1916, and Nicoletto describes that form as a central block of six storeys with wings of five. The wings’ five storeys at the city’s calibrated 3.71 m give 18.6 m, as in 1997; the 2008 LiDAR eaves proxy, 6.91 m, reads a low part of the outline. OpenStreetMap tags the outline as a ruin (building=ruins) and gives no height, and no source read records a loss of height since 1997, so the 18.6 m of 1997 stands.',
        it='Giovanni Sicher diede al Grand Hotel des Bains la forma attuale nel 1924–1926 dopo i danni del 1916, e Nicoletto descrive quella forma come un corpo centrale di sei piani con ali di cinque. I cinque piani delle ali da 3,71 m, l’altezza di piano tarata per la città, danno 18,6 m, come nel 1997; l’indicatore LiDAR di gronda del 2008, 6,91 m, legge una parte bassa della sagoma. OpenStreetMap indica la sagoma come rudere (building=ruins) senza un’altezza, e nessuna fonte letta registra una perdita di altezza dal 1997, perciò restano i 18,6 m del 1997.')),
    'island-ctrn-8d90cdac-66cf-41e8-9529-b75a78ca3f83': dict(metres=20, grade='C', sources=['nicoletto-2024', 'osm-islands-2026-12-11'], note=dict(
        en='The Ausonia & Hungaria, opened in 1907. The Gazzettino of 19 March 1906, reported by Nicoletto, describes 130 rooms on five floors, and the Comune objected to the hotel’s height of about 20 m; no source read records a change since, so that height stands, as in 1913 and 1997. OpenStreetMap counts four storeys today, 14.84 m at 3.71 m, an alternative reading that conflicts with the five floors of 1906; the dated description is preferred.',
        it='L’Ausonia & Hungaria, aperto nel 1907. Il Gazzettino del 19 marzo 1906, riportato da Nicoletto, descrive 130 camere su cinque piani, e il Comune si oppose all’altezza dell’albergo, circa 20 m; nessuna fonte letta registra un cambiamento successivo, perciò quell’altezza resta, come nel 1913 e nel 1997. OpenStreetMap conta oggi quattro piani, 14,84 m a 3,71 m, una lettura alternativa in contrasto con i cinque piani del 1906; si preferisce la descrizione datata.')),
    'island-ctrn-945ceb48-5b36-4797-9227-8d904d93b01f': dict(metres=19, grade='C', sources=['levi-1890'], note=dict(
        en='Levi (1890, p. 72) gives Malamocco’s bell tower a height of 19 m and dates it to the seventeenth century, built to replace an older one and thought to be by Tirali. No source read records a change since, so it stands Today at that printed height, as in every edition from c. 1729 to 1997.',
        it='Levi (1890, p. 72) dà al campanile di Malamocco un’altezza di 19 m e lo data al Seicento, eretto in sostituzione di uno più antico e creduto di Tirali. Nessuna fonte letta registra un cambiamento successivo, perciò oggi sorge con quell’altezza stampata, come in ogni edizione dal 1729 circa al 1997.')),
}


def request_json(url, data=None):
    headers = {'User-Agent': 'VeniceOverTime/1.0'}
    for attempt in range(6):
        try:
            with urlopen(Request(url, data=data, headers=headers), timeout=400) as response:
                return json.load(response)
        except Exception as error:  # noqa: BLE001 - public services answer with busy pages and resets
            print(f'retry {attempt + 1}: {error}', file=sys.stderr)
            time.sleep(15 * 2 ** attempt)
    raise RuntimeError(f'No answer from {url}')


def fetch(areas):
    """Refresh the OpenStreetMap buildings and the CTRN footprints of every island outline into .cache/islands/."""
    CACHE.mkdir(parents=True, exist_ok=True)
    parts = []
    for polygon in areas.values():
        for item in polygon:
            outline = transform(item.buffer(80), geographic, interleaved=False).simplify(0.0003)
            coords = ' '.join(f'{y:.5f} {x:.5f}' for x, y in outline.exterior.coords[:-1])
            parts.append(f'way["building"](poly:"{coords}");relation["building"](poly:"{coords}");')
    query = '[out:json][timeout:300];(' + ''.join(parts) + ');out meta geom;'
    osm = request_json(OVERPASS, urlencode({'data': query}).encode())
    (CACHE / 'osm-buildings.json').write_text(json.dumps(osm))
    features = {}
    for polygon in areas.values():
        for item in polygon:
            west, south, east, north = transform(item.buffer(80), geographic, interleaved=False).bounds
            start = 0
            while True:
                page = request_json(f'{IDT2}?' + urlencode(dict(
                    service='WFS', version='2.0.0', request='GetFeature', typeNames=CTRN_LAYER, outputFormat='application/json',
                    srsName='EPSG:4326', count=5000, startIndex=start, sortBy='classid',
                    bbox=f'{south},{west},{north},{east},urn:ogc:def:crs:EPSG::4326')))
                features.update({row['properties']['classid']: row for row in page['features']})
                if len(page['features']) < 5000:
                    break
                start += 5000
    fetched = time.strftime('%Y-%m-%d', time.gmtime())
    (CACHE / 'ctrn-buildings.json').write_text(json.dumps(dict(fetched=fetched, features=list(features.values()))))


def osm_geometry(element):
    if element['type'] == 'way':
        points = [(p['lon'], p['lat']) for p in element.get('geometry', [])]
        return make_valid(Polygon(points)) if len(points) >= 4 and points[0] == points[-1] else Polygon()
    rings = defaultdict(list)
    for member in element.get('members', []):
        if member['role'] in ('outer', 'inner') and len(member.get('geometry', [])) >= 2:
            rings[member['role']].append(LineString([(p['lon'], p['lat']) for p in member['geometry']]))
    outer = union_all(list(polygonize(rings['outer'])))
    return make_valid(outer.difference(union_all(list(polygonize(rings['inner'])))))


def polygons(geometry):
    if geometry.geom_type == 'Polygon':
        return [geometry] if not geometry.is_empty else []
    return [part for item in getattr(geometry, 'geoms', []) for part in polygons(item)]


def osm_class(tags):
    kinds = {tags.get('building'), tags.get('building:part')}
    if kinds & TOWERS or tags.get('man_made') in TOWERS or tags.get('tower:type') == 'bell_tower':
        return 'tower'
    if kinds & WORSHIP or tags.get('amenity') == 'place_of_worship':
        return 'church'
    if kinds & SMALL:
        return 'small'
    if kinds & INDUSTRIAL:
        return 'industrial'
    if kinds & PUBLIC or tags.get('amenity') in ('school', 'hospital', 'townhall', 'police', 'fire_station'):
        return 'public'
    if kinds & {'apartments', 'residential', 'house', 'detached', 'semidetached_house', 'terrace'}:
        return 'house'
    return None


def tagged(value, low, high, unit=False):
    try:
        number = float(str(value).replace('m', '').strip()) if unit else float(value)
    except (TypeError, ValueError):
        return None
    return number if low <= number <= high else None


def membership(areas):
    """The registered island polygons as (area, polygon) pairs and a tree over them. A building belongs to the area whose
    polygons it overlaps most; one that overlaps none, such as a pontoon off the mapped shore, is not island stock."""
    rows = [(area, polygon) for area, items in areas.items() for polygon in items]
    return rows, STRtree([geometry for _, geometry in rows])


def footprints(areas, osm, ctrn):
    """The survey footprints and the OpenStreetMap outlines it misses, each with its area and matched tags."""
    rows, tree = membership(areas)
    survey = []
    for row in ctrn['features']:
        geometry = make_valid(project(shape(row['geometry']).buffer(0) if row['geometry'] else Polygon()))
        geometry = union_all([part for part in polygons(geometry)])
        area = area_owner(geometry, rows, tree) if not geometry.is_empty else None
        if area:
            survey.append(dict(geometry=geometry, area=area, ctrn=row['properties']['classid'],
                               state=row['properties']['edi_stat'], updated=row['properties']['anno_agg']))
    mapped = []
    for element in osm['elements']:
        geometry = make_valid(project(osm_geometry(element)))
        if geometry.is_empty or geometry.area <= 0:
            continue
        area = area_owner(geometry, rows, tree)
        if area:
            mapped.append(dict(geometry=geometry, area=area, ref=f"{element['type']}/{element['id']}",
                               version=element.get('version'), tags=element.get('tags', {})))
    survey_tree = STRtree([row['geometry'] for row in survey])
    mapped_tree = STRtree([row['geometry'] for row in mapped])
    stock = []
    for row in survey:
        geometry = row['geometry']
        best, container = (0, None), None
        for index in mapped_tree.query(geometry, predicate='intersects'):
            other = mapped[index]
            shared = geometry.intersection(other['geometry']).area
            iou = shared / geometry.union(other['geometry']).area
            if iou > best[0]:
                best = (iou, other)
            if shared >= 0.5 * geometry.area and (container is None or other['geometry'].area < container['geometry'].area):
                container = other
        stock.append(dict(row, source='ctrn', iou=round(best[0], 3), match=best[1], container=container))
    covered = union_all([row['geometry'] for row in survey]) if survey else Polygon()
    for row in mapped:
        geometry = row['geometry']
        hits = survey_tree.query(geometry, predicate='intersects')
        cover = sum(geometry.intersection(survey[i]['geometry']).area for i in hits)
        if cover >= SURVEY_COVER * geometry.area:
            continue
        remainder = geometry.difference(covered) if len(hits) else geometry
        for part in polygons(remainder):
            if part.area >= MIN_AREA and not part.buffer(-0.5).is_empty:
                stock.append(dict(geometry=part, area=row['area'], source='osm', iou=None, match=row, container=row))
    return stock, survey, mapped


def lidar_cells(directory):
    """The DSM and DTM pairs in a directory, by MASE cell."""
    import rasterio
    cells = []
    for dsm_path in sorted(Path(directory).glob('veneto_*_DSMFirst.tiff')):
        dtm_path = dsm_path.with_name(dsm_path.name.replace('_DSMFirst', '_DTM'))
        dsm, dtm = rasterio.open(dsm_path), rasterio.open(dtm_path)
        if dsm.transform != dtm.transform or dsm.shape != dtm.shape or str(dsm.crs) != 'EPSG:4326':
            raise ValueError(f'Unaligned LiDAR pair {dsm_path.name}')
        cells.append((dsm_path.name.split('_')[2], dsm, dtm))
    return cells


def lidar_eaves(geometry, cells):
    """The eaves proxy of research/notes/city/veneto-lidar-verification.md: the 20th percentile of DSM minus DTM in the
    band from 0.75 to 2.5 cell widths inside the walls, with at least eight paired cells and 75% of the band valid."""
    import numpy as np
    from rasterio.errors import WindowError
    from rasterio.features import geometry_mask, geometry_window
    span = 2.22  # the larger side of a 0.00002° cell here
    band = geometry.buffer(-span * 0.75).difference(geometry.buffer(-span * 2.5))
    if band.is_empty:
        return None
    native = transform(band, geographic, interleaved=False)
    heights, inside, names = [], 0, []
    for name, dsm, dtm in cells:
        if not native.intersects(Polygon.from_bounds(*dsm.bounds)):
            continue
        try:
            window = geometry_window(dsm, [native])
        except WindowError:
            continue
        top = dsm.read(1, window=window, masked=True)
        ground = dtm.read(1, window=window, masked=True)
        mask = geometry_mask([native], top.shape, dsm.window_transform(window), invert=True)
        valid = mask & ~(np.ma.getmaskarray(top) | np.ma.getmaskarray(ground)) & np.isfinite(top.data) & np.isfinite(ground.data)
        valid &= (top.data > -9000) & (ground.data > -9000)
        inside += int(mask.sum())
        heights.extend((top.data[valid].astype(float) - ground.data[valid]).tolist())
        names.append(name)
    if len(heights) < 8 or len(heights) < 0.75 * inside:
        return None
    return dict(height=round(float(np.percentile(heights, 20)), 2), cells=len(heights), lidarCells=names)


def typing_tags(row):
    """The tags of the OpenStreetMap outline that types the footprint: its matching outline's where they give a type,
    else its containing outline's."""
    tags = (row['match'] or {}).get('tags', {}) if row['iou'] is None or (row['iou'] or 0) >= MATCH else {}
    return tags if osm_class(tags) else (row['container'] or {}).get('tags', {})


def mapped_kind(row):
    """The type that OpenStreetMap gives the footprint through its matching or containing outline, or None."""
    return osm_class(typing_tags(row))


def open_roof(row):
    """Whether the outline that types the footprint is a roof on open sides (building=roof), such as a waterbus-stop
    shelter. The stock draws it with closed walls, which contradict that type."""
    tags = typing_tags(row)
    return 'roof' in (tags.get('building'), tags.get('building:part'))


def kind_of(row):
    return mapped_kind(row) or ('small' if row['geometry'].area <= 30 else 'house')


def storey_rule(area):
    return 2 if area < 50 else 3 if area < 180 else 4


def build(areas, osm, ctrn, cells):
    stock, survey, mapped = footprints(areas, osm, ctrn)
    stock = [row for row in stock if base_id(row) not in ABSENT]
    # The taller outline wins an overlap, as in the city bake, so heights come first.
    for row in stock:
        row['kind'] = kind_of(row)
        tags = (row['match'] or {}).get('tags', {}) if row['source'] == 'osm' or row['iou'] >= MATCH else {}
        lidar = lidar_eaves(row['geometry'], cells) if cells else None
        height_tag = tagged(tags.get('height'), 2, 110, unit=True)
        levels = tagged(tags.get('building:levels'), 1, 30)
        # A proxy under LIDAR_FLOOR of the tagged storeys reads a courtyard or a low roof part, as on the large hotels.
        storeys = levels * LEVEL_HEIGHT if levels else None
        dated = HEIGHTS.get(base_id(row))
        if dated:
            row.update(height=dated['metres'], method='dated-height', dated=dated)
        elif lidar and lidar['height'] >= 2 and not (storeys and lidar['height'] < LIDAR_FLOOR * storeys):
            row.update(height=lidar['height'], method='lidar-2008', lidar=lidar)
        elif height_tag:
            row.update(height=round(height_tag, 2), method='osm-height')
        elif levels:
            row.update(height=round(levels * LEVEL_HEIGHT, 2), method='osm-levels')
        else:
            row['method'] = None
        if lidar:
            row['lidarCheck'] = lidar
    measured = defaultdict(list)
    for row in stock:
        if row['method'] == 'lidar-2008':
            measured[row['area'], row['kind']].append(row['height'])
            measured[None, row['kind']].append(row['height'])
    for row in stock:
        if row['method']:
            continue
        local = measured[row['area'], row['kind']]
        pool = local if len(local) >= 10 else measured[None, row['kind']]
        if row['kind'] == 'house' or not pool:
            row.update(height=round(storey_rule(row['geometry'].area) * STOREY, 2), method='storey-rule')
            continue
        row.update(height=round(median(pool), 2), method='island-type-median' if pool is local else 'lagoon-type-median')
    stock.sort(key=lambda row: (-row['height'], row['source'], row['ctrn'] if row['source'] == 'ctrn' else row['match']['ref'],
                                row['geometry'].wkb_hex))
    tree = STRtree([row['geometry'] for row in stock])
    rows, area_tree = membership(areas)
    pieces = defaultdict(list)
    for index, row in enumerate(stock):
        earlier = [stock[i]['geometry'] for i in tree.query(row['geometry'], predicate='intersects') if i < index]
        geometry = row['geometry'].difference(union_all(earlier)) if earlier else row['geometry']
        for part in polygons(geometry):
            # Every drawn part keeps a footing on its own area's registered polygons.
            if part.area >= MIN_AREA and not part.buffer(-0.5).is_empty and area_owner(part, rows, area_tree) == row['area']:
                pieces[base_id(row)].append((row, part))
    # The pieces of one survey footprint or OpenStreetMap outline, however it was cut, are numbered together: the
    # largest keeps the bare ID and the others take -2, -3 and so on.
    output = []
    for base, items in pieces.items():
        items.sort(key=lambda item: (-item[1].area, item[1].wkb_hex))
        output.extend(feature(row, part, base + (f'-{number + 1}' if number else '')) for number, (row, part) in enumerate(items))
    return output, summary(areas, stock, survey, mapped, output)


def base_id(row):
    return 'island-ctrn-' + row['ctrn'] if row['source'] == 'ctrn' else 'island-osm-' + row['match']['ref'].replace('/', '-')


def grades(row):
    """Per-attribute grades of a Today island building (research/notes/city/islands-bake.md#grades). They follow the
    city's own Today outlines: a mapped or surveyed outline is footprint B, its position and its presence Today C. Neither
    the 2010 survey nor the extract date of an OpenStreetMap outline says when the building was last seen. Appearance is C
    where OpenStreetMap types the building and D where the type comes from the footprint's size, as an outline tagged only
    building=yes does, where the type is a roof on open sides, which the closed walls contradict, or where a site model
    draws the church whose outline gave the type. A dated height
    takes its own grade."""
    if row['method'] == 'dated-height':
        height = row['dated']['grade']
    else:
        height = 'C' if row['method'] in ('lidar-2008', 'osm-height', 'osm-levels', 'island-type-median') else 'D'
    appearance = 'C' if mapped_kind(row) and not open_roof(row) and base_id(row) not in MODEL_REMNANTS else 'D'
    return dict(position='C', footprint='B', height=height, roof='C', appearance=appearance, date='C')


def feature(row, part, identifier):
    geometry = orient_polygons(set_precision(transform(part, geographic, interleaved=False), 1e-7))
    properties = dict(id=identifier, area=row['area'], source=row['source'], height=row['height'], method=row['method'],
                      kind=row['kind'], facade=FACADES[row['kind']], grades=grades(row))
    if row['source'] == 'ctrn':
        properties.update(updated=row['updated'][:4] if row['updated'] else None, state=row['state'], iou=row['iou'])
        if row['match'] and row['iou'] >= MATCH:
            properties['osm'] = row['match']['ref']
    else:
        properties.update(osm=row['match']['ref'], osmVersion=row['match']['version'])
    if row['method'] == 'lidar-2008':
        properties.update(lidarCells=row['lidar']['cells'], lidarTiles=row['lidar']['lidarCells'])
    if row['method'] == 'dated-height':
        if 'apex' in row['dated']:
            properties['apex'] = row['dated']['apex']
        properties.update(heightNote=row['dated']['note'], heightSources=[
            dict(id=source, title=HEIGHT_SOURCES[source][0], url=HEIGHT_SOURCES[source][1]) for source in row['dated']['sources']])
    if open_roof(row):
        properties['openRoof'] = True
    if base_id(row) in MODEL_REMNANTS:
        properties['modelRemnant'] = True
    return dict(type='Feature', properties=properties, geometry=mapping(geometry))


def summary(areas, stock, survey, mapped, output):
    by_area = {}
    for area in AREAS:
        rows = [row for row in output if row['properties']['area'] == area]
        checks = [(row['lidarCheck']['height'], row) for row in stock if row['area'] == area and row.get('lidarCheck')]
        tags = [(height, row['match']['tags']) for height, row in checks
                if row['match'] and (row['source'] == 'osm' or row['iou'] >= MATCH)]
        tagged_rows = [(height, tagged(row.get('height'), 2, 110, unit=True)) for height, row in tags
                       if tagged(row.get('height'), 2, 110, unit=True)]
        level_rows = [(height, tagged(row.get('building:levels'), 1, 30) * LEVEL_HEIGHT) for height, row in tags
                      if tagged(row.get('building:levels'), 1, 30) and height >= 2]
        by_area[area] = dict(
            surveyFootprints=sum(row['area'] == area for row in survey),
            osmOutlines=sum(row['area'] == area for row in mapped),
            drawnWalls=len(rows),
            bySource=dict(Counter(row['properties']['source'] for row in rows)),
            byHeightMethod=dict(Counter(row['properties']['method'] for row in rows)),
            byGrade={attribute: dict(sorted(Counter(row['properties']['grades'][attribute] for row in rows).items()))
                     for attribute in ('position', 'footprint', 'height', 'roof', 'appearance', 'date')},
            lidarAgainstOsmHeight=dict(count=len(tagged_rows), medianDifferenceM=round(median(
                [osm - lidar for lidar, osm in tagged_rows]), 2) if tagged_rows else None),
            lidarAgainstOsmStoreys=dict(
                count=len(level_rows),
                medianAbsoluteDifferenceM=round(median([abs(osm - lidar) for lidar, osm in level_rows]), 2) if level_rows else None,
                withinThreeMetres=sum(abs(osm - lidar) <= 3 for lidar, osm in level_rows),
                belowFloor=sum(lidar < LIDAR_FLOOR * osm for lidar, osm in level_rows)))
    return by_area


def write(features, by_area, ctrn_date, osm_date, lidar):
    collection = dict(type='FeatureCollection', sources=dict(
        ctrn=dict(title='Regione del Veneto, Edifici del Veneto (CTRN building layer, 2010 update)', layer=CTRN_LAYER,
                  url='https://idt2.regione.veneto.it/geoportal/catalog/search/resource/details.page?uuid=r_veneto%3Aedifici_veneto',
                  licence='IODL 2.0', fetched=ctrn_date),
        osm=dict(title='OpenStreetMap building outlines', url='https://www.openstreetmap.org/copyright', licence='ODbL 1.0',
                 snapshot=osm_date),
        lidar=dict(title='MASE PST LiDAR, Veneto coast, 2 m DSM First and DTM, contract 140, 9–12 February 2008',
                   url='https://gn.mase.gov.it/portale/distribuzione-dati-pst', licence='CC BY 4.0')),
        features=sorted(features, key=lambda item: (item['properties']['area'], item['properties']['id'],
                                                     json.dumps(item['geometry']))))
    payload = json.dumps(collection, sort_keys=True, separators=(',', ':'), ensure_ascii=False)
    compressed = BytesIO()
    with gzip.GzipFile(fileobj=compressed, filename='', mode='wb', mtime=0) as archive:
        archive.write(payload.encode())
    OUTPUT.write_bytes(compressed.getvalue())
    SUMMARY.write_text(json.dumps(dict(
        note='Written by scripts/island-stock.py. Survey footprints and OpenStreetMap outlines are counted inside each '
             'island area; drawn walls are the parts of at least 18 m² left after taller neighbours.',
        ctrnFetched=ctrn_date, osmSnapshot=osm_date, lidarCells=lidar, areas=by_area), indent=2, sort_keys=True) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true', help='refresh the footprint sources into .cache/islands/')
    parser.add_argument('--lidar', type=Path, help='a directory of MASE DSMFirst and DTM GeoTIFF pairs')
    args = parser.parse_args()
    areas = area_polygons()
    if args.fetch:
        fetch(areas)
    osm = json.loads((CACHE / 'osm-buildings.json').read_text())
    ctrn = json.loads((CACHE / 'ctrn-buildings.json').read_text())
    cells = lidar_cells(args.lidar) if args.lidar else []
    features, by_area = build(areas, osm, ctrn, cells)
    write(features, by_area, ctrn['fetched'], osm['osm3s']['timestamp_osm_base'][:10], sorted(name for name, _, _ in cells))
    print(json.dumps(by_area, indent=1))


if __name__ == '__main__':
    main()
