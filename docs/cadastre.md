# Cadastral references for Venice

## Napoleonic land register of 1808

The atlas publishes the parcel geometries prepared by Isabella di Lenardo, Cédric Viaccoz, Paul Guhennec, Carlo Musso and Frédéric Kaplan. Their 2025 dataset release carries CC BY 4.0. It describes a survey from 1808. The atlas preserves the original geometry IDs, geometry categories, and parcel and parish labels where present. It omits other fields and clips, quantizes and simplifies the geometry for Web Mercator vector tiles. [Dataset paper](https://doi.org/10.5334/johd.371) · [Licensed release](https://doi.org/10.5281/zenodo.16761169) · [Tile provenance](../public/cadastre/source.json)

The source contains 24,430 polygons, including 15,246 classified as buildings and 7,887 as courtyards. The remaining records include covered passages, streets, water and two unclassified polygons. The tile export bounds are 12.3065061°–12.3698376° E and 45.4241568°–45.4522034° N. The download declares CRS84 and uses longitude followed by latitude. The bounds describe the vector file's extent. Gaps within that extent may reflect gaps in the source. The six sestieri in the register's standardized district field do not establish complete coverage of the seventh production area, Giudecca. [Repository data dictionary](https://github.com/epfl-timemachine/venice-1808-landregister/tree/15dafe2f9d72bbcc4b6bec59f54ea1b95fa5c717)

The authors aligned the historical maps using present-day OpenStreetMap and historical landmarks. They identify bridges, canals and banks as less accurate. Sheet-by-sheet held-out residuals and the delivery plan's proposed 3 m target remain unverified. The overlay shows the source geography for 1808 above the atlas's geographic background. The footprint of an individual building in c. 1729 or 1846 requires evidence for that date. The source provides no eaves, roof or façade dimensions. [Dataset paper](https://doi.org/10.5334/johd.371)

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

The archive manifests for the San Marco samples contain no reuse statement. The archive’s reuse page describes fee-exempt options including open-access publication, subject to a request and its written clearance. Other publication uses may require a concession and fee. Conoscere Venezia separately labels its reproductions CC BY-NC-SA 4.0. The project distributes catalogue pointers and links. Nine building checks across San Marco II, San Polo III and Dorsoduro VI produced two plausible continuities, one depicted subdivision and six unresolved cases. The two matched 1808 outlines are available in the 1846 tracing layer. Within the San Marco II fit hull, an additional numerical screen found Austrian building-colour pixels inside five of 54 Napoleonic building polygons. The other 49 fell outside the method’s usable margin or retained too few pixels. An interior colour match leaves the building boundary and the historical parcel correspondence open. [Interior screen and parcel IDs](cadastral-interior-screen.md) · [Rialto and Accademia comparisons](rialto-accademia-parcel-check.md) The series date range is distinct from each sheet’s capture or correction date. [ASVe reproduction use terms](https://archiviodistatovenezia.it/servizi-al-pubblico/servizio-di-fotoriproduzione/uso-di-immagini-di-documenti/) · [Published reproduction terms](https://www.conoscerevenezia.it/?p=123238)

Refresh the catalogue pointers using `python3 scripts/index-austrian-cadastre.py`. It requests reference metadata from the archive's public catalogue.

### San Marco IV registration pilot

This exploratory check used the 1,273 × 981-pixel IIIF JPEG for ASVe sheet `ASVE_MA_003231`. The published [point table](austrian-san-marco-iv-pilot.csv) records manually estimated centers of recognizable outlines on the archive image. Pixel coordinates start at the image’s top left. The ground reference uses centroids of named OpenStreetMap ways projected to WGS84 / UTM zone 33N. The table records the way IDs and versions and freezes the projected values used in the fit. Four named features fit one affine transform. Four different features were held out. The [original record](https://asve.arianna4.cloud/patrimonio/63a398b6-1f67-4582-81ba-bf042b2e8fa7) links the [IIIF manifest](https://asvenezia.jarvis.memooria.org/meta/iiif/b54f8208-6a84-4235-a998-2aac8ffca950/manifest) and [pilot image](https://asvenezia.jarvis.memooria.org/images/iiif/db/41e8739a-30ea-44bd-be40-10b6980c8e7f/full/1273,/0/default.jpg).

The held-out offsets were 5.34 m at San Moisè, 5.22 m at the basilica, 12.05 m at Palazzo Ducale, and 12.44 m at the Procuratie Nuovissime. The median was 8.70 m and the nearest-rank P90 was 12.44 m, above the delivery plan’s proposed 3 m footprint standard. The sample is small. Estimated outline centers, possible historical changes to the ground-reference outlines, and the source alignment all contribute to the offsets. The pilot does not apply the transform to public geography or establish historical parcel correspondences. [OpenStreetMap attribution](https://www.openstreetmap.org/copyright)

The JPEG used for the point picks has SHA-256 `36a4a9bc8b62be051e8adde47bd308f60ab751a9cda259d70d3e29e211dba289`. Recalculate the fit and independent residuals from the fixed coordinates:

```sh
uv run --with 'numpy==2.4.4' python scripts/check-austrian-registration.py
```

### Santa Croce III and San Polo II comparisons

At Campo San Stae, Austrian Santa Croce III parcel **1086** meets the Grand Canal and the campo and contains a small unfilled opening. The EPFL 1808 building `relation/517` and courtyard `way/21412` both carry parcel number **10912** and geometry ID 1016. Their position at the same corner and corresponding courtyard support a site-level match. The 1808 rear opening touches neighbor 10919, leaving the later rear subdivision and individual wall offsets unresolved. [Santa Croce III](https://asve.arianna4.cloud/patrimonio/32a7bf2b-82da-40b5-a223-45dcb1af7450) · [Sheet detail](https://asvenezia.jarvis.memooria.org/images/iiif/db/ec0b11ae-91ee-4c71-91d6-f9bee1ec5ba8/6350,6050,1650,1250/1200,/0/default.jpg) · [EPFL release, CC BY 4.0](https://doi.org/10.5281/zenodo.16761169)

San Polo’s 1846 draw `accademia-platforms-2` selected wall `osm-19269730-46761328914815a2`. Its 656.68 m² footprint overlaps 526.80 m² of two 1808 parcels, **10410** (building `relation/374`, geometry ID 459) and **10409** (`way/14836`, geometry ID 457). San Polo sheet II depicts lot **1300** with a quadrangular court and the adjoining waterfront lot **1299**. Their broad correspondence supports examining the two buildings separately. The affine fit used eight points, with independent offsets of 5.21, 5.14, 2.32 and 8.73 m. Its nearest-rank P90 is **8.73 m**. The comparison leaves exact 1846 perimeters and the proxy’s 5 m height unresolved. [San Polo II](https://asve.arianna4.cloud/patrimonio/b9adecb3-a772-4ebc-b059-797bf6d21864) · [San Polo registration and sources](district-work/san-polo.md) · [EPFL release](https://doi.org/10.5281/zenodo.16761169)
