"""Rebuild the Venice city or lagoon OpenMapTiles extract from its dated OpenFreeMap planet."""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import gzip
import math
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'modern'
PLANET = 'https://tiles.openfreemap.org/planet/20261115_080022_pt'
CITY_BOUNDS = (12.275, 45.407, 12.395, 45.462)
LAGOON_BOUNDS = (12.24, 45.33, 12.52, 45.56)
MAX_ZOOM = 14


def tile(lon, lat, zoom):
    n = 2**zoom
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)


def tile_paths(bounds, min_zoom):
    paths = set()
    for z in range(min_zoom, MAX_ZOOM + 1):
        left, bottom = tile(*bounds[:2], z)
        right, top = tile(*bounds[2:], z)
        paths.update(f'{z}/{x}/{y}.pbf' for x in range(left, right + 1) for y in range(top, bottom + 1))
    return paths


def fetch(path):
    request = Request(f'{PLANET}/{path}', headers={'User-Agent': 'VeniceOverTime/1.0'})
    with urlopen(request, timeout=30) as response:
        data = response.read()
    if data.startswith(b'\x1f\x8b'):
        data = gzip.decompress(data)
    target = ROOT / path
    target.parent.mkdir(exist_ok=True, parents=True)
    target.write_bytes(data)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--lagoon', action='store_true', help='Fetch the additional lagoon tiles only')
    args = parser.parse_args()
    city_paths = tile_paths(CITY_BOUNDS, 11)
    paths = tile_paths(LAGOON_BOUNDS, 9) - city_paths if args.lagoon else city_paths
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch, sorted(paths)))
    print(f'Wrote {len(paths)} vector tiles')
