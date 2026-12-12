"""The dated geometry of the Lido island area (research/notes/city/lido-dated-input.md).

Writes the built extents, kept and removed outlines, dated land and water, block groups and San Nicolò's clearance of
research/data/islands/lido.json, keeping each edition's note, grades, sources, heights and landmarks and each surface's
and group's label, note, grades, sources, storeys and type as they are written there by hand.

- Malamocco's old core: the three blocks of houses round the church that Denaix's sheet 33 draws in 1809–1811 (a
  presence check; nothing is traced from it), bounded by today's canals and streets. In 1500, c. 1729 and 1913 its
  blocks are a block group; from 1846 to c. 1886 its modern outlines stand, as the register's open baseline.
- 1913: the buildings Baedeker's plan of the Lido prints (public domain), fitted on four points, are block groups:
  the Stabilimento dei Bagni and the Colonia Bagni Marini where the plan names them, the Grand Hotel des Bains it keys
  b, whose survey outline is its form of 1924–1926, the bathing cabins on the beach and the other buildings. Modern
  outlines stand only where a dated source identifies the building.
- 1997: the built-up land of the Landsat 5 scene of 17 September 1997, 30 m pixels, within today's blocks, less the
  open land the snapshot maps.
- Dated land and water: the San Nicolò jetty before 1878, its MOSE widening, the Alberoni jetty before 1839, the
  Batteria Rocchetta's moat before 1849 and the modern swimming pools.

uv run --python 3.13 --with 'shapely==2.2.0' --with numpy --with scipy --with pillow --with rasterio \
  --with mapbox-vector-tile python scripts/island-lido.py
"""

import gzip
import json
from pathlib import Path
import subprocess
import sys
from urllib.request import Request, urlopen

from affine import Affine
import mapbox_vector_tile
import numpy as np
from PIL import Image
import rasterio
import rasterio.features
from rasterio.warp import transform_bounds, transform_geom
from rasterio.windows import from_bounds
from scipy import ndimage
from shapely import make_valid, transform, union_all
from shapely.geometry import LineString, MultiPoint, Point, Polygon, box, mapping, shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
from period_city.islands import area_polygons, geographic, project  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache' / 'island-lido'
OUTPUT = ROOT / 'research' / 'data' / 'islands' / 'lido.json'
STOCK = ROOT / 'research' / 'data' / 'period-city' / 'island-stock.geojson.gz'
EDITIONS = ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997')
PLAN = 'https://archive.org/download/northernitalyi00karl/page/n584.jpg'
# Plan pixels of the page image of p. 411 against longitude and latitude: the Gran Viale's two ends on today's street,
# and the centres of the Des Bains and the Excelsior that Baedeker keys b and a.
PLAN_CONTROLS = [((985, 1415), (12.36834, 45.41699)), ((1745, 1720), (12.37619, 45.41477)),
                 ((1600, 1890), (12.37464, 45.41352)), ((815, 3330), (12.36629, 45.40384))]
PLAN_FRAME = (235, 1085, 2180, 3520)
# The plan names two lost buildings: boxes round their printed blocks, in longitude and latitude.
PLAN_NAMED = {'stabilimento-dei-bagni': (12.3762, 45.4138, 12.3775, 45.4146),
              'colonia-bagni-marini': (12.3690, 45.4073, 12.3706, 45.4085)}
LANDSAT = 'LT05_L2SP_191029_19970917_02_T1'
PC = 'https://planetarycomputer.microsoft.com/api'
# Malamocco's old core, on today's canals and streets.
CORE = Polygon([(12.3366, 45.37105), (12.3406, 45.37105), (12.3418, 45.3716), (12.3418, 45.3742), (12.3402, 45.3748),
                (12.3368, 45.3748)])
# The San Nicolò jetty's centreline before the MOSE works, read on the 1994–1998 national orthophoto.
JETTY_LINE = [(12.40075, 45.42953), (12.40325, 45.42935), (12.40625, 45.42882), (12.40900, 45.42814), (12.41125, 45.42742),
              (12.41400, 45.42635), (12.41625, 45.42528), (12.41875, 45.42385)]
ROCCHETTA_MOAT = 146174757
STREET = 3
# Open land in the snapshot's landcover, landuse and aeroway layers, which the 1997 block group leaves open.
OPEN_CLASSES = {'sand', 'wood', 'farmland', 'wetland', 'pitch', 'stadium', 'recreation_ground', 'cemetery', 'playground', 'aerodrome'}
OPEN_SUBCLASSES = {'beach', 'park', 'golf_course', 'recreation_ground', 'grassland', 'meadow', 'forest', 'heath'}
D_HEIGHT = {'storey-rule', 'lagoon-type-median'}
# The buildings a dated source identifies, by stock ID.
CHURCH_SME = 'island-ctrn-11126232-749b-45d3-9a40-57ccbe6c9b0d'
CHURCH_MALAMOCCO = 'island-ctrn-0282c918-7c56-4bfd-b72f-992d5e6a8adc'
TOWER_MALAMOCCO = 'island-ctrn-945ceb48-5b36-4797-9227-8d904d93b01f'
DES_BAINS = 'island-ctrn-31ff4c39-5c7a-4b2e-a5ab-ff13da9b0345'
HUNGARIA = 'island-ctrn-8d90cdac-66cf-41e8-9529-b75a78ca3f83'
EXCELSIOR = 'island-ctrn-c44d9675-c3ae-474c-b8fb-2f3f8648a818'
CASINO = 'island-ctrn-6fb77857-88df-4c2d-a420-3ea9e9d9d4f4'
CINEMA = 'island-ctrn-cc3191f0-f247-41b7-88f9-8ee56559574a'
TERMINAL = 'island-ctrn-418824b4-aa13-42bf-8a74-ae1477a71fe2'
# Villas whose record in L'architettura del Lido gives a year by 1913 and an address that the snapshot's house numbers,
# within 35 m of the named street, place on one survey outline.
VILLAS = {'032': 'island-ctrn-6af93f89-dbe7-41b5-9713-e87eea331b83', '036': 'island-ctrn-a74e96bb-332d-445d-9ee1-113754cab77c',
          '059': 'island-ctrn-c39acf5b-9ffd-481d-a669-41c879c01dbc', '065': 'island-ctrn-fdb5eb13-32bf-430e-8639-6fd0c4838af7',
          '101': 'island-ctrn-52e091ad-949c-45ea-9faa-32482c63b722', '103': 'island-ctrn-96d7f669-bc1a-40b4-a051-ed21c172ae07',
          '132': 'island-ctrn-36a9f293-03c4-4f69-9404-c73003328410'}


def fetch(url, path):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with urlopen(Request(url, headers={'User-Agent': 'VeniceOverTime/1.0'}), timeout=120) as response:
            path.write_bytes(response.read())
    return path.read_bytes()


def modern_layer(name, columns=range(8751, 8758), rows=range(5864, 5872)):
    """The features of a layer of the pinned OpenStreetMap z14 tiles over the Lido, in the metric frame."""
    found = []
    for x in columns:
        for y in rows:
            path = ROOT / f'public/modern/14/{x}/{y}.pbf'
            if not path.exists():
                continue
            for item in mapbox_vector_tile.decode(path.read_bytes()).get(name, {}).get('features', []):
                def metric(points, x=x, y=y):
                    lon = (x + points[:, 0] / 4096) / 2 ** 14 * 360 - 180
                    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + 1 - points[:, 1] / 4096) / 2 ** 14))))
                    return np.c_[(lon - 12.33) * 78100, (lat - 45.43) * 111100]
                # OpenMapTiles keeps the OpenStreetMap ID times ten plus its type in the feature's own ID.
                found.append(({**item['properties'], 'osm': item.get('id', 0) // 10}, make_valid(transform(shape(item['geometry']), metric))))
    return found


def gj(geometry, digits=6):
    """A GeoJSON geometry in longitude and latitude, rounded."""
    if geometry.is_empty:
        raise ValueError('an empty geometry cannot be written')
    def rounded(c):
        return [round(c[0], digits), round(c[1], digits)] if isinstance(c[0], float) else [rounded(x) for x in c]
    item = mapping(transform(geometry, lambda xy: np.c_[geographic(xy[:, 0], xy[:, 1])]))
    return {'type': item['type'], 'coordinates': rounded(item['coordinates'])}


def dumps(data):
    """The input with two-space indents and each geometry on one compact line, as the other island inputs are."""
    compact = {}

    def mark(value):
        if isinstance(value, dict):
            if 'coordinates' in value and 'type' in value:
                compact[f'@geometry{len(compact)}'] = json.dumps(value, separators=(',', ':'))
                return f'@geometry{len(compact) - 1}'
            return {key: mark(item) for key, item in value.items()}
        return [mark(item) for item in value] if isinstance(value, list) else value
    text = json.dumps(mark(data), ensure_ascii=False, indent=2)
    for key, geometry in compact.items():
        text = text.replace(f'"{key}"', geometry, 1)
    return text


def polygonal(geometry, minimum=18):
    parts = [part for part in getattr(geometry, 'geoms', [geometry]) if part.geom_type == 'Polygon' and part.area >= minimum]
    return union_all(parts) if parts else Polygon()


def blocks(ground, water, streets):
    """Today's blocks: ground less its water and a band along each street, and the edges they front."""
    cut = union_all([*water, *(line.buffer(STREET) for line in streets)])
    return ground.difference(cut), cut


def frontage(part, cut):
    """The edges of a block group's land that face a street, canal or quay."""
    return part.boundary.intersection(cut.buffer(STREET + 1))


def plan_blobs():
    """The buildings Baedeker's 1913 plan prints, each a polygon in the metric frame."""
    image = np.asarray(Image.open(__import__('io').BytesIO(fetch(PLAN, CACHE / 'baedeker-1913-p411.jpg'))).convert('RGB')).astype(int)
    x0, y0, x1, y1 = PLAN_FRAME
    sub = image[y0:y1, x0:x1]
    red, green, blue = sub[..., 0], sub[..., 1], sub[..., 2]
    orange = (red - blue > 60) & (red > 150) & (red - green > 25)
    orange = ndimage.binary_closing(ndimage.binary_opening(orange, np.ones((5, 5))), np.ones((5, 5)))
    pixels = np.array([(px, py) for (px, py), _ in PLAN_CONTROLS], float)
    metric = np.array([((lon - 12.33) * 78100, (lat - 45.43) * 111100) for _, (lon, lat) in PLAN_CONTROLS])
    fit, *_ = np.linalg.lstsq(np.c_[pixels, np.ones(len(pixels))], metric, rcond=None)
    residuals = np.hypot(*(np.c_[pixels, np.ones(len(pixels))] @ fit - metric).T)
    print('plan fit residuals (m):', residuals.round(1))
    labels, count = ndimage.label(orange)
    found = []
    for index, area in enumerate(ndimage.sum(orange, labels, range(1, count + 1))):
        if area < 30:
            continue
        mask = labels == index + 1
        for geometry, value in rasterio.features.shapes(mask.astype('uint8'), mask=mask, transform=Affine(1, 0, x0, 0, 1, y0)):
            polygon = transform(shape(geometry), lambda xy: np.c_[xy, np.ones(len(xy))] @ fit)
            # A street casing is under 3 m wide; a printed building is wider.
            if not polygon.buffer(-1.5).is_empty:
                found.append(polygon.buffer(0.5).buffer(-0.5))
    return found


def landsat_built():
    """The built-up land of the Landsat 5 scene of 17 September 1997, its 30 m pixels where the roofs and paving of
    built land show: not water, more red than blue and not dense vegetation."""
    path = CACHE / f'{LANDSAT}-lido.npz'
    if not path.exists():
        item = json.load(urlopen(f'{PC}/stac/v1/collections/landsat-c2-l2/items/{LANDSAT}', timeout=60))
        token = json.load(urlopen(f'{PC}/sas/v1/token/landsateuwest/landsat-c2', timeout=60))['token']
        arrays = {}
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.TIF', GDAL_HTTP_TIMEOUT=60):
            for band in ('red', 'green', 'blue', 'nir08', 'swir16'):
                with rasterio.open(f"{item['assets'][band]['href']}?{token}") as source:
                    window = from_bounds(*transform_bounds('EPSG:4326', source.crs, 12.300, 45.330, 12.435, 45.440),
                                         source.transform).round_offsets().round_lengths()
                    arrays[band] = source.read(1, window=window)
                    grid, crs = source.window_transform(window), source.crs.to_string()
        CACHE.mkdir(parents=True, exist_ok=True)
        np.savez_compressed(path, **arrays, transform=np.array(grid)[:6], crs=crs)
    data = np.load(path)
    band = {name: data[name].astype(float) * 0.0000275 - 0.2 for name in ('red', 'green', 'blue', 'nir08', 'swir16')}
    ndvi = (band['nir08'] - band['red']) / (band['nir08'] + band['red'] + 1e-6)
    mndwi = (band['green'] - band['swir16']) / (band['green'] + band['swir16'] + 1e-6)
    built = (mndwi < 0) & (band['red'] / np.maximum(band['blue'], 1e-3) > 1.2) & (ndvi < 0.55)
    shapes = rasterio.features.shapes(built.astype('uint8'), mask=built, transform=Affine(*data['transform']))
    return union_all([project(shape(transform_geom(str(data['crs']), 'EPSG:4326', geometry))) for geometry, _ in shapes])


def san_nicolo_clearance():
    """The plan of San Nicolò's model from c. 1729 to Today (src/lido-san-nicolo.js): its triangles projected to the
    ground and joined, straightened to 0.5 m and grown until it holds every vertex, plus 0.25 m."""
    script = """
import { Vector3 } from 'three'
import { lidoSanNicolo } from './src/lido-san-nicolo.js'
const { build, coordinate, bearing } = lidoSanNicolo('today')
const triangles = []
for (const overview of [false, true]) {
  const model = build(overview); model.updateMatrixWorld(true); const v = new Vector3()
  model.traverse(object => { const p = object.geometry?.getAttribute('position'); if (!p) return
    for (let i = 0; i + 2 < p.count; i += 3) triangles.push([0, 1, 2].map(k => { v.fromBufferAttribute(p, i + k).applyMatrix4(object.matrixWorld); return [v.x, v.y] })) })
}
console.log(JSON.stringify({ triangles, coordinate, bearing }))"""
    out = json.loads(subprocess.run(['node', '--input-type=module', '-e', script], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    plan = union_all([Polygon(t).buffer(0.01) for t in out['triangles'] if Polygon(t).area > 1e-6]).simplify(0.5)
    points = MultiPoint([c for t in out['triangles'] for c in t])
    grow = 0.25
    while not plan.buffer(grow, join_style=2).covers(points):
        grow += 0.05
    (lon, lat), bearing = out['coordinate'], np.radians(out['bearing'])
    east, north = 1 / (111319.49 * np.cos(np.radians(lat))), 1 / 111319.49

    def turned(xy):
        e = xy[:, 0] * np.cos(bearing) + xy[:, 1] * np.sin(bearing)
        n = -xy[:, 0] * np.sin(bearing) + xy[:, 1] * np.cos(bearing)
        return np.c_[((lon + e * east) - 12.33) * 78100, ((lat + n * north) - 45.43) * 111100]
    return transform(Polygon(plan.buffer(grow, join_style=2).exterior), turned)


def main():
    data = json.loads(OUTPUT.read_text())
    stock = [item for item in json.load(gzip.open(STOCK, 'rt'))['features'] if item['properties']['area'] == 'lido']
    props = {item['properties']['id']: item['properties'] for item in stock}
    outlines = {item['properties']['id']: project(shape(item['geometry'])) for item in stock}
    lido = union_all(area_polygons()['lido'])
    water_layer = modern_layer('water')
    water = [geometry for _, geometry in water_layer if geometry.geom_type in ('Polygon', 'MultiPolygon')]
    streets = [geometry for p, geometry in modern_layer('transportation')
               if p.get('class') in ('minor', 'tertiary', 'primary', 'trunk', 'service', 'track', 'path') and geometry.geom_type.endswith('LineString')]
    ground, cut = blocks(lido, water, streets)
    # The Lido's 20th-century houses face its roads, not its paths or canals.
    roads = union_all([line.buffer(STREET) for p, line in modern_layer('transportation')
                       if p.get('class') in ('minor', 'tertiary', 'primary', 'trunk', 'service') and line.geom_type.endswith('LineString')])

    # Malamocco's old core.
    core = project(CORE)
    in_core = [i for i, g in outlines.items() if core.covers(g.representative_point())]
    small = sorted(i for i in in_core if props[i]['kind'] == 'small')
    placeholder = sorted(i for i in in_core if props[i]['kind'] != 'small' and props[i]['method'] in D_HEIGHT and i != TOWER_MALAMOCCO)
    village = polygonal(ground.intersection(core), 100)

    # The jetties, the moat and the pools.
    jetty = lido.intersection(project(box(12.4005, 45.414, 12.432, 45.4316)))
    widening = polygonal(jetty.intersection(project(box(12.4005, 45.424, 12.4165, 45.4316))).difference(project(LineString(JETTY_LINE)).buffer(14)), 40)
    alberoni = lido.intersection(union_all([project(box(12.3305, 45.3320, 12.3450, 45.3378)),
                                            project(LineString([(12.3290, 45.33745), (12.3428, 45.3341)])).buffer(12)
                                            .intersection(project(box(12.3297, 45.3320, 12.3450, 45.3378)))]))
    moat = union_all([g for p, g in water_layer if p.get('osm') == ROCCHETTA_MOAT]).buffer(2).intersection(lido.buffer(330))
    pools = union_all([g.buffer(1) for p, g in water_layer if p.get('class') == 'swimming_pool']).intersection(lido)
    surfaces = {'san-nicolo-jetty-before-1878': jetty, 'san-nicolo-jetty-mose-widening': widening,
                'alberoni-jetty-before-1839': alberoni, 'rocchetta-moat-before-1849': moat, 'modern-swimming-pools': pools}

    # The 1913 plan's buildings: not the identified outlines, which stand on their own. The Des Bains' outline is the
    # form of Sicher's rebuilding of 1924–1926, so in 1913 the hotel is the printed range Baedeker keys b, traced as
    # its own group: the blocks within the plan's error of that outline and within 20 m of the plan's point for b.
    identified = union_all([outlines[i] for i in (CHURCH_SME, HUNGARIA, EXCELSIOR, *VILLAS.values())])
    des_bains, key_b = outlines[DES_BAINS].buffer(12), project(Point(*PLAN_CONTROLS[2][1]))
    # The Gran Viale a Mare, today's Lungomare, beyond which the plan prints the bathing cabins.
    shore = union_all([g for p, g in modern_layer('transportation_name') if p.get('name') in
                       ('Lungomare Guglielmo Marconi', "Lungomare Gabriele D'Annunzio") and g.geom_type.endswith('LineString')])
    named = {key: [] for key in (*PLAN_NAMED, 'grand-hotel-des-bains')}
    cabins, buildings = [], []
    for blob in plan_blobs():
        # A printed block within the plan's error of an identified outline is that building, which stands on its own.
        if blob.intersection(identified.buffer(12)).area > 0.3 * blob.area or not lido.covers(blob.centroid):
            continue
        # A block within the plan's error of the Des Bains' later outline and near the plan's point for b is the hotel;
        # the plan's detached blocks beside it are other buildings.
        if blob.intersection(des_bains).area > 0.3 * blob.area and blob.distance(key_b) < 20:
            named['grand-hotel-des-bains'].append(blob)
            continue
        owner = next((key for key, bounds in PLAN_NAMED.items() if project(box(*bounds)).covers(blob.centroid)), None)
        if owner:
            named[owner].append(blob)
        # Seaward of the Gran Viale a Mare stand the bathing cabins of the plan's “Capanne”.
        elif shore.distance(blob.centroid) > 15 and blob.centroid.x > shore.interpolate(shore.project(blob.centroid)).x:
            cabins.append(blob)
        else:
            buildings.append(blob)
    print('plan blobs: buildings', len(buildings), 'cabins', len(cabins), {key: len(parts) for key, parts in named.items()})
    # A named block's lettering overprints it, so its pieces are joined across the gaps: 3 m, and for the 6 m
    # that the letter b leaves in the Des Bains' range, 5 m so the join is wider than the plan's 0.8 m simplification.
    join = {key: 3 for key in PLAN_NAMED} | {'grand-hotel-des-bains': 5}
    plan_groups = {'plan-buildings': union_all(buildings), 'bathing-cabins': union_all(cabins),
                   **{key: union_all(parts).buffer(join[key]).buffer(-join[key]) for key, parts in named.items()}}

    # 1997: Landsat's built-up land in today's blocks, smoothed at the pixel's scale, less the open land the snapshot maps:
    # beaches and sand, the airfield, sports grounds, parks, cemeteries, woods and fields. At 30 m the scene reads a
    # paved apron or a bright beach as built, so these are taken out where the map corroborates them.
    open_land = union_all([g for p, g in [*modern_layer('landcover'), *modern_layer('landuse'), *modern_layer('aeroway')]
                           if g.geom_type in ('Polygon', 'MultiPolygon') and (
                               p.get('class') in OPEN_CLASSES or p.get('subclass') in OPEN_SUBCLASSES or
                               p.get('class') in ('apron', 'helipad'))])
    built = landsat_built().buffer(10).buffer(-10)
    scene = ground.intersection(built)
    # A 4 m margin keeps the 3 m simplification from pushing an edge back onto the open land.
    built_1997 = polygonal(scene.difference(open_land.buffer(4)).simplify(3), 600)
    print('1997: scene built-up', round(scene.area), 'm2; on mapped open land', round(scene.intersection(open_land).area), 'm2')

    def group(entry, key, geometry, front=None, tolerance=0.5):
        # Each geometry is simplified at about its source's resolution: the plan's 0.8 m pixel, the scene's 30 m.
        found = next(item for item in entry['blockGroups'] if item['id'] == key)
        found['geometry'] = gj(make_valid(geometry.simplify(tolerance)))
        if front is not None:
            found['frontage'] = gj(front.simplify(tolerance))

    def surface(entry, key, geometry, tolerance=0.3):
        next(item for item in entry['surfaces'] if item['id'] == key)['geometry'] = gj(make_valid(geometry.simplify(tolerance)))

    extent = {'type': 'Polygon', 'coordinates': [[[round(x, 6), round(y, 6)] for x, y in CORE.exterior.coords]]}
    for era in EDITIONS:
        entry = data['editions'][era]
        for item in entry.get('surfaces', []):
            surface(entry, item['id'], surfaces[item['id']])
        if era in ('1500', 'c1729', '1913'):
            # The village is a block group; its church, and from c. 1729 its bell tower and Santa Maria Elisabetta,
            # are the buildings a dated source identifies, and the group gives way to them.
            group(entry, 'malamocco-village', village, frontage(village, cut))
            entry.pop('builtExtent', None)
            entry.pop('remove', None)
            entry['keep'] = [CHURCH_MALAMOCCO] if era == '1500' else sorted([CHURCH_MALAMOCCO, TOWER_MALAMOCCO, CHURCH_SME])
        elif era != '1997':
            entry['builtExtent'] = extent
            entry['remove'] = sorted(small + placeholder)
        if era == '1913':
            for key, geometry in plan_groups.items():
                group(entry, key, geometry, tolerance=0.8)
            entry['keep'] = sorted({CHURCH_SME, CHURCH_MALAMOCCO, TOWER_MALAMOCCO, HUNGARIA, EXCELSIOR, *VILLAS.values()})
        if era == '1997':
            # The resort's houses face its roads; Malamocco's face its calli and canals, as in the village's group.
            front_1997 = union_all([frontage(built_1997.difference(core), roads), frontage(built_1997.intersection(core), cut)])
            group(entry, 'built-up-1997', built_1997, front_1997, tolerance=3)
            entry['keep'] = sorted([CHURCH_SME, CHURCH_MALAMOCCO, TOWER_MALAMOCCO, DES_BAINS, HUNGARIA, EXCELSIOR, CASINO, CINEMA, TERMINAL])
    data['sites'] = {'san-nicolo-al-lido': {'clearance': gj(san_nicolo_clearance())}}
    OUTPUT.write_text(dumps(data) + '\n')
    print('village', round(village.area), 'plan buildings', len(buildings), 'cabins', len(cabins),
          'named', {key: len(parts) for key, parts in named.items()}, '1997 built-up', round(built_1997.area))


if __name__ == '__main__':
    main()
