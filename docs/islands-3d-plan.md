# The lagoon islands in 3D

## What ships

A visitor can leave the city at the Fondamente Nove, cross to San Michele and Murano, follow the northern lagoon to Burano, Mazzorbo and Torcello, and come back by Sant'Erasmo and the Lido, changing the year at any point and keeping the same view. Each island looks as it did at that date, built to the [accuracy standard](citywide-3d-delivery-plan.md#accuracy-standard) the city uses: every feature has a source and a grade for each attribute, and every area–edition passes one final review.

This plan adds to the [citywide plan](citywide-3d-delivery-plan.md) and changes none of it. It covers every island inside the lagoon footprint, 12.24°–12.52° E and 45.33°–45.56° N, that no city production area holds. Pellestrina stays outside, including Santa Maria del Mare at its northern tip, which touches the footprint's southern edge. Chioggia, the Cavallino–Treporti shore and the mainland stay outside too.

| Commitment | How to tell it is complete |
| --- | --- |
| Five island areas in eight editions from 1500 | Murano, Burano–Torcello, Sant'Erasmo, Lido and the minor islands in 1500, c. 1729, 1846, c. 1863, c. 1886, 1913, 1997 and Today. Review all **40 new area–editions**, or 45 if the c. 1600 edition ships. |
| The islands before 1500 | In c. 1200 and c. 1346, add settlement groups on Murano, Burano, Mazzorbo, Torcello and Malamocco where documents support them. This reopens `northern-lagoon/c1200`, `northern-lagoon/c1346`, `lido-mainland-edge/c1200` and `lido-mainland-edge/c1346` for one more review. The editions from 421 to c. 840 stay as accepted. |
| No modern building in a historical edition | No island shows an outline from after its edition's date. San Michele and Certosa do today (see [What exists today](#what-exists-today)). |
| Ground that matches its date | Island ground uses the citywide period paving from the `period-paving` work, extended to the island areas, not a second paving system. |
| Five island detailed sites | Each has a dated form or absence in every edition. See [Detailed sites](#detailed-sites). |

## What exists today

The 3D city is cut to one box, `cityModelBounds` in [`src/lagoon-coverage.js`](../src/lagoon-coverage.js), from 12.306° to 12.374° E and 45.421° to 45.4512° N. Murano lies just north of it. Every source the city uses is cut to the same box or close to it:

| Source in the repo | Northern edge |
| --- | --- |
| The five registered plans, Ughi to Baedeker ([`surveys.json`](../research/data/surveys.json)) | 45.4494°–45.4504° N |
| The 14 woodcut control points ([`woodcut-controls.json`](../research/data/woodcut-controls.json)) | 45.4427° N |
| The CTRN building extract (`ctrn-venice.json.gz`) | 45.4512° N |
| The dated aerial sample points ([`venice-aerial-dates.json`](../research/data/venice-aerial-dates.json)) | 45.4452° N |
| The 1997 Landsat crop | 45.466° N and 12.382° E |

Before 1500 the islands belong to two accepted areas, the northern lagoon and the Lido and mainland edge. Between them they hold the dated sites from 421 to c. 840. In c. 1200 and c. 1346 they hold Torcello's cathedral, bell tower and Santa Fosca, the apse of Santi Maria e Donato at Murano, the San Nicolò precinct on the Lido, and in c. 1346 a locator for Murano's glassmaking. From 1500 onward nothing outside the seven city areas is modeled.

**A defect to fix first.** San Michele and the west of Certosa lie inside the city box but outside every production area. The bake gives them modern outlines with the storey rule in every edition. Decoding the z14 tiles on `main` at `3ac95752` shows 152 modern buildings on San Michele in each edition from 1500 to 1913, counting distinct `building_id`s whose recorded `building_lon` and `building_lat` fall inside 12.3425°–12.3515° E, 45.4462°–45.4508° N. Counting wall features by their vertices gives a higher figure. These are the merged cemetery island's buildings, while the woodcut register still labels San Cristoforo's convent on its own. The west of Certosa, 12.362°–12.374° E and 45.428°–45.436° N by the same rule, shows 6. No review sampled them, because review samples production areas only. The San Michele work on branch `san-michele-cemetery` fixes San Michele and San Cristoforo: their dated ground, the removal of the modern cemetery from 1500 and c. 1729, and the two separate islands. Certosa joins the `sant-erasmo` area here, which fixes it.

## Production areas

From 1500 onward the islands split into five areas. Each follows an Austrian cadastre group where one exists, so each area's 1846 sheets sit in one place. Step 1 of [How an island area is produced](#how-an-island-area-is-produced) confirms each island's group and draws the final boundaries. The research for the minor islands reconciles the five areas against an inventory of every island in the footprint, so each one has an owner or a recorded exception.

| Area key | Islands | Austrian cadastre group at ASVe |
| --- | --- | --- |
| `murano` | Murano, including Sacca San Mattia and Sacca Serenella. San Michele and San Cristoforo stay with the San Michele work until it merges, then join this area. | 11 Murano |
| `burano-torcello` | Burano, Mazzorbo, Torcello, San Francesco del Deserto and the small islands around them | 8 Burano |
| `sant-erasmo` | Sant'Erasmo, Vignole, Lazzaretto Nuovo, Certosa and Sant'Andrea | 12 S. Erasmo con Vignole. Certosa to confirm. |
| `lido` | The Lido from San Nicolò to the Alberoni, with Malamocco | 10 Malamocco |
| `minor-islands` | San Servolo, San Lazzaro degli Armeni, San Clemente, Sacca Sessola, La Grazia, Santo Spirito, Poveglia, Lazzaretto Vecchio, San Secondo, San Giorgio in Alga, Sant'Angelo della Polvere, Isola Nuova delle Tresse and every other in-bounds island no other area holds | 7 Giudecca e isole or 10 Malamocco; to confirm island by island. |

Before 1500 the two lagoon areas keep their keys. The Lido stays in `lido-mainland-edge` and Murano in `northern-lagoon` up to c. 1346.

**Rejected alternative: carry the two lagoon areas forward from 1500.** One `northern-lagoon/1846` would cover Murano, Burano, Torcello and Sant'Erasmo in a single bake and a single review. Its 12-building sample would hardly touch any one island, and only one agent at a time could edit it. Five areas give each agent its own files and each review a scale it can audit.

## Sources by edition

The cadastre is the strongest source and the one most at risk. The ASVe series of Austrian maps has 121 groups. The repo's index, [`scripts/index-austrian-cadastre.py`](../scripts/index-austrian-cadastre.py), reads only groups 0–7, the city, because it asks for eight groups and asserts their labels. The island groups were read from the same public catalogue on 11 December 2026:

| Group | Catalogue entries | Includes |
| --- | ---: | --- |
| 8 Burano | 132 | A *Rettifica 1841* folder of 9 and one of attachments |
| 10 Malamocco | 19 | A *Rettifica 1841* folder of 6 |
| 11 Murano | 5 | The key sheet, sheets 1 and 2, an "Altro" folder of 5 and a *Rettifica 1841* folder of 4 |
| 12 S. Erasmo con Vignole | 17 | A *Rettifica 1841* folder of 2 |
| 55 Pellestrina | 46 | Outside this plan |

The key sheets and numbered sheets sampled in the Murano, Burano and Malamocco groups have IIIF images. The clearance under [human-only action 1](human-actions.md#actions) arrived on 10 December 2026 for the city sheets. It does not name the island groups ([action 30](human-actions.md#actions)). The restricted notes are readable in the repository, public since 25 December 2026 by the owner's decision. Until the archive confirms that it covers them, anything read on the island sheets is marked `restricted` with `"public": false`, and none of it enters the bake, the tiles or the published atlas: no sheet crops, control points, residuals or traced geometry. [ASVe series](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache)

| Edition | Sources to register | What they can establish | Status |
| --- | --- | --- | --- |
| Today | OpenStreetMap, the CTRN building layer and the Veneto LiDAR, extended past the city box | Footprints, and heights where a survey measures them. Grade each attribute after checking the evidence; the city's Today pipeline publishes its heights at C. | The CTRN layer is region-wide; the ARPAV service the city used did not answer from the build machine on 11 December 2026. Island LiDAR coverage is unknown: [human-only action 28](human-actions.md#actions) covers cells around central Venice. Investigate both. |
| 1997 | Regione Veneto aerial flights from 1978 onward, the CTRN layer and the 17 September 1997 Landsat scene | Which buildings stood, at A or B. Shorelines at 30 m. | The Landsat scene covers the lagoon; recrop it. Find the flights that cover each island. |
| c. 1863, c. 1886, 1913 | Later corrections in each island group, Italian topographic sheets, dated photographs and construction records | Dated changes, such as the growth of the Lido's resort and Murano's glassworks | To locate. None of the five registered city plans reaches Murano. |
| 1846 | The Austrian sheets above, with their 1841 corrections | Footprints at A after a local fit with held-out checks | Catalogued and digitised. Use in the bake waits on the archive confirming the clearance for the island groups. Until then 1846 rests on open sources at lower grades. |
| c. 1729 | The 1808 Napoleonic maps of the island communes at ASVe, carried back as the city does, and dated views of the islands from around 1700 | Block groups at C, and B where a dated view shows them | To locate. Ughi's plan stops at 45.4497° N. The EPFL 1808 parcels cover only the sestieri. |
| c. 1600 | Scolari's plan of 1603–1655 and Sabbadino's lagoon surveys | Presence and outline | Check whether Scolari's plate shows the islands. [c. 1600 note](../research/notes/city/period-city-1600.md#source-image) |
| 1500 | The de' Barbari woodcut, and Sabbadino's surveys of 1546–1557 for outlines | Murano block groups. Bell towers and churches farther out. | The [label register](../research/data/woodcut-labels.json) already places 15 island labels: six at Murano, three at San Michele, one at San Cristoforo, three at San Secondo, and the bell towers of Burano and Mazzorbo. It has no control point north of 45.4427° N. Sabbadino is [action 2](human-actions.md#actions). |
| c. 1200, c. 1346 | The [northern-lagoon register](../research/notes/registers/northern-lagoon.md), Dorigo, Corner and the ASVe fonds of the Podestà di Murano and the island monasteries | Presence and date of settlement, churches and works | Registered for the northern lagoon. A Lido register came with [PR #382](https://github.com/Xpo8-veniceXplorer/venice-over-time/pull/382). |

## Detail each edition supports

| Edition | What is built | Best grades |
| --- | --- | --- |
| Today | Every building, from complete footprints with CTRN eaves and LiDAR heights where they exist, through the city's modern pipeline | A only where a measured survey supports the footprint or height; otherwise graded from its evidence, usually C |
| 1997 | Today's buildings, minus those the aerials date after 1997, plus those since demolished, all from the area's dated input | A or B |
| 1913, c. 1886, c. 1863 | 1846 carried forward with each dated change | A where a correction sheet records the change, otherwise B or C |
| 1846 | Each modern outline checked against the Austrian sheet after a local fit: kept, reshaped or removed. Buildings since demolished are traced. Heights carry back while the footprint is unchanged. Until the island clearance is confirmed, open dated maps and views stand in for the sheet at lower grades. | Footprint A from the sheet, otherwise B or C; height C until a dated view confirms it |
| c. 1729, c. 1600 | Block groups carried back from 1846, minus every change dated after the edition | C, or B where a dated view shows the block |
| 1500 | Block groups on Murano fitted to the woodcut. Churches, bell towers and settlement groups on Burano, Mazzorbo and Torcello, which the woodcut shows only at the horizon. Monastery islands from documented foundations and Sabbadino's outlines. | B for what the woodcut shows, otherwise C |
| c. 1346, c. 1200 | Settlement groups on Murano, Burano, Mazzorbo, Torcello and Malamocco, carried back from 1500 and limited by dated documents. The existing landmarks stay. | C |

Unlike the city, the islands have no vector parcels for 1846. Checking modern outlines against the sheet, and tracing only what differs, avoids tracing every parcel from scratch.

## Detailed sites

Propose five, and confirm them once the inventory is counted. Each needs a recognizable silhouette from three directions, a grounded position and a dated form or absence in every edition.

1. **Santi Maria e Donato, Murano.** It is already modeled in [c. 1200 and c. 1346](../src/murano-donato.js). Carry it forward to Today.
2. **San Lazzaro degli Armeni.** The monastery and its bell tower, with the island's dated enlargements.
3. **Torcello: the cathedral, bell tower and Santa Fosca.** They are already modeled in c. 1200 and c. 1346. Carry them forward to Today.
4. **San Martino, Burano, with its bell tower.** The tower's lean is a dated change.
5. **The port of San Nicolò.** San Nicolò al Lido and the Sant'Andrea fort across the inlet.

## Engineering changes

| Change | Where |
| --- | --- |
| Widen the model to the island areas. Four boxes limit it: `cityModelBounds` sets the vector source bounds, the "outside Today" status, ground relief and the shore tiles; `BOUNDS` in the bake script clips the buildings; `modernBounds` sets the base-water tiles; and the lagoon-context script cuts the context and fade assets around the old city box. Change all four, check that tile requests over open water return empty tiles, not errors, and verify ground, water and buildings together at Burano and the Alberoni. | [`src/lagoon-coverage.js`](../src/lagoon-coverage.js), [`scripts/city-geography.py`](../scripts/city-geography.py), [`src/modern.js`](../src/modern.js), [`scripts/lagoon-context.py`](../scripts/lagoon-context.py), [`src/city-style.js`](../src/city-style.js), [`src/geography.js`](../src/geography.js), [`src/ground-relief.js`](../src/ground-relief.js), [`scripts/shore-tiles.mjs`](../scripts/shore-tiles.mjs) |
| Widen the extracts: CTRN buildings, modern water, LiDAR, aerial dates and the Landsat crop. The OpenStreetMap snapshot in `public/modern/14` already covers the lagoon, but the city extract reads only z14 columns 8750–8755 and rows 5864–5866, and the snapshot's z14 building layer is sparse on the islands: Burano's tile 8757/5862 holds 4 building features beside 1,060 house numbers. Check footprint coverage in each area and source complete footprints, with their licence and date, where the snapshot falls short. | [`scripts/ctrn_survey.py`](../scripts/ctrn_survey.py), [`scripts/city-extract.mjs`](../scripts/city-extract.mjs), [`scripts/modern-water.mjs`](../scripts/modern-water.mjs), [`scripts/fetch-veneto-lidar.py`](../scripts/fetch-veneto-lidar.py), [`scripts/venice-aerial-dates.py`](../scripts/venice-aerial-dates.py), [`scripts/surveys/satellite.py`](../scripts/surveys/satellite.py) |
| Add the five areas. The bake builds historical stock from a fixed list of sestieri and carries other stock back with the storey rule, so widening the extract alone would spread the Certosa defect across the lagoon. In the same change, island-area stock draws nothing in 1997 or earlier until the area's dated input supplies it, and newly admitted stock is limited to the seven city areas and the five island areas, so no mainland building, such as those around Tessera, enters. Certosa then loses its modern outlines. San Michele stays with the San Michele work. | [`research/data/production-areas.geojson`](../research/data/production-areas.geojson), [`scripts/period_city/bake.py`](../scripts/period_city/bake.py), [`scripts/period_city/modern.py`](../scripts/period_city/modern.py) |
| Feed each island area's dated input to the bake from its own file, `research/data/islands/<area>.json`: built extent, kept and removed outlines, dated land and water, and landmark states for each edition. The bake reads the shared event register and one block export per edition, so island agents never edit those; the coordinator integrates any shared change. | [`scripts/period_city/bake.py`](../scripts/period_city/bake.py) |
| Index every island group of the Austrian series. The child query stopped at 100 entries and asserts completeness, and Burano has 132, so it must return every entry; [PR #389](https://github.com/Xpo8-veniceXplorer/venice-over-time/pull/389) raised the limit to 200 and kept the check against the catalogue's total. | [`scripts/index-austrian-cadastre.py`](../scripts/index-austrian-cadastre.py) |
| Fixed review cameras for each island area: an overview, a crossing from the city and a close landmark orbit | [`src/review-cameras.js`](../src/review-cameras.js) |
| Measure the payload. The city tiles are 55 MB and the roofscape 13 MB. The Lido's modern building stock is the largest addition. Hold the agreed phone's frame time. | [Human-only action 19](human-actions.md#actions) |

The roofscape grid is laid out around a fixed origin in [`scripts/roofscape-build.py`](../scripts/roofscape-build.py), so it extends to the islands without change. Check that during the first island bake.

## How an island area is produced

The steps are the city's, from the [citywide plan](citywide-3d-delivery-plan.md#how-a-district-is-produced). These notes apply them to the islands.

1. **Define the extent and research it.** Draw the area's boundary over today's islands and every island since lost. Write the area's source register in `research/notes/registers/`, in the form of the northern-lagoon register, covering every edition from 1500. Build its dated event list. Georeference its Austrian sheets with held-out check points, and keep the controls and residuals restricted until the island clearance is confirmed.
2. **Date the land and water.** The bake starts from modern water, so for each edition draw the shorelines, reclamations, filled and dug channels and lost islands that differ from today, in the existing surface revisions. Without this pass, later land such as Sacca Sessola would stand in 1500.
3. **Build from Today backward.** Today and 1997 rest on measured sources and run through the city's pipeline. Then 1846 checks those outlines against the sheet, and c. 1863 to 1913 fill the dated changes in between. Last, c. 1729, c. 1600 and 1500 are carried back as block groups.
4. **Review each area–edition once, after its last re-bake**, by an agent that did not build it, under the [accuracy standard](citywide-3d-delivery-plan.md#accuracy-standard).

## Order of work

The [parallel-agent rules](../AGENTS.md#parallel-agents) apply. Each item below is one agent with its own files. Area agents deliver their own inputs and never edit a shared file; only the coordinator edits `research/data/city-reviews.json`, `research/data/tracing-publication.json` and other shared registries, and integrates shared changes. Each bake input merges together with the named agent's regenerated surfaces, tiles and roofs. One named agent re-bakes `public/city/tiles` and `public/roofscape` in each wave. No agent command contains `rm -rf` or `rm -f`.

**Wave 0. Unblock.** Four items in parallel.

- **0a. Fix Certosa, in the same change as 0c.** Certosa's modern outlines leave the editions before 1997 when it joins `sant-erasmo`, and no island stock appears in 1997 or earlier until its area's dated input arrives. Add tests that fail on the current tiles: no building in an island area may appear in 1997 or earlier before its dated evidence allows, and no building appears at an excluded mainland location. Check by decoding the z14 tiles again. San Michele is fixed by the San Michele work.
- **0b. Index the island cadastre groups.** Extend the index script to groups 8, 10, 11 and 12 beside the city's 0–7, make its child query return every entry and check the catalogue's total, regenerate the sheet register, and add the research-directory entries ([PR #389](https://github.com/Xpo8-veniceXplorer/venice-over-time/pull/389)).
- **0c. Add the areas and widen the model.** Add the five areas to `production-areas.geojson` and to the coverage rows, widen the bounds and the extracts, and add the review cameras. The coordinator adds the 40 area–edition keys ([PR #388](https://github.com/Xpo8-veniceXplorer/venice-over-time/pull/388)).
- **0d. Human action.** Ask the archive to confirm that the clearance received under [action 1](human-actions.md#1-asve-austrian-cadastre-sheets) covers the island groups 8, 10, 11 and 12.

**Wave 1. Research.** Five agents, one register for each island area. Modeling of an area starts once its register is adequate. No review gates it.

**Wave 2. Murano pilot.** Build Murano in every edition, from Today back to 1500. Time each unit as the [finish-date method](citywide-3d-delivery-plan.md#recalculate-the-finish-date-after-accademia) asks. Replace the allowances below with the measured rates.

**Wave 3. The other four areas.** One agent for each area. Each builds Today and 1997 first, then 1846 to 1913, then c. 1729, c. 1600 and 1500.

**Wave 4. Before 1500.** Add the island settlement groups in c. 1200 and c. 1346. The four reopened lagoon keys are reviewed after this wave's re-bake.

**Wave 5. Review.** Run one final review for each area–edition after its last re-bake, split by area among agents that did not build it. Fix the features that fail and re-check only those.

Each progress update gives the four figures `AGENTS.md` asks for: merged PRs that change the map, accepted area–editions, open PRs and running agents. Against the 86 area–editions of 11 December 2026, the islands project 126, or 131 if c. 1600 ships. The live register also counts rows that other edition work adds.

## Effort

These allowances are rough. They are scaled from the [citywide table](citywide-3d-delivery-plan.md#effort-by-edition) by the islands' built area, which is a small share of the city's in every edition before 1997. The Murano pilot replaces them.

| Work | Allowance | What drives it |
| --- | ---: | --- |
| Model, extracts and bake | 10–15 engineer-days | Wider bounds and extracts, the island inputs to the bake and the payload check |
| Five source registers and event lists | 20–30 editor-days | Locating sources for c. 1729 to 1913, which no plan in the repo covers |
| Today and 1997 | 15 artist-days | The Lido's 20th-century building stock and dating 1997 from the aerials |
| 1846 | 25 artist-days | Checking outlines against about 170 Austrian catalogue entries, Burano's 132 most of all |
| c. 1863 to 1913 | 15 artist-days | Corrections, the Lido resort and Murano's glassworks |
| 1500, c. 1600, c. 1729 | 20 artist-days | Woodcut fits on Murano and carried-back block groups |
| c. 1200 and c. 1346 | 8 artist-days | Settlement groups on five islands |
| Five detailed sites | 12 artist-days | Three new forms, San Lazzaro, San Martino and the Sant'Andrea fort, and later states for the three already modeled |
| **Artist total** | **95** | |

## Risks and open decisions

- **The cadastre's terms.** The clearance received under action 1 names the city sheets. Until the archive confirms it for the island groups, nothing read on the island sheets enters the bake or the published atlas, and 1846–1913 rest on open sources at lower grades.
- **No survey from c. 1600 or c. 1729.** Both editions rest on block groups carried back at grade C. They will be the weakest island editions until a dated plan or view turns up.
- **The woodcut at the horizon.** The woodcut's error at Murano is unmeasured, and Burano and Torcello are barely drawn. Fit Murano with its own held-out points. Farther out, build only the skyline the woodcut shows.
- **Payload.** The growth in tiles and roofs is unmeasured. Measure it after wave 0c, before any modeling.
- **c. 1600 is an edition.** It stands between 1500 and c. 1729. Its five island areas are built back from c. 1729 by the city’s rule. Five sites take their 1500 state: Palazzo Giustinian at Murano, San Martino’s bell tower at Burano, Santa Maria Elisabetta and Malamocco’s bell tower on the Lido, and Poveglia’s bell tower. Two are drawn in a state of their own: San Nicolò al Lido, with the Romanesque basilica and its bell tower and the cloister ranges clear of it, and Santi Maria e Donato without its south annex. [How the bake builds c. 1600](../research/notes/city/period-city-1600.md#how-the-bake-builds-it)
- **Release definition.** The owner decides whether the islands join the citywide release or follow as a second release. This plan assumes a second release, so the city's release does not wait on the island archives.
