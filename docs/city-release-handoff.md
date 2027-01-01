# Citywide release handoff

## Release candidate pass — 11 December 2026

The release candidate is Git revision `f44e6ca0f9030c16b1d02f373e96e0291dfe48e1`, collection `f7cdf4fe3eabaaf50d042de87dcc9d83ba7a0e3e1dd0199e6caec91580e35a3e`, with 2,526 manifested files. It follows the I9, I10 and I11 bakes and the relief fixes, after all 86 area–editions passed their re-checks. Every check below ran on that revision. Code review then changed two things:
- the landmark cards now cite the dated event list's sources for twelve dated observations, among them the 1902 and 1912 newspaper reports on the Campanile;
- the rights check's font rule is narrower.

On the final head `b421d6bc` (collection `bf93493f93af8921517f6e8db1033af01bf6fff7f22ab806b20b11dfdd756c01`, 2,526 files), these checks passed again:
- lint and typecheck;
- `npm test` (1,033);
- the build and the rights check (2,526 of 2,526);
- the Python suite (84);
- the browser suite (169 passed).

The staging rehearsal, the dossier and the phone runs below were not repeated, because those fixes change only card text and the check script. Node.js 22.18.0, Chrome through `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`. Logs, staging copies and images stayed outside the repository.

| Check | Result |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `npm run build` | Pass |
| `npm test` | `# tests 1032`, `# pass 1032`, `# fail 0` |
| `uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m unittest discover -s test -p '*_test.py'` | 84 tests, OK |
| `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm run test:e2e` | 169 passed in 7.7 min |
| `node scripts/rights-check.mjs dist` | Every one of the 2,526 manifest entries matches one row of [Rights](rights.md) |
| Staging publish, rollback and restore | Pass. See below |
| `node scripts/review-cameras.mjs` against the staged candidate | 150 records and 394 images in 409 s, as the plan specifies |
| `node scripts/measure-city.mjs` against `vite preview` | See below |

**Staging.** The predecessor was `main` at `82dc893b`, collection `6fcdf5b0b09548b3a8aa896b90943ef27c35409f6d7be9cb2ed7c8f06f4e0430`, with 2,441 files. The rehearsal ran `scripts/release/stage.mjs` and `serve.mjs` in a temporary staging directory in this order:
1. stage the predecessor;
2. publish the candidate;
3. roll back to the predecessor;
4. restore the candidate.

After each switch:
- `/`, `/it/` and `/collection-manifest.json` answered `307` with `Cache-Control: no-store` and a `Location` in the active release;
- the query string was kept (`/?era=1846&view=3d`).

While the predecessor was active, the candidate's pinned root and a pinned city tile still answered `200` with `public, max-age=31536000, immutable`. Every body of both collections matched its manifest's SHA-256 over HTTP: 2,526 of 2,526 and 2,441 of 2,441, with the four entry pages read at their canonical directory URLs. The public host and its drill remain [row 20](human-actions.md#actions).

**Phone emulation.** The harness emulated a 390 × 844 viewport, DPR 2, a 4× CPU slowdown and 10 Mbit/s down. Three runs of the candidate and two of the predecessor ran back to back on the same machine, while other work kept its load average near 5–7. The values are ranges over the runs.

| Scene | Build | FPS | Frame p95 | Worst frame | Peak sampled JS heap | Cold load |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Rialto, dense | Candidate | 56.2 | 18.9–19.0 ms | 118–125 ms | 162–189 MB | 7.64–7.70 s, 5.65 MB |
| Rialto, dense | `main` | 55.9–56.2 | 19.3–19.5 ms | 123–127 ms | 190–193 MB | 7.68–7.70 s, 5.61 MB |
| Accademia, boundary | Candidate | 47.3–48.4 | 20.9–29.5 ms | 175–229 ms | 217–227 MB | 8.70–8.81 s, 6.48 MB |
| Accademia, boundary | `main` | 47.0–49.4 | 20.2–34.5 ms | 157–218 ms | 223–257 MB | 8.78–8.79 s, 6.45 MB |

The candidate measures the same as its predecessor. Against the 29 November run at `451a0c1d` (Accademia 60.0 fps, 151.7 MB), the Accademia scene is slower and heavier in both builds. The cause lies in `main` between those dates or in the machine's load, not in this candidate. The physical-phone budgets remain [row 19](human-actions.md#actions).

## Fourteen-edition research preview

The preview adds six schematic lagoon editions (421, c. 540, c. 700, c. 840, c. 1200 and c. 1346) to the eight city editions from 1500 through Today. The build publishes **86 area–edition records** at `reviews/coverage.json`, with **30 early records** at `reviews/early-coverage.json` and **56 city records** at `district-tracings/coverage.json`. Paths are relative to the versioned English entry. The early rows link source IDs, modeled features, landscape features, alternate readings and review gaps. The early polygon audit at `reviews/early-polygon-audit.json` records engineering checks for terrain in all six early editions and for sites before 900. The **48 bilingual early landmark records** cover eight sites across six editions and distinguish documented presence, supported absence and unresolved states. [Coverage generator](../scripts/early-coverage.mjs) · [Early polygon audit](../research/notes/early/polygon-audit.md) · [Early landmark register](../research/notes/early/early-landmark-history.md) · [Early lagoon evidence](../research/notes/early/early-lagoon.md)

The fixed draw `source-verification-8058ed684a30-1` contains **2,784 ordinary samples** and 862 mandatory record appearances in 56 packets for 1500 through Today. These packets define the work for the city building audit. [Draw](../public/reviews/building-draws.json) · [Production inventory](../research/notes/city/city-production-inventory.md) · [Review procedure](../research/notes/city/city-evidence.md#assemble-a-review)

The 12 pre-900 area–edition rows use a census of dated sites and terrain. The engineering audit enumerates 54 site records, including five alternative features, and 58 site polygon parts. It checks 235 terrain polygons across the low, working and high water scenarios. The other 18 early rows cover c. 1200 and c. 1346. Since 9 December 2026 the review register records all 86 area–editions as accepted: all 30 early rows, with an archaeology stage for each of the 12 before 900, and all 56 city rows. Features changed after a row passed are re-checked on their own, and [release status](release-status.md) lists those re-checks and what remains open. [Early polygon audit](../research/notes/early/polygon-audit.md) · [Review register](../research/data/city-reviews.json)

The fixed-camera plan calls for **394 images**. The city portion has 192 landmark approaches, 112 district views, three Santa Chiara trace details and two views of the north Piazza frontage in 1500 and c. 1729. The 85 early views include area overviews and boundaries, the 421 water scenarios, and matched Altinum, Torcello and ducal basin comparisons, including the four c. 840 San Marco readings and both c. 1200 Grand Canal arcade readings. The c. 700 and c. 840 editions each add views of Altinum, Ammiana and the port quarter at Torcello. Record the completed capture count and manifest version from the actual dossier run. [Capture plan and generator](../scripts/review-cameras.mjs) · [Camera tests](../test/early-review-cameras.test.js)

### Period tracing coverage

The seven district layers contain 352 distinct tracings. A feature spanning multiple editions counts in each edition column, giving 370 appearances across the 56 rows. A single outline can represent a whole island or a single roof range. The measured extent report gives the area covered by each district’s tracings and the area still without any tracing. [Publication registry](../research/data/tracing-publication.json) · [Measured extents](../public/reviews/traced-extents.json)

| District | Distinct tracings | 1500 | c. 1729 | 1846 | c. 1863 | c. 1886 | 1913 | 1997 | Today |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cannaregio | 22 | 4 | 5 | 5 | 3 | 2 | 2 | 2 | 4 |
| Castello | 65 | 6 | 7 | 10 | 5 | 13 | 12 | 4 | 8 |
| Dorsoduro | 67 | 15 | 8 | 8 | 7 | 5 | 5 | 11 | 8 |
| San Marco | 43 | 9 | 9 | 10 | 7 | 6 | 6 | 4 | 5 |
| San Polo | 84 | 4 | 20 | 15 | 8 | 5 | 7 | 8 | 17 |
| Santa Croce | 30 | 2 | 5 | 2 | 3 | 2 | 2 | 8 | 6 |
| Giudecca | 41 | 3 | 3 | 4 | 3 | 5 | 6 | 6 | 11 |

The c. 1729 San Polo scene includes a locally aligned 84.09 m sample of the Fabbriche Nuove canal frontage. The arcade, upper storeys and roof are schematic. Nine Ughi outlines bring this edition to 20 flat tracings. Ughi depicts the Pescaria bank, open market ground and Rio de le Becarie mouth. At the mouth, the cross-channel fit error exceeds the span between the two points read from the engraving. The exact bank, apron perimeter and both mouth returns remain unresolved. [District audit](../public/reviews/district-audits/san-polo-c1729.json)

Four flat comparisons show the northern lagoon approach, the Vecchia and Nuova basins and the Arsenale divider in 1500 Castello. Ten further woodcut observations are available in the inspector. The four new 1997 Santa Croce comparisons cover the Marittima basin, Piazzale Roma apron, western Rio Novo and a recessed housing range. The three revised San Marco plans retain their original feature IDs and rings. `castello/1500`, `santa-croce/1997` and `san-marco/1997` have since passed their independent reviews. [Castello audit](../public/reviews/district-audits/castello-1500.json) · [Santa Croce audit](../public/reviews/district-audits/santa-croce-1997.json) · [San Marco audit](../public/reviews/district-audits/san-marco-1997.json)

In c. 1863 the Santa Croce layer locates the western Rio di Sant’Andrea from Ettling’s plan. Its three held-out checks differ by 6–14 m, comparable to the depicted canal width. In 1997 the new Castello, Dorsoduro, San Marco and Santa Croce records compare roof groups across aerial mosaics. Their modern footprints are approximate and their historical heights remain unresolved. [Rio di Sant’Andrea](../research/data/district-work/santa-croce-rio-sant-andrea-c1863.json) · [Dorsoduro roof group](../research/data/district-work/dorsoduro-1997-ordinary.json)

### Fourteen-edition mobile emulation — 23 November 2026

The production build at Git revision `842f2d8195487f9ea25842e8e0d9a0e77c89906c` and collection `900fa93b257c1b3bd3fa049b461e3b4bfe7b79f2d47e4fee37b0adc27bd1c9e6` completed 21 checks across seven scenes, with three fresh browser contexts per scene. Headless Chrome 157.0.8103.79 ran on an Apple M4 Pro with a 390 × 844 touch viewport, DPR 2, 4× CPU slowdown, 40 ms latency, 10 Mbit/s down and 2 Mbit/s up. Every run exceeded 30 fps in emulation. The report and raw measurements are retained in the workpapers at `wave2/fourteen-performance/report.md` and `measurements.json`.

| Scene | Cold ready | Cold bytes | Bytes through orbit and idle | FPS | Frame p95 | Worst frame | Peak sampled JS heap (B) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Rialto, dense | 3.250 s | 3,261,710 | 3,659,122 | 60.1 | 18.8 ms | 28.1 ms | 99,257,555 |
| Accademia, boundary | 3.722 s | 3,843,066 | 4,795,852 | 59.2 | 18.9 ms | 89.8 ms | 99,115,419 |
| 421, Rialto tidal flats | 1.190 s | 633,917 | 634,044 | 60.2 | 18.6 ms | 125.2 ms | 18,934,955 |
| c. 540, Altinum hall | 1.335 s | 783,480 | 783,607 | 60.1 | 18.6 ms | 51.6 ms | 24,317,538 |
| c. 840, ducal centre (Forlati) | 1.337 s | 783,480 | 783,607 | 60.1 | 18.7 ms | 23.0 ms | 21,956,032 |
| 421, Altinum control | 1.172 s | 633,917 | 634,044 | 60.2 | 18.4 ms | 23.8 ms | 18,702,519 |
| 1500, Rialto control | 3.339 s | 3,405,745 | 3,855,841 | 60.2 | 18.5 ms | 30.0 ms | 57,842,268 |

Values are medians except the worst frame, which is the largest interval across all three runs. Cold ready measures navigation to the first ready map with the status message hidden. Transfer counts use server HTTP bytes, including worker responses, headers and framing, with a 750 ms drain after the orbit. Peak heap is sampled on render frames. The city orbits cold-loaded 1997 and switched to Today at the same camera. The median select-to-ready switches took 483.9 ms at Rialto and 485.7 ms at Accademia. In the early ducal scene the Forlati → Dorigo change took 358.6 ms, and c. 840 → c. 700 took 628.0 ms while retaining the camera.

No early scene fetched modern, city, roofscape or survey geometry. The c. 540 Altinum hall and c. 840 ducal scene each loaded 149,563 B more JavaScript than fresh 421 for the early reconstruction and shared engraving chunks. At the fixed Altinum camera the roof layer issued two WebGL draw calls per sampled frame. Against the same-harness profile at `3591d64e70e03ed232fd973ff991c4c825e6af12` and collection `67cf90fdbdb891d70e434b2a9ef8014e682f87d81d2b81e008468298a367a898`, which included recorded working-file changes, cold transfer changed by +389,738 B (+12.9%) at 1500 Rialto, −139,493 B (−18.0%) at 421 Altinum and +10,070 B (+1.3%) at c. 840 Forlati. The added lagoon-context response accounts for 474,438 B at 1500 Rialto, partly offset by smaller JavaScript responses. The eight-edition staging baseline below used different serving and readiness measurements. Physical-phone acceptance, total browser memory and GPU memory remain open.

### Fourteen-edition staging rehearsal

The local rehearsal published Git revision `bec1f669fc75810c52482994befcbd712efc9468` as collection `5971f8d20ea1086f01dfa96a30acd40473a28787057b58c4e0483c6e886eb23d`, rolled back to eight-edition collection `42e9572cb73282229b3b063a14b4a36b1870325717d1d2669017c32c92097275` at merge `3cf3d7a`, then restored the fourteen-edition candidate. HTTP bodies matched the SHA-256 values of all 1,327 baseline files and all 1,584 candidate files, with compressed bodies checked before decoding. Each switch verified both language aliases and the manifest alias, query preservation, 307 no-store active redirects, 308 canonical redirects and immutable pinned responses. The candidate resolved its 86 area–edition records, seven measured-extent geometry checksums, and the audits for all four pre-900 editions with zero geometry errors. The rehearsal report and HTTP and browser evidence are retained in the workpapers at `wave2/fourteen-staging/`.

Chrome kept a baseline Rialto print tab usable after publication. The candidate opened at 421 in English and served the Italian c. 840 Torcello terrain-reference deep link. During rollback the Italian alias opened the baseline c. 1729 survey while pinned candidate tabs still served the terrain reference and fresh 1846 city roofs, building data and an Italian PBF-backed feature record. After restore the Italian entry opened at 421 and an English Accademia deep link retained its camera and fragment. The recorded staging snapshot includes English source annotations in the Italian terrain-reference dialog. The localization fix `af360c66a64eb142241112a62449c1d5d0c19b93` landed after the rehearsal. The staging result applies to its exact local manifest. The later performance build has a different manifest.

### Release gates still open

- **Historical verification.** Each area–edition passes one review, after its last re-bake, by a reviewer who did not build it, plus an archaeology review for 421 to c. 840. The register records the reviewer, date and decision. All 86 had passed by 9 December 2026. [Release status](release-status.md) tracks the re-checks of features changed since, the held-out cadastral residuals and the height checks. Historical, archaeological and native Italian opinions are optional, and any that arrive are filed beside the reviews ([row 21](human-actions.md#actions)). [Early coverage](../scripts/early-coverage.mjs) · [Cadastral results](../research/notes/city/cadastre.md) · [Survey evidence](../research/notes/city/city-survey-evidence.md) · [Italian editorial check](italian-editorial-check.md) · [City review records](../research/data/city-reviews.json)
- **Device acceptance.** Run the two saved orbits on a physical midrange phone with total process or GPU memory profiling. Record frame times, bytes and memory, verify the 30 fps target and establish cold-load and date-switch budgets on that device. [Release criteria](citywide-3d-delivery-plan.md#citywide-release-checks)
- **Rights.** The archive's clearance covers what the atlas reads on the Austrian cadastre sheets ([row 1](human-actions.md#actions)). Confirm aerial and early manuscript reuse terms before distributing restricted material. [Rights of the distributed files](rights.md) lists each file group in the build, with its source, terms and credit, and the points the owner still has to check. [Archive procedure](#archival-material-and-independent-review) · [Aerial rights](../research/notes/city/city-survey-evidence.md) · [Medieval source terms](../research/notes/early/early-1200-1346.md)
- **Human-only actions.** Archive requests, permissions, purchases, the phone run and public deployment are listed with their status and ready-to-send drafts. [Human-only actions](human-actions.md)

## Eight-edition baseline — 23 November 2026

Collection `42e9572cb73282229b3b063a14b4a36b1870325717d1d2669017c32c92097275` at Git merge `3cf3d7a` contains 1,327 manifested files. Its 232 distinct period tracings make 250 appearances across 56 area–edition records. Some records consist of a single courtyard, waterfront fragment or broad Landsat envelope. The ordinary-city inventory separately counts 51,416 building–edition entries assigned to production areas, including modern-outline proxies. The measured extents report dated candidate geometry inside and outside each modern district boundary in square metres. [Baseline revision](https://github.com/Xpo8-veniceXplorer/venice-over-time/commit/3cf3d7a2dbd4fb83cd54f14c936d1cafa8953980) · [Baseline measured extents](https://github.com/Xpo8-veniceXplorer/venice-over-time/blob/3cf3d7a2dbd4fb83cd54f14c936d1cafa8953980/public/reviews/traced-extents.json)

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

The baseline automated gate passed 51 Node tests, two Python tests, lint, typecheck, the production build and all 21 Playwright journeys. Staging served both languages and fresh map tiles after publication, rollback to `44708c952a6085471d817a9d43d88c956e0bb97bc324e9fba3656751954c04da`, and restoration of the candidate. The 304-image review (192 landmark images and 112 district images) exposed two present-day floating vaporetto platforms carried back as ordinary masonry beside the Accademia crossing. The corrected wall tiles and roof meshes retained both only in Today. An independent geometry comparison found no other feature changes. The fixed draw `accademia-platforms-2` covered 2,762 ordinary samples. [Baseline draw](https://github.com/Xpo8-veniceXplorer/venice-over-time/blob/3cf3d7a2dbd4fb83cd54f14c936d1cafa8953980/public/reviews/building-draws.json) · [Western platform](https://www.openstreetmap.org/way/138842534) · [Eastern platform](https://www.openstreetmap.org/way/138842420)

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

Run the checks from the repository root at the selected clean Git revision. Use Node.js 22.12 or later and `uv` for the Python suite. The Python suite needs `pyproj`: without it, two test modules fail to import. The test suites cover the coverage and landmark registers, camera plans, terrain and waterfront geometry, the bilingual viewer, asset recovery and staging publish and restore. Keep the actual pass and failure results with the candidate. [Node tests](../test/) · [Browser tests](../e2e/) · [Playwright configuration](../playwright.config.js)

```sh
npm ci
npm test
uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m unittest discover -s test -p '*_test.py'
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

Open `http://127.0.0.1:4189/` or `http://127.0.0.1:4189/it/`. The server reads the atomically updated `current` symlink and answers these entry points with the active release's pages. Each page names its release and loads its files from `/releases/<manifest-version>/`, so an open tab never mixes two releases, while the address bar and shared links keep the plain address ([`pages.mjs`](../scripts/release/pages.mjs)). It loads the large data folders `city`, `modern` and `roofscape` from `/releases/<folder-id>/<folder>/` instead. The ID is a hash of the folder's files and the headers they are sent with, so releases with the same folder share its address, and a returning visitor's browser still holds the files after a deploy that left the folder alone. Code asks [`releasePath`](../src/release-path.js) for their addresses, and `npm run lint` refuses one built any other way. Browsers check the plain pages for a new release on every visit. The page at `/releases/<manifest-version>/` stays pinned to that release. A release built before 25 December 2026 has no plain pages, so its entry points redirect to its pinned address instead. The root manifest URL always redirects to the active version. The redirects use `Cache-Control: no-store`. Versioned documents and assets can be cached as immutable, and the server sends the precompressed roof chunks with `Content-Encoding: gzip`.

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

Use the `Location` header of `/collection-manifest.json` to confirm the expected version at each step. Each versioned URL serves files from its own manifest directory. An open tab keeps its version. From a plain address, a language switch, a reload or a shared view opens the active version, and from a versioned address it stays on that version. Keep old version directories for as long as their open tabs and shared links need to work. [Staging commands](../scripts/release/) · [Publish and restore browser test](../e2e/staging.spec.js)

## Publish and restore on AWS

The atlas's host is `https://venicethroughtime.venicexplorer.com/`, built by [`infra/aws/atlas.yml`](../infra/aws/atlas.yml). A private S3 bucket keeps one directory per release, `releases/<manifest-version>/`, with its plain pages in `pages/<manifest-version>/` and a second copy of the large data folders at `releases/<folder-id>/<folder>/`, and CloudFront serves them all. Releases share those copies, so before deleting any, check that no page under `pages/` still names it in `data-folders`. A CloudFront function does what the staging server does: it answers the entry points with the pages of the release named by the `current` key of the stack's key value store, and CloudFront caches every versioned file as immutable. When the `pages` key names another release, as after restoring one from before plain pages, the entry points redirect to the pinned release. Once a release with plain pages has been published, pages at the first address, `vx-old-map.venicexplorer.com`, redirect to the new one with their query. Finish the stack update before that publish, so that the new address resolves. Files at the first address keep answering for tabs still open there. `robots.txt`, `sitemap.xml`, `social-card.jpg` and `favicon.png` answer at the root from the current release, and browsers keep them for an hour. Each page's canonical link, written by [`src/seo.js`](../src/seo.js), names its plain address, so search engines don't list the pinned copies. A second function sends the same address in a `Link` header with each pinned page, for the releases from before the canonical links. The place and date pages, such as `/places/ponte-di-rialto/` and `/it/dates/c1729/`, are built from the research directory by [`scripts/place-pages.mjs`](../scripts/place-pages.mjs) and answer like the entry points. Update the stack before publishing a release that adds a kind of page, or its addresses return 404. While the store's `access` key holds the preview credentials instead of `public`, every request needs the preview password. Create or update the stack in us-east-1, where CloudFront needs its certificate:

```sh
aws cloudformation deploy --region us-east-1 --template-file infra/aws/atlas.yml \
  --capabilities CAPABILITY_IAM --stack-name vx-old-map --parameter-overrides HostedZoneId=<venicexplorer.com zone ID> \
  DomainName=venicethroughtime.venicexplorer.com
```

Every push to `main` builds and publishes the atlas ([Deploy](../.github/workflows/deploy.yml)). It runs CI first unless the pull request already passed it on the same files, then checks that the new release answers. It signs in with the stack's `DeployRole`, which only runs on `main` can use and which can add and switch releases but not change the stack. The repository variable `AWS_DEPLOY_ROLE` holds the role's ARN, the stack's `DeployRole` output. When a change to `infra/aws/atlas.yml` reaches `main`, someone signed in to AWS updates the stack with the command above. Until then each run publishes its release but ends red.

To restore an earlier release, run the second command below. The next push to `main` publishes `main` again, so revert the fault there too.

The same script publishes a verified build by hand, or makes an earlier release current again by its manifest version. The script uploads each file with the headers `serve.mjs` sends and each large data folder that is not stored yet at its own address, checks that every manifested file and every folder that the pages name is stored, requests one file of each kind in those folders from the live site, and only then switches `current`. Earlier release directories stay, so open tabs and shared links keep working. A switch reaches CloudFront's edge in about a minute and settles within about two. Until then, a new visitor can land on either release, and each is complete. A 200 MB build took 7–20 minutes to upload from the owner's connection.

```sh
node scripts/release/publish-aws.mjs dist
node scripts/release/publish-aws.mjs <previous-version>
```

The `access` key opens the atlas to everyone at release, or sets the preview password as the base64 of `user:password`:

```sh
store=$(aws cloudformation describe-stacks --region us-east-1 --stack-name vx-old-map \
  --query "Stacks[0].Outputs[?OutputKey=='Store'].OutputValue" --output text)
etag=$(aws cloudfront-keyvaluestore describe-key-value-store --kvs-arn "$store" --query ETag --output text)
aws cloudfront-keyvaluestore put-key --kvs-arn "$store" --key access --value public --if-match "$etag"
```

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

The Archivio di Stato di Venezia publishes two different forms covering fee-exempt use and use by concession. It requests an application and confirms clearance in writing. The group and sheet URLs in the register identify the originals. The San Marco IV pilot gives one worked example of intended use and measured uncertainty. [Archive policy](https://archiviodistatovenezia.it/servizi-al-pubblico/servizio-di-fotoriproduzione/uso-di-immagini-di-documenti/) · [Fee-exempt form](https://archiviodistatovenezia.it//wp-content/uploads/2026/11/richiesta_utilizzo_in_esenzione.pdf) · [Concession form](https://archiviodistatovenezia.it//wp-content/uploads/2026/11/richiesta_utilizzo_in_concessione.pdf) · [Sheet register](../research/notes/city/austrian-cadastre-sheets.csv)

The current enquiry, in English and Italian, is [draft 1 of the human-only actions](human-actions.md#1-asve-austrian-cadastre-sheets).

The clearance has arrived and covers the city and island sheets ([row 1](human-actions.md#actions)).

The scholarly comparisons include museum catalogues, dated depictions and published studies by specialists in Venetian architecture and surveying. The project-specific decisions rest on the independent reviews in the register, each by a reviewer who did not build the area–edition. A specialist who examines this release, its held-out residuals, sample findings and competing interpretations is optional ([row 21](human-actions.md#actions)). The review records preserve the reviewer’s name, date and report. A native Italian reviewer can also record corrections to the historical text. [Landmark source comparisons](../research/notes/city/landmark-source-comparisons.md) · [Review records](../research/data/city-reviews.json)

**Reviewer contacts.** Ateneo Veneto publishes the Arsenale scholarship used in the atlas. Its contacts page lists the journal editorial office at **rivista@ateneoveneto.org**. An enquiry can ask for a Venetian architectural or urban historian independent of the production team and an Italian historical proofreader. The Istituto di Storia dell’Arte at Fondazione Giorgio Cini is a second research contact for the dated views and their interpretation. Neither institution has accepted a commission or reviewed this release. [Ateneo Veneto contacts](https://ateneoveneto.org/it/contatti/) · [Fondazione Giorgio Cini institute](https://www.cini.it/istituti-e-centri/istituto-di-storia-dellarte)

For a first assignment, supply the immutable collection URL, the Rialto and Accademia records, their source comparisons, cadastral residuals, and the relevant district sample packets. Ask the reviewer to return the feature ID, edition, attribute, decision and citation for each finding and to identify the qualifications and independence of the reviewer. The Italian proof can use the same IDs to tie textual corrections to the geometry and dates they describe.
