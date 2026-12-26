# Cadastral references for Venice

## Napoleonic land register of 1808

The atlas publishes the parcel geometries prepared by Isabella di Lenardo, Cédric Viaccoz, Paul Guhennec, Carlo Musso and Frédéric Kaplan. Their 2025 dataset release carries CC BY 4.0. It describes a survey from 1808. The atlas preserves the original geometry IDs, geometry categories, and parcel and parish labels where present. It omits other fields and clips, quantizes and simplifies the geometry for Web Mercator vector tiles. [Dataset paper](https://doi.org/10.5334/johd.371) · [Licensed release](https://doi.org/10.5281/zenodo.16761169) · [Tile provenance](../../../public/cadastre/source.json)

The source contains 24,430 polygons, including 15,246 classified as buildings and 7,887 as courtyards. The remaining records include covered passages, streets, water and two unclassified polygons. The tile export bounds are 12.3065061°–12.3698376° E and 45.4241568°–45.4522034° N. The download declares CRS84 and uses longitude followed by latitude. The bounds describe the vector file's extent. Gaps within that extent may reflect gaps in the source. The six sestieri in the register's standardized district field do not establish complete coverage of the seventh production area, Giudecca. [Repository data dictionary](https://github.com/epfl-timemachine/venice-1808-landregister/tree/15dafe2f9d72bbcc4b6bec59f54ea1b95fa5c717)

The authors aligned the historical maps using present-day OpenStreetMap and historical landmarks. They identify bridges, canals and banks as less accurate. At matched unchanged houses, the P90 offset from today's survey is within the delivery plan's proposed 3 m only in San Polo. Compliance across each area remains unverified. [Held-out residuals by sheet](#held-out-residuals-by-sheet) The overlay shows the source geography for 1808 above the atlas's geographic background. The footprint of an individual building in c. 1729 or 1846 requires evidence for that date. The source provides no eaves, roof or façade dimensions. [Dataset paper](https://doi.org/10.5334/johd.371)

Warm terracotta shows source-classified buildings, pale ochre courtyards, light cream streets, deeper ochre covered passages and muted green water. The atlas serves the parcel tiles at zooms 14–16 and overzooms those tiles for closer inspection. To refresh the release from the pinned upstream GeoJSON, install the project's Node dependencies and run:

```sh
node scripts/tile-cadastre.mjs
node --test test/cadastre-1808.test.js
```

The script checks the upstream SHA-256 before decoding. The pinned bytes also match Zenodo's recorded MD5 `e1b8ce39f7fd2c054ea918c4fd77c18e`. The deployed atlas loads local tiles on demand.

## Catastici of 1740

The pinned May 2026 export has 32,361 unique records with coordinates in EPSG:32633. There are 10,743 nonempty `id_napo` values and 10,734 rows with parseable numeric references. Of those, 10,732 rows reference one or more of 4,632 original 1808 map parcel numbers. The same number of rows happen to match the operational `geometry_id` values numerically. The spatial check distinguishes them. Using `parcel_number`, 10,322 records are within 1 m of at least one matched polygon and 10,584 are within 10 m. Using `geometry_id`, zero records are within 10 m. The count treats comma-, semicolon- and space-separated integers as candidate parcel references and normalizes decimal strings ending in zero. [Pinned transcription and data dictionary](https://github.com/epfl-timemachine/venice-1740-landregister/tree/6a01d71595738e168c9290b490c4b1bb408067a7)

The 1740 study describes a textual register whose modern point locations were inferred partly by comparing it with 1808 parcels. The distance check identifies the compatible join field. It cannot establish independent positional accuracy, the configuration of a building’s footprint in 1740, or its presence in c. 1729. The standalone EPFL repository provides no explicit reuse terms. An earlier paper points to separate research extracts in its associated MIT-licensed software repository. Those terms leave reuse of the May 2026 export unresolved. This atlas cites the aggregate findings. [Study and data-availability statement](https://doi.org/10.1017/chr.2025.10014) · [Earlier study repository](https://github.com/dhlab-epfl/venice-agents)

To reproduce the aggregate check against the pinned source files:

```sh
uv run --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python scripts/check-catastici-linkage.py
```

## Austrian city sheets, 1838–1846

Archivio di Stato di Venezia's catalogue describes the Austrian series as updated copies of the Napoleonic sheets, alongside attachments and later correction sheets. The city plans assembled for publication are described at 1:1,000. The [sheet register](austrian-cadastre-sheets.csv) gives the archive records and available IIIF manifest links for 81 records across all eight city catalogue groups. The register includes 80 IIIF manifest links, including six sheets under Giudecca’s 1841 correction. The San Marco `F.U.` record exposes a 10,184 × 7,848-pixel scan, for example. The IIIF manifests can be opened through the linked archive records. [ASVe series](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache) · [San Marco sample manifest](https://asvenezia.jarvis.memooria.org/meta/iiif/da309d4f-6b51-4b34-9323-75711b7b7a33/manifest) · [Printed sestiere assemblies](https://www.conoscerevenezia.it/?p=123238)

All 80 linked archive manifests were retrieved. Their metadata provides no explicit reuse terms. The archive describes fee-exempt publication, including open access, subject to a request and written clearance. Other uses may require a concession and fee. Conoscere Venezia labels its separate printed reproductions CC BY-NC-SA 4.0. The atlas cites the Austrian sheets and uses licensed EPFL vectors for the parcel references. Individual survey and correction dates still need confirmation within the 1838–1846 series. [ASVe reproduction terms](https://archiviodistatovenezia.it/servizi-al-pubblico/servizio-di-fotoriproduzione/uso-di-immagini-di-documenti/) · [Printed reproduction terms](https://www.conoscerevenezia.it/?p=123238)

**Permission.** The atlas may publish what it reads on these sheets, for the city and the island groups: sheet crops, control points and derived geometry. The project owner confirmed the archive's clearance for the city sheets on 10 December 2026 and for all of them on 26 December 2026. It covers publication by the atlas, with credit to the Archivio di Stato di Venezia, and does not allow others to reuse the readings ([licences](../../../LICENSE-RESEARCH.md)). The research directory marks these files and sources `permission`. Registers and data files dated earlier may still call them restricted, or held under human-only actions 1 and 30. That hold has ended.

The parcel review covered 21 manual cases across five sheets, involving 26 Austrian labels counted by sheet. Together with the San Marco II interior-colour screen, it examined 70 distinct EPFL building polygons out of 15,246. Five of the 54 polygons in that screen had building-colour interiors. The total number of distinct Austrian lots remains unknown. The 1846 scene’s separate inventory counts 5,401 assigned ordinary IDs and 260 outside the mapped areas, including proxies. The tracing layer has four flat EPFL references for 1846, two from the Rialto and Accademia reconciliation and two at San Polo. The checks establish no additional complete footprint for the 1846 edition. [Interior screen](cadastral-interior-screen.md) · [Parcel reconciliation](rialto-accademia-parcel-check.md) · [San Polo references](../districts/san-polo.md) · [Production inventory](city-production-inventory.md)

Refresh the catalogue pointers using `python3 scripts/index-austrian-cadastre.py`. It requests reference metadata from the archive's public catalogue.

### San Marco IV registration pilot

This exploratory check used the 1,273 × 981-pixel IIIF JPEG for ASVe sheet `ASVE_MA_003231`. The published [point table](austrian-san-marco-iv-pilot.csv) records manually estimated centers of recognizable outlines on the archive image. Pixel coordinates start at the image’s top left. The ground reference uses centroids of named OpenStreetMap ways projected to WGS84 / UTM zone 33N. The table records the way IDs and versions and freezes the projected values used in the fit. Four named features fit one affine transform. Four different features were held out. The [original record](https://asve.arianna4.cloud/patrimonio/63a398b6-1f67-4582-81ba-bf042b2e8fa7) links the [IIIF manifest](https://asvenezia.jarvis.memooria.org/meta/iiif/b54f8208-6a84-4235-a998-2aac8ffca950/manifest) and [pilot image](https://asvenezia.jarvis.memooria.org/images/iiif/db/41e8739a-30ea-44bd-be40-10b6980c8e7f/full/1273,/0/default.jpg).

The held-out offsets were 5.34 m at San Moisè, 5.22 m at the basilica, 12.05 m at Palazzo Ducale, and 12.44 m at the Procuratie Nuovissime. The median was 8.70 m and the nearest-rank P90 was 12.44 m, above the delivery plan’s proposed 3 m footprint standard. The sample is small. Estimated outline centers, possible historical changes to the ground-reference outlines, and the source alignment all contribute to the offsets. The pilot does not apply the transform to public geography or establish historical parcel correspondences. [OpenStreetMap attribution](https://www.openstreetmap.org/copyright)

The JPEG used for the point picks has SHA-256 `36a4a9bc8b62be051e8adde47bd308f60ab751a9cda259d70d3e29e211dba289`. Recalculate the fit and independent residuals from the fixed coordinates:

```sh
uv run --with 'numpy==2.4.4' python scripts/check-austrian-registration.py
```

### Santa Croce III and San Polo II comparisons

At Campo San Stae, six local control points registered Santa Croce III to the EPFL 1808 vectors in WGS 84 / UTM zone 33N (EPSG:32633). Four separately held-out points gave a median offset of **1.66 m** and a nearest-rank P90 of **1.89 m**. These offsets measure local agreement between the two historical sources. Austrian lot **1086** and EPFL parcel **10912** (building `relation/517`, courtyard `way/21412`, geometry ID 1016) share a canal-front corner and enclosed court. The outline overlap is 372.03 m², with an intersection-over-union of 0.846. The enclosed court centroids are 0.28 m apart. [Santa Croce III](https://asve.arianna4.cloud/patrimonio/32a7bf2b-82da-40b5-a223-45dcb1af7450) · [Control crop](https://asvenezia.jarvis.memooria.org/images/iiif/db/ec0b11ae-91ee-4c71-91d6-f9bee1ec5ba8/3600,4850,5600,2500/1400,/0/default.jpg) · [EPFL release, CC BY 4.0](https://doi.org/10.5281/zenodo.16761169)

The 1808 building also overlaps separately numbered Austrian lot **1083** by 39.43 m². Even with a 3 m buffer around 1086, 28.36 m² of 10912 lies outside that lot. The rear opening aligns with a courtyard of EPFL **10919** (`way/21569`, centroid offset 0.23 m). The 10919 building overlaps 1086 by just 0.10 m². The atlas retains a site-level record because the complete licensed 1808 outline crosses the depicted later parcel division. The comparison leaves individual wall lines and dates of any physical changes unresolved. [Sheet detail](https://asvenezia.jarvis.memooria.org/images/iiif/db/ec0b11ae-91ee-4c71-91d6-f9bee1ec5ba8/6350,6050,1650,1250/1200,/0/default.jpg)

San Polo’s 1846 draw `accademia-platforms-2` selected wall `osm-19269730-46761328914815a2`. Its 656.68 m² footprint overlaps 526.80 m² of two 1808 parcels, **10410** (building `relation/374`, geometry ID 459) and **10409** (`way/14836`, geometry ID 457). San Polo sheet II depicts lot **1300** with a quadrangular court and the adjoining waterfront lot **1299**. Their broad correspondence supports examining the two buildings separately. The affine fit used eight points, with independent offsets of 5.21, 5.14, 2.32 and 8.73 m. Its nearest-rank P90 is **8.73 m**. The comparison leaves exact 1846 perimeters and the proxy’s 5 m height unresolved. [San Polo II](https://asve.arianna4.cloud/patrimonio/b9adecb3-a772-4ebc-b059-797bf6d21864) · [San Polo registration and sources](../districts/san-polo.md) · [EPFL release](https://doi.org/10.5281/zenodo.16761169)

## Held-out residuals by sheet

The delivery plan asks for held-out check points within 3 m at the 90th percentile, or a stated error for each sheet. [`research/data/survey-residuals.json`](../../data/survey-residuals.json) records one entry for each production area of the 1808 vectors and one for each of the 81 city records, groups 0–7, in the [sheet register](austrian-cadastre-sheets.csv). The register also lists 200 records of the island groups 8, 10, 11 and 12, which have no residuals yet. Each entry gives the P90 and its status, or the reason no P90 exists. Residuals are the source position minus the reference position, in metres in WGS 84 / UTM zone 33N. The data stores their east and north components rounded to centimetres, and the P90 is the nearest-rank value computed from those stored components. `scripts/evidence-audit.mjs` `sheetResiduals` recomputes every recorded P90 from the stored check points, and `test/survey-residuals.test.js` checks them. The reference today is the ARPAV regional building survey (CTRN *Edifici*), read through its WMS at about 0.25 m per pixel. [ARPAV *Edifici*, CC BY 3.0](https://gaia.arpa.veneto.it/layers/geonode:v_edifici)

### The 1808 vectors

| Production area | Matched houses (drawn) | P90 of matched houses | Status of the sample | Matched churches and campanili (P90) |
| --- | ---: | ---: | --- | --- |
| Cannaregio | 20 (85) | 3.87 m | Outside target | 16 (6.09 m) |
| Castello | 20 (90) | 4.41 m | Outside target | 22 (3.24 m) |
| Dorsoduro | 20 (120) | 3.66 m | Outside target | 10 (3.28 m) |
| San Marco | 20 (119) | 4.58 m | Outside target | 10 (3.85 m) |
| San Polo | 20 (77) | 2.75 m | Within target | 7 (3.38 m) |
| Santa Croce | 20 (83) | 4.39 m | Outside target | 6 (4.72 m) |
| Giudecca | — | — | Not covered | — |

The release carries no plate number for its 27 plates, so the checks are grouped by production area. It has no building polygon in Giudecca. The authors aligned the plates using unchanged landmarks and have not published their control points. Churches and campanili may therefore be among them, so the table reports them separately and the held-out checks are ordinary houses. The houses are drawn in a fixed hash order from buildings the register lists as houses and not as a church, school, palace, convent or other institution. A house counts as unchanged when its 1808 outline still overlays the ARPAV units with an intersection-over-union of at least 0.8. The match must also fit the 1808 outline better than any neighbouring 1808 building. Its offset must agree within 1.5 m with a registration of the other 1808 buildings within 25 m against the other ARPAV units there. That registration must keep at least 500 m² of other 1808 buildings in its window, and 500 m² of other ARPAV units in the window at its chosen shift. The P90s therefore describe the matched houses only. The search starts from offsets up to 8 m on each axis and can follow a larger one, but it can also miss a large offset. A house whose outline or surroundings changed is skipped. Compliance across each area therefore remains unverified. The largest offset among matched churches and campanili is 6.11 m. The checks measure ordinary building positions, not bridges, banks or canal edges, which the authors identify as less accurate. To reproduce the draws from the pinned release and the live ARPAV service:

```sh
uv run --with 'shapely==2.2.0' --with 'pyproj==3.8.0' --with numpy python scripts/measure-1808-residuals.py --cache /tmp/arpav
uv run --with 'shapely==2.2.0' --with 'pyproj==3.8.0' --with numpy python -m unittest discover -s test -p 'measure_1808_residuals_test.py'
```

### The Austrian sheets

| Sheet | Reference | Fit / held-out points | P90 | Status of the checked sample |
| --- | --- | ---: | ---: | --- |
| San Marco II, `ASVE_MA_003229`, Rialto–San Salvador area only | ARPAV today | 4 / 4 | 3.45 m | Outside target |
| San Marco II, `ASVE_MA_003229` | 1808 linework | 4 / 3 | 3.94 m | Outside target, relative only |
| San Marco IV, `ASVE_MA_003231` | OpenStreetMap today | 4 / 4 | 12.44 m | Outside target |
| Santa Croce III, `ASVE_MA_003263` | ARPAV today | 10 / 15 | 1.64 m | Within target |
| San Polo I, `ASVE_MA_003270`, buildings along the east edge only | ARPAV today | 6 / 9 | 2.43 m | Within target |
| San Polo II, `ASVE_MA_003271` | ARPAV today | 12 / 32 | 2.03 m | Within target |
| Castello VI, `ASVE_MA_003240` | ARPAV today | 6 / 11 | 1.87 m | Within target |
| Dorsoduro VI, `ASVE_MA_003280`, buildings along the west edge only | ARPAV today | 5 / 8 | 2.19 m | Within target |
| Dorsoduro IX, `ASVE_MA_003283` | ARPAV today | 9 / 16 | 1.60 m | Within target |
| Dorsoduro X, `ASVE_MA_003284`, Rio della Salute to the Seminario cloister only | ARPAV today | 4 / 5 | 0.81 m | Within target |

For San Marco II, three courtyards and a block tip fit an affine transform. The Fondaco dei Tedeschi, Palazzo Dolfin Manin and the San Salvador cloister supply the courtyards, and the block of lots 825–827 on Campo San Bartolomeo the tip. Four corners held out: the Fondaco's north-west corner, the block at the foot of the Rialto, the north corner of San Salvador's façade and the north-east corner of the San Bartolomeo block. Corners were picked on full-resolution IIIF crops and are given in the 1,273-pixel frame. The data names the ARPAV vertex used for each. The 1808 linework comparison and the San Marco IV pilot are recomputed from their published points. All eight points lie within about 87 × 221 m on the ground, and the Fondaco corner check is on the same building as a fit courtyard. The result therefore states the error of a local registration around the Rialto and San Salvador. The rest of the sheet is unchecked. Four held-out points per sheet is a small sample.

The other seven sheets were re-registered against ARPAV on 29 November 2026. Candidate block corners came from the ARPAV outlines. They were placed on the sheet by matching the sheet's building tint to ARPAV across the whole sheet, a step used only to find them. A candidate was kept only where the sheet draws the same corner, with the same orientation and adjoining walls, inside a crop about 15 m wide. Courtyards are used only where the sheet's courtyard corners each fall on an ARPAV vertex. The Frari convent cloister and the Seminario cloister qualified, and each contributes its centroid. Two more points were chosen by hand: the east tip of San Polo's apse and the west corner of the Dogana block. Each corner was then read on a full-resolution IIIF crop without any overlay, and is given in that pixel frame. The fit points are the picks on the convex hull of all picks, and every other pick is held out. Each P90 therefore applies to the matched corners held out of the fit, inside the hull of the fit points. The sheet beyond the outermost picks is unchecked. The 15 m crop could also exclude a corner whose offset is larger, so compliance across each whole sheet remains unverified. The point files in [`research/data/survey-registrations/`](../../data/survey-registrations/) store only pixel and ground coordinates and the ARPAV vertex keys, not sheet imagery or traced geometry.

The checks are building corners, compared with ARPAV outlines drawn from aerial photography. They include picking error. They do not measure quay edges, bridges or canal banks. An earlier attempt on Santa Croce III found too few of its courtyards open in the ARPAV survey, so it is registered on 25 block corners. Dorsoduro VI and San Polo I draw buildings only along one edge. Dorsoduro X draws them only at the Salute–Dogana tip. Its fit hull extends along the Rio della Salute to the Seminario cloister centroid, but not over the Dogana block east of its west corner, and its 4 fit points give 8 coordinates for 6 affine parameters. The earlier values for these seven sheets stay in the data under `history`. Santa Croce III (1.89 m) and Castello VI (2.34 m) were measured against the 1808 linework. San Polo I (11.31 m) and II (8.73 m) were measured against OpenStreetMap on 1,200-pixel views, and San Polo II's checks were bridge midpoints, a well and a church centre. Dorsoduro X (10.2 m) had one check and no stated reference, and Dorsoduro VI and IX had none. Their points were never stored, so they cannot be recomputed. The remaining 72 register records are not registered. The atlas cites 18 of them for lots, dates, the presence of buildings or relative position, and fits no coordinates to any of them.
