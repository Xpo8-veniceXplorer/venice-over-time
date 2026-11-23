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

## Austrian city sheets, 1838–1846

Archivio di Stato di Venezia's catalogue describes the Austrian series as updated copies of the Napoleonic sheets, alongside attachments and later correction sheets. The city plans assembled for publication are described at 1:1,000. The [sheet register](austrian-cadastre-sheets.csv) gives the archive records and available IIIF manifest links for 81 records across all eight city catalogue groups. The register includes 80 IIIF manifest links, including six sheets under Giudecca’s 1841 correction. The San Marco `F.U.` record exposes a 10,184 × 7,848-pixel scan, for example. The IIIF manifests can be opened through the linked archive records. [ASVe series](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache) · [San Marco sample manifest](https://asvenezia.jarvis.memooria.org/meta/iiif/da309d4f-6b51-4b34-9323-75711b7b7a33/manifest) · [Printed sestiere assemblies](https://www.conoscerevenezia.it/?p=123238)

The archive manifest for the San Marco sample has no reuse field. Conoscere Venezia labels its published reproductions CC BY-NC-SA 4.0. The project distributes catalogue pointers and links. Reuse terms for the archive scans, local sheet registration, and parcel-by-parcel reconciliation of the Austrian state remain open. An edition date or a year in the series title cannot establish each sheet's capture or correction date. The separately catalogued 1841 correction should be read on its own terms before any carry-forward to 1846. [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)

Refresh the catalogue pointers using `python3 scripts/index-austrian-cadastre.py`. It requests reference metadata from the archive's public catalogue.
