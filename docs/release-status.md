# Release status against the delivery plan

This page checks each acceptance item in the [delivery plan](citywide-3d-delivery-plan.md) against the release candidate `f44e6ca0` (collection `f7cdf4fe…`, 2,526 files) on 11 December 2026. **Status** is one of three values:
- *done*;
- *gap*, which an agent can close;
- *human-only*, which needs a person and is listed in [human-only actions](human-actions.md).

Where an item has both an agent part and a person's part, the row names both. The previous version of this page audited `451a0c1d` on 29 November 2026; its findings are folded in below.

The live [area–edition register](../research/data/city-reviews.json) and the research directory's **Areas by date** view include every later decision. The view works out acceptance from the stages each edition requires and shows the latest recorded decision date.

## Area–edition acceptance

All 86 area–editions have passed their independent review since 9 December 2026. The 12 rows from 421 to c. 840 have also passed their archaeology review. Each decision in the register points to its bilingual [review report](../public/reviews/district-audits/).

Three sets of changes reached accepted rows after 9 December. Under owner rule 4, each changed feature was re-checked on its own:

| Change | Rows | Re-check |
| --- | --- | --- |
| #377, the 1500 woodcut bridges and the San Pietro, Madonna dell'Orto, Santi Apostoli and San Geremia towers | Castello 1500 and c. 1729, Cannaregio 1500 and c. 1729, San Marco, Dorsoduro, Santa Croce, San Polo and Giudecca 1500 | Passed, nine records `*-independent-recheck-2026-12-10-woodcut.json` |
| #376, relief under the four editions before 900 | The 12 rows from 421 to c. 840 | Ten passed at once, in the records `*-independent-relief-recheck-2026-12-10.json`. In Rivoalto c. 840 and the northern lagoon c. 540, buildings standing across a bank had their uphill walls buried and their shadows floating. A first fix levelled the ground but sank San Lorenzo to the water, below its own excavated pile tops, and failed again. The second stands each early building on the surface of its own land, ends that ground in a quay where it meets the water (22 m² beside San Lorenzo at zoom 14, 11 m² at Torcello at high water), draws only the shadow that lies on the ground, and passed (`*-independent-relief-fix2-recheck-2026-12-10.json`). The quays widen with the tile pixels at lower zooms, up to about 0.2 km² at zoom 9, but show no more than a 2–3 pixel face at the saved overviews. #376 had also broken picking on the relief, which `npm run test:e2e` caught and CI did not: a click now opens the site whose outline passes nearest it. |
| The I9 and I10 bakes and the Dogana fix: the second event audit's date grades and ranges, the corrected Italian card wording, and fixes for the continuity route's findings and the three walls that failed the photo check | 43 rows in all seven areas | 23 passed at once, including all 14 in Dorsoduro and the Giudecca (`*-independent-recheck-2026-12-10-i9-i10.json`). The other 20 failed on their cards, not their geometry. Their dated rows printed range years from a source the card did not cite, labelled events that have a primary record as needing one, read "1 storeys", or left the port parcel cut by the c. 1886 and 1913 plans citing only the 1808 cadastre. The I11 bake fixed this where it starts. The bake used to cite one source per event; every event card now cites every linked source of its event and is labelled by the basis of its date: a primary record (linked, or archival and cited by the sources below), two independent sources, or still pending. 15 of the 20 then passed (`*-independent-recheck-2026-12-11-i11.json`). The last five passed after the I11 final wave raised Palazzo Dolfin Manin's canal front with the palace and cited Levi on the Santa Fosca cards (`*-independent-recheck-2026-12-11-i11-final.json`). |

Some historical dimensions remain estimates, including the San Trovaso cupola and the Santo Stefano lantern. Their source conflicts, and the evidence that would settle them, are in the [city research notes](../research/notes/city/period-city.md#tower-measurements-after-the-independent-rechecks).

## The agent gaps

| Gap | Status | Where it stands |
| --- | --- | --- |
| 1. The 12 open rows | Done | All 86 passed on 9 December 2026. |
| 2. Heights | Done as far as the evidence goes | See [Heights](#heights) below. |
| 3. Dated changes | Done as a rule; 119 events stay C | See [Dated changes](#dated-changes) below. |
| 4. Footprint target | Done for the 1808 vectors; held for the Austrian sheets | See [Footprint error](#footprint-error) below. |
| 5. Detailed-site dimensions | Partly done | The stone Rialto passes 20 of 21 dimensions against Rondelet's measured drawing (#311, #315, #321). Its ground length is unresolved (#317, #323). Height stays C because the scene draws its quays at the waterline: the end flights descend 3.87 m where the plate shows about 2.0 m. Footprint stays C because the San Marco side flights are 1.58 m wide where the plate shows about 3.7 m. Whether to raise the quays citywide is the owner's decision. |
| 6. Early coverage rows | Done | #305 |
| 7. Italian against English | Done | See [Italian and English](#italian-and-english) below. |
| 8. Link check | Done | `npm run check:links` (#308, #316) opens 2,088 of 2,236 URLs. One is broken: Sant'Anna, which has no archived copy. The other failures have a browser result in [link check](link-check.md). |
| 9. A test over every tile feature | Done | `test/feature-grades.test.js` |
| 10. Release documents | Done | This page, the [handoff](city-release-handoff.md) and the [production inventory](../research/notes/city/city-production-inventory.md) now say that all 86 rows have passed. Rows 27 and 28 are in [human-only actions](human-actions.md). |
| 11. Visual continuity route | Done | See [Visual continuity](#visual-continuity) below. |
| 12. One pass on the candidate | Done | See [Checks on the candidate](#checks-on-the-candidate) below. |
| 13. Rights list | Done | See [Rights](#rights) below. |
| 14. Per-roof 1997 orthophoto colours | Not done. Optional. | The bake still gives each 1997 roof a palette tone at grade C ([open question 7](../research/notes/city/period-appearance.md#open-questions)). |

### Heights

**Walls without a linked survey height.** At `6bf88d77` on 9 December 2026, these drawn walls match their named CTRN eaves:
- 233 of 322 in 1997;
- 585 of 662 in Today.

The other 89 walls in 1997 and 77 in Today all publish their height at grade C. Each card names the method it inferred the height from.

`scripts/check_unlinked_eaves.py` gives each such wall a cause:
- a dated record or model of its own;
- a kept wall with its own record;
- the tall-part rule;
- an inconclusive 1997 aerial check;
- a record within 1.5 m that is centred elsewhere;
- no record within 1.5 m.

Two rules that would link more walls were tested and set aside. The counts and reasons are in [sampled wall heights](../research/notes/city/city-survey-evidence.md#sampled-wall-heights).

**Heights carried back to 1846–1913.** 21 sampled rows on 18 walls were compared with dated views ([carried-back heights](../research/notes/city/city-survey-evidence.md#carried-back-heights-against-dated-views)):
- Photographs: 13 rows, on 12 walls. 10 pass, within about one storey (3.5 m).
- Ongania's 1890 engraved panorama: 8 rows, all of which pass.

Three photograph rows fail:
- Palazzi Minotto and Barbarigo in c. 1886;
- Palazzo Bembo on the Riva del Carbon in c. 1886;
- the Giudecca fondamenta west of the Redentore in c. 1863.

The I10 bake draws all three at the photographed heights ([`height-overrides.json`](../research/data/period-city/height-overrides.json)): 17.2 m and 18.9 m for the two palaces, graded B in c. 1886 and C in 1846, c. 1863 and 1913, and 8.4 m for the Giudecca row, graded C because the panorama stands about 1 km away. The I11 bake adds the neighbour the Bembo photograph shows level with it, Palazzo Dolfin Manin, at the 18.09 m of CTRN 2846311, with its canal front over the portico, graded the same way. A card whose height comes from a photograph opens with that reading.

**Not met:** the aim of 30 photographed walls across all seven areas, with two on the Giudecca. Twelve walls have photographs. Cannaregio and Santa Croce have no wall photographed before the next edition, and the Giudecca has one. The record lists 102 candidate walls on the Grand Canal, the Giudecca Canal, the Zattere and the Riva for the next pass ([data](../research/data/carried-back-height-checks.json)).

**LiDAR:** only one contracted cell could be downloaded. Row 28 asks the ministry for the rest.

### Dated changes

Every dated change now meets the rule or says it does not. A secondary source judged independent carries `"independent": true`. An event with neither a primary record nor two independent sources at both ends of its range carries `corroborationPending`, which names what is missing, and its date stays at grade C. [`test/dated-change-rule.test.js`](../test/dated-change-rule.test.js) enforces this. Since the I11 bake, every event card cites every linked source of its event and is labelled by that basis: "Primary record", "Primary record, cited by the sources below" for an archival record without a link, "Two independent sources", or "Primary record or independent corroboration needed" while pending (`test/i11-rebake.test.js`, `test/event-corroboration.test.js`).

| Of 230 events | Count |
| --- | ---: |
| Date grade A | 13 |
| Date grade B | 51 |
| Date grade C | 166 |
| Primary record | 88 |
| Two independent sources at both ends | 23 |
| Pending, held at C | 119 |

The second pass of the [event sources audit](../research/notes/city/event-sources-audit.md#second-pass-10-december-2026) found:
- 11 new primary records, including *Gazzetta di Venezia* reports, Cicogna's note on San Severo and the 1808 register entry for San Mattio;
- 23 independent pairs.

It raised 15 grades and lowered one (the Biennale exhibition palace, B to C). It also moved 13 ranges, among them San Marcuola's start, from 1730 to 1728. The open question `dated-changes-corroboration` lists the 119 pending events. The audit names the archive runs most likely to settle them; its leads section starts with the *Gazzetta di Venezia* on archive.org.

### Footprint error

Each area's coverage notes for 1500 to 1913 now say that the ordinary footprints are 1808 parcels, or roof units grouped from them, with modern outlines only where the register has none. The notes also give the area's measured error, taken as the 90th percentile of the held-out parcel distances to the regional building survey ([`research/data/survey-residuals.json`](../research/data/survey-residuals.json)):
- San Polo: 2.75 m, within the 3 m target;
- the other five areas with a sample: 3.66 to 4.58 m;
- Giudecca: no sample, because the 1808 release has no buildings there, and its note says so.

`test/footprint-error-notes.test.js` checks the 42 notes against the data.

The Austrian sheets' measured errors are not in the reader yet:
- seven registrations fall within 3 m at their checked corners;
- San Marco II is 3.45 m;
- the San Marco IV pilot is 12.44 m.

Anything read on those sheets stays restricted until the archive's clearance (row 1) is filed, so the errors join the notes with it.

### Italian and English

The [Italian check](../public/reviews/district-audits/italian-check-2026-12.json) compared 3,838 distinct Italian–English pairs across all 86 rows. It corrected 40 passages, affecting 43 rows. It also compared the nine notes #377 replaced afterwards, and three of those were corrected.

Each of the 16 items the check left to others is now settled:
- the register notes were corrected in the register and in their records;
- the city-bake templates were corrected and carried into the cards by the I9 bake;
- the Rivoalto 421 note, which gave the 4.59 km² checked before the lagoon was redrawn, was kept as signed; the relief re-check has since replaced it;
- the abridged Italian draw notes in two signed audit records were left as signed.

**Not yet in the reader:** the `dateNote` of 229 of the 230 dated events is a single English text. The bake copies it into both languages (`scripts/period_city/bake.py`, `event`). Where the two match, the reader shows instead a generic sentence in each language that gives the range and grade (`src/pipeline-evidence.js`). So readers see the dates and grades in both languages, but not the reasoning the event audit wrote. Translating the notes, then re-baking, would bring that reasoning to the cards.

### Visual continuity

The [route record](../public/reviews/district-audits/continuity-route-2026-12.json) follows the Grand Canal from the station to the basin, crosses to the Giudecca and inspects the Arsenale. It covers:
- 21 stops in all eight editions, from the same camera;
- the 25 saved landmark approaches;
- 40 close-ups.

In total it took 168 route images and 192 landmark images. Its six findings, and what happened to each:

| Finding | Severity | Outcome |
| --- | --- | --- |
| Port railway tracks run through water and houses, 1846–1913 | High | Fixed in I10. The c. 1886 and 1913 plans draw the line west of the Ospitale Militare, down the Molo di Levante and along Campo di Marte, so the tracks were redrawn that way and the quay the plans show was opened. 1808 houses lying mostly under the 1846 track bed and the c. 1863 yard were removed. The line still crosses about 107 m and 38 m of water with no deck. |
| Molino Stucky missing in 1997 | High | Fixed in I10. The Stucky stands in 1997 on the 11 m envelope it has in 1913 and Today, dated B from the 1994 and 2000 orthophotos. Its height is graded D, because the CTRN puts the eaves near 21.93 m. |
| The Dogana belvedere stands on its warehouse only in c. 1729 | Medium | Fixed: from c. 1729 to Today it stands on the warehouse, and its position is graded C for a 6.6 m shift |
| Circular landmark masks break the frontages at San Stae, the Salute and the Redentore, 1913–Today | Medium | Fixed in I10. The clearances follow each model's plan instead of a circle, in the bake and in the 1997 pipeline. In 1500 the Salute and the Redentore keep their circles, because no model of either church stands then. |
| Ordinary bridges missing from c. 1729 to 1997 | Medium | Fixed: a dated bridge layer draws 269 ordinary bridges in c. 1729, rising to 402 in 1997, each with its first and last dates, and holds 121 crossings with the reason ([Ordinary bridges from c. 1729 to 1997](../research/notes/city/bridges-1729-1997.md)). Lost crossings over canals the event list does not draw stay held. |
| A bell tower meets a roof by the Salute, 1997 and Today | Low | Fixed in I10. Tower volumes clear the modern outlines they overlap in 1997 and Today, which also fixed five overlaps the route had not scanned. Tower parcel 14856 still overlaps two outlines in Today by 3.86 m² and 7.19 m², because a pinned Rialto roof holds it. |

The route found no doubled water, tile seams, floating landings, flicker or anachronisms.

### Rights

`node scripts/rights-check.mjs dist` matches each of the candidate's 2,526 manifest entries to one row of [Rights](rights.md), and fails on any file that no row covers. None is left over, and the table's counts are now the candidate's. The research pages' typeface, Plus Jakarta Sans, has its own row. What remains is the owner's: rows 1–11, 15–18 and 22–25 for the material each names, and the final check of the distributed assets in row 20.

## Checks on the candidate

Every check ran on `f44e6ca0`. The full record is in [the handoff](city-release-handoff.md#release-candidate-pass--11-december-2026). After code review added the catalogue's sources to twelve dated observations on the landmark cards, the four checks, the rights check, the Python suite and the browser suite (169 passed) ran again on `b421d6bc`.

| Check | Result |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `npm run build` | Pass |
| `npm test` | 1,032 tests, `# pass 1032`, `# fail 0` |
| Python suite, with `pyproj` | 84 tests, OK |
| `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm run test:e2e` | 169 passed in 7.7 min |
| `node scripts/rights-check.mjs dist` | 2,526 of 2,526 files matched |
| Staging publish, rollback to `main` at `82dc893b` and restore | Pass. Every body of both collections matched its manifest over HTTP. |
| Review dossier | 150 records, 394 images |
| Phone emulation | Rialto 56 fps, Accademia 47–48 fps, the same as `main` on the same machine |

CI runs lint, typecheck, `npm test` and the build, but not the browser suite. #376 broke picking on the relief, and only a local `npm run test:e2e` caught it.

## What done means

| Item | Status | Evidence | What closes it |
| --- | --- | --- | --- |
| Seven production areas in eight editions, 56 reviews | Done | All 56 city rows have passed. San Giorgio Maggiore is assigned to San Marco and Sacca Fisola to Giudecca in [production areas](../research/data/production-areas.geojson). | — |
| The lagoon and city in six editions before 1500, 30 reviews | Done | All 30 rows have passed, and the 12 rows before 900 have also passed archaeology. The scene bounds `[12.24, 45.33, 12.52, 45.56]` are in `src/lagoon-coverage.js`. `test/early-editions.test.js` checks that the only edge labels are Cittanova, Equilo and Sant'Ilario, all outside the bounds. | — |
| Building-level city where records exist | Gap | From 1846 to 1913, ordinary buildings are 1808 EPFL parcel walls carried forward at grade C. Their measured error is now in each area's note. They have not been compared sheet by sheet with the Austrian maps: the parcel review covered 21 manual cases on five sheets ([cadastre](../research/notes/city/cadastre.md#austrian-city-sheets-18381846)). Building-level work for 1997 waits on aerial frames. | Agent: a pipeline that compares the 1808 parcels with the Austrian IIIF scans and records the differences, using the images for reference only. Person: [row 1](human-actions.md#actions) before any geometry derived from the Austrian sheets is published, and rows 15 and 16 for 1997. |
| Venice as it looked at each date | Done, at grade C | Period materials load in every edition (`test/period-scene.test.js`). Type façades are generated on 47–91% of ordinary wall IDs, depending on the edition ([façade types](../research/notes/city/period-appearance.md#façade-types-for-ordinary-walls)). | Upgrades only: building-level finishes (row 12), checks against the typology plates (row 13), per-roof colours for 1997 (gap 14) and Today's roofs from the 2024 orthophoto (row 27). |
| Accuracy standard met | Done, with stated limits | All 86 final reviews have passed. The limits are in the gaps above: 119 dated changes held at C, footprint errors above 3 m in five areas, and the photo check short of its 30 walls. | — |
| Eight proposed detailed sites | Done | `test/detailed-site-grades.test.js` passes and its `pending` list is empty. Every row that hosts a site or a check has passed: the Campanile in San Marco, the Redentore on the Giudecca, and the landings at Rialto and Accademia. | — |
| Three early detailed sites | Done | `test/altinum-registration.test.js`, `test/torcello-early-grades.test.js` and `test/early-ducal.test.js`. `northern-lagoon/421` to `/c1346`, `rivoalto/c840`, `san-marco/c1200` and `san-marco/c1346` have all passed. | — |
| A usable atlas | Done | E2e: `reconstruction.spec.js`, `early-editions.spec.js` and `viewer.spec.js` (see [checks on the candidate](#checks-on-the-candidate)). The label `421 · legendary` / `421 · data leggendaria` is set in `src/early-editions.js`. | — |

## Citywide release checks

| Item | Status | Evidence | What closes it |
| --- | --- | --- | --- |
| Coverage: all 86 rows reviewed | Done | 86 of 86 | — |
| Chronology: a canal that fills, reclaimed land, a structure that appears, a silhouette that persists | Done | Canal: `test/city-geography.test.js`. Land: `test/scene-review.test.js`, the Sacca Fisola stop. Appears: the Accademia is absent through 1846 and present from c. 1863 (`test/city-landmarks.test.js`). Persists: Rialto in all eight city editions, with `test/period-anachronisms.test.js` keeping the stone bridge out before 1591 and the timber one out from 1591. | — |
| Coverage notes for weak areas | Done | The build's `reviews/coverage.json` has 86 rows, all reviewed, and every row lists its gaps, including the footprint error from 1500 to 1913. Unmodeled ground is measured in `public/reviews/traced-extents.json`. | — |
| Accuracy: source IDs and a grade for each attribute | Done | `test/feature-grades.test.js` checks every building and roof feature–edition, every layer, landmark and site. | — |
| Accuracy: every final review passed | Done | 86 of 86, with the re-checks above | — |
| Accuracy: footprint target, 3 m at the 90th percentile, or a stated error for each sheet | Done for the 1808 vectors | See [Footprint error](#footprint-error). | Person: row 1, before the Austrian sheets' errors join the notes. |
| Accuracy: grade D in a detailed site only for height or roof before 900 | Done | `test/detailed-site-grades.test.js` | — |
| Accuracy: heights within 1 m of the CTRN eaves or LiDAR | Done as far as the evidence goes | See [Heights](#heights). | Agent: the next photo pass. Person: row 28. |
| Accuracy: principal dimensions of the detailed sites come from a cited measurement, or the note states the uncertainty | Gap | See gap 5. | Owner: whether to raise the quays citywide. |
| Accuracy: every dated change rests on one primary record or two independent sources | Done as a rule | See [Dated changes](#dated-changes). 119 events say what they lack and stay C. | Agent: the archive leads. |
| Before 1500: the 421 legendary label and the legend's first written sources | Done | `src/early-editions.js` and `src/copy.js` `legendNote` cite Martino da Canal (Polidori, p. 274) and Jacopo Dondi. | — |
| Before 1500: every early feature traces to its evidence or is shown as inferred | Done | `test/early-polygon-audit.test.js` and `test/early-site-records.test.js`. All 12 archaeology stages have passed. | — |
| Before 1500: contested readings switch | Done | E2e: the four c. 840 church readings, `torcello-inscription.spec.js` and `torcello-houses.spec.js`. Node: `test/early-ducal.test.js`. | — |
| Before 1500: no anachronism | Done | `test/early-anachronisms.test.js` | — |
| Appearance: every surface has a graded, sourced material and colour | Done | `test/period-materials.test.js` | — |
| Appearance: saved-camera comparisons with Carpaccio, Canaletto, Léon and current photographs | Done | `src/rialto-comparison-views.js`, `src/grand-canal-mouth.js`, `src/camerlenghi-1913.js` and `rialtoTodayPhotos`; `rialto-comparison-views` (Node and e2e) and `test/dogana-c1729.test.js`. | Showing the images beside the scene is optional and needs [row 17](human-actions.md#actions). |
| Appearance: no dated form before its date | Done | `test/period-anachronisms.test.js` | — |
| Visual continuity: the Grand Canal from the station to the basin, Giudecca, the Arsenale | Done | See [Visual continuity](#visual-continuity). | — |
| Usability and performance: the phone target and budgets | Human-only | Desktop Chrome emulating a phone (390 × 844, DPR 2, 4× CPU, 10 Mbit/s) on `f44e6ca0`, over three runs. Rialto, dense: 56.2 fps, p95 about 19 ms, heap up to 189 MB, cold load 7.6–7.7 s and 5.65 MB. Accademia, boundary: 47–48 fps, p95 21–30 ms, heap up to 227 MB, cold load 8.7–8.8 s and 6.48 MB. `main` measured the same in the same session. Accademia is slower than on 29 November (60 fps) in both builds ([handoff](city-release-handoff.md#release-candidate-pass--11-december-2026)). | Person: [row 19](human-actions.md#actions), the physical phone with total or GPU memory and the cold-load and date-switch budgets. |
| Usability: sharing, keyboard, both languages, the original print, slow or missing assets, no WebGL | Done | E2e: the missing roof asset retries, the missing city tile recovery, "WebGL failure leaves dated observations and citations readable", keyboard place selection, and "keeps the early record and its citation readable without WebGL or JavaScript". | The phone run, row 19 |
| Publication: tests, typecheck, lint, build and e2e on the release candidate | Done | See [Checks on the candidate](#checks-on-the-candidate). | — |
| Publication: validate feature dates, manifests, source links and asset references | Done | `scripts/validate.js` runs in the build. `test/release.test.js` checks manifests and damaged assets. `npm run check:links` checks the external source URLs. Links into this repository return 404 while it is private ([row 26](human-actions.md#actions)). | Person: row 26. |
| Publication: restore the preceding manifest once in staging | Done locally and on the AWS host | The candidate was published over `main`'s collection (`82dc893b`), rolled back and restored. Redirects were `307 no-store` at every switch. Pinned candidate URLs stayed `200 immutable` during the rollback, and all 2,526 and 2,441 bodies matched their manifests. On 11 December 2026 the same drill passed behind the preview password at `vx-old-map.venicexplorer.com` ([row 20](human-actions.md#actions)). | Person: opening the AWS host to everyone ([row 20](human-actions.md#actions)). |
| Corrections after launch identify the feature and edition | Done | E2e: "a sampled building reopens at its recorded camera with a readable feature ID". | — |
| Rights and credits for every source | Human-only | Every city evidence source has a rights statement. `node scripts/rights-check.mjs dist` maps every file in the candidate's manifest to a row of [Rights](rights.md). See [Rights](#rights). | Person: rows 1–11, 15–18 and 22–25 for the material each names, and row 20 for the final check of the distributed assets. |
| Italian and English text | Done | See [Italian and English](#italian-and-english). | A native proof is optional ([row 21](human-actions.md#actions)). |

## Other acceptance criteria in the plan

| Item | Status | Evidence | What closes it |
| --- | --- | --- | --- |
| A review mode that colours features by grade | Done | `test/scene-review.test.js` | — |
| The reader states each detailed site's grade and links the evidence for each dated change | Done | `test/city-evidence.test.js` | — |
| One coverage inventory | Done | All 86 rows in `reviews/coverage.json` have review stages, gaps and source IDs (#305 added the early rows' extent, owner, geometry note, events and grades). | — |
| Release manifests that can be restored | Done | `test/release.test.js` | — |
| The review dossier from the fixed cameras on the candidate | Done | 150 records and 394 images, captured from the staged candidate, as the plan specifies. | — |
| Release documents describe the current state | Done | Gap 10 | — |
| The owner accepts the release against the coverage inventory | Human-only | [Row 20](human-actions.md#actions) | Person |

## Findings for the owner

- **`medieval_edges` drift.** Run on `main`'s own inputs, `scripts/period_city/medieval_edges.py` rewrites four Castello Arsenale zones and Castello's c. 1200 and c. 1346 edges; built ground in c. 1200 goes from 628,476 to 651,382 m². No bake since has changed its inputs, so the committed file stands. A later wave should review the difference before it regenerates the file ([the I9 bake](../research/notes/city/period-city.md#the-i9-bake)).
- **Open defaults.** San Marcuola (1728–1736), Santa Fosca (1679–1741) and San Vidal are open for c. 1729, because the sources put their rebuilding on both sides of the edition, which still draws the earlier churches ([event sources audit](../research/notes/city/event-sources-audit.md#second-pass-10-december-2026)).
- **Held features.** Each of these is recorded as a hold in its bake record and stated on its card:
  - The port railway crosses about 107 m and 38 m of water with no deck (I10).
  - Tower parcel 14856 overlaps two Today outlines by 3.86 m² and 7.19 m², because a pinned Rialto roof holds it (I10).
  - Today grades the Molino Stucky's 11 m height C, against the CTRN's 21.93 m eaves (I10).
  - Giudecca draw 9 stands at the storey rule's 12.4 m before 1997, against the 4.9 m the CTRN surveys today, with no dated view to settle it.
  - The portico under Palazzo Dolfin Manin's canal front is drawn 3.1 m high, about 2.4 m lower than the CTRN suggests (I11 final).
- **Palazzo Dolfin Manin's main front.** A wall standing over an opening gets no type façade, so from the Grand Canal the raised front shows as a plain wall about 15 m high, while its note still says a façade type is inferred.
- **Source titles in Italian.** Event source titles are written once, in English, so Italian cards show them in English. That now includes the two archival records cited by title. The Italian check lists this under `oneLanguageForBoth`.
- **Event notes the reader does not show.** Eight event notes name an author their sources lack: San Barnaba, San Bartolomeo, San Geremia, the Grisostomo tower, San Lio, San Maurizio, San Samuele and Santa Marina. These notes are English only, so no card prints them; translating the notes (see [Italian and English](#italian-and-english)) should cite those authors first.

## Needs a person

- **Before public release:**
  - row 19: the phone run and its budgets;
  - row 20: acceptance and the final rights check of the distributed assets, then opening the AWS host to everyone;
  - row 26: the move to the `VeniceXplorer` organisation, making the repository public, and the agents' account.
- **To publish geometry derived from the Austrian sheets, and the sheets' measured errors:** row 1.
- **Upgrades:** rows 2–18, 22–25 and 27–29 raise specific grades or allow images to be shown. The current release is graded without them. Row 21 (specialist and native proof) is optional.
