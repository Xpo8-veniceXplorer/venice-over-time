"""Query the national orthophoto flight index at nine Venice reference points."""

from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
WMS = 'https://wms.pcn.minambiente.it/ogc'
MAP = '/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map'
LAYER = 'OI.DATEVOLO.1994'
MAP_2012 = '/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map'
LAYER_2012 = 'OI.DATEVOLO.2012'
PILOTS = {
    'Rialto': (12.3346, 45.4371, 12.3372, 45.4391),
    'Accademia': (12.3275, 45.4308, 12.3304, 45.4328),
}
POINTS = {
    'Cannaregio': (12.3275, 45.4452),
    'Castello': (12.3522, 45.4342),
    'Dorsoduro': (12.3248, 45.4313),
    'San Marco': (12.3378, 45.4349),
    'San Polo': (12.3317, 45.4379),
    'Santa Croce': (12.324, 45.439),
    'Giudecca': (12.324, 45.4253),
    'San Giorgio Maggiore': (12.344, 45.4291),
    'Sacca Fisola': (12.312, 45.4261),
}


def frame_date(item, map_file=MAP, layer=LAYER):
    area, point = item
    x, y = point
    bounds = (x - .001, y - .001, x + .001, y + .001)
    query = urlencode(dict(map=map_file, service='WMS', version='1.1.1',
                           request='GetFeatureInfo', layers=layer, query_layers=layer,
                           styles='', srs='EPSG:4326', bbox=','.join(f'{v:.6f}' for v in bounds),
                           width=101, height=101, x=50, y=50, format='image/png',
                           info_format='text/plain', feature_count=5))
    request = Request(f'{WMS}?{query}', headers={'User-Agent': 'VeniceOverTime/1.0'})
    with urlopen(request, timeout=60) as response:
        result = response.read().decode()
    if not result.startswith('GetFeatureInfo results:'):
        raise ValueError(f'Unexpected flight index response for {area}')
    sampled = []
    for frame in re.split(r'(?m)^  Feature \d+:', result)[1:]:
        fields = dict(re.findall(r"(?m)^    (\w+) = '([^']*)'", frame))
        if layer == LAYER:
            sampled.append(dict(frame=fields['nome'], date=fields['data'], producer=fields['fonte']))
        else:
            sampled.append(dict(frame=fields['ortofoto'], date=fields['date'], producer='AGEA'))
    return dict(area=area, point=point, orthophotos=sampled)


if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=3) as pool:
        coverage = list(pool.map(frame_date, POINTS.items()))
    pilots = []
    for site, bounds in PILOTS.items():
        west, south, east, north = bounds
        center = (west + east) / 2, (south + north) / 2
        pilots.append(dict(site=site, bounds=bounds,
                           earlier=frame_date((site, center))['orthophotos'],
                           later=frame_date((site, center), MAP_2012, LAYER_2012)['orthophotos']))
    result = dict(service=WMS, map=MAP, layer=LAYER, orthophotoLayer='OI.ORTOIMMAGINI.1994.32',
                  samples=coverage, comparison=dict(map=MAP_2012, layer=LAYER_2012,
                  orthophotoLayer='OI.ORTOIMMAGINI.2012.32', pilots=pilots))
    (ROOT / 'research/data/venice-aerial-dates.json').write_text(json.dumps(result, indent=2) + '\n')
    print(f'Checked {len(coverage)} Venice orthophoto reference points')
