"""Build the dated XYZ tile pyramids from the catalogued scans and fixed control points."""

import argparse
import csv
import hashlib
import json
import math
from pathlib import Path
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
TILE = 256
EARTH_RADIUS = 6378137
# LOC's Ughi JP2 has documented dimensions of 21,534 × 15,940.
Image.MAX_IMAGE_PIXELS = 350_000_000


def world(lon, lat):
    return [(lon + 180) / 360, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2]


def geographic(x, y):
    return [360 * x - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y))))]


def source_image(spec, cache):
    path = cache / spec['filename']
    if not path.exists():
        url = spec['download']
        if not url:
            raise SystemExit(f'Prepare {path} using satellite.py before building.')
        with urlopen(Request(url, headers={'User-Agent': 'VeniceOverTime/1.0'}), timeout=90) as response:
            path.write_bytes(response.read())
    if hashlib.sha256(path.read_bytes()).hexdigest() != spec['sha256']:
        raise ValueError(f'Unexpected source checksum for {path}.')
    source = Image.open(path)
    if source.format == 'JPEG2000':
        source.reduce = 3  # Native wavelet overview; avoid decoding the gigabyte master.
    return source.convert('RGBA')


def register(spec, points):
    # x,y use a 1500-pixel-wide copy of the uncropped source scan.
    xy = np.array([[float(p['x_at_1500']), float(p['y_at_1500']), 1] for p in points])
    ground = np.array([world(float(p['longitude']), float(p['latitude'])) for p in points])
    fit = np.array([p['role'] == 'fit' for p in points])
    transform = np.linalg.lstsq(xy[fit], ground[fit], rcond=None)[0]
    errors = np.linalg.norm(xy[~fit] @ transform - ground[~fit], axis=1)
    meters = errors * (2 * math.pi * EARTH_RADIUS * math.cos(math.radians(45.44)))
    count, median, p90 = len(meters), round(np.median(meters)), math.ceil(np.percentile(meters, 90, method="inverted_cdf"))
    print(f"{spec['id']}: {count} check points, median {median} m, P90 {p90} m")
    return transform, {
        'checkpoints': count, 'medianMeters': median, 'p90Meters': p90,
        'maxMeters': round(max(meters)),
    }


def build(spec, points, cache, assets):
    record = dict(spec['record'])
    output = assets / 'v1' / spec['id']
    output.mkdir(parents=True, exist_ok=True)
    source = source_image(spec, cache)
    scale = source.width / 1500
    mask_points = np.array(spec['mask'])
    mask = Image.new('L', source.size, 0)
    ImageDraw.Draw(mask).polygon([tuple(p * scale) for p in mask_points], fill=255)
    source.putalpha(mask)
    if points:
        transform, qa = register(spec, points)
        record['registration'] = qa
        n, p90 = qa['checkpoints'], qa['p90Meters']
        record['accuracy'] = f"District-scale alignment. At {n} held-out points, 90% of offsets were within {p90} m."
        record['accuracyIt'] = f"Confronto a scala di quartiere. Su {n} punti indipendenti, il 90% degli scarti è entro {p90} m."
    else:
        west, south, east, north = spec['satelliteBounds']
        x0, y0 = world(west, north)
        x1, y1 = world(east, south)
        transform = np.array([[(x1 - x0) / 1500, 0], [0, (y1 - y0) * scale / source.height], [x0, y0]])
    polygon = np.c_[mask_points, np.ones(len(mask_points))] @ transform
    record['footprint'] = [[round(v, 7) for v in geographic(x, y)] for x, y in polygon]
    xmin, ymin = polygon.min(axis=0)
    xmax, ymax = polygon.max(axis=0)
    west, north = geographic(xmin, ymin)
    east, south = geographic(xmax, ymax)
    record['bounds'] = [west, south, east, north]
    record['assetVersion'] = 1
    record['minzoom'] = 11
    record['maxzoom'] = spec['nativeZoom']
    record['tiles'] = [f"/maps/v1/{spec['id']}/{{z}}/{{x}}/{{y}}.webp"]
    record['thumbnail'] = f"/maps/v1/{spec['id']}/thumbnail.webp"
    crop = source.crop(tuple(round(v * scale) for v in spec['detail']))
    crop.thumbnail((240, 120), Image.Resampling.LANCZOS)
    crop.save(output / 'thumbnail.webp', quality=84, method=6)
    inverse = np.linalg.inv(transform[:2])
    for z in range(record['minzoom'], record['maxzoom'] + 1):
        ntiles = 2**z
        # Reproject every output pixel in XYZ order to its source pixel. Include
        # transparent tiles between the source footprint and its bounding box.
        basis = inverse * scale / (ntiles * TILE)
        for x in range(math.floor(xmin * ntiles), math.floor(xmax * ntiles) + 1):
            tile_dir = output / str(z) / str(x)
            tile_dir.mkdir(parents=True, exist_ok=True)
            for y in range(math.floor(ymin * ntiles), math.floor(ymax * ntiles) + 1):
                origin = (np.array([x, y]) / ntiles - transform[2]) @ inverse * scale
                coeff = (basis[0, 0], basis[1, 0], origin[0], basis[0, 1], basis[1, 1], origin[1])
                tile = source.transform((TILE, TILE), Image.Transform.AFFINE, coeff, resample=Image.Resampling.BICUBIC)
                tile.save(tile_dir / f'{y}.webp', quality=83, method=4)
    return record


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, required=True)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    specs = json.loads((HERE / 'sources.json').read_text())
    with (HERE / 'control-points.csv').open() as f:
        rows = list(csv.DictReader(f))
    records = [build(s, [r for r in rows if r['edition'] == s['id']], args.cache, ROOT / 'public/maps') for s in specs]
    (ROOT / 'research/data/surveys.json').write_text(json.dumps(records, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
