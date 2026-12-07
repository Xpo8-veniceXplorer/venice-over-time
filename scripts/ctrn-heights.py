"""Snapshot the ARPAV Edifici WMS building footprint and eaves records for central Venice."""

from concurrent.futures import ThreadPoolExecutor
import gzip
import json
from pathlib import Path
import sys
from urllib.parse import urlencode
from urllib.error import URLError
from urllib.request import Request, urlopen

from shapely.geometry import box, shape

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'research/data/ctrn-venice.json.gz'
BOUNDS = (12.306, 45.421, 12.374, 45.4512)
SERVICE = 'https://gaia.arpa.veneto.it/geoserver/wms'
LAYER = 'geonode:v_edifici'
LIMIT = 25000
# The wider WMS sectors simplify these five Arsenale volumes into triangles.
# Preserve the close-scale survey outline only for the verified record in each view.
ARSENALE_VIEWS = {
    2855045: (12.3488684, 45.43468125, 12.3500684, 45.43553625),
    2855048: (12.34907094, 45.43498451, 12.35027094, 45.43583951),
    2856603: (12.35005328, 45.43455579, 12.35125328, 45.43541079),
    2859174: (12.34999419, 45.43401478, 12.35119419, 45.43486978),
    2859194: (12.35000014, 45.43419823, 12.35120014, 45.43505323),
}


def request_url(bounds, size):
    query = urlencode(dict(service='WMS', version='1.1.1', request='GetFeatureInfo',
                           layers=LAYER, query_layers=LAYER, srs='EPSG:4326',
                           bbox=','.join(map(str, bounds)), width=size, height=size,
                           x=size // 2, y=size // 2, buffer=129, format='image/png',
                           info_format='application/json', feature_count=LIMIT))
    return f'{SERVICE}?{query}'


def sectors():
    west, south, east, north = BOUNDS
    columns, rows = 4, 3
    longitudes = [west + (east - west) * index / columns for index in range(columns + 1)]
    latitudes = [south + (north - south) * index / rows for index in range(rows + 1)]
    for left, right in zip(longitudes, longitudes[1:]):
        for bottom, top in zip(latitudes, latitudes[1:]):
            yield (left, bottom, right, top), 24
    yield BOUNDS, 96
    yield BOUNDS, 256
    # Request the two pilot footprints at a closer map scale.
    yield (12.3349, 45.43782, 12.3366, 45.4391), 256
    yield (12.3288, 45.43122, 12.3305, 45.4325), 256

def fetch(sector):
    request = Request(request_url(*sector), headers={'User-Agent': 'VeniceOverTime/1.0'})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=30) as connection:
                return json.load(connection)
        except (URLError, TimeoutError):
            if attempt == 2:
                raise


def snapshot(responses):
    records = {}
    bounds = box(*BOUNDS)
    for response in responses:
        features = response['features']
        if not 0 < len(features) < LIMIT or len(features) != response['numberReturned']:
            raise ValueError('The WMS response is empty, inconsistent, or may be truncated')
        for item in features:
            if not shape(item['geometry']).intersects(bounds):
                continue
            props = item['properties']
            identifier = props['idedi']
            record = dict(type='Feature', id=str(identifier), geometry=item['geometry'],
                          properties={key: props[key] for key in ('piede', 'gronda', 'altezza', 'data_ini')})
            previous = records.get(identifier)
            if previous is not None and record['properties'] != previous['properties']:
                raise ValueError(f'Conflicting ARPAV measurement for {identifier}')
            # Later requests use a finer map scale and preserve more outline detail.
            records[identifier] = record
    return dict(type='FeatureCollection', bbox=BOUNDS, features=[records[key] for key in sorted(records)])


def close_scale_record(view):
    identifier, bounds = view
    response = fetch((bounds, 320))
    records = [item for item in response['features'] if str(item['properties']['idedi']) == str(identifier)]
    if len(records) != 1:
        raise ValueError(f'Expected one close-scale ARPAV record for {identifier}')
    return dict(features=records, numberReturned=1)


if __name__ == '__main__':
    if len(sys.argv) > 1:
        data = snapshot(json.loads(Path(path).read_bytes()) for path in sys.argv[1:])
    else:
        with ThreadPoolExecutor(max_workers=4) as pool:
            responses = list(pool.map(fetch, sectors()))
            responses.extend(pool.map(close_scale_record, ARSENALE_VIEWS.items()))
            data = snapshot(responses)
    encoded = json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode()
    OUT.write_bytes(gzip.compress(encoded, mtime=0))
    print(f'Wrote {len(data["features"])} ARPAV building records to {OUT.relative_to(ROOT)}')
