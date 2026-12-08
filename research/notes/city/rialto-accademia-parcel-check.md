# Rialto and Accademia parcel reconciliation pilot

Nine checks compare exact polygons in EPFL’s 1808 vector release with Austrian cadastre sheets for the two Rialto approaches and the Dorsoduro approach to Accademia. The archive describes its Austrian series as updated copies of the Napoleonic plans. The series date range is 1838–1846. The individual sheet survey or correction dates remain open. Renumbering is visible across the sample. For example, 1808 parcel 1830 corresponds to Austrian 711 and 1808 parcel 14634 corresponds to Austrian 1942. [Archive series](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache) · [1808 data and CC BY 4.0 license](https://doi.org/10.5281/zenodo.16761169)

| Approach | Archive sheet | Outcome |
| --- | --- | --- |
| Rialto, San Marco | [San Marco II, ASVE_MA_003229](https://asve.arianna4.cloud/patrimonio/f784f97b-4c59-494e-8363-a1396ae92801) | 1830 matches 711 in the street-facing outline and enclosed court. NN, 1937 and 2073 remain uncertain. |
| Rialto, San Polo | [San Polo III, ASVE_MA_003272](https://asve.arianna4.cloud/patrimonio/9be73178-3b01-4a25-bb50-7bb1fa4fa158) | 9041 and 9042 occupy the analogous wedge beside Fondamenta delle Prigioni. Individual edges and subdivisions remain uncertain. |
| Accademia, Dorsoduro | [Dorsoduro VI, ASVE_MA_003280](https://asve.arianna4.cloud/patrimonio/431c6268-a0f1-40a1-8b1a-2d690bab8100) | 14634 matches 1942 in the courtyard and canal and calle frontage. 14633 remains uncertain. The 14636 site corresponds to three numbered pink parts in the Austrian depiction, 1943, 1944 and 1945. The subdivision difference alone cannot date a construction or demolition event. |

Dorsoduro VI shows the Campo della Carità waterfront and a dotted traghetto route across the canal. [Dorsoduro IX](https://asve.arianna4.cloud/patrimonio/be4f7c40-1b25-474e-b4da-8732dd5039b4) continues south and east of the campo. The San Marco side of the Accademia crossing remains outside this pilot. The quarter contains many more parcels than the sample.

## Local fit east of Rialto

Four points on three buildings fit an affine transform to the licensed parcel geometry in WGS84 / UTM zone 33N. The published control pixels are relative to the 1,273-pixel IIIF overview, measured from the upper left. Three distinct parcels supplied withheld checkpoints. San Bartolomio’s northwest corner differed by 3.94 m, the canal-side corner of 1393 by 2.24 m, and the courtyard corner of 1937 by 1.95 m. The median is 2.24 m and the nearest-rank P90 is 3.94 m. This exceeds the plan’s 3 m target. The samples measure local agreement with the 1808 vectors. Both historical products depend partly on the Napoleonic map, and the small check set cannot establish absolute geodetic accuracy.

The four courtyard-corner offsets for the match 1830/711 were 2.42, 4.93, 6.76 and 4.10 m. The 1830 street corner contributed to calibration, so these measurements are reported beside the continuity evidence and excluded from the independent check set. The putative northwest corner of 2073/1044 differed by 16.04 m. That tentative point is also excluded from the check set. Either changed depiction or eastward extrapolation could contribute. San Polo III and Dorsoduro VI have visual checks only.

## Repeat the checks

The [machine-readable concordance](../../data/parcel-reconciliation/rialto-accademia.json) contains the exact EPFL feature IDs, parcel numbers, archive links, fixed controls and observations. Its overview downloads carry pinned SHA-256 digests. For manual inspection, the archive also supplies the detail regions below. Those regions were fetched for private inspection and are referenced by links.

- San Marco II, Riva del Ferro and San Bartolomio. [IIIF detail](https://asvenezia.jarvis.memooria.org/images/iiif/db/c5a0e7c0-75d2-41ce-9f01-e99a2a43989e/2640,4640,3200,2720/1200,/0/default.jpg)
- San Polo III, Rialto waterfront wedge. [IIIF detail](https://asvenezia.jarvis.memooria.org/images/iiif/db/51c1f45e-8867-41cf-9917-fb04a3e00d7b/2400,3480,1440,1200/1080,/0/default.jpg)
- Dorsoduro VI, Calle Gambara and Campo della Carità. [IIIF detail](https://asvenezia.jarvis.memooria.org/images/iiif/db/4fe87bab-28bf-410b-beae-f074f814a780/2200,5760,2300,1620/1150,/0/default.jpg)

Recalculate the residuals and check the published candidates against the pinned EPFL release:

```sh
uv run --with 'numpy==2.4.4' --with 'pyproj==3.8.0' python scripts/reconcile-austrian-parcels.py --check-candidates
```

The two matched cases supply building-level review candidates in the 1846 tracing layer. Each uses the original CC BY 4.0 vector geometry and carries uncertainty for its position and date. Heights, roof and appearance remain unknown. The check publishes archive citations and measured comparisons, with no Austrian raster or redigitized footprint. [Archive reproduction use terms](https://archiviodistatovenezia.it/servizi-al-pubblico/servizio-di-fotoriproduzione/uso-di-immagini-di-documenti/)

In the 1846 reconstruction, the opening at Calle Gambara uses the 1808 courtyard ring from EPFL way 6605. Sheet VI corroborates the open court. Clipping the ordinary wall at this location clears about 38 m² of courtyard at close zoom. A 0.15 m export allowance keeps the inner edge clear in the pitched roof and the zoom 15–16 tiles. At lower zoom, quantization leaves up to 4.7 m² along the court edge. Local registration of the Austrian sheet remains unresolved.
