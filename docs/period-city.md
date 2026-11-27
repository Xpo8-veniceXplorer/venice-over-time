# Building parcels for 1846–1913

The parcel baseline covers editions 2–5 (1846, c. 1863, c. 1886 and 1913). It starts with the EPFL 1808 cadastre and assigns proposed footprints, eaves and façade types to individual volumes. The four edition slots express a carry-forward assumption. Later dated changes need separate evidence. [Delivery plan](citywide-3d-delivery-plan.md#1846--filled-canals-and-the-western-approach) · [Cadastre sources](cadastre.md)

## Reproduce the export

```sh
npm ci
uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m scripts.period_city.parcels_1846
uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m unittest discover -s test -p '*_test.py'
node --test test/period-city-parcels.test.js
```

The CLI fetches the pinned EPFL release into the ignored `.cache/` directory and verifies its SHA-256 on every run. It uses the checked-in CTRN survey, production boundaries and Austrian concordance, and runs `node scripts/city-extract.mjs --with-tile-metadata` for the modern OSM outlines. Use `--cache` for a different path to the pinned bytes and `--output` for a separate export directory. The bake has its own entry point. [EPFL source pin](../public/cadastre/source.json) · [Survey provenance](city-survey-evidence.md) · [Pipeline](../scripts/period_city/parcels_1846.py)

`scripts.period_city.parcels_1846.records()` yields the generated [GeoJSON](../data/period-city/parcels-1846.geojson.gz) feature dictionaries. The data uses WGS 84 longitude and latitude, rounded to eight decimal places, with sorted feature IDs and JSON keys and zero gzip modification time. The collection's `sources` catalogue resolves the six source lists on each feature. Courtyards, streets and water stay open. Each of the 704 *sottoportici* has a `base` 3.1 m above the parcel's ground reference for its upper volume. The `height` is still relative to ground and `storeys` counts the upper volume above `base`.

The largest building polygon for an EPFL geometry ID takes `epfl1808-<geometry_id>`. If the ID has only *sottoportici*, the largest takes the bare ID. The other polygons append their original `-way-<number>` or `-relation-<number>` reference. Polygons missing the source geometry ID use `epfl1808-unassigned-<way-or-relation>-<number>`. This preserves all 15,950 building and passage polygons, including 69 with a missing source geometry ID and 1,184 additional polygons with a reused ID. Production area comes from the largest area of overlap. One Castello building, `way/10870`, sits about 1.5 m outside the production boundary and takes its nearest area.

## Persistence and coverage

The join computes area in UTM zone 33N. It clips OSM fragments to their tile cores to remove duplicate coverage in tile buffers, discards raised building parts with positive minimum height, and rejoins fragments with the same feature ID. Disconnected components and fragments with different IDs count as separate outlines. Ground-level building parts can still overlap building outlines. The CTRN comparison uses polygonal records with usable survey heights from the snapshot. The two joins run separately so a coarse OSM block outline cannot absorb a more specific CTRN outline.

- **Persisted.** A modern outline covers at least 80% of an 1808 polygon and receives at least 80% coverage back from either that polygon or the union of several qualifying parcels assigned to it. An outline may have persisted by this rule in either modern source.
- **Modified.** At least 15% of the historical polygon overlaps the union of modern outlines in either source, sometimes with a full overlap distributed over several outlines.
- **Gone.** Both sources overlap less than 15% of the 1808 polygon. The output retains these parcels for 1846–1913 because the overlap cannot date a removal. A small overlap can also reflect realignment or a source gap.
- **New.** A modern outline has less than 15% overlap with the historical building and passage union, and at least half of its footprint intersects any mapped 1808 land-register polygon. This flags possible post-1808 buildings. The summary reports unmatched outlines with insufficient register coverage separately. The modern outlines are absent from the period export.

The 15% floor excludes the observed lower-overlap tail. Of 15,950 historical polygons, 759 face zero OSM overlap and another 515 face less than 15%. The corresponding CTRN counts are 4,455 and 2,973. A high one-way overlap is common with OSM. Of the 8,155 historical polygons with at least 80% total OSM coverage, 112 reach 80% in both directions against their best single OSM outline. With CTRN these counts are 1,101 and 33. The 80% reciprocal or merged check filters out simple containment in a much larger modern footprint. The stricter 85% two-way eaves threshold leaves 14 CTRN cases. These are operational thresholds based on the overlap distribution. A dated validation sample would be needed to measure classification accuracy. [Measured histograms and counts](../data/period-city/parcels-1846-summary.json)

| Modern source | Historical polygons with at least 15% coverage | Historical polygons persisted | Modern outlines matched | Modern outlines flagged new | Modern outlines outside 1808 coverage |
| --- | ---: | ---: | ---: | ---: | ---: |
| OSM | 14,676 | 713 | 4,925 | 1,301 | 514 |
| CTRN | 8,522 | 88 | 10,117 | 1,483 | 587 |

The combined result contains **782 persisted, 14,031 modified and 1,137 gone** parcels. The modern sources overlap and their counts describe each source's footprint units. Giudecca has zero of the EPFL building and passage polygons. Its 511 OSM outlines and 585 CTRN outlines are reported as outside 1808 coverage. Its existing scene geometry remains the source for the later integration.

## Heights, roofs and evidence grades

A direct CTRN height is the eaves height above surveyed foot level. Its note records the source row and the two-way overlap basis of the carry-back. The CTRN layer derives from the 2007 or earlier survey and includes subsequent updates. The overlap is a proxy for the persistence of the outline, and the height remains grade C. For inferred heights, 309 historical buildings with at least 65% parcel coverage and 50% reciprocal CTRN coverage serve as local comparisons. Take the median estimated storey count among other buildings within 35 m at between half and twice the target plan area. Where no comparable neighbour is available, use two storeys below 50 m², three below 180 m² and four above that. The conversion of 3.1 m per storey is a modeling assumption. Trincanato's house sections, including the case dei Cappello with residences over ground-floor service rooms, and Gianighian and Pavanini's study of attached housing provide the typology context. No individual plate or section has been verified for the inferred heights. [Trincanato guide catalogue](https://archive.org/details/guidetovenetiand0000trin) · [Gianighian and Pavanini exhibition catalogue](https://openlibrary.org/books/OL43748883M) · [Housing references](city-evidence.md#ordinary-housing-comparisons)

The export has **14 carried-back heights, 3,713 neighbouring estimates and 12,223 footprint-area estimates**. The eaves height runs from 3.1 m to 25.69 m with a 9.3 m median. Every roof is an inferred pitch. The ridge follows the longest exterior edge that has at least half its length within 1 m of mapped street or water, allowing 0.25 m edge simplification. Without a supported frontage, it follows the longest exterior edge. The bearing is clockwise from UTM grid north, modulo 180°. Façade types are inferred massing categories using size, plan compactness, eaves and frontage. The `institutional` type describes a large massing. It does not establish an institution's historical use.

The two Austrian concordance observations marked `match` supply grade A footprint and grade B position in this export. Their notes restrict the agreement to the principal plan and point to the sheet references. The San Marco II comparison has a 3.94 m P90 on three held-out points, and the Dorsoduro VI comparison has no local metric registration. Dorsoduro VI also shows lots 1943–1945 subdividing 1808 parcel 14636 by Calle Gambara. Its grade-C export, `epfl1808-5162`, keeps the licensed 1808 outline and records the observed subdivision, whose physical extent and date remain unresolved. Published comparisons at San Polo and Santa Croce leave whole-outline correspondences unresolved. All other grades are C. [Rialto and Accademia concordance](rialto-accademia-parcel-check.md) · [San Polo and Santa Croce checks](cadastre.md#santa-croce-iii-and-san-polo-ii-comparisons)

EPFL reports weaker alignment at water edges. Independent sheet-by-sheet registration, exact dates of individual Austrian corrections, and written reproduction clearance remain open. The export uses licensed EPFL coordinates and cites the Austrian archive. Its gzip is **1,036,753 bytes**. [Alignment and archive clearance](cadastre.md)
