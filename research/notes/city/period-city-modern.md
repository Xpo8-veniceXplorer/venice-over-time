# Building heights for Today and 17 September 1997

Run the standalone pipeline from the repository root after `npm ci`.

```sh
PYTHONDONTWRITEBYTECODE=1 uv run --python 3.13 --with 'shapely==2.2.0' python -m scripts.period_city.modern
```

Pin Python 3.13: the gzip header of the compressed outputs differs between Python versions.

The outputs are `research/data/period-city/today-heights.json.gz`, `city-1997.geojson.gz` and `modern-summary.json`. Both compressed outputs use sorted JSON keys and zero gzip modification time. Today is a lookup by `osm-<id>-<digest>`. The 1997 GeoJSON uses the same IDs, slots `first: 6` and `last: 6`, six attribute grades and their source IDs, and English and Italian evidence notes. CTRN supplies heights only. Every outline comes from the OSM stock. [Coverage and provenance counts](../../data/period-city/modern-summary.json)

## Stock and height evidence

These height-source labels follow the P4 brief. In the candidate lookup, A means a CTRN eaves value attached without ambiguity, and B means an ambiguous CTRN attachment or an explicit OSM height. For 1997, B means an unambiguous carried-back CTRN measurement with an assumption of persistence, and an ambiguous one is C. The atlas's published accuracy standard uses C for persistence from a later survey, and its survey evidence grades the current CTRN Today carry-forward C. The bake publishes every Today pipeline height at C. [Accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard) · [Published survey grades](city-survey-evidence.md)

The pipeline runs `node scripts/city-extract.mjs` against the pinned 15 November 2026 OpenFreeMap extract. It follows the bake's group, sort, clip and overlap order, applies the bake's 18 m² floor, and imports its footprint digest before simplification. The 6,351 IDs identify stock components, which can comprise several physical buildings. The seven production polygons assign each component by largest intersecting area. A separate count covers components outside those polygons but within the bake bounds. [Extract and attribution](../../../public/modern/CREDITS.txt) · [Production areas](../../data/production-areas.geojson)

1. **CTRN eaves (A or B in Today, B or C in 1997).** The pinned WMS snapshot keeps the attributes but not the outlines. Of its 30,832 records, 18,551 have at most two distinct vertices, 11,749 are triangles and only 532 have four or more. The pipeline therefore uses each record as a located eaves measurement. It validates the measurement with the bake's rules. The record attaches to the one stock component whose interior contains the record's centroid. A centroid in a courtyard, a lane or the water, or exactly on a shared wall, attaches to nothing. Stock components are disjoint, so no record supplies more than one component. The attachment is unambiguous when every vertex of the record also lies within 1.5 m of that component. That is about the usual offset between CTRN and OSM outlines of the same wall. Where a component holds several records, the pipeline takes the lower median of its unambiguous records, or of all its records if none is unambiguous. This selects an observed eaves value and its survey ID. The degenerate records have no usable area to weight by. The entry records the selected survey ID and every record it used. In the 2,365 Today components that hold both kinds of record, preferring the unambiguous ones moves the selected lower median by +0.053 m on average, with 80% of shifts between −1.81 and +2.12 m. On the 534 records that keep a full outline, the attached component is also the one with the largest overlap for 466 records. Six attach elsewhere, all ambiguous. Thirty are unattached and 32 lie mostly off the stock. A tower or building part whose matched OSM outline is tagged at least 20 m high keeps that height instead (rule 2). A record centred in its plan may measure the lower building beneath or around it: one bell tower tagged 50 m holds a single 5.31 m record. This sets aside the CTRN eaves of 103 Today components. [Survey sources, acquisition dates and caveats](city-survey-evidence.md#today)
2. **OSM height (B in Today).** A source OSM building outline must cover at least 60% of the stock outline and vice versa. The pipeline uses explicit `height` in metres, or converts tagged feet. Plausible tags range from 2 to 110 m. OSM typically measures relative to the ground and can include the roof. CTRN `gronda` is an elevation in the survey's vertical reference. These conventions differ and the source field identifies the convention available for each value. [OpenStreetMap height](https://wiki.openstreetmap.org/wiki/Key:height)
   - *Parts that tag their own roof.* A building part whose OSM way also tags `roof:height` and a `roof:shape` is tagged at a total that includes that roof. The pinned snapshot keeps no roof tags, so [`tagged-roofs.json`](../../data/period-city/tagged-roofs.json) pins the way versions of the 24 church, tower and pavilion parts that a covering CTRN record lies 1–5 m below. Such a part takes the eaves of its own CTRN record: one centred in the part, more than half of it inside, covering more than half of the part and supplying no other component. Otherwise it takes its tagged height less `roof:height`, as `osm-roof-height` at C. The bake draws the tagged rise and shape above the eaves. A raised top (`min_height`), a part without a roof shape, and a tower whose inferred eaves stand above the record covering it keep the tag, and `modern-summary.json` (`taggedRoofs`) gives each part's decision. 15 parts take eaves in Today and 1997, 3 of them from their own CTRN record. The 1997 aerial check leaves one more on its tag.
3. **OSM levels (C).** The multiplier is the median of CTRN eaves elevation divided by OSM `building:levels`. It uses the 346 components that hold exactly one unambiguous survey record and a storey tag. The fit is **3.7112 m per storey** on the bake's eaves scale. The multiplier absorbs the typical elevation of the survey foot. The pipeline accepts whole and half-storey tags. Holding out 76 survey IDs (every ID divisible by five) gives **2.527 m mean absolute error**, 1.825 m median absolute error and 3.412 m RMSE against their CTRN eaves. The sample covers mapped storeys, so the error measures only that population. [OpenStreetMap building levels](https://wiki.openstreetmap.org/wiki/Key:building:levels)
4. **CTRN comparables (C).** Untagged houses use the median eaves of survey-matched houses (`casa` and `palazzo`) in the same connected fabric. A surveyed church, tower, small structure, industrial or public building in the block does not count. A 1 m gap tolerance admits tile seams. Contiguous fabric approximates blocks and can join opposite sides of very narrow lanes. In blocks with no matched neighbor, the pipeline tries the area-and-type cohort, the citywide type cohort, the area cohort and finally the citywide survey. Churches, towers, small structures and industrial buildings skip the block and area medians and take only their own type cohort. The separate `ctrn-type-median` source identifies 701 such inferences in Today and 696 in 1997.

### Building classes (C)

The OSM class of a stock component comes from the building outline matched in rule 2. Failing that, it comes from the smallest OSM outline with a class that covers at least half of the component. A church outline split into many stock components therefore types every component. The classes are checked in this order.

| Class | OSM tags | Pipeline type | Bake façade |
| --- | --- | --- | --- |
| Tower | `building` or `building:part` `tower`, `bell_tower` or `campanile`; `man_made=tower`; `tower:type=bell_tower` | `tower` | none |
| Worship | `church`, `cathedral`, `chapel`, `basilica`, `religious`, `synagogue`, `mosque`, `temple`, `shrine`; `amenity=place_of_worship`; `historic=church` or `chapel` | `church` | none |
| Small structure | `hut`, `shed`, `kiosk`, `garage`, `garages`, `roof`, `carport`, `toilets`, `service`, `boathouse`, `greenhouse`, `cabin`, `container`, or `man_made=pier` | `pavilion` | none |
| Industrial | `industrial`, `warehouse`, `hangar`, `factory`, `manufacture`, `parking`; `amenity=parking` | `industrial` | industrial |
| Public | `hotel`, `commercial`, `retail`, `transportation`, `terminal`, `train_station`, `school`, `university`, `college`, `kindergarten`, `office`, `hospital`, `public`, `civic`, `government`, `fire_station`; the same public amenities with `townhall`, `police` and `public_building` | `commercial` | institutional |
| Palace | `palace`, `castle`; `historic=palace` or `castle` | `palazzo` | palazzo |
| House | `apartments`, `residential`, `house`, `detached`, `semidetached_house`, `terrace` | `casa` | casa |
| Port or shipyard | no building class, inside `landuse=port` or `landuse=industrial` | `industrial` | industrial |

Components tagged as houses are always `casa`. A building part tagged at least 20 m high on less than 150 m² is the upper stage of a tower or campanile and becomes `tower`. Other components without a class become `casa`, except those of at most 45 m² and under 5 m, which become `pavilion`. Size alone no longer gives `palazzo`: a large untagged component often merges a block of houses, as the Castello audit found, so only palace and castle tags give it. [Castello 1997 editor audit](../../../public/reviews/district-audits/castello-1997-editor.json) A component's own CTRN eaves, OSM height or OSM storeys always take precedence. A hut without them takes the median surveyed eaves of small structures, about 4 m, instead of its block's housing median. A pier tagged only `building=yes`, such as the Fondamente Nove and Sant’Elena piers, is a small structure too, so it no longer stands as an 11.56 m house in the water; the change moved 94 Today and 91 1997 rows, most by a few centimetres of the small-structure cohort median. [Castello 1997 final review](../../../public/reviews/district-audits/castello-1997-independent-final.json) The 52 audited Dorsoduro church components now type `church`. All 53 audited non-house walls leave `casa` and `palazzo`. [Dorsoduro Today editor audit](../../../public/reviews/district-audits/dorsoduro-today-editor.json)

| Today type | Before the OSM classes | With the OSM classes | Without the size rule for palaces |
| --- | ---: | ---: | ---: |
| `casa` | 5,076 | 4,300 | 4,857 |
| `palazzo` | 929 | 585 | 9 |
| `church` | 24 | 614 | 614 |
| `pavilion` | 162 | 376 | 376 |
| `industrial` | 87 | 225 | 225 |
| `commercial` | 61 | 216 | 216 |
| `tower` | 12 | 35 | 54 |

The change of type moves 193 Today type-cohort heights by 0.51 m on average.

The tile's `render_height` preserves the bake's overlap order. Explicit height, levels and building classes come from the compact `osm-tags.json.gz` snapshot. For each stock component it stores the strongest two-way building match (reference, tags and overlap) and, under `container`, the smallest classed outline covering at least half of it (reference, tags and share). The source snapshot uses the same nominal timestamp as the tiles. The 28 November 2026 refresh fetched every `building` and `building:part` way and relation in the bounds, with the port and industrial land use, at that timestamp: 8,611 elements. The earlier query fetched only buildings that carried a height, levels, `historic`, date or name tag. It therefore missed most huts, sheds and churches. To refresh it, save a dated Overpass response in a local staging directory and pass the file via `--osm-overpass`.

```sh
curl -fsSL -A 'atlas-pipeline/1.0' -G 'https://overpass-api.de/api/interpreter' \
  --data-urlencode 'data=[out:json][timeout:300][date:"2026-11-15T08:00:22Z"];(way["building"](45.419,12.303,45.453,12.377);relation["building"](45.419,12.303,45.453,12.377);way["building:part"](45.419,12.303,45.453,12.377);relation["building:part"](45.419,12.303,45.453,12.377);way["landuse"~"^(port|industrial)$"](45.419,12.303,45.453,12.377);relation["landuse"~"^(port|industrial)$"](45.419,12.303,45.453,12.377););out geom;' \
  -o .worktrees/modern-osm.json
PYTHONDONTWRITEBYTECODE=1 uv run --python 3.13 --with 'shapely==2.2.0' python -m scripts.period_city.modern \
  --osm-overpass .worktrees/modern-osm.json
```

OSM geometry and derived tag matches are © OpenStreetMap contributors, ODbL 1.0. CTRN values derive from ARPA Veneto Edifici, CC BY 3.0. The Veneto LiDAR verification found no usable paired returns for building eaves. The outputs use the pinned CTRN survey, whose base mapping is 2007 or earlier and includes later updates of uncertain acquisition date. [OSM attribution](https://www.openstreetmap.org/copyright) · [CTRN source](https://gaia.arpa.veneto.it/layers/geonode:v_edifici) · [LiDAR coverage](veneto-lidar-verification.md)

## 1997 building set and checks

The dated inventory records confirmed later forms, cases owned by the existing bake, and unresolved changes. It includes the People Mover, Ponte della Costituzione, La Fenice, the Junghans conversions and new residential ranges, ex Fregnan, Molino Stucky and port additions. An `after` and `by` interval dates the observable change when the completion date is unknown. Unresolved stock is retained with inferred height. The inventory covers the investigated sites and sampled blocks. Additional construction and demolitions, especially smaller replacements, can remain in the proxy. Buildings demolished before the modern extract are outside the stock baseline. [Post-1997 inventory](../../data/period-city/post-1997.json)

For Giudecca, the pipeline uses the published 1997 scene mask and the existing stock cutouts, with the same 0.35 m allowance and held envelopes as `trim_stock`. Of 147 affected stock components, the mask suppresses 93 and clips 54. The existing scene has 93 building shapes. Inventory actions suppress ten more stock components beyond the mask. The 1997 bake's landmark, crossing and ferry-platform masks suppress a further 35 stock components and clip partial overlaps. The inventory reproduces the fixed landmark and crossing cutouts in geographic coordinates. The pipeline imports the dated build masks, including the two ferry platforms. [Published Giudecca scene](../../../public/city/giudecca-1997.geojson) · [Giudecca cutouts](../../data/giudecca-1997-stock-cutouts.json)

The spot check compared **56** stock envelopes, eight per production area, with August 1996 monochrome and 9 July 1998 color MASE orthophotos. It sampled the pinned windows by stable ID, prioritized CTRN matches and spaced the picks apart. Fifty-two of the 56 sample IDs have attached CTRN eaves in Today. Both flights show a consistent roof envelope for 39 of the 56. Seventeen are inconclusive, for example where a roof is obscured, where adjacent roofs merge, or where part of the modern footprint falls in open space. The 56 spot checks include the inconclusive results. Each row records a building ID and anchor, with both image links and flight-index queries under its view. Use the anchor to locate the same outline in each recorded bounding box. [Per-building observations and WMS requests](../../data/period-city/1997-aerial-checks.json) · [Nearest aerial evidence](city-survey-evidence.md#1997)

The flights support roof presence at their dates. Oblique or street-level photographs would be needed to verify façades, and an independent elevation survey would be needed to verify eaves. Unambiguous CTRN attachments carry the measured eaves into 1997 at grade B under an explicit persistence assumption. Ambiguous attachments carry back at grade C. An inconclusive or changed aerial match, or an unresolved inventory entry, drops the carried-back eaves and falls back to grade C. The same C applies to the modern tag and neighbor estimates for 1997. Position, footprint, roof and appearance are inferred. Façade types use tags, size and height as cues, with Trincanato's domestic typology as context for generic houses. [Domestic architecture source](https://archive.org/details/guidetovenetiand0000trin)

## Integration

The city bake now draws these heights. [Building parcels in the city bake](period-city.md#in-the-city-bake) gives the grade mapping, the walls that keep their earlier massing and the reconciliation with the signed Dorsoduro and Santa Croce 1997 packets: the pipeline height supersedes their placeholder height grade. The Santa Croce packet keeps its other grades, and in the Dorsoduro packet the pipeline grade also replaces every other attribute that the review grades D. The summary records the affected counts and packet paths. [Dorsoduro signed packet](../../data/district-work/dorsoduro-1997-ordinary-review.json) · [Santa Croce signed packet](../../data/district-work/santa-croce-1997-ordinary-review.json) · [Review hook](../../../scripts/ordinary_review.py)

## Coverage

| Population | Before | Candidate output |
| --- | ---: | ---: |
| Today, bake wall count supplied for P4 | 7,644 of 13,350 rendered walls with CTRN eaves (57.26%) | An evidence-backed fallback exists for every OSM stock ID |
| Today, stock lookup | 0 of 6,033 published OSM wall IDs have an A–C height source (0%) | 6,351 of 6,351 have an A–C source (100%) |
| 1997, stock reconstruction | 0 of 6,199 published OSM wall IDs have an A–C height source (0%) | 6,213 of 6,213 have a B–C source (100%) |

The bake's wall count includes separate CTRN survey polygons laid over modern stock. One tile footprint can produce many such walls. For the published OSM baseline, each distinct `osm-` ID with a wall at zoom 16 counts once per edition. The candidate denominator is the stock footprint set after the edition-specific exclusions. [Machine-readable coverage by area, source and grade](../../data/period-city/modern-summary.json)

Stock components with CTRN eaves, by method:

| Area | Today, overlap method | Today, attachment | 1997, overlap method | 1997, attachment |
| --- | ---: | ---: | ---: | ---: |
| Cannaregio | 111 of 1,731 | 1,309 of 1,731 | 108 of 1,730 | 1,306 of 1,730 |
| Castello | 191 of 1,252 | 1,001 of 1,252 | 191 of 1,252 | 1,001 of 1,252 |
| Dorsoduro | 42 of 683 | 526 of 683 | 38 of 667 | 515 of 667 |
| Giudecca | 28 of 462 | 339 of 462 | 18 of 369 | 259 of 369 |
| San Marco | 131 of 830 | 605 of 830 | 124 of 814 | 599 of 814 |
| San Polo | 21 of 327 | 269 of 327 | 21 of 321 | 265 of 321 |
| Santa Croce | 46 of 735 | 537 of 735 | 43 of 733 | 530 of 733 |
| Outside the production areas | 5 of 331 | 68 of 331 | 4 of 327 | 65 of 327 |
| **All** | **575 of 6,351 (9.05%), 1,173 records** | **4,654 of 6,351 (73.28%), 18,099 records** | **547 of 6,213 (8.80%), 1,138 records** | **4,540 of 6,213 (73.07%), 17,843 records** |

Of the 30,831 records with valid measurements, 25,656 attach to a Today component and 15,583 of those are unambiguous. Today grades 2,871 components A and 1,783 B. The 1997 stock carries back 2,820 at B and 1,720 at C. The overlap method needed a survey polygon with area, so it could not use the 18,551 records with at most two vertices. [Before: commit 182eec9f](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/182eec9fcf0198e391d1808bb0c4a157f72f4b49/data/period-city/modern-summary.json)

## Bake integration

The city bake (`scripts/city-geography.py` and `scripts/period_city/bake.py`) applies these heights in 1997 and Today. [Building parcels in the city bake](period-city.md#1997-and-today-after-the-district-audits)

1. **Today draws no CTRN outlines.** Every Today stock wall keeps its OSM outline with the attached eaves of `today-heights`. A Today mask covers the strip of survey record 2848960, which overlaps the separately modeled Fondaco dei Tedeschi.
2. **Five CTRN volumes.** The three close-scale Castello units (`research/data/castello-today-ctrn.json`), the Ponte de le Scuole unit (`research/data/district-work/giudecca-today-ponte-scuole.json`) and the four-vertex Rialto bridge-facing unit keep their outlines and eaves as their own Today volumes. The stock gives way to them.
3. **Grades.** The Today footprint is B, the mapped outline of the standing building. The published height stays C in both editions.
4. **Notes.** The `TODAY_NOTES` describe a CTRN record located inside the outline, the 3.71 m storey calibration with its 76 held-out buildings, and the citywide type cohort.
5. **Survey IDs.** A wall whose height comes from CTRN carries `height_source_id` (the record's `idedi`) and `survey_eaves_m`, from the `city-1997.geojson.gz` feature in 1997 and from the `today-heights` entry in Today and in the 1997 fallback. `scripts/check-sampled-eaves.mjs` follows frozen draws to their successors and compares each such wall with its named record: on 28 November 2026 at revision `0cac69f9`, 818 sampled walls with CTRN heights matched their records exactly (232 in 1997 and 586 in Today). [Later comparison and current check](city-survey-evidence.md#sampled-wall-heights) `scripts/check-1997-footprints.py` reports the named record beside its footprint score.
6. **1846–1913.** The monument rule already read these heights in the previous bake. This bake changes the 1846–1913 classes only through the post-1997 removals, the dated sites and the demolitions (see [Stock kept in 1846–1913](period-city.md#stock-kept-in-18461913)).
7. **Fixtures.** The tests that read the committed tiles now expect the stock outlines, the frozen survey-wall draws and the Today pipeline heights. `test/dorsoduro-today-audit.test.js` compares the tiles with `today-heights`.
