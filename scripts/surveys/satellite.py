"""Prepare the small Venice crop from the public-domain USGS Landsat Collection 2 scene."""

import argparse
import json
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from rasterio.vrt import WarpedVRT
from rasterio.warp import transform_bounds

# The planetary computer hosts the USGS Collection 2 Level-2 cloud-optimized GeoTIFFs.
SCENE = 'LT05_L2SP_191029_19970917_02_T1'
SERVICE = 'https://planetarycomputer.microsoft.com/api'
ITEM = f'{SERVICE}/stac/v1/collections/landsat-c2-l2/items/{SCENE}'
TOKEN = f'{SERVICE}/sas/v1/token/landsateuwest/landsat-c2'


def prepare(cache):
    with urlopen(ITEM, timeout=30) as response:
        item = json.load(response)
    with urlopen(TOKEN, timeout=30) as response:
        token = json.load(response)['token']
    spec = next(s for s in json.loads(Path(__file__).with_name('sources.json').read_text()) if s['id'] == '1997')
    bounds = transform_bounds('EPSG:4326', 'EPSG:3857', *spec['satelliteBounds'])
    transform = from_bounds(*bounds, 280, 230)
    colors = []
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.TIF', GDAL_HTTP_TIMEOUT=30):
        for band in ['qa_pixel', 'red', 'green', 'blue']:
            asset = item['assets'][band]
            with rasterio.open(f"{asset['href']}?{token}") as source, WarpedVRT(
                source, crs='EPSG:3857', transform=transform, width=280, height=230,
                resampling=Resampling.nearest if band == 'qa_pixel' else Resampling.bilinear,
            ) as projected:
                a = projected.read(1)
            if band == 'qa_pixel':
                flagged = np.mean((a & 0b11111) != 0)  # fill, dilated cloud, cirrus, cloud, cloud shadow
                print(f'Fraction flagged in cropped QA raster: {flagged:.5%}')
                if flagged > 0.002:
                    raise ValueError('More than 0.2% of the crop is flagged in the source QA raster.')
            else:
                colors.append(a)
    rgb = np.stack(colors, axis=-1) * 0.0000275 - 0.2
    rgb = (np.clip(rgb / 0.25, 0, 1) ** 0.65 * 255).astype('uint8')
    cache.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgb).save(cache / spec['filename'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, required=True)
    prepare(parser.parse_args().cache)
