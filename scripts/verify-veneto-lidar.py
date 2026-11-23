"""Probe Veneto's public LiDAR WCS or compare a local DSM/DTM pair with CTRN eaves."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from html import unescape
import json
from math import hypot
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
WCS = 'https://wms.pcn.minambiente.it/ogc'
MAP = '/ms_ogc/WMS_v1.3/servizi-LiDAR/LIDAR_VENETO.map'
PST_INDEX = ('https://gis.platform.sim.mase.gov.it/portalgis/rest/services/'
             'Hosted/Grigliato_lidar/FeatureServer')
PILOTS = {
    'Rialto': (12.3346, 45.4371, 12.3372, 45.4391),
    'Accademia': (12.3275, 45.4308, 12.3304, 45.4328),
}
CITY = (12.306, 45.421, 12.374, 45.4512)


def probe(request):
    query = urlencode(dict(map=MAP, service='WCS', version='2.0.1', **request), doseq=True)
    url = f'{WCS}?{query}'
    result = dict(url=url)
    body = b''
    try:
        with urlopen(Request(url, headers={'User-Agent': 'VeniceOverTime/1.0'}), timeout=30) as response:
            result.update(status=response.status, contentType=response.headers.get_content_type())
            body = response.read(65_536)
    except HTTPError as error:
        result.update(status=error.code, contentType=error.headers.get_content_type())
        body = error.read(65_536)
    except (URLError, TimeoutError) as error:
        return dict(result, error=str(error))
    try:
        document = ElementTree.fromstring(body)
    except ElementTree.ParseError:
        if body.startswith((b'II*\0', b'MM\0*', b'II+\0', b'MM\0+')):
            result['format'] = 'GeoTIFF'
        else:
            message = body.decode(errors='replace')
            if 'WCS server error.' in message:
                result['error'] = unescape(message[message.index('WCS server error.'):].split('<', 1)[0]).strip()
            else:
                result['responsePrefix'] = message[:160].strip()
        return result
    if document.tag.lower() == 'html':
        message = ''.join(document.itertext()).strip()
        return dict(result, document='HTML', error=message[message.index('WCS server error.'):]
                    if 'WCS server error.' in message else message[:160])
    result.update(document=document.tag.rsplit('}', 1)[-1],
                  coverageIds=[node.text for node in document.findall('.//{*}CoverageId')],
                  exceptions=[node.text for node in document.findall('.//{*}ExceptionText')])
    return result


def tile_index(layer):
    fields = 'fid,tavola,contratto,data,x1,y1,x2,y3'
    query = urlencode(dict(where='1=1', geometry=','.join(map(str, CITY)),
                           geometryType='esriGeometryEnvelope', inSR=4326, outFields=fields,
                           returnGeometry='false', f='json'))
    url = f'{PST_INDEX}/{layer}/query?{query}'
    with urlopen(Request(url, headers={'User-Agent': 'VeniceOverTime/1.0'}), timeout=30) as response:
        result = json.load(response)
    candidates = [item['attributes'] for item in result['features']]
    available = [item for item in candidates if str(item['contratto'] or '').strip()]
    counts = {}
    for name, (west, south, east, north) in PILOTS.items():
        counts[name] = sum(tile['x1'] < east and tile['x2'] > west and tile['y3'] < north
                           and tile['y1'] > south for tile in available)
    return dict(url=url, candidateTiles=len(candidates), availableTiles=available, pilotTiles=counts)


def service_report():
    requests = [dict(request='GetCapabilities')]
    west, south, east, north = PILOTS['Rialto']
    for group in ('1x1', '2x2'):
        for product in ('DSM_FIRST', 'DTM'):
            identifier = f'EL.LIDAR.VENETO.{group}.{product}'
            requests.append(dict(request='DescribeCoverage', coverageId=identifier))
            requests.append(dict(request='GetCoverage', coverageId=identifier, format='image/tiff',
                                 subset=[f'Long({west},{east})', f'Lat({south},{north})']))
    with ThreadPoolExecutor(max_workers=3) as pool:
        wcs = list(pool.map(probe, requests))
        grid_2m, grid_1m = pool.map(tile_index, (1, 2))
    return dict(service='MASE Veneto LiDAR', requests=wcs,
                tileIndex={'2m': grid_2m, '1m': grid_1m})


def raster_samples(region, dsm, dtm):
    import numpy as np
    from rasterio.errors import WindowError
    from rasterio.features import geometry_mask, geometry_window

    if region.is_empty:
        return 0, np.array([])
    try:
        window = geometry_window(dsm, [region])
    except WindowError:
        return 0, np.array([])
    elevations = dsm.read(1, window=window, masked=True)
    ground = dtm.read(1, window=window, masked=True)
    inside = geometry_mask([region], elevations.shape, dsm.window_transform(window), invert=True)
    valid = inside & ~(np.ma.getmaskarray(elevations) | np.ma.getmaskarray(ground))
    valid &= np.isfinite(elevations.data) & np.isfinite(ground.data)
    heights = elevations.data[valid].astype(float) - ground.data[valid]
    return int(inside.sum()), heights


def compare(args):
    import numpy as np
    import rasterio
    from rasterio.warp import transform, transform_bounds, transform_geom
    from shapely.geometry import box, mapping, shape

    from ctrn_survey import survey_records

    areas = PILOTS if args.extent == 'pilots' else {'City': CITY}
    records = list(survey_records(lambda geometry: geometry))
    by_area = {}
    with rasterio.open(args.dsm) as dsm, rasterio.open(args.dtm) as dtm:
        if dsm.crs is None or dsm.crs != dtm.crs or dsm.transform != dtm.transform or dsm.shape != dtm.shape:
            raise ValueError('DSM and DTM must use the same referenced grid and extent')
        metric_crs = dsm.crs
        pixel_span = max(dsm.res)
        if dsm.crs.is_geographic:
            metric_crs = 'EPSG:32633'
            longitude, latitude = (dsm.bounds.left + dsm.bounds.right) / 2, (dsm.bounds.bottom + dsm.bounds.top) / 2
            dx, dy = dsm.res
            xs, ys = transform(dsm.crs, metric_crs, [longitude, longitude + dx, longitude],
                               [latitude, latitude, latitude + dy])
            pixel_span = max(hypot(xs[i] - xs[0], ys[i] - ys[0]) for i in (1, 2))
        elif not dsm.crs.is_projected or dsm.crs.linear_units_factor[1] != 1:
            raise ValueError('Expected a projected metre grid or geographic coordinates')
        if pixel_span > 2.3 or any(
                raster.count != 1 or raster.colorinterp[0].name == 'palette'
                or raster.scales[0] != 1 or raster.offsets[0] != 0 for raster in (dsm, dtm)):
            raise ValueError('Expected single-band numeric elevation rasters at nominal 2 m or finer')
        raster_extent = box(*transform_bounds(dsm.crs, 'EPSG:4326', *dsm.bounds))
        raster_metadata = dict(crs=str(dsm.crs), bounds=list(dsm.bounds), pixelSize=list(dsm.res),
                               largestPixelSideM=round(pixel_span, 3))
        for area, bounds in areas.items():
            extent = box(*bounds)
            rows = []
            considered = covered = 0
            for footprint, evidence in records:
                if not extent.contains(footprint.representative_point()):
                    continue
                projected = shape(transform_geom('EPSG:4326', metric_crs, mapping(footprint)))
                if projected.area < 18:
                    continue
                considered += 1
                if not footprint.intersects(raster_extent):
                    continue
                covered += 1
                # Exclude mixed pixels at walls and sample the adjacent interior band.
                band = projected.buffer(-pixel_span * 0.75).difference(projected.buffer(-pixel_span * 2.5))
                if band.is_empty:
                    continue
                native_band = shape(transform_geom(metric_crs, dsm.crs, mapping(band)))
                interior, heights = raster_samples(native_band, dsm, dtm)
                cells = int(heights.size)
                if cells < 8 or cells < 0.75 * interior:
                    continue
                height = float(np.percentile(heights, 20))
                surveyed = evidence['survey_height_m']
                rows.append(dict(idedi=evidence['height_source_id'], cells=cells,
                                 ctrnHeightM=surveyed, lidarEaveProxyM=round(height, 3),
                                 residualM=round(height - surveyed, 3)))
            native_extent = shape(transform_geom('EPSG:4326', dsm.crs, mapping(extent)))
            raster_cells, heights = raster_samples(native_extent, dsm, dtm)
            residuals = [abs(row['residualM']) for row in rows]
            by_area[area] = dict(rasterCells=raster_cells, pairedValidCells=int(heights.size),
                                 normalizedRangeM=([round(float(heights.min()), 3),
                                                    round(float(heights.max()), 3)] if heights.size else None),
                                 eligible=considered, withinRasterExtent=covered, sampled=len(rows),
                                 withinOneMetre=sum(value <= 1 for value in residuals),
                                 medianAbsoluteResidualM=(round(float(np.median(residuals)), 3)
                                                          if residuals else None), records=rows)
    return dict(source=args.source, acquisition=args.acquisition, license=args.license,
                verticalDatum=args.vertical_datum, raster=raster_metadata,
                method='DSM minus DTM, interior eaves band, 20th percentile', areas=by_area)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dsm', type=Path)
    parser.add_argument('--dtm', type=Path)
    parser.add_argument('--source')
    parser.add_argument('--acquisition')
    parser.add_argument('--license')
    parser.add_argument('--vertical-datum')
    parser.add_argument('--extent', choices=('pilots', 'city'), default='pilots')
    args = parser.parse_args()
    try:
        if args.dsm or args.dtm:
            if not all((args.dsm, args.dtm, args.source, args.acquisition, args.license, args.vertical_datum)):
                parser.error('Raster comparison requires both rasters and their source, acquisition, license and common vertical datum')
            report = compare(args)
        else:
            report = service_report()
    except ValueError as error:
        parser.error(str(error))
    print(json.dumps(report, indent=2))
