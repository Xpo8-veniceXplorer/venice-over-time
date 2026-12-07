# Independent LiDAR check for Venice

The national PST airborne survey includes a nominal 2 m first-return surface model (DSM) and bare-earth terrain model (DTM) for the Veneto coastal strip. The coastal campaign dates are 9–12 February 2008. The separately catalogued 1 m products cover river corridors surveyed between 2008 and 2010. A region bounding box describes the catalogue extent. The available tile contracts and raster data define actual coverage. [Coastal DSM](https://data.europa.eu/data/datasets/m_amte-299fn3-5483b4fa-b57f-4004-9738-2c2ccbb3935c?locale=en) · [Coastal DTM](https://data.europa.eu/data/datasets/m_amte-299fn3-61d956e7-18a2-4eff-fc53-d88b6afdb04f?locale=en) · [River-corridor DSM](https://data.europa.eu/data/datasets/m_amte-299fn3-f451a878-27b3-43be-bc19-6eeb1362392a?locale=en)

The official WCS returned empty capability and coverage-description lists. All four bounded `GetCoverage` requests returned HTTP 200 with HTML reporting that tile-indexed raster layers lack WCS virtual dataset metadata. The public PST download service made the original GeoTIFF pair available for one contracted eastern cell, `C45421236_0202`, contract 140, acquired 9 February 2008. Ministry attribution is required under CC BY 4.0. [WCS probe and tile index responses](../../data/veneto-lidar-probe.json) · [MASE distribution and license](https://gn.mase.gov.it/portale/distribuzione-dati-pst)

The official grid intersects the atlas extent in 32 candidate 1 m cells and eight candidate 2 m cells. The 1 m candidates have blank acquisition contracts, as do seven of the 2 m candidates. Both bridge pilots fall in the blank coastal cell `C45421232_0202`. A direct download for that cell produced two ZIP archives with zero-byte TIFF members. The public application filters out cells with blank contracts. [PST application](https://sim.mase.gov.it/pst/) · [Official tile index](https://gis.platform.sim.mase.gov.it/portalgis/rest/services/Hosted/Grigliato_lidar/FeatureServer)

## Numeric result

The contracted eastern DSM and DTM each contain 1,000 × 1,000 Float32 cells on the same WGS84 geographic grid, with 88,721 paired valid cells. Atlas city bounds overlap 665,000 grid cells, of which 2,581 have valid paired returns. Within those bounds, DSM minus DTM ranges from −0.010 to 1.500 m.

Of 10,226 CTRN geometries eligible by size and measurement consistency within the atlas bounds, 234 intersect the tile rectangle. Zero have enough paired cells in the interior eaves band for a building comparison. Neither pilot has a contracted tile or a LiDAR eave residual. The atlas retains the CTRN carry-forward evidence grade. [Machine-readable eastern tile check](../../data/veneto-lidar-east.json)

## Reproduce the checks

Run these commands at the repository root. The output directory holds the licensed source rasters and the metadata supplied with the download.

```sh
python3 scripts/verify-veneto-lidar.py
python3 scripts/fetch-veneto-lidar.py .lidar-download
uv run --with rasterio --with 'shapely==2.2.0' python scripts/verify-veneto-lidar.py \
  --dsm .lidar-download/veneto_140_C45421236_0202_DSMFirst.tiff \
  --dtm .lidar-download/veneto_140_C45421236_0202_DTM.tiff \
  --source 'MASE PST coastal tile C45421236_0202 / contract 140' \
  --acquisition 2008-02-09 --license 'CC BY 4.0' \
  --vertical-datum 'Unspecified in delivered metadata; same campaign pair' --extent city
```

The scripts compare aligned DSM and DTM cells on their original grid. For a building, they exclude mixed wall-edge cells, sample a narrow interior band, and use the 20th percentile of paired DSM–DTM elevations as a proxy for eaves above ground. This sampling requires at least eight cells and 75% valid coverage within the band. A residual measures agreement between that proxy and CTRN relative height. Roof pitch, tree returns, footprint displacement, terrain interpolation and the time between surveys affect the proxy. Absolute eaves elevations require a confirmed shared vertical reference. [Verification implementation](../../../scripts/verify-veneto-lidar.py)

**Attribution.** Ministero dell’Ambiente e della Sicurezza Energetica, Piano Straordinario di Telerilevamento, Veneto 2 m DSM First and DTM, tile `C45421236_0202`, contract 140. Comparison statistics derived from the source GeoTIFFs. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
