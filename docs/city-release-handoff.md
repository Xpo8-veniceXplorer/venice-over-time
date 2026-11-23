# Citywide release handoff

The atlas currently publishes a research preview. The [coverage inventory](city-evidence.md) records research, artist, editor, specialist and Italian-language decisions for all 56 area–editions. The [production inventory](city-production-inventory.md) counts the modeled forms, identifies unassigned buildings and distinguishes the planning window from measured production rates.

## Staging review of the first candidate

Collection `44708c952a6085471d817a9d43d88c956e0bb97bc324e9fba3656751954c04da` contains 1,327 manifested files. Its 232 distinct period tracings make 250 appearances across 56 area–edition records. Some records consist of a single courtyard, waterfront fragment or broad Landsat envelope. The ordinary-city inventory separately counts 51,430 building–edition entries assigned to production areas, including modern-outline proxies. The [measured extents](../public/reviews/traced-extents.json) report dated candidate geometry inside and outside each modern district boundary in square metres.

| District | Distinct | 1500 | c. 1729 | 1846 | c. 1863 | c. 1886 | 1913 | 1997 | Today |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cannaregio | 17 | 1 | 5 | 3 | 3 | 2 | 2 | 2 | 4 |
| Castello | 42 | 1 | 7 | 5 | 5 | 7 | 8 | 1 | 8 |
| Dorsoduro | 46 | 5 | 7 | 8 | 7 | 5 | 5 | 1 | 8 |
| San Marco | 31 | 1 | 9 | 9 | 7 | 6 | 6 | 1 | 5 |
| San Polo | 63 | 4 | 11 | 7 | 8 | 4 | 4 | 8 | 17 |
| Santa Croce | 17 | 1 | 2 | 2 | 1 | 2 | 2 | 1 | 6 |
| Giudecca | 16 | 1 | 1 | 1 | 1 | 4 | 6 | 1 | 1 |

The modern allocation polygons cover 6.25 km² across the seven districts. The 1997 port-mole and Sant’Elena study areas lie outside the mapped Santa Croce and Castello polygons. Both features remain visible in the historical research layer, with their measured areas reported separately. These production boundaries and the dated shoreline inventory need reconciliation. The machine-drawn samples, interpreted studies and engineer’s visual review leave all 56 specialist decisions open.

The final automated gate passed 50 Node tests, two Python tests, lint, typecheck, the production build and all 21 Playwright journeys. Staging served both languages and fresh map tiles after publication, rollback to `631a0c39429e88b9b8494579fe2a3ed5ca4d78d1d3782cf9b08225019bda5a4f`, and restoration of the candidate. The capture run generated 304 images in 120 records. The Accademia 1846 view exposed two present-day floating vaporetto platforms carried back as ordinary masonry. The subsequent geographic correction excludes both current platform footprints from historical masonry. The new sample run covers 51,416 assigned ordinary building–edition entries. [Western platform](https://www.openstreetmap.org/way/138842534) · [Eastern platform](https://www.openstreetmap.org/way/138842420)

| Desktop Chrome, mobile emulation | FPS | Frame p95 | Worst frame | Cold scene | Switch | Bytes through orbit | Peak sampled JS heap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Rialto, dense | 60.0 | 18.4 ms | 29.1 ms | 4.825 s | 467 ms | 3,458,728 | 90,827,168 |
| Accademia, boundary | 58.9 | 19.3 ms | 75.5 ms | 5.248 s | 476 ms | 3,822,726 | 88,333,947 |

A physical midrange phone run with total memory profiling is still required. Historical cadastral residuals, eaves persistence, the ordinary-building audit, external specialist decisions and native Italian proofing also remain open. [Cadastral results](cadastre.md) · [Sample eaves and aerial rights](city-survey-evidence.md) · [Italian editorial check](italian-editorial-check.md)

## Inspect a release

1. Open a place in the 3D viewer and select **Inspect the reconstruction**. Choose an attribute to color the scene by evidence grade, or select the 1808 parcel survey. **Period tracings** displays dated source outlines and lets the reviewer jump to a documented feature. After selecting a trace, share the view to include its stable ID, date and camera. The recipient can open the same source record from the map key. The parcel survey and tracings serve different dates. Each retains its source date when compared with a later edition.
2. Use the three saved approaches at each landmark, then visit the station, Grand Canal, San Marco basin, Giudecca and Arsenale from the route menu. Inspect Sacca Fisola in c. 1886 and the Accademia crossing before and after 1854. The review export includes 192 landmark images and 112 district images. Open **District coverage** to revisit a district overview or its boundary camera in any edition. Rialto and the Scalzi crossing each have a shared camera for the two adjoining districts.
3. In **Building audit sample**, choose a district’s building and open its feature record. Share the view to preserve the edition, camera and building ID. The artist can use the record to locate the wall across tile seams. Editorial findings belong to the same sample run, building ID and attribute.
4. In **Rooftop orbit benchmark**, measure both scenarios on the same device and network. Each uses a five-second, 180-degree orbit at a fixed pitch of 55 degrees. The dense case centers on Rialto at zoom 17.5. The boundary case centers on Accademia at zoom 16.2. The record includes frame-time percentiles, main-thread transfer bytes and peak sampled JavaScript heap when the browser exposes it. Use device profiling to record total process or GPU memory.

To repeat the browser preflight on a local build:

```sh
npm run build
npm run preview -- --port 4188 --strictPort
```

From another terminal at the repository root:

```sh
node scripts/measure-city.mjs http://127.0.0.1:4188
node scripts/review-cameras.mjs http://127.0.0.1:4188 review-images
```

The automated mobile profile uses desktop Chromium with a 390 × 844 viewport, DPR 2, fourfold CPU slowdown, 40 ms network latency and 10 Mbit/s download throughput. Each case starts with a fresh context in 1997, waits for tiles and roofs, switches to Today at the same camera, then measures the orbit. The device acceptance target is 30 fps on a physical midrange phone. A first physical run is needed to establish the cold-load and date-switch budgets on that device.

## Publish and restore

The build writes a SHA-256 manifest for every file in the static collection, including both entry points, JavaScript, dated assets and evidence records. A static host can still serve `dist` at the site root. To stage a release, build and install the collection, then serve the staging directory through the release server.

```sh
npm run build
node scripts/release/stage.mjs dist atlas-staging
node scripts/release/serve.mjs atlas-staging
```

Open `http://127.0.0.1:4189/` or `http://127.0.0.1:4189/it/`. The server reads the atomically updated `current` symlink and redirects these entry points to `/releases/<manifest-version>/` or its Italian subdirectory. It preserves the query and the browser carries forward any fragment. The root manifest URL also redirects to the active version. The redirects that select the active collection use `Cache-Control: no-store`. Versioned documents and assets can be cached as immutable, and the server sends the precompressed roof chunks with `Content-Encoding: gzip`.

Install the next build or restore a retained version from another terminal:

```sh
node scripts/release/stage.mjs dist atlas-staging
node scripts/release/stage.mjs <previous-manifest-version> atlas-staging
```

Each versioned URL serves files from its own manifest directory. Open tabs, language switches and shared views stay on that version. Keep old version directories for as long as their open tabs and shared links need to work. Build rollback candidates with the current Vite configuration so their entry pages and assets can load under the version path.

## Archival material and independent review

The Archivio di Stato di Venezia publishes two different forms covering fee-exempt use and use by concession. It requests an application and confirms clearance in writing. The group and sheet URLs in the register identify the originals. The San Marco IV pilot gives one worked example of intended use and measured uncertainty. [Archive policy](https://archiviodistatovenezia.it/servizi-al-pubblico/servizio-di-fotoriproduzione/uso-di-immagini-di-documenti/) · [Fee-exempt form](https://archiviodistatovenezia.it//wp-content/uploads/2026/11/richiesta_utilizzo_in_esenzione.pdf) · [Concession form](https://archiviodistatovenezia.it//wp-content/uploads/2026/11/richiesta_utilizzo_in_concessione.pdf) · [Sheet register](austrian-cadastre-sheets.csv)

Proposed enquiry for the archive’s published contact, **as-ve@cultura.gov.it**:

> Oggetto — Catasto austriaco, mappe di Venezia e rettifiche. Condizioni d’uso per un atlante storico digitale
>
> Stiamo preparando un atlante bilingue della città di Venezia. Per confrontare le particelle napoleoniche con le mappe austriache vorremmo consultare i fogli dei sestieri e le rettifiche per la Giudecca. Il registro allegato identifica le schede e i manifesti IIIF. Potete indicarci le condizioni applicabili separatamente alla pubblicazione di ritagli delle immagini, di coordinate di controllo e di geometrie vettoriali ottenute dal confronto? Chiediamo anche la dicitura di credito, l’eventuale canone, i tempi per il rilascio del nulla osta e le date di rilevamento e rettifica disponibili per i singoli fogli. La richiesta riguarda informazioni e preventivo.

This enquiry is prepared for the project’s rights holder to submit with the applicable publication details. Record the archive’s actual reply, permitted uses and costs against each affected area. Attribute-level checks and residuals may proceed on reference material as its terms allow.

The scholarly comparisons include museum catalogues, dated depictions and published studies by specialists in Venetian architecture and surveying. The project-specific decisions still need reviewers who have actually examined this release, its held-out residuals, sample findings and competing interpretations. The review records preserve the reviewer’s name, date and report. The Italian text also needs the native-speaking historian’s review. [Landmark source comparisons](landmark-source-comparisons.md) · [Review records](../data/city-reviews.json)

**Reviewer contacts.** Ateneo Veneto publishes the Arsenale scholarship used in the atlas. Its contacts page lists the journal editorial office at **rivista@ateneoveneto.org**. An enquiry can ask for a Venetian architectural or urban historian independent of the production team and an Italian historical proofreader. The Istituto di Storia dell’Arte at Fondazione Giorgio Cini is a second research contact for the dated views and their interpretation. Neither institution has accepted a commission or reviewed this release. [Ateneo Veneto contacts](https://ateneoveneto.org/it/contatti/) · [Fondazione Giorgio Cini institute](https://www.cini.it/istituti-e-centri/istituto-di-storia-dellarte)

For a first assignment, supply the immutable collection URL, the Rialto and Accademia records, their source comparisons, cadastral residuals, and the relevant district sample packets. Ask the reviewer to return the feature ID, edition, attribute, decision and citation for each finding and to identify the qualifications and independence of the reviewer. The Italian proof can use the same IDs to tie textual corrections to the geometry and dates they describe.
