# Release status against the delivery plan

This page checks each acceptance item in the [delivery plan](citywide-3d-delivery-plan.md) against `origin/main` at `451a0c1d` on 29 November 2026. **Status** is *done*, *gap* (an agent can close it) or *human-only* (it needs a person, listed in [human-only actions](human-actions.md)). Where an item has both an agent part and a person's part, the row names both. Recheck the gaps after the last bake.

The live [area–edition register](../research/data/city-reviews.json) and the research directory’s **Areas by date** view include subsequent decisions. The view calculates acceptance from the required stages for each edition and shows the latest recorded decision date.

## Area–edition acceptance on 9 December 2026

All 86 area–editions have a passing independent review. All 12 rows from 421 through c. 840 also have a passing archaeology review. The final pass closed 45 correction decisions and rechecked 16 already accepted area–editions affected by shared geometry or evidence cards. Each decision in the [live register](../research/data/city-reviews.json) points to its bilingual [review report](../public/reviews/district-audits/). The research directory links the same reports from **Areas by date**.

The reports identify the map revision, source limitations and tested features. Some historical dimensions remain estimates, including the San Trovaso cupola and Santo Stefano lantern. Their source conflicts and the evidence needed to resolve them are recorded in the [city research notes](../research/notes/city/period-city.md#tower-measurements-after-the-independent-rechecks).

## Progress since this audit (coordinator, 29 November 2026)

The tables below show the state at `451a0c1d`. These items have changed since:

- **Rows: 69 of 86 accepted.**
  - Castello, Cannaregio, San Polo, Dorsoduro and every early row (421–c. 1346) are complete.
  - Santa Croce has every row except 1913. That row was reopened in #320: San Simeon Piccolo's portico and rotunda lack their dated rebuilding record in 1913, a gap that predates I4.
  - The four San Marco rows of c. 1863, c. 1886, 1997 and Today were reopened in #307 for the Doge's Palace review (#304).
  - All eight San Marco rows and all eight Giudecca rows wait on the last small bake (I5). For San Marco, the I5 fix is four parts whose OpenStreetMap tags give their own roof (#318). For Giudecca, it is the Zitelle date grade, the Ughi trace, the outlines under the 1500 clouds, the outlines off the plan sheets and two modern pools (#322).
  - Registry PR #302 stays held until the San Marco rows pass.
- **Gap 3 (dated changes): researched, still open.** [Event sources audit](../research/notes/city/event-sources-audit.md) (#310) resolved 9 of the 33 single-source events, some with a second independent source and some with a primary record (for example the Campanile collapse). Under the coordinator's rule, a B needs two independent sources or one primary record at each end of its range. On that rule it regraded 25 events. The 126 changes to `research/data/period-city/events.json` go into I5.
  - 24 of the 33 still rest on one source. Their lower grades take effect only when I5 applies the changes. Until then, `origin/main` still shows the old grades; for example, the Procuratie Nuove is still B.
  - Of the other 64 events, 59 still lack the required corroboration at one end or both: 28 have support at one end only or only as a bracket, and 31 rest on sources that are not independent or not shown to be. The 1996 Fenice fire, whose sources share wording, is one of them.
  - The test of the dated-change rule that the gap asks for is not written yet.
- **Gap 4 (footprint target): measured.** `research/data/survey-residuals.json` and the [cadastre](../research/notes/city/cadastre.md) residual section hold the results (#313, #324).
  - **1808 vectors:** each figure is a P90 over 20 held-out houses per area that still match today's outlines. It is not a measure of whole-area compliance. San Polo is 2.75 m and the other areas are 3.66–4.58 m. Giudecca has no sample because the 1808 release has no buildings there.
  - **Austrian sheets:** nine registered sheets now state a measured error, across ten registrations, because San Marco II was measured twice. Seven fall within 3 m for their checked corners only (0.81–2.43 m), and the sheet margins are unchecked. San Marco II is 3.45 m and the San Marco IV pilot is 12.44 m.
  - The edition notes do not state these errors yet.
- **Gap 5 (detailed-site dimensions): Rialto measured and rebuilt.**
  - The stone Rialto was compared with Rondelet's measured drawing (#311) and rebuilt (#315, #321): 20 of 21 dimensions pass, and the ground length is unresolved (#317, #323).
  - Height stays C because the scene draws its quays at the waterline. The end flights descend 3.87 m, where the plate shows about 2.0 m. Whether to raise the quays citywide is the owner's decision.
  - Footprint also stays C, because the approaches miss Tav. III. The San Marco side flights are 1.58 m wide, where the plate shows about 3.7 m, and the flight runs are longer. Raising the quays would not fix this.
- **Gap 6 (early coverage rows): done** (#305).
- **Gaps 8 and 9 (link check, six-grade test): done.**
  - `npm run check:links` (#308, #316) opens 2,088 of 2,236 URLs. One is broken: Sant'Anna, which has no archived copy. The 49 that refuse automated requests or fail have a browser result recorded in [link check](link-check.md). Some opened. Others are only "not confirmed"; some of those have other evidence that the record exists, and some, such as the Overpass query that returned 406, have none. A few still do not open for a reader; Project Gutenberg, for example, returned 503.
  - `test/feature-grades.test.js` checks every building and roof feature–edition, plus every layer, landmark and site. On the current bake that is 299,593: 298,820 building entries and 773 roof entries.
- **Gaps 10 and 13 (release docs, rights list): done** (#306, #309).
  - Rows 27–29 were added to [human-only actions](human-actions.md).
  - [Rights](rights.md) covers every distributed file.
  - The build now ships third-party notices.
  - Each edition's credit line now names the EPFL 1808 register and the CTRN wherever its drawn features cite them. Other sources, such as the Ughi and Ettling tracings, keep their own credits, recorded in [rights](rights.md).
- **Austrian-derived geometry: correction.** The rights row below says the atlas publishes no geometry derived from the Austrian sheets. That is wrong. [Rights](rights.md) point 5 found two cases:
  - two features read on Dorsoduro sheets IV and IX, which ship in the 1846 Dorsoduro layer;
  - the Santa Maria dei Servi demolition, which cuts at parcel edges measured on Cannaregio VIII.

  The two Dorsoduro features depend on row 1. Whether row 1 also covers the Servi cut positions is an open owner decision (rights point 5).
- **Doge's Palace:** reviewed in all eight editions (#304) and rebuilt by I4 (#314). Its height, footprint, roof and dates follow the survey and the views. The arcade, loggia and lozenge-patterned wall are not drawn, and its cards say so.
- **Still to do:**
  - gap 2 (heights);
  - the rest of gap 3: the 24 single-source events and the 59 events that lack corroboration, plus the dated-change test;
  - edition notes that state the gap 4 errors;
  - gap 7 (Italian against English);
  - gaps 11–12, after the last bake;
  - gap 14, which is optional.

## Checks run at `451a0c1d`

| Check | Result |
| --- | --- |
| `npm run lint` and `npm run typecheck` | Both pass |
| `npm test` | 766 tests, `# pass 766`, `# fail 0` |
| `npm run build` | Pass |
| `uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m unittest discover -s test -p '*_test.py'` | 55 tests, OK. The command in [Verify the candidate](city-release-handoff.md#verify-the-candidate) omits `pyproj`, and without it two test modules fail to import. |
| `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome npm run test:e2e` | 147 passed in 5.7 min |
| `node scripts/measure-city.mjs` against `vite preview` | See *Usability and performance* below |

The [review register](../research/data/city-reviews.json) records **74 of 86** area–editions as accepted. All 30 early rows are accepted, including the 12 rows from 421 to c. 840, each with an archaeology stage that passed. 44 of the 56 city rows are accepted. The other 12 are `corrections-required` in the register:

- **San Marco in 1500, c. 1729, 1846 and 1913.** Their re-checks after I3 merged in PR #299, and all four records say `passed` (`public/reviews/district-audits/san-marco-*-independent-final-recheck-i3.json`). The registry PR #302 is on hold. Its review found that the kept San Gallo, San Luca and Ala Napoleonica walls are still drawn at retained heights graded D, although their records cite evidence for other heights. The owner's grade rule does not allow D there. The last bake (I4) draws them at their evidence heights, and the four rows are re-checked after it.
- **All eight Giudecca editions.** They wait on the last bake.

Separately, those four San Marco records refer four Santa Croce 1913 fixed-sample walls under `referredCorrections`: `osm-20901570-41c26caf054b131b`, `osm-20804300-5652869f1f7e461d`, `osm-8176808360-747f362c1293cebd` and `osm-18047380-410130edb3059d4f` (draws 4, 6, 12 and 22). Draws 4 and 22 failed the re-check, and draws 6 and 12 have the same cause. I3 gave these walls position, footprint, appearance and date C, but their own audit grades every attribute D. They need a re-bake that shows DDDDDD in both the map colours and the click cards. `santa-croce/1913` still counts as passed.

## What done means

| Item | Status | Evidence | What closes it |
| --- | --- | --- | --- |
| Seven production areas in eight editions, 56 reviews | Gap | 44 of 56 rows have passed. San Giorgio Maggiore is assigned to San Marco and Sacca Fisola to Giudecca in [production areas](../research/data/production-areas.geojson). | Agent. The last bake (I4) fixes the San Marco kept-wall heights, and the rows are then re-checked. See agent gap 1. |
| The lagoon and city in six editions before 1500, 30 reviews | Done | All 30 rows have passed, and the 12 rows before 900 also have archaeology passed. The scene bounds `[12.24, 45.33, 12.52, 45.56]` are in `src/lagoon-coverage.js`. `test/early-editions.test.js` checks that the only edge labels are Cittanova, Equilo and Sant'Ilario, all outside the bounds. | — |
| Building-level city where records exist | Gap | From 1846 to 1913, ordinary buildings are 1808 EPFL parcel walls carried forward at grade C ([inventory](../research/notes/city/city-production-inventory.md#published-tile-inventory)). They have not been compared sheet by sheet with the Austrian maps: the parcel review covered 21 manual cases on five sheets ([cadastre](../research/notes/city/cadastre.md#austrian-city-sheets-18381846)). The coverage note for `cannaregio/1846` says "Austrian sheets and local height checks remain to be reconciled." Building-level 1997 work waits on aerial frames. | Agent: a pipeline that compares the 1808 parcels with the Austrian IIIF scans and records the differences, using the images for reference only. Person: [row 1](human-actions.md#actions) before any geometry derived from the Austrian sheets is published, and rows 15 and 16 for 1997. |
| Venice as it looked at each date | Done, at grade C | Period materials load in every edition (`test/period-scene.test.js`, "app mounts period materials across the timeline and retains evidence, picking and print"). The hatching shader has been removed and the woodcut stays in the print viewer. Type façades are generated on 47–91% of ordinary wall IDs, depending on the edition ([façade types](../research/notes/city/period-appearance.md#façade-types-for-ordinary-walls)). | Upgrades only, none of them blocking: building-level finishes (row 12), checks against the typology plates (row 13), per-roof colours for 1997 from the bake (agent), and Today's roofs from the 2024 orthophoto (a person on a network the regional service accepts; [open question 8](../research/notes/city/period-appearance.md#open-questions), not yet listed in human-actions.md). |
| Accuracy standard met | Gap | 74 of 86 final reviews have passed. See the accuracy rows below. | As for the 12 open rows, plus agent gaps 2–5 below. |
| Eight proposed detailed sites | Gap | `test/detailed-site-grades.test.js` passes all four of its tests, and its `pending` list is empty. Every site has a state and grades in every edition. `test/early-landmark-history.test.js` checks the 48 early states. Each landmark has three saved approaches (`src/review-cameras.js`). Approval still waits on the open rows that host a site or a check: the Campanile in four San Marco editions, the Redentore in all eight Giudecca editions, and San Marco's checks of the eastern landings at Rialto and Accademia in those four editions. | Agent gap 1 |
| Three early detailed sites | Done | `test/altinum-registration.test.js` "Altinum in 421 and c. 540 has no placeholder grade outside height and roof". `test/torcello-early-grades.test.js` and `test/early-ducal.test.js` check Torcello and the ducal centre. `northern-lagoon/421` to `/c1346`, `rivoalto/c840`, `san-marco/c1200` and `san-marco/c1346` have all passed. | — |
| A usable atlas | Done | E2e tests: `reconstruction.spec.js` "orbit Rialto, inspect its woodcut, and explore all eight 3D editions from one camera", which covers the turn buttons, the original source, and Compare with Today at the same `cam`. `early-editions.spec.js` "reads the 421 legend and renders flat, 3D and three water levels" and "shares and reopens a lagoon camera before and after comparing with Today". `viewer.spec.js` "mobile search, place sheet, print locator, and Italian deep links" and "links all fourteen editions without JavaScript". The label `421 · legendary` / `421 · data leggendaria` is set in `src/early-editions.js`. | — |

## Citywide release checks

| Item | Status | Evidence | What closes it |
| --- | --- | --- | --- |
| Coverage: all 86 rows reviewed | Gap | 74 of 86 | The 12 open rows |
| Chronology: a canal that fills, reclaimed land, a structure that appears, a silhouette that persists | Done | Canal: `test/city-geography.test.js` "the open Rio di San Leonardo joins the Cannaregio Canal only in the first two editions". Land: `test/scene-review.test.js` "the Sacca Fisola route stop frames both c. 1886 patches and their channel". Its review waits on `giudecca/c1886` and `giudecca/1997`. Appears: Accademia is absent through 1846 and present from c. 1863 (`test/city-landmarks.test.js` "landmark chronology distinguishes absences, predecessors and replacements"). The 2008 crossing: `test/santa-croce-1997-today-audit.test.js`. Persists: Rialto is present in all eight city editions, and `test/period-anachronisms.test.js` keeps the stone bridge out of editions before 1591 and the timber one out of editions from 1591 onward. | — |
| Coverage notes for weak areas | Done | The build's `reviews/coverage.json` has 86 rows, 74 reviewed and 12 open. Every row lists its gaps. Unmodeled ground is measured in `public/reviews/traced-extents.json`. | — |
| Accuracy: source IDs and a grade for each attribute | Done | 166,968 building features in the zoom-16 city tiles all carry height and roof grades, and 166,718 carry all six. None of the other 250 carries an evidence key. They take their grades from a per-building record or from the edition's `ordinary-building` record, which grades all six attributes and cites two sources. All 476 city evidence sources have a rights statement. No test checks this for every tile feature. | Agent gap 9 (a test) |
| Accuracy: every final review passed | Gap | 74 of 86 | The 12 open rows |
| Accuracy: footprint target, 3 m at the 90th percentile, or a stated error for each sheet | Gap | Only three Austrian sheets have held-out residuals: San Marco IV at 12.44 m, Santa Croce III at 1.89 m and San Polo II at 8.73 m. For the 1808 vectors, "sheet-by-sheet held-out residuals and the delivery plan's proposed 3 m target remain unverified" ([cadastre](../research/notes/city/cadastre.md#napoleonic-land-register-of-1808)). | Agent gap 4 |
| Accuracy: grade D in a detailed site only for height or roof before 900 | Done | `test/detailed-site-grades.test.js` "no detailed site carries grade D outside height and roof before 900" passes, and its `pending` list is empty. | — |
| Accuracy: heights within 1 m of the CTRN eaves or LiDAR | Gap | In the fixed draw, 384 of the 670 sampled Today walls match the ARPAV eaves, and 286 have no linked eaves. None of the 322 sampled 1997 walls has a linked height ([sampled wall heights](../research/notes/city/city-survey-evidence.md#sampled-wall-heights)). LiDAR could be downloaded for one contracted cell only ([LiDAR check](../research/notes/city/veneto-lidar-verification.md)). Carried-back heights have not been checked against dated views across the sample. | Agent gap 2. Person: request the PST cells that have blank contracts from the ministry (MASE), not yet listed in human-actions.md. |
| Accuracy: principal dimensions of the detailed sites come from a cited measurement, or the note states the uncertainty | Gap | Some sites cite measurements: Accademia's 48 m chord and 6 m rise (`test/city-landmarks.test.js`), the 1913 Campanile's dimensioned section and the 1961 Redentore plan ([comparisons](../research/notes/city/landmark-source-comparisons.md)). For Rialto, "the numeric survey and bridge model still need comparison", and the old Campanile's cap dimensions are unverified. | Agent gap 5 |
| Accuracy: every dated change rests on one primary record or two independent sources | Gap | In `research/data/period-city/events.json`, 97 of 171 events have no primary record. 33 of those cite a single secondary source (26 graded C, 7 graded B). For the other 64, the independence review is incomplete. Some date notes already judge it: the Cox pavilion has two independent accounts, and the San Vio demolition's two accounts are not counted as independent. `test/period-city-events.test.js` checks only that each event has a source. | Agent gap 3 |
| Before 1500: the 421 legendary label and the legend's first written sources | Done | `src/early-editions.js` and `src/copy.js` `legendNote` cite Martino da Canal (Polidori, p. 274) and Jacopo Dondi. E2e: "reads the 421 legend and renders flat, 3D and three water levels". | — |
| Before 1500: every early feature traces to its evidence or is shown as inferred | Done | `test/early-polygon-audit.test.js` "the northern stage audits record every current grade from 421 to c. 840" and `test/early-site-records.test.js`. All 12 archaeology stages have passed. | — |
| Before 1500: contested readings switch | Done | E2e: "renders each of the four c. 840 church readings from one camera", `torcello-inscription.spec.js` "keyboard switches and a shared URL restores the Torcello reading", and `torcello-houses.spec.js`. Node test: `test/early-ducal.test.js` "the four church readings change the plan and its roof without moving the castrum". | — |
| Before 1500: no anachronism | Done | `test/early-anachronisms.test.js` covers the well-heads, Dorsoduro in c. 840, the Ziani wing in c. 1346 and the campanile's plank roof only in 1500. | — |
| Appearance: every surface has a graded, sourced material and colour | Done | `test/period-materials.test.js` "dates and source scope hold for every resolved feature and appearance field" | — |
| Appearance: saved-camera comparisons with Carpaccio, Canaletto, Léon and current photographs | Done | Saved cameras: Carpaccio (`src/rialto-comparison-views.js`), Canaletto RCIN 400519 (`src/grand-canal-mouth.js`), Léon A 4 012 at the Camerlenghi (`src/camerlenghi-1913.js`), and Today's Rialto photographs (`rialtoTodayPhotos`). Tests: `rialto-comparison-views` (Node and e2e) and `test/dogana-c1729.test.js`. | Showing the images beside the scene is optional and needs [row 17](human-actions.md#actions). |
| Appearance: no dated form before its date | Done | `test/period-anachronisms.test.js`: 14 tests, all passing | — |
| Visual continuity: the Grand Canal from the station to the basin, Giudecca, the Arsenale | Gap | No run of this route is recorded in `docs/` or `public/reviews/`. | Agent gap 11 |
| Usability and performance: the phone target and budgets | Human-only | Desktop Chrome emulating a phone (390 × 844, DPR 2, 4× CPU, 10 Mbit/s) at `451a0c1d`, one run each. Rialto (dense): 57.8 fps, p95 18.2 ms, worst frame 106.5 ms, peak sampled JS heap 138.6 MB, cold load 7.27 s, 5.45 MB. Accademia (boundary): 60.0 fps, p95 19.0 ms, worst frame 49.8 ms, 151.7 MB, 8.08 s, 6.27 MB. The server and byte counting differ from the [23 November staging run](city-release-handoff.md#fourteen-edition-mobile-emulation--23-november-2026) (3.25 s, 3.26 MB at Rialto), so the two cannot be compared. | Person: [row 19](human-actions.md#actions), the physical phone with total or GPU memory and the cold-load and date-switch budgets. Agent gap 12: rerun the 23 November harness on the final candidate. |
| Usability: sharing, keyboard, both languages, the original print, slow or missing assets, no WebGL | Done | E2e: "a missing roof asset (index.json) offers a working retry" and "a missing roof asset (*.json.gz) offers a working retry", "a missing city tile reports the failure and allows recovery", "WebGL failure leaves dated observations and citations readable", "keyboard place selection keeps focus in the desktop list and opens the mobile story", and "keeps the early record and its citation readable without WebGL or JavaScript" | The phone run, row 19 |
| Publication: tests, typecheck, lint, build and e2e on the release candidate | Gap | All pass at `451a0c1d` (above). The candidate comes after the last bake. | Agent gap 12 |
| Publication: validate feature dates, manifests, source links and asset references | Gap | `scripts/validate.js` runs in the build and checks local assets and the `https` form of links. `test/release.test.js` checks manifests and damaged assets. Nothing checks that the external source URLs open. Links into this private repository return 404 ([row 26](human-actions.md#actions)). | Agent gap 8. Person: row 26. |
| Publication: restore the preceding manifest once in staging | Gap | `e2e/staging.spec.js` and `test/release.test.js` pass. The last full rehearsal ran at `bec1f669` on 23 November. | Agent gap 12 locally. Person: [row 20](human-actions.md#actions) on the public host. |
| Corrections after launch identify the feature and edition | Done | E2e: "a sampled building reopens at its recorded camera with a readable feature ID". Shared views carry the era, the camera and the feature ID. | — |
| Rights and credits for every source | Human-only | Every city evidence source has a rights statement, and 237 of the 476 cite a link only or wait on permission. `test/district-tracings.test.js` "only registered, byte-checked tracing packets with geometry reuse terms can be published" passes. The atlas publishes no Austrian-derived geometry. | Person: rows 1–11, 15–18 and 22–25 for the material each names, and row 20 for the final check of the distributed assets. Agent gap 13 prepares that check. |
| Italian and English text | Gap | Tests check that both languages are present: `test/evidence-registry.test.js` "every card is well formed, bilingual and cites known sources", plus the static Italian reader and the Italian deep links. The plan has the final review compare the Italian notes with the English. Only 43 of the 152 final, re-check and archaeology records under `public/reviews/district-audits/` mention Italian, and the method recorded for `cannaregio/1846` does not. | Agent gap 7. A native proof is optional ([row 21](human-actions.md#actions)). |

## Other acceptance criteria in the plan

| Item | Status | Evidence | What closes it |
| --- | --- | --- | --- |
| A review mode that colours features by grade | Done | `test/scene-review.test.js` "every attribute inspection is a valid style and survives an edition link" | — |
| The reader states each detailed site's grade and links the evidence for each dated change | Done | `test/city-evidence.test.js` "eight detailed sites trace all six attributes and their dated events" | — |
| One coverage inventory | Gap | All 86 rows in `reviews/coverage.json` have review stages, gaps and source IDs, and every documented stage carries its date and record. The 56 city rows also have the extent, owner, geometry note, event IDs and grades. The 30 early rows have none of those five. | Agent gap 6 |
| Release manifests that can be restored | Done | `test/release.test.js` "publish two collections, reject damaged assets and restore both language pages together" | — |
| The review dossier from the fixed cameras on the candidate | Gap | The last count recorded is the 394-image plan ([handoff](city-release-handoff.md#fourteen-edition-research-preview)). No dossier run of the final candidate exists. | Agent gap 12 |
| Release documents describe the current state | Gap | [Handoff](city-release-handoff.md#fourteen-edition-research-preview): "All 86 area–edition reviews remain open." [Inventory](../research/notes/city/city-production-inventory.md#published-tile-inventory): "All 56 review rows remain open." [Italian check](italian-editorial-check.md) calls the native historian review "required", but the owner's rules make it optional. The handoff's Python command lacks `pyproj`. | Agent gap 10 |
| The owner accepts the release against the coverage inventory | Human-only | [Row 20](human-actions.md#actions) | Person |

## Gaps an agent can close, in priority order

Owner rule 1 forbids auditing a bake that is still changing. So any gap that changes a bake input comes before the audits of the final build (gaps 11 and 12). A feature that such a gap changes in an accepted row is re-checked on its own (owner rule 4).

1. **Close the 12 open rows.** The named bake agent (I4) draws the San Marco kept walls at their evidence heights. It re-bakes Giudecca, and the four referred Santa Croce 1913 walls (draws 4, 6, 12 and 22) so that they show DDDDDD in both the map colours and the click cards. A reviewer who did not build them re-checks only the failed features and any with the same cause. The coordinator then records the Giudecca decisions and the Santa Croce re-check in the register. This also approves the Campanile, the Redentore, the eastern landings at Rialto and Accademia, and the Sacca Fisola comparison.
2. **Heights, a bake input.** Link the 286 sampled Today walls that have no linked eaves, and the 1997 sample, to a survey height, or grade them to what the evidence supports. Check sampled carried-back heights from 1846 to 1913 against dated photographs, within one storey. Put the changes in a bake wave before gap 11.
3. **The dated-change rule.** For the 33 events with no primary record and one secondary source, find a primary record or a second independent source. Finish the independence review for the other 64 events without a primary record. Lowering a date grade is only an interim step. The gap closes when each dated change has the corroboration the rule requires. Add a test for the rule.
4. **The footprint target.** Measure held-out residuals sheet by sheet for the 1808 vectors against features unchanged since 1808, and for the Austrian sheets in use. State each measured error in the edition note.
5. **The detailed sites' principal dimensions.** Compare the Rialto model with Guerra and Fanello's numeric survey, and give each site's span, length, height or dome diameter a cited measurement, or state its uncertainty in the source note.
6. **The early coverage rows.** Give the 30 early rows in `reviews/coverage.json` the extent, owner, geometry note, event IDs and grades that the 56 city rows have (`scripts/early-coverage.mjs`).
7. **The Italian notes against the English.** Compare them by area–edition for the reader text of each accepted row, and record the result in each row's review record.
8. **A link check.** Open every external source URL in the reader and fix or replace the broken ones.
9. **A test over every tile feature.** Check that each one resolves six grades and its source IDs.
10. **Bring the release documents up to date.** Change the stale lines listed above, and add two rows to `human-actions.md`: the 2024 orthophoto rerun and the request for the PST LiDAR cells.
11. **The visual continuity route, after the last bake.** Follow the Grand Canal from the station to the basin, cross to Giudecca and inspect the Arsenale, switching editions at the same camera. Compare the three saved approaches to each detailed landmark across the editions. Record any overlapping water, missing banks, double roofs, floating landings or flicker. Fix them in a bake, and re-check only the fixed features.
12. **One pass on the release candidate, after any fixes from gap 11.** Run the four checks, the Python suite with `pyproj` and the full e2e suite with Chrome. Then run a local staging publish, rollback and restore, the review dossier, and the 23 November orbit harness, all on the same build. Record the results in [the handoff](city-release-handoff.md).
13. **A rights list for the owner.** Map every file in that candidate's `collection-manifest.json` to its source and licence, ready for the check in row 20.
14. **An upgrade, not a blocker.** Have the bake carry the per-roof 1997 orthophoto colours already sampled for 5,394 roofs ([open question 7](../research/notes/city/period-appearance.md#open-questions)). This changes a bake input, so if it is done, do it before gap 11.

## Needs a person

- **Before public release:** row 19 (the phone run and its budgets), row 20 (acceptance, the host, the public rollback drill and the final rights check of distributed assets) and row 26 (the private-repository links).
- **To publish geometry derived from the Austrian sheets:** row 1.
- **Not yet listed in human-actions.md:** the 2024 Today orthophoto rerun from a network the regional service accepts, and the request for the PST LiDAR cells that have blank contracts.
- **Upgrades:** rows 2–18 and 22–25 raise specific grades or allow images to be shown. The current release is graded without them. Row 21 (specialist and native proof) is optional.
