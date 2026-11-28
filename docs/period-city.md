# Building parcels for 1846–1913

The parcel baseline covers editions 2–5 (1846, c. 1863, c. 1886 and 1913). It starts with the EPFL 1808 cadastre and assigns proposed footprints, eaves and façade types to individual volumes. The four edition slots express a carry-forward assumption. Later dated changes need separate evidence. [Delivery plan](citywide-3d-delivery-plan.md#1846--filled-canals-and-the-western-approach) · [Cadastre sources](cadastre.md)

## Reproduce the export

```sh
npm ci
uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m scripts.period_city.parcels_1846
uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m unittest discover -s test -p '*_test.py'
node --test test/period-city-parcels.test.js
```

The CLI fetches the pinned EPFL release into the ignored `.cache/` directory and verifies its SHA-256 on every run. It uses the checked-in CTRN survey, production boundaries and Austrian concordance, and runs `node scripts/city-extract.mjs --with-tile-metadata` for the modern OSM outlines. Use `--cache` for a different path to the pinned bytes and `--output` for a separate export directory. The bake has its own entry point. [EPFL source pin](../public/cadastre/source.json) · [Survey provenance](city-survey-evidence.md) · [Pipeline](../scripts/period_city/parcels_1846.py)

`scripts.period_city.parcels_1846.records()` yields the generated [GeoJSON](../data/period-city/parcels-1846.geojson.gz) feature dictionaries. The data uses WGS 84 longitude and latitude, rounded to eight decimal places, with sorted feature IDs and JSON keys and zero gzip modification time. The collection's `sources` catalogue resolves the six source lists on each feature. Courtyards, streets and water stay open. Each of the 704 *sottoportici* has a `base` 3.1 m above the parcel's ground reference for its upper volume. The `height` is still relative to ground and `storeys` counts the upper volume above `base`.

The largest building polygon for an EPFL geometry ID takes `epfl1808-<geometry_id>`. If the ID has only *sottoportici*, the largest takes the bare ID. The other polygons append their original `-way-<number>` or `-relation-<number>` reference. Polygons missing the source geometry ID use `epfl1808-unassigned-<way-or-relation>-<number>`. This preserves all 15,950 building and passage polygons, including 69 with a missing source geometry ID and 1,184 additional polygons with a reused ID. Production area comes from the largest area of overlap. One Castello building, `way/10870`, sits about 1.5 m outside the production boundary and takes its nearest area.

## Persistence and coverage

The join computes area in UTM zone 33N. It clips OSM fragments to their tile cores to remove duplicate coverage in tile buffers, discards raised building parts with positive minimum height, and rejoins fragments with the same feature ID. Disconnected components and fragments with different IDs count as separate outlines. Ground-level building parts can still overlap building outlines. The CTRN comparison uses polygonal records with usable survey heights from the snapshot. The two joins run separately so a coarse OSM block outline cannot absorb a more specific CTRN outline.

- **Persisted.** A modern outline covers at least 80% of an 1808 polygon and receives at least 80% coverage back from either that polygon or the union of several qualifying parcels assigned to it. An outline may have persisted by this rule in either modern source.
- **Modified.** At least 15% of the historical polygon overlaps the union of modern outlines in either source, sometimes with a full overlap distributed over several outlines.
- **Gone.** Both sources overlap less than 15% of the 1808 polygon. The output retains these parcels for 1846–1913 because the overlap cannot date a removal. A small overlap can also reflect realignment or a source gap.
- **New.** A modern outline has less than 15% overlap with the historical building and passage union, and at least half of its footprint intersects any mapped 1808 land-register polygon. This flags possible post-1808 buildings. The summary reports unmatched outlines with insufficient register coverage separately. The modern outlines are absent from the period export.

The 15% floor excludes the observed lower-overlap tail. Of 15,950 historical polygons, 759 face zero OSM overlap and another 515 face less than 15%. The corresponding CTRN counts are 4,455 and 2,973. A high one-way overlap is common with OSM. Of the 8,155 historical polygons with at least 80% total OSM coverage, 112 reach 80% in both directions against their best single OSM outline. With CTRN these counts are 1,101 and 33. The 80% reciprocal or merged check filters out simple containment in a much larger modern footprint. The stricter 85% two-way eaves threshold leaves 14 CTRN cases. These are operational thresholds based on the overlap distribution. A dated validation sample would be needed to measure classification accuracy. [Measured histograms and counts](../data/period-city/parcels-1846-summary.json)

| Modern source | Historical polygons with at least 15% coverage | Historical polygons persisted | Modern outlines matched | Modern outlines flagged new | Modern outlines outside 1808 coverage |
| --- | ---: | ---: | ---: | ---: | ---: |
| OSM | 14,676 | 713 | 4,925 | 1,301 | 514 |
| CTRN | 8,522 | 88 | 10,117 | 1,483 | 587 |

The combined result contains **782 persisted, 14,031 modified and 1,137 gone** parcels. The modern sources overlap and their counts describe each source's footprint units. Giudecca has zero of the EPFL building and passage polygons. Its 511 OSM outlines and 585 CTRN outlines are reported as outside 1808 coverage. Its existing scene geometry remains the source for the later integration.

## Heights, roofs and evidence grades

A direct CTRN height is the eaves height above surveyed foot level. Its note records the source row and the two-way overlap basis of the carry-back. The CTRN layer derives from the 2007 or earlier survey and includes subsequent updates. The overlap is a proxy for the persistence of the outline, and the height remains grade C. For inferred heights, 309 historical buildings with at least 65% parcel coverage and 50% reciprocal CTRN coverage serve as local comparisons. Take the median estimated storey count among other buildings within 35 m at between half and twice the target plan area. Where no comparable neighbour is available, use two storeys below 50 m², three below 180 m² and four above that. The conversion of 3.1 m per storey is a modeling assumption. Trincanato's house sections, including the case dei Cappello with residences over ground-floor service rooms, and Gianighian and Pavanini's study of attached housing provide the typology context. No individual plate or section has been verified for the inferred heights. [Trincanato guide catalogue](https://archive.org/details/guidetovenetiand0000trin) · [Gianighian and Pavanini exhibition catalogue](https://openlibrary.org/books/OL43748883M) · [Housing references](city-evidence.md#ordinary-housing-comparisons)

The export has **14 carried-back heights, 3,713 neighbouring estimates and 12,223 footprint-area estimates**. The eaves height runs from 3.1 m to 25.69 m with a 9.3 m median. Every roof is an inferred pitch. The ridge follows the longest exterior edge that has at least half its length within 1 m of mapped street or water, allowing 0.25 m edge simplification. Without a supported frontage, it follows the longest exterior edge. The bearing is clockwise from UTM grid north, modulo 180°. Façade types are inferred massing categories using size, plan compactness, eaves and frontage. The `institutional` type describes a large massing. It does not establish an institution's historical use.

The two Austrian concordance observations marked `match` supply grade A footprint and grade B position in this export. Their notes restrict the agreement to the principal plan and point to the sheet references. The San Marco II comparison has a 3.94 m P90 on three held-out points, and the Dorsoduro VI comparison has no local metric registration. Dorsoduro VI also shows lots 1943–1945 subdividing 1808 parcel 14636 by Calle Gambara. Its grade-C export, `epfl1808-5162`, keeps the licensed 1808 outline and records the observed subdivision, whose physical extent and date remain unresolved. Published comparisons at San Polo and Santa Croce leave whole-outline correspondences unresolved. All other grades are C. [Rialto and Accademia concordance](rialto-accademia-parcel-check.md) · [San Polo and Santa Croce checks](cadastre.md#santa-croce-iii-and-san-polo-ii-comparisons)

EPFL reports weaker alignment at water edges. Independent sheet-by-sheet registration, exact dates of individual Austrian corrections, and written reproduction clearance remain open. The export uses licensed EPFL coordinates and cites the Austrian archive. Its gzip is **1,036,753 bytes**. [Alignment and archive clearance](cadastre.md)

## In the city bake

`scripts/city-geography.py` draws these parcels in 1846, c. 1863, c. 1886 and 1913 inside the six sestieri, and gives 1997 and Today the heights from the [modern pipeline](period-city-modern.md). [`scripts/period_city/bake.py`](../scripts/period_city/bake.py) does the integration. It writes [`bake-overrides.json`](../data/period-city/bake-overrides.json), which records the class of every stock wall it kept, the parcels each event removed and the walls that keep their earlier massing in 1997 and Today. Each pipeline wall carries `height_source`, the six attribute grades, `facade_type` and an `evidence_id`. The key resolves its bilingual note and per-attribute sources in [`tile-evidence.json`](../data/period-city/tile-evidence.json), which the inspector reads.

| Edition | Pipeline walls | `height_source` | Kept with earlier massing |
| --- | --- | --- | --- |
| 1846–1913 | 15,431 parcel wall runs from 15,062 of the 15,950 records | `epfl-1808-parcels` | See the next table |
| 17 September 1997 | 6,101 stock IDs | `period-city-1997` | 92 walls: 55 landmarks and dated stock, 24 signed individual reviews and 13 with their own records |
| Today | 5,852 stock IDs. CTRN survey walls are unchanged | `period-city-today` | 179 walls: 106 Rialto pilot finishes, 50 landmarks, dated stock and the market, and 23 with their own records |

Of the 888 parcel records that draw no wall, 262 lie mostly under kept walls, 272 under landmark cutouts, dated water or masks, 288 are cut to slivers under the 18 m² floor for cut parts (whole records need 4 m²), and 66 are removed by dated events from 1846. Parcels whose 1808 register entry lists a church, bell tower, oratory or chapel take `facade_type: none`, and their note says so. Thirteen 1997 stock IDs have no 1997 pipeline row, so they carry the Today estimate back, and their note says so.

**Grades.** Parcel walls keep the pipeline's six grades. The modern pipeline labels a measured CTRN eaves A in Today and B in 1997, and an OSM height B. The atlas publishes all of these at C: its survey evidence grades CTRN carried forward to Today C, the accuracy standard grades persistence from a later survey C, and an OSM tag measures less closely than the survey. The 1997 position, footprint, roof, appearance and date grades follow the 1997 pipeline. The signed Dorsoduro and Santa Croce 1997 packets keep their own grades for every attribute except height, which the pipeline supersedes. The review hook in [`scripts/ordinary_review.py`](../scripts/ordinary_review.py) records the pipeline height in each wall model of their downloads. Where the Today lookup has only a block or type median for a component that the extract tags at 20 m or more, the wall keeps the tagged height (`height_method: osm-render-height`, grade C). This applies to 124 church, tower and palace components.

### Stock kept in 1846–1913

The bake classifies each modern stock wall in each edition. Counts are for 1846 and 1913.

| Class | 1846 | 1913 | Treatment |
| --- | ---: | ---: | --- |
| Retired | 4,011 | 4,004 | Replaced by the parcels |
| Outside the 1808 coverage | 736 | 743 | Giudecca, Sacca Fisola, San Giorgio Maggiore, San Michele, the Stazione Marittima and the Sant’Elena trace keep their stock walls and scenes. The cadastre does not map them |
| On ground made after 1808 | 76 | 116 | Less than half of the outline lies on 1808 register land, for example the port and rail yards. No parcel exists there |
| Individual treatment | 284 | 297 | Evidence cards, frontage modules, held walls, Giudecca and Grassi garden dispositions, appearance and evidence records, the 1913 Frari and San Giorgio wall variants, the Biennale pavilion reviews, and 277 listed domestic façades from the 1808 Sommarioni (cohorts and matched parcel edges) |
| Dated and landmark stock | 27 | 27 | Walls with a dated first edition in the bake (Procuratie Vecchie and Nuove, Clock Tower wings, Libreria, Ala Napoleonica and the La Fenice theatre parts), the 1846 Carmini church, the c. 1863 Fondaco dei Turchi relief wall and the 1913 Camerlenghi frontage |
| Dated construction | 28 | 27 | Stock inside the dated site of the Macello di San Giobbe (1841–43) and the Ala Napoleonica (1810–66). Today height. The date row takes its grade and source from the event |
| Carried back | 475 | 473 | Components inside an 1808 church, bell-tower or chapel parcel, slender towers of at least 20 m on register land, and components of at least 20 m inside one 1808 parcel. The storey rule describes housing, so they take their Today height (grade C) and the parcel remainder keeps its pipeline height |

Kept walls, special volumes and landmarks cut the parcels where they stand. The parcels also take the dated water and ground surfaces, the landmark cutouts and each edition's water: modern water less dated ground, plus dated water. The masks that only hide the modern extract's later neighbourhoods (Santa Marta and the rail yards, the ACTV platforms, Teatro Verde, Molino Stucky and the Corderie) do not apply to the parcels.

### Overrides

| Override | Edition | What the bake does now |
| --- | --- | --- |
| `omit_stock` San Marco draw 29 (Grassi theatre) | 1913 | The omitted footprint masks the parcels, so the garden stays open |
| `omit_stock` Dorsoduro 1846 dispositions (six sites) | 1846 | Masks. The frozen Dorsoduro sample keeps its download |
| `omit_stock` Carmini lantern and shaft | 1846 | Masks under the Carmini tower model. The church wall is kept |
| `omit_stock` Zecca roof part | c. 1886 | Mask over the open court |
| `omit_stock` Giudecca scenes and the 1913 Giudecca audit | 1846, c. 1863, 1913 | Unchanged, outside the coverage |
| `wall_variant` Frari crown and shaft, San Giorgio crossing | 1913 | Kept as landmark anchors. The parcels are cut around them |
| Castello 1913 ordinary review | 1913 | Of its 1,068 block and unlocated walls, 849 are retired. 107 are carried back with pipeline values, lose the placeholder review on the tiles and in the reader, and are listed under `supersededInBake` in the download. 112 keep the review: 59 on post-1808 ground, 45 with individual treatment and 8 outside the coverage. The two Biennale pavilions are kept. Its five omissions mask the parcels |
| Dorsoduro and Santa Croce 1997 reviews | 1997 | IDs persist. Pipeline height, packet grades for the other attributes. Named profiles and walls with a signed disposition keep their massing |
| [Post-1997 inventory](../data/period-city/post-1997.json) `omit` entries | 1997 | The 1997 pipeline has no record for them, so they draw nothing in 1997 instead of carrying the Today estimate back: the Marittima People Mover station (opened 2010), the Isonzo terminal and the northeast Tronchetto building (`omittedIn1997`). The Santa Croce 1997 download lists the two it reviewed under `omittedInBake`. The Tronchetto market ferry cover first appears in Today already |
| Dorsoduro 1846 fixed sample | 1846 | Its stock walls are retired except draws with matched parcel edges. The draw file marks them frozen |
| Pensieri street, Castello c. 1886 ropewalk, Pescheria, transport volumes, Giudecca 1997 trim, San Giorgio 1997 tower, La Fenice | All | Unchanged. They cut the parcels where they stand |
| First editions of the Piazza stock, Libreria and ferry platforms | 0–7 | Unchanged |
| Landmark silhouettes and domes, San Polo market 1997, parcel 2091 lane roof, Formenti South Today, ex-Fregnan envelope, San Giorgio tower | 1997, Today | Keep their massing |

### Dated events

The bake reads [`events.json`](../data/period-city/events.json) and [`event-ways.json`](../data/period-city/event-ways.json), the OpenStreetMap ways the events name (fetched 27 November 2026, ODbL). Each change follows its `effect` slots. Walls, with their roofs and ridges, cite events in `event_ids`: a parcel cites a demolition in the editions where it still stands and a street cut in the editions after it. The dated water also masks the modern stock in its editions. The new dated surfaces are listed in [`event-surfaces.json`](../data/period-city/event-surfaces.json).

| Event | Application |
| --- | --- |
| `strada-nova-cut`, `via-xxii-marzo-cut` | From c. 1886 the parcels are cut by the mapped street, the Strada Nova at its tagged 10 m width. The cut parcels cite the event |
| `campo-manin-san-paternian`, `santa-lucia-church-demolished` | The named 1808 church, campanile and court parcels are removed from their after slots |
| `santa-lucia-first-station` | Parcels lying mostly inside the traced c. 1886 yard extent are removed from c. 1863. The station building itself has no usable footprint |
| `granai-di-terranova-demolished`, `santa-croce-church-demolished`, `san-basilio-demolished` | Parcels lying mostly inside the Giardini Reali, the Giardini Papadopoli and Campo San Basegio are removed from 1846. The campo misses San Basilio, so the Sommarioni entries for the church and its campanile (geometries 15982 and 15983) identify those parcels |
| `macello-san-giobbe`, `ala-napoleonica-built` | Parcels inside the dated site are removed and the stock inside it is kept from 1846 |
| Canal fills after 1846: Ognissanti, Ca’ Canal, Gesù e Maria, Sant’Agnese south, Rio Morto, Rio dei Sechi, Isola San Giacomo, Sant’Andrea at Piazzale Roma | The 1808 water polygon (or, where none is named, the 1808 water under the present street) becomes dated water in the before slots from 1846 |
| `rio-novo-cut`, `rio-de-la-crea-reopened` | The present water on 1808 land stays ground before the cut (1846–1913) or the reopening (1846–1997) |
| `giardini-napoleonici-*`, `arsenale-*`, `sant-elena-first-reclamation`, `pescheria-*`, Sacca Fisola and San Biagio | Already in the bake's dated surfaces and volumes |

### Known conflicts and decisions

- **Arsenale Piemonte dock, 1913.** Kept as baked. The event defaults to *before*, but the reviewed Castello 1913 inspector record grades the modern slot D and leaves the 1903–17 works open. Changing the land and water needs a dated record of the works.
- **Rio Morto, 1851 or 1915.** The bake follows the event default, 1915, and shows the canal from 1846 to 1913, using the 1808 water polygon `way/21977`. The 1808 register maps it as water, so no parcel stands there either way. The 1846, Ettling, Wagner & Debes and Baedeker plans would settle it.
- **Do Ponti streets, 1846.** Both reaches follow the event default (filled in 1818). The bake already shows the streets and the 1808 register has no buildings on them, so nothing changes.
- **Sant’Elena islet.** Kept as baked. The `historic-santelena-islet` trace lies 312 m west-southwest of the church (OSM way 138800732), which stands in the masked water of 1846–1913. The cadastre does not cover the island, and the 1920s fill polygon in the event list follows the current trace, so moving it needs a registered plan of the island.
- **Piazzale Roma and the western lagoon.** The dated water `pedestrian-terminal-before-road` (1500–1913) covers 58 parcels (9,423 m²) that the 1808 register maps as buildings, and `western-lagoon-before-port` (1500–c. 1863) covers parts of six. The bake keeps the reviewed water and clips the parcels. A dated plan of the Santa Chiara and Sant’Andrea shore would settle it.

### Open items

- Constructions without a usable footprint: the c. 1863 Santa Lucia station (only the yard extent is traced, which now clears the parcels), the Cotonificio Veneziano (a node) and the Palazzo dell’Esposizione (a guidebook site mark). No geometry is invented.
- The Napoleonic demolitions of Corpus Domini, Santa Maria dei Servi and Santa Marina are not yet in the event list, so their 1808 parcels still stand in 1846.
- The bake keeps the walls with 1808 parcel edges listed as domestic façades. After it, 535 of their 1,060 edge–editions no longer face open ground, so [`domestic-facade-retirements.json`](../data/domestic-facade-retirements.json) retires them. 104 walls in 1846, c. 1863 and c. 1886 and 107 in 1913 keep no listed edge. They stay as modern stock walls until a bake decides whether their 1808 parcels replace them. Those without an audit record take generated type façades: 102 in 1846, 104 in c. 1863 and c. 1886, and 83 in 1913. `scripts/period-city-bespoke.mjs` still counts them, so the tiles do not change. After a re-bake, run `node scripts/listed-facade-exposure.mjs --write` and review the diff.
- Ordinary stock outside the 1808 coverage and on post-1808 ground keeps placeholder heights in 1846–1913 (751 and up to 116 IDs).
- 842 fixed draws in 1846–1913 now refer to retired walls. [`building-draws.json`](../public/reviews/building-draws.json) marks them frozen per packet and names the parcel now at each anchor, and the sample chooser opens it. The Santa Croce 1913 audit pins the earlier draw as `frozenDraw`, because the packet gained six mandatory canal and ground records. The San Marco, San Polo and Giudecca 1913 audits keep their rows. New draws follow in the next wave.
- The Dorsoduro Today audit recorded placeholder heights for its grade-D draws. The tiles now carry the Today estimates, and the 33 draw cards say so.
- The Dorsoduro 1997 and Today re-audit lists the corrections the next bake needs: triangular CTRN survey walls in Today, church and non-house components typed as housing, the 2017–2019 Santa Marta Cubo court shown in 1997, and the signed 1997 packet's D grades. [1997 editor audit](../public/reviews/district-audits/dorsoduro-1997-editor.json) · [Today editor audit](../public/reviews/district-audits/dorsoduro-today-editor.json)
