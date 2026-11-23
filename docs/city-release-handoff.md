# Citywide release handoff

## Fourteen-edition research preview

The preview adds six schematic lagoon editions (421, c. 540, c. 700, c. 840, c. 1200 and c. 1346) to the eight city editions from 1500 through Today. The build publishes **86 area–edition records** at `reviews/coverage.json`, with **30 early records** at `reviews/early-coverage.json` and **56 city records** at `district-tracings/coverage.json`. Paths are relative to the versioned English entry. The early rows link source IDs, modeled features, landscape features, alternate readings and review gaps. The early polygon audit at `reviews/early-polygon-audit.json` records engineering checks for the editions before 900. The **48 bilingual early landmark records** cover eight sites across six editions and distinguish documented presence, supported absence and unresolved states. [Coverage generator](../scripts/early-coverage.mjs) · [Early polygon audit](early-work/polygon-audit.md) · [Early landmark register](early-work/early-landmark-history.md) · [Early lagoon evidence](early-lagoon.md)

The fixed draw `source-verification-e2950e7-1` contains **2,788 ordinary samples** and 681 mandatory record appearances in 56 packets for 1500 through Today. These packets define the work for the building audit. All 56 city review rows remain open. [Draw](../public/reviews/building-draws.json) · [Production inventory](city-production-inventory.md) · [Review procedure](city-evidence.md#assemble-a-review)

The fixed-camera plan calls for **384 images**. The city portion has 192 landmark approaches, 112 district views and three Santa Chiara trace details. The 77 early views include area overviews and boundaries, the 421 water scenarios, and matched Altinum, Torcello and ducal basin comparisons, including the four c. 840 San Marco readings. Record the completed capture count and manifest version from the actual dossier run. [Capture plan and generator](../scripts/review-cameras.mjs) · [Camera tests](../test/early-review-cameras.test.js)

### Release gates still open

- **Historical verification.** Reconcile early shorelines, water levels, dated site evidence and competing readings with an independent lagoon archaeologist and Venetian historian. Complete the district geometry and attribute reviews, held-out cadastral checks, eaves persistence checks and ordinary-building audit. File the independent specialist decisions and native Italian historical proofing against the affected area and edition. [Early coverage](../scripts/early-coverage.mjs) · [Cadastral results](cadastre.md) · [Survey evidence](city-survey-evidence.md) · [Italian editorial check](italian-editorial-check.md) · [City review records](../data/city-reviews.json)
- **Device acceptance.** Run the two saved orbits on a physical midrange phone with total process or GPU memory profiling. Record frame times, bytes and memory, verify the 30 fps target and establish cold-load and date-switch budgets on that device. [Release criteria](citywide-3d-delivery-plan.md#citywide-release-checks)
- **Rights.** Obtain and file written clearance for each proposed use of Austrian cadastral reproductions, control points and derived geometry as applicable. Confirm aerial and early manuscript reuse terms before distributing restricted material. [Archive procedure](#archival-material-and-independent-review) · [Aerial rights](city-survey-evidence.md) · [Medieval source terms](early-1200-1346.md)

## Eight-edition baseline — 23 November 2026

Collection `42e9572cb73282229b3b063a14b4a36b1870325717d1d2669017c32c92097275` at Git merge `3cf3d7a` contains 1,327 manifested files. Its 232 distinct period tracings make 250 appearances across 56 area–edition records. Some records consist of a single courtyard, waterfront fragment or broad Landsat envelope. The ordinary-city inventory separately counts 51,416 building–edition entries assigned to production areas, including modern-outline proxies. The measured extents report dated candidate geometry inside and outside each modern district boundary in square metres. [Baseline revision](https://github.com/AuvreyDurelle/vx-interactive-old-map/commit/3cf3d7a2dbd4fb83cd54f14c936d1cafa8953980) · [Baseline measured extents](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3cf3d7a2dbd4fb83cd54f14c936d1cafa8953980/public/reviews/traced-extents.json)

| District | Distinct | 1500 | c. 1729 | 1846 | c. 1863 | c. 1886 | 1913 | 1997 | Today |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cannaregio | 17 | 1 | 5 | 3 | 3 | 2 | 2 | 2 | 4 |
| Castello | 42 | 1 | 7 | 5 | 5 | 7 | 8 | 1 | 8 |
| Dorsoduro | 46 | 5 | 7 | 8 | 7 | 5 | 5 | 1 | 8 |
| San Marco | 31 | 1 | 9 | 9 | 7 | 6 | 6 | 1 | 5 |
| San Polo | 63 | 4 | 11 | 7 | 8 | 4 | 4 | 8 | 17 |
| Santa Croce | 17 | 1 | 2 | 2 | 1 | 2 | 2 | 1 | 6 |
| Giudecca | 16 | 1 | 1 | 1 | 1 | 4 | 6 | 1 | 1 |

The baseline allocation polygons covered 6.25 km² across the seven districts. The 1997 port-mole and Sant’Elena study areas lay outside its Santa Croce and Castello polygons. Both features remained visible in the historical research layer, with their measured areas reported separately. All 56 specialist decisions were open.

The baseline automated gate passed 51 Node tests, two Python tests, lint, typecheck, the production build and all 21 Playwright journeys. Staging served both languages and fresh map tiles after publication, rollback to `44708c952a6085471d817a9d43d88c956e0bb97bc324e9fba3656751954c04da`, and restoration of the candidate. The 304-image review (192 landmark images and 112 district images) exposed two present-day floating vaporetto platforms carried back as ordinary masonry beside the Accademia crossing. The corrected wall tiles and roof meshes retained both only in Today. An independent geometry comparison found no other feature changes. The fixed draw `accademia-platforms-2` covered 2,762 ordinary samples. [Baseline draw](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3cf3d7a2dbd4fb83cd54f14c936d1cafa8953980/public/reviews/building-draws.json) · [Western platform](https://www.openstreetmap.org/way/138842534) · [Eastern platform](https://www.openstreetmap.org/way/138842420)

| Desktop Chrome, mobile emulation | FPS | Frame p95 | Worst frame | Cold scene | Switch | Bytes through orbit | Peak sampled JS heap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Rialto, dense | 60.1 | 18.7 ms | 31.6 ms | 5.268 s | 523 ms | 3,458,728 | 85,010,304 |
| Accademia, boundary | 55.1 | 26.8 ms | 118.2 ms | 5.377 s | 468 ms | 3,822,729 | 86,122,037 |

## Inspect a release

1. Open a place in the 3D viewer and select **Inspect the reconstruction**. Choose an attribute to color the scene by evidence grade, or select the 1808 parcel survey. **Period tracings** displays dated source outlines and lets the reviewer jump to a documented feature. After selecting a trace, share the view to include its stable ID, date and camera. The recipient can open the same source record from the map key. The parcel survey and tracings serve different dates. Each retains its source date when compared with a later edition.
2. From 1500 onward, use the three saved approaches at each landmark, then visit the station, Grand Canal, San Marco basin, Giudecca and Arsenale from the route menu. Inspect Sacca Fisola in c. 1886 and the Accademia crossing before and after 1854. Open **District coverage** to revisit a district overview or its boundary camera. Rialto and the Scalzi crossing each have a shared camera for the two adjoining districts.
3. In **Building audit sample**, choose a district’s building and open its feature record. Share the view to preserve the edition, camera and building ID. The artist can use the record to locate the wall across tile seams. Editorial findings belong to the same sample run, building ID and attribute.
4. In the early editions, compare the working, low and high water levels at the same 421 camera and switch among the four proposed first San Marco plans in c. 840. Open the early evidence and compare with Today, then return to the early camera and check its saved water level and reading. [Early reader test](../e2e/early-editions.spec.js) · [Comparison recovery test](../e2e/early-comparison-reader.spec.js)
5. In **Rooftop orbit benchmark**, measure both scenarios on the same device and network. Each uses a five-second, 180-degree orbit at a fixed pitch of 55 degrees. The dense case centers on Rialto at zoom 17.5. The boundary case centers on Accademia at zoom 16.2. The record includes frame-time percentiles, main-thread transfer bytes and peak sampled JavaScript heap when the browser exposes it. Use device profiling to record total process or GPU memory.

## Verify the candidate

Run the checks from the repository root at the selected clean Git revision. Use Node.js 22.12 or later and `uv` for the Python suite. The test suites cover the coverage and landmark registers, camera plans, terrain and waterfront geometry, the bilingual viewer, asset recovery and staging publish and restore. Keep the actual pass and failure results with the candidate. [Node tests](../test/) · [Browser tests](../e2e/) · [Playwright configuration](../playwright.config.js)

```sh
npm ci
npm test
uv run --with 'shapely==2.2.0' python -m unittest discover -s test -p '*_test.py'
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

## Publish and restore

The build writes a SHA-256 manifest for every file in the static collection, including both entry points, JavaScript, dated assets and evidence records. A static host can still serve `dist` at the site root. For a new staging directory, install the verified build and start the server.

```sh
node scripts/release/stage.mjs dist atlas-staging
node scripts/release/serve.mjs atlas-staging
```

Open `http://127.0.0.1:4189/` or `http://127.0.0.1:4189/it/`. The server reads the atomically updated `current` symlink and redirects these entry points to `/releases/<manifest-version>/` or its Italian subdirectory. It preserves the query and the browser carries forward any fragment. The root manifest URL also redirects to the active version. The redirects that select the active collection use `Cache-Control: no-store`. Versioned documents and assets can be cached as immutable, and the server sends the precompressed roof chunks with `Content-Encoding: gzip`.

For the rollback drill, start the server with the preceding collection retained and active in the same staging directory. Run these commands in another terminal after the candidate build. Check both language routes and load fresh map tiles after each switch. Confirm that the previously opened candidate URL still loads while the predecessor is active.

```sh
previous_target=$(readlink atlas-staging/current)
previous_version=${previous_target#releases/}
candidate_version=$(node scripts/release/stage.mjs dist atlas-staging)
curl -fsSI http://127.0.0.1:4189/
curl -fsSI http://127.0.0.1:4189/it/
node scripts/release/stage.mjs "$previous_version" atlas-staging
curl -fsSI http://127.0.0.1:4189/
curl -fsSI http://127.0.0.1:4189/it/
node scripts/release/stage.mjs "$candidate_version" atlas-staging
curl -fsSI http://127.0.0.1:4189/
curl -fsSI http://127.0.0.1:4189/it/
```

Use the `Location` headers to confirm the expected version at each step. Each versioned URL serves files from its own manifest directory. Open tabs, language switches and shared views stay on that version. Keep old version directories for as long as their open tabs and shared links need to work. [Staging commands](../scripts/release/) · [Publish and restore browser test](../e2e/staging.spec.js)

## Reproduce the review dossier

With the verified candidate active in staging, run these commands from the repository root. The scripts default to local Google Chrome. Set `PLAYWRIGHT_CHROMIUM_CHANNEL=chromium` to use the Chromium installed by Playwright. Keep the staging server running while reviewing camera links. For a shared dossier, run against the reviewer-accessible staging address so the saved links open for recipients.

```sh
candidate_version=$(node -p "require('./dist/collection-manifest.json').version")
candidate_url="http://127.0.0.1:4189/releases/$candidate_version/"
node scripts/review-cameras.mjs "$candidate_url" review-images
dossier="review-images/$candidate_version"
node scripts/measure-city.mjs "$candidate_url" > "$dossier/orbits.json"
git rev-parse HEAD > "$dossier/git-revision.txt"
cp dist/collection-manifest.json "$dossier/"
cp -R dist/reviews dist/district-tracings "$dossier/"
```

Open `index.html` in the versioned dossier directory. It displays each JPEG and links to the exact staged camera. Keep `records.json` with the images, and confirm its `version` matches `collection-manifest.json` and that every listed JPEG opens. Compare the completed count with the capture plan. Include the verification results, rollback drill observations, browser and device details, and any dated review findings and rights decisions. [Capture script](../scripts/review-cameras.mjs) · [Benchmark script](../scripts/measure-city.mjs)

The automated benchmark uses desktop Chromium with a 390 × 844 viewport, DPR 2, fourfold CPU slowdown, 40 ms network latency and 10 Mbit/s download throughput. Each case starts with a fresh context in 1997, waits for tiles and roofs, switches to Today at the same camera, then measures the orbit.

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
