"""Build the Today stock of the five island production areas (research/notes/city/islands-bake.md).

The pinned OpenFreeMap z14 layer that the city bake reads merges terraced houses into block multipolygons, and on
Burano it holds 228 such parts for 1,060 house numbers. The island stock therefore takes its footprints from the
Regione Veneto building layer (CTRN, 2010 update), a measured survey, and adds the OpenStreetMap outlines that the
survey misses. Heights come from the 2008 MASE LiDAR where a cell covers the building, then from OpenStreetMap height
and storey tags, then from typology rules graded D. Run with --fetch to refresh the two footprint sources into .cache/.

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


def mapped_kind(row):
    """The type that OpenStreetMap gives the footprint through its matching or containing outline, or None."""
    tags = (row['match'] or {}).get('tags', {}) if row['iou'] is None or (row['iou'] or 0) >= MATCH else {}
    return osm_class(tags) or osm_class((row['container'] or {}).get('tags', {}))


def kind_of(row):
    return mapped_kind(row) or ('small' if row['geometry'].area <= 30 else 'house')


def storey_rule(area):
    return 2 if area < 50 else 3 if area < 180 else 4


def build(areas, osm, ctrn, cells):
    stock, survey, mapped = footprints(areas, osm, ctrn)
    # The taller outline wins an overlap, as in the city bake, so heights come first.
    for row in stock:
        row['kind'] = kind_of(row)
        tags = (row['match'] or {}).get('tags', {}) if row['source'] == 'osm' or row['iou'] >= MATCH else {}
        lidar = lidar_eaves(row['geometry'], cells) if cells else None
        height_tag = tagged(tags.get('height'), 2, 110, unit=True)
        levels = tagged(tags.get('building:levels'), 1, 30)
        # A proxy under LIDAR_FLOOR of the tagged storeys reads a courtyard or a low roof part, as on the large hotels.
        storeys = levels * LEVEL_HEIGHT if levels else None
        if lidar and lidar['height'] >= 2 and not (storeys and lidar['height'] < LIDAR_FLOOR * storeys):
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
    building=yes does."""
    height = 'C' if row['method'] in ('lidar-2008', 'osm-height', 'osm-levels', 'island-type-median') else 'D'
    appearance = 'C' if mapped_kind(row) else 'D'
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
