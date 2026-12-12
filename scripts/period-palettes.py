"""Sample the ordinary-building colour palettes of the later editions.

uv run --with 'Pillow==11.3.0' --with 'numpy==2.2.6' --with 'mapbox-vector-tile==2.1.0' \
  python scripts/period-palettes.py [--cache DIR] [--carried-only]

Inputs are the dated colour sources and pixel boxes in research/data/period-palette-samples.json
and the dated roofs in public/city/tiles/16. The script measures every box, samples the
PCN colour orthophotos under the roofs of 1997 and Today, writes the measured values back
to the samples file and writes the edition palettes to research/data/period-palettes.json.
"""

import argparse
import hashlib
import io
import json
import math
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

import mapbox_vector_tile
import numpy as np
from PIL import Image, ImageCms, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SAMPLES = ROOT / 'research/data/period-palette-samples.json'
PALETTES = ROOT / 'research/data/period-palettes.json'
TILES = ROOT / 'public/city/tiles/16'
AGENT = 'atlas-period-palettes/1.0'
YEARS = {'1500': 1500, 'c1600': 1600, 'c1729': 1729, '1846': 1846, 'c1863': 1863, 'c1886': 1886, '1913': 1913, '1997': 1997, 'today': 2026}
SLOTS = {'1500': 0, 'c1600': 0.5, 'c1729': 1, '1846': 2, 'c1863': 3, 'c1886': 4, '1913': 5, '1997': 6, 'today': 7}
MATERIALS = {'wall': 'lime-plaster', 'trim': 'istrian-stone', 'roof': 'clay-roof-tile'}
CLUSTERS = {'wall': 4, 'trim': 2}
LIT = 0.09  # Relative luminance below this marks a face the source shows in shade.
# Dated views show roof slopes obliquely, mostly in shade, under darkened varnish or through
# haze. Their roof boxes are measured and recorded, but only the orthophotos grade roof colour.
VIEW_PARTS = ('wall', 'trim')
GROUND = 1.0  # Orthophoto sampling in ground metres per pixel.
CHUNK = 1024
EARTH = 6378137.0
ORTHOPHOTOS = {
    '1997': {
        'sourceId': 'pcn-orthophoto-2000',
        'service': 'http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map',
        'layer': 'OI.ORTOIMMAGINI.2000.32', 'dates': 'OI.DATEVOLO.2000',
    },
    'today': {
        'sourceId': 'pcn-orthophoto-2012',
        'service': 'http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map',
        'layer': 'OI.ORTOIMMAGINI.2012.32', 'dates': 'OI.DATEVOLO.2012',
    },
}


def fetch(url, cache, retry=False):
    target = cache / hashlib.sha256(url.encode()).hexdigest()
    if retry or not target.exists():
        request = urllib.request.Request(url, headers={'User-Agent': AGENT})
        with urllib.request.urlopen(request, timeout=120) as response:
            target.write_bytes(response.read())
    return target.read_bytes()


def to_linear(srgb):
    c = np.asarray(srgb, float) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def luminance(srgb):
    return float(to_linear(srgb) @ [0.2126, 0.7152, 0.0722])


def to_lab(srgb):
    xyz = to_linear(srgb) @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]])
    xyz = xyz / [0.95047, 1.0, 1.08883]
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def from_lab(lab):
    fy = (lab[..., 0] + 16) / 116
    f = np.stack([fy + lab[..., 1] / 500, fy, fy - lab[..., 2] / 200], -1)
    xyz = np.where(f ** 3 > 216 / 24389, f ** 3, (116 * f - 16) / (24389 / 27)) * [0.95047, 1.0, 1.08883]
    linear = np.clip(xyz @ np.array([[3.2406, -0.9689, 0.0557], [-1.5372, 1.8758, -0.2040], [-0.4986, 0.0415, 1.0570]]), 0, 1)
    return np.round(255 * np.where(linear <= 0.0031308, 12.92 * linear, 1.055 * linear ** (1 / 2.4) - 0.055)).astype(int)


def hex_colour(rgb):
    return '#' + ''.join(f'{int(v):02x}' for v in rgb)


def rgb_of(colour):
    return [int(colour[i:i + 2], 16) for i in (1, 3, 5)]


def kmeans(colours, k):
    """Deterministic k-means in CIELAB. Returns (centre, member count) pairs, lightest first."""
    lab = to_lab(np.array([rgb_of(c) for c in colours]))
    k = min(k, len(lab))
    order = np.argsort(-lab[:, 0], kind='stable')
    centres = lab[order[np.linspace(0, len(lab) - 1, k).round().astype(int)]]
    for _ in range(100):
        labels = np.argmin(((lab[:, None] - centres[None]) ** 2).sum(-1), 1)
        updated = np.array([lab[labels == i].mean(0) if (labels == i).any() else centres[i] for i in range(k)])
        if np.allclose(updated, centres):
            break
        centres = updated
    counts = np.bincount(labels, minlength=k)
    pairs = [(centres[i], int(counts[i])) for i in range(k) if counts[i]]
    return sorted(pairs, key=lambda pair: -pair[0][0])


def tones(colours, k, material):
    pairs = kmeans(colours, k)
    total = sum(count for _, count in pairs)
    return [{'colour': hex_colour(from_lab(centre)), 'material': material, 'share': round(count / total, 3)}
            for centre, count in pairs]


def measure_boxes(data, cache):
    images = {}
    for key, image in data['images'].items():
        payload = fetch(image['rendition'], cache)
        digest = hashlib.sha256(payload).hexdigest()
        if digest != image['sha256']:
            raise SystemExit(f'{key}: rendition changed ({digest})')
        picture = Image.open(io.BytesIO(payload))
        profile = picture.info.get('icc_profile')
        if profile:  # The 1500 renditions embed Adobe RGB (1998).
            picture = ImageCms.profileToProfile(picture, ImageCms.ImageCmsProfile(io.BytesIO(profile)),
                                                ImageCms.createProfile('sRGB'), outputMode='RGB')
        images[key] = np.asarray(picture.convert('RGB'))
    for sample in data['boxes']:
        x0, y0, x1, y1 = sample['box']
        median = np.median(images[sample['image']][y0:y1, x0:x1].reshape(-1, 3), 0).round()
        sample['median'] = hex_colour(median)
        sample['luminance'] = round(luminance(median), 3)
        sample['lit'] = sample['luminance'] >= LIT


def mercator(tx, ty, x, y, extent):
    size = 2 * math.pi * EARTH / 2 ** 16
    return (-math.pi * EARTH + (tx + x / extent) * size, math.pi * EARTH - (ty + y / extent) * size)


def dated_roofs(slot):
    """Roof outlines in Web Mercator metres for one edition slot, grouped by building ID."""
    roofs = {}
    for path in sorted(TILES.glob('*/*.pbf')):
        tx, ty = int(path.parent.name), int(path.stem)
        layer = mapbox_vector_tile.decode(path.read_bytes(), default_options={'y_coord_down': True})['buildings']
        extent = layer['extent']
        for feature in layer['features']:
            p = feature['properties']
            if p.get('tier') != 'roof' or not p.get('first', 99) <= slot <= p.get('last', -1):
                continue
            geometry = feature['geometry']
            polygons = [geometry['coordinates']] if geometry['type'] == 'Polygon' else geometry['coordinates']
            for polygon in polygons:
                rings = [[mercator(tx, ty, x, y, extent) for x, y in ring] for ring in polygon]
                roofs.setdefault(p['building_id'], []).append(rings)
    return roofs


def wms(service, params, cache):
    query = urllib.parse.urlencode({'service': 'WMS', 'version': '1.1.1', 'styles': '', **params})
    return fetch(service + '&' + query, cache)


def wms_image(service, params, cache):
    """A GetMap image, or None when the service answers twice with an exception report."""
    query = urllib.parse.urlencode({'service': 'WMS', 'version': '1.1.1', 'styles': '', **params})
    for retry in (False, True):
        payload = fetch(service + '&' + query, cache, retry)
        if not payload.lstrip().startswith(b'<'):
            return np.asarray(Image.open(io.BytesIO(payload)).convert('RGB'))
    return None


def sample_orthophoto(eraId, config, cache):
    roofs = dated_roofs(SLOTS[eraId])
    points = np.array([point for parts in roofs.values() for rings in parts for point in rings[0]])
    west, south = points.min(0)
    east, north = points.max(0)
    centre = math.degrees(2 * math.atan(math.exp((north + south) / 2 / EARTH)) - math.pi / 2)
    pixel = GROUND / math.cos(math.radians(centre))
    span = CHUNK * pixel
    pixels = {key: [] for key in roofs}
    flights = set()
    failed = []
    for x0 in np.arange(west, east, span):
        for y0 in np.arange(south, north, span):
            bbox = [x0, y0, x0 + span, y0 + span]
            common = {'srs': 'EPSG:3857', 'bbox': ','.join(f'{v:.2f}' for v in bbox), 'width': CHUNK, 'height': CHUNK}
            image = wms_image(config['service'], {**common, 'request': 'GetMap', 'layers': config['layer'],
                                                  'format': 'image/jpeg'}, cache)
            if image is None:
                failed.append(common['bbox'])
                continue
            info = wms(config['service'], {**common, 'request': 'GetFeatureInfo', 'layers': config['dates'],
                                           'query_layers': config['dates'], 'info_format': 'text/plain',
                                           'x': CHUNK // 2, 'y': CHUNK // 2}, cache).decode('utf-8', 'replace')
            fields = dict(line.strip().split(' = ', 1) for line in info.splitlines() if ' = ' in line)
            if fields:
                flights.add((fields.get('ortofoto', '').strip("'"), (fields.get('data_princ') or fields.get('date', '')).strip("'")))
            labels = Image.new('I', (CHUNK, CHUNK), 0)
            draw = ImageDraw.Draw(labels)
            keys = list(roofs)
            for index, key in enumerate(keys, 1):
                for rings in roofs[key]:
                    for hole, ring in enumerate(rings):
                        draw.polygon([((x - x0) / pixel, (y0 + span - y) / pixel) for x, y in ring], fill=index if not hole else 0)
            label = np.asarray(labels)
            # Keep pixels whose four neighbours share the roof, away from eaves and walls.
            inner = label.copy()
            for axis, shift in ((0, 1), (0, -1), (1, 1), (1, -1)):
                inner[np.roll(label, shift, axis) != label] = 0
            inner[[0, -1], :] = 0
            inner[:, [0, -1]] = 0
            flat = inner.ravel()
            order = np.argsort(flat, kind='stable')
            found, starts = np.unique(flat[order], return_index=True)
            colours = image.reshape(-1, 3)[order]
            for index, start, end in zip(found, starts, [*starts[1:], len(order)]):
                if index:
                    pixels[keys[index - 1]].append(colours[start:end])
    medians = {key: np.median(np.concatenate(parts), 0) for key, parts in pixels.items()
               if parts and sum(len(part) for part in parts) >= 8}
    tile, other = [], 0
    for rgb in medians.values():
        r, g, b = rgb / 255
        high, low = max(r, g, b), min(r, g, b)
        hue = (60 * ((g - b) / (high - low)) % 360) if high == r and high > low else None
        if hue is not None and (hue <= 45 or hue >= 345) and (high - low) / high >= 0.15 and high >= 0.25:
            tile.append(hex_colour(rgb))
        else:
            other += 1
    return {
        'sourceId': config['sourceId'], 'service': config['service'], 'layer': config['layer'],
        'flights': [{'sheet': sheet, 'date': date} for sheet, date in sorted(flights)],
        'groundMetresPerPixel': GROUND, 'roofs': len(roofs), 'sampledRoofs': len(medians),
        'tileRoofs': len(tile), 'otherRoofs': other, 'failedChunks': failed,
    }, tile


def carried(palettes, eraId, part):
    year = YEARS[eraId]
    sampled = [e for e in palettes if part in palettes[e] and palettes[e][part]['basis'] != 'carried']
    before = max((e for e in sampled if YEARS[e] < year), key=YEARS.get, default=None)
    after = min((e for e in sampled if YEARS[e] > year), key=YEARS.get)
    if before is None:  # Before the first sample, the earliest sampled palette carries back.
        before = after
    weight = (YEARS[after] - year) / (YEARS[after] - YEARS[before]) if before != after else 0
    mixed = [{**tone, 'share': round(tone['share'] * weight, 3)} for tone in palettes[before][part]['tones'] if weight] + \
            [{**tone, 'share': round(tone['share'] * (1 - weight), 3)} for tone in palettes[after][part]['tones']]
    sources = sorted(set(palettes[before][part]['sourceIds'] + palettes[after][part]['sourceIds']))
    return {'basis': 'carried', 'from': sorted({before, after}, key=YEARS.get), 'sourceIds': sources, 'tones': mixed}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', type=Path, default=Path(tempfile.gettempdir()) / 'period-palettes')
    # Rejoin only the carried palettes from the committed measured ones, without fetching any source, as for an edition
    # added between two measured ones (c. 1600).
    parser.add_argument('--carried-only', action='store_true')
    args = parser.parse_args()
    if args.carried_only:
        measured = json.loads(PALETTES.read_text())
        # The parts in the order the full run adds them: sampled views, then orthophoto roofs, then carried.
        palettes = {eraId: {part: measured[eraId][part] for part in (*VIEW_PARTS, 'roof')
                            if measured.get(eraId, {}).get(part, {}).get('basis', 'carried') != 'carried'} for eraId in YEARS}
        for eraId in YEARS:
            for part in ('wall', 'trim', 'roof'):
                if part not in palettes[eraId]:
                    palettes[eraId][part] = carried(palettes, eraId, part)
        PALETTES.write_text(json.dumps(palettes, indent=1, ensure_ascii=False) + '\n')
        return
    cache = args.cache
    cache.mkdir(parents=True, exist_ok=True)
    data = json.loads(SAMPLES.read_text())
    measure_boxes(data, cache)

    palettes = {eraId: {} for eraId in YEARS}
    for eraId in YEARS:
        for part in VIEW_PARTS:
            lit = [s for s in data['boxes'] if s['lit'] and s['part'] == part and data['images'][s['image']]['edition'] == eraId]
            if len(lit) >= 2:
                palettes[eraId][part] = {
                    'basis': 'sampled', 'samples': len(lit),
                    'sourceIds': sorted({data['images'][s['image']]['sourceId'] for s in lit}),
                    'tones': tones([s['median'] for s in lit], CLUSTERS[part], MATERIALS[part]),
                }
    data['orthophotos'] = {}
    for eraId, config in ORTHOPHOTOS.items():
        record, tile = sample_orthophoto(eraId, config, cache)
        data['orthophotos'][eraId] = record
        palettes[eraId]['roof'] = {'basis': 'orthophoto', 'samples': len(tile), 'sourceIds': [config['sourceId']],
                                   'tones': tones(tile, 5, MATERIALS['roof'])}
    for eraId in YEARS:
        for part in ('wall', 'trim', 'roof'):
            if part not in palettes[eraId]:
                palettes[eraId][part] = carried(palettes, eraId, part)

    SAMPLES.write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n')
    PALETTES.write_text(json.dumps(palettes, indent=1, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
