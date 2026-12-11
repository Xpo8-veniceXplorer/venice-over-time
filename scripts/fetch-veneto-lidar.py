"""Download the two raw MASE PST GeoTIFFs for the coastal tile intersecting Venice, or for the cells given."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import json
from pathlib import Path
from time import monotonic, sleep
from urllib.parse import quote, urlsplit
from urllib.request import Request, urlopen
from zipfile import ZipFile


ORIGIN = 'https://sim.mase.gov.it'
PREFIX = '/core/api/esri'
DOWNLOADS = '/api/v1/downloads'
TILE = dict(fid='81532', tavola='C45421236_0202', regione='Veneto', contratto='140')
MAX_ARCHIVE_BYTES = 25_000_000


def json_request(path, data=None):
    headers = {'User-Agent': 'VeniceOverTime/1.0'}
    if data is not None:
        data = json.dumps(data).encode()
        headers['Content-Type'] = 'application/json'
    request = Request(f'{ORIGIN}{PREFIX}{path}', data=data, headers=headers)
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def download(product, destination):
    suffix, file_product = product
    payload = dict(canale='PST2', prodotto='LIDAR_2014', layer=f'{suffix}_2x2', tileList=[TILE],
                   metadataList=[dict(urn=('urn:li:dataset:(urn:li:dataPlatform:postgres,'
                                          f'gis.pst.veneto_griglia_2x2_{suffix},PROD)@sim_catalog'))])
    result = json_request(DOWNLOADS, payload)
    if result.get('reason') != 'OK' or not result.get('idSessione'):
        raise ValueError(f'MASE did not accept the {suffix} archive request')
    session_path = f'{DOWNLOADS}/{quote(result["idSessione"], safe="")}'
    deadline = monotonic() + 90
    while monotonic() < deadline:
        status = json_request(session_path)
        if status.get('status') == 'error':
            raise ValueError(f'MASE reported a download failure for {suffix}')
        urls = status.get('urls') or []
        if urls:
            break
        sleep(5)
    else:
        raise TimeoutError(f'MASE did not prepare the {suffix} archive in 90 seconds')
    if len(urls) != 1:
        raise ValueError(f'Expected one archive for {suffix}, received {len(urls)}')
    link = urlsplit(urls[0])
    path = link.path.removeprefix(PREFIX)
    if not path.startswith(f'{session_path}/file/'):
        raise ValueError(f'MASE returned an unexpected archive location for {suffix}')
    url = f'{ORIGIN}{PREFIX}{path}' + (f'?{link.query}' if link.query else '')
    with urlopen(url, timeout=30) as response:
        archive = response.read(MAX_ARCHIVE_BYTES + 1)
    if len(archive) > MAX_ARCHIVE_BYTES:
        raise ValueError(f'MASE archive exceeds the expected tile size for {suffix}')
    name = f'veneto_{TILE["contratto"]}_{TILE["tavola"]}_{file_product}.tiff'
    with ZipFile(BytesIO(archive)) as bundle:
        raster = bundle.read(name)
        if not raster:
            raise ValueError(f'MASE returned an empty {name}')
        (destination / name).write_bytes(raster)
        for entry in bundle.namelist():
            if entry.startswith('metadati/') and entry.endswith('.xml'):
                (destination / Path(entry).name).write_bytes(bundle.read(entry))
    print(destination / name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    # The island stock reads the contracted coastal cells over the islands (research/notes/city/islands-bake.md).
    parser.add_argument('--cell', action='append', default=[], metavar='FID:TAVOLA',
                        help='a contract-140 coastal cell of the 2 m grid, such as 81538:C45401236_0202')
    args = parser.parse_args()
    args.destination.mkdir(parents=True, exist_ok=True)
    for cell in args.cell or [f'{TILE["fid"]}:{TILE["tavola"]}']:
        fid, tavola = cell.split(':')
        TILE = dict(TILE, fid=fid, tavola=tavola)
        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(lambda product: download(product, args.destination),
                          [('dsm_first', 'DSMFirst'), ('dtm', 'DTM')]))
