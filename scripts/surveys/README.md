# Historical editions

The five plans support district-scale comparisons. The 1997 satellite scene shows the city and lagoon at a native ground sampling distance of 30 m. The filenames under `public/maps/v1/` are release assets. Each edition includes bounded Web Mercator XYZ tiles at zooms 11 through its native display zoom, a transparent mask and a small local thumbnail. The browser can overzoom the last tile level.

| Edition | Original and reuse evidence | Depiction and coverage |
| --- | --- | --- |
| c. 1729 | [Library of Congress, 2006629148](https://www.loc.gov/item/2006629148/), World Digital Library reuse advisory on the item | Ughi’s eight joined sheets. The city and Giudecca are included. The mask removes peripheral cartouches and portions of the damaged edges. |
| 1846 | [Boston Public Library, ht2509636](https://ark.digitalcommonwealth.org/ark:/50959/ht2509636), no known restrictions on use | The printed inscription dates the revision through 1846. The causeway is absent on this sheet. Use a documented chronology when interpreting the mapmaker’s omissions. |
| c. 1863 | [Boston Public Library, k643h212m](https://ark.digitalcommonwealth.org/ark:/50959/k643h212m), no known restrictions on use | The library dates Ettling’s Dispatch Atlas plan to approximately 1863. The railway reaches the western city on the sheet. The survey date is unknown. |
| c. 1886 | [Library of Congress, 2001620482](https://www.loc.gov/item/2001620482/), World Digital Library reuse advisory on the item | Wagner & Debes guidebook plan. Inset lagoon map excluded. The library supplies an approximate publication date. |
| 1913 | [Public-domain image record](https://commons.wikimedia.org/wiki/File:Venice_center_1913_map.jpg), [University of Texas Libraries source file](https://maps.lib.utexas.edu/maps/historical/venezia_italy_1913.jpg) | Baedeker’s Northern Italy edition. The Arsenal basins, the western railway yards and Sant’Elena are depicted differently from the earlier Wagner & Debes sheet. Inset excluded. Survey dates unknown. |
| 17 September 1997 | [USGS scene](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LT05_L2SP_191029_19970917_02_T1), [USGS public-domain terms](https://www.usgs.gov/centers/eros/science/landsat-data-access) | Landsat 5 TM, Collection 2 Level-2 Tier 1. Cropped to Venice from one acquisition at 09:25 UTC. Surface reflectance bands 3/2/1 display as red/green/blue. The QA raster flags approximately 0.034% of crop pixels for fill, cloud or shadow. |

These dates replace the proposed cadastral sheets and twentieth-century surveys in the acquisition plan. Item-level rights, complete sheet inventories and measured registration for those candidates are still outstanding. The nineteenth-century figure-ground plans are distinct dated cartographic editions. Dates printed on a guidebook or catalogued by a library can differ from dates of the underlying measurements.

## Registration

`control-points.csv` stores the full source-image positions in a common frame 1,500 pixels wide, preserving each scan’s aspect ratio. The coordinates address the original scan including its margins. Modern reference coordinates and the Ughi scan positions come from the [Map Warper control-point record for map 28859](https://mapwarper.net/api/v1/maps/28859/gcps). Rows retain the provider’s stable point identifiers. On each other plan the corresponding features were located against the complete map image. Source map detail, cursor position and the reference observations all contribute to error.

An affine fit to the rows marked `fit` places each image in Web Mercator. Two grossly inconsistent Ughi reference marks (268536 and 268537, each approximately 0.5 km from the neighboring fit) were excluded. The rows marked `check` are withheld from fitting. Results below give ground distances corrected for Venice’s latitude. P90 uses nearest rank, rounded up to the next meter.

| Edition | Held-out points | Median | P90 |
| --- | ---: | ---: | ---: |
| c. 1729 | 13 | 35 m | 68 m |
| 1846 | 16 | 24 m | 37 m |
| c. 1863 | 16 | 27 m | 92 m |
| c. 1886 | 16 | 30 m | 63 m |
| 1913 | 16 | 29 m | 71 m |

All five exceed the plan’s proposed 20 m street-comparison target. The app displays the measured uncertainty. A contemporary pin can fall beside the corresponding feature on an old sheet. The held-out marks sample individual sites; they cannot bound the error everywhere on a sheet. The 1997 crop preserves the USGS product geotransform; its native resolution limits comparisons of individual streets.

## Rebuild

The application serves the committed assets directly. To regenerate them, use Python 3.13, Pillow 13.0.0, NumPy 2.5.5 and rasterio 1.5.2. From the repository root, run:

```sh
uv run --python 3.13 --with 'pillow==13.0.0' --with 'numpy==2.5.5' --with 'rasterio==1.5.2' python scripts/surveys/satellite.py --cache .survey-cache
uv run --python 3.13 --with 'pillow==13.0.0' --with 'numpy==2.5.5' python scripts/surveys/build.py --cache .survey-cache
```

The first command reads a small window of each georeferenced band and uses a temporary Planetary Computer read token. The second downloads the catalogue derivatives recorded in `sources.json`, verifies each SHA-256 before decoding, fits each transform, applies the source-coordinate masks, exports 256-pixel WebP tiles and generates `research/data/surveys.json`. Source URLs, expected file digests, mask vertices, thumbnail crops, native zooms and source-language credits are recorded with the build inputs. Keep source downloads and the virtual environment out of commits. Publish a new asset version when changing imagery or registration so cached deep links retain their original edition.
