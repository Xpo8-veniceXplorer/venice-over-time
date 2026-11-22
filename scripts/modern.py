"""Rebuild the bounded Venice OpenMapTiles extract from its dated OpenFreeMap planet."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import gzip
import math
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'modern'
PLANET = 'https://tiles.openfreemap.org/planet/20261115_080022_pt'
BOUNDS = (12.275, 45.407, 12.395, 45.462)


def tile(lon, lat, zoom):
    n = 2**zoom
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)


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
    paths = []
    for z in range(11, 15):
        left, bottom = tile(*BOUNDS[:2], z)
        right, top = tile(*BOUNDS[2:], z)
        paths.extend(f'{z}/{x}/{y}.pbf' for x in range(left, right + 1) for y in range(top, bottom + 1))
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch, paths))
    print(f'Wrote {len(paths)} vector tiles')
