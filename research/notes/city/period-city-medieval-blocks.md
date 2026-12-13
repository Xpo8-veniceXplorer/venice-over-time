# Block groups for c. 1200 and c. 1346

The two exports give the early renderer an ordinary city for c. 1200 and c. 1346 in the six sestieri. They are built back from the [1500 block groups](period-city-blocks.md) with the [medieval research layer](period-city-medieval.md): its dated edges of built ground, parish cores, material mix and later land. No survey of either date exists. Every house is graded C, with its reasoning recorded. The detailed sites keep their own models and the groups are cut around them. The parish churches, documented campanili and located palaces stand among the houses, each with its own record. A canal network for each edition is drawn as water and cut out of the groups. [c. 1200 export](../../data/period-city/blocks-c1200.geojson.gz) · [c. 1346 export](../../data/period-city/blocks-c1346.geojson.gz) · [c. 1200 canals](../../data/period-city/canals-c1200.geojson.gz) · [c. 1346 canals](../../data/period-city/canals-c1346.geojson.gz) · [Counts and checks](../../data/period-city/medieval-blocks-summary.json)

## Rebuild

```sh
uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m scripts.period_city.medieval_canals
uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m scripts.period_city.medieval_blocks
node --test test/period-city-medieval-canals.test.js test/period-city-medieval-blocks.test.js test/period-city-medieval-landmarks.test.js
```

The canal module reads the pinned EPFL 1808 register (cached by [parcels_1846.py](../../../scripts/period_city/parcels_1846.py)), `medieval-edges.json`, `events.json`, the pinned courses of `event-ways.json` and the site features of [early_sites.mjs](../../../scripts/period_city/early_sites.mjs), and writes the two canal gzips. Run it first: the block module also reads them. [Canal module](../../../scripts/period_city/medieval_canals.py)

The block module reads the 1500 export, `medieval-edges.json`, [`medieval-landmarks.json`](../../data/period-city/medieval-landmarks.json), `events.json` and the canals. It calls [early_sites.mjs](../../../scripts/period_city/early_sites.mjs) for the site features each edition draws and the working-water channels of the early landscape. Rebuild after any change to those inputs, to the early site files or to `research/data/early-lagoon/geometry.json`. Both gzips have sorted feature IDs and JSON keys and a zero modification time. Coordinates are WGS 84 at seven decimal places, after a 0.2 m simplification in UTM zone 33N. [Module](../../../scripts/period_city/medieval_blocks.py)

## Method

1. **Built ground.** Start from the edge of built ground of each area for the edition, widened by the 3 m that simplified it, so the 1808 canal fronts stay whole. Repaint the dated zones over the widened edge. Ground that a zone makes water, marsh or open at the edition, including every place in the research's list of later land, is removed exactly.
2. **What stays clear.** Remove the footprints of every structure, waterway, marsh and paving the early editions already draw, so the detailed sites and the individually evidenced buildings keep their own models. Remove the open precincts the sites draw as ground: the Rialto market, the Arsenale yards, the Olivolo episcopal ground, the Dominican precinct, the western Giudecca convent ground and the San Giorgio abbey. Remove the dated institutional zones of the research: the Arsenale Vecchio and Nuovo ground, the Crociferi hospital, the Dominican grant, the Zirada hospital, Santa Croce della Giudecca, Santi Biagio e Cataldo, the Santa Lucia church pad, Santa Chiara and the Sant'Elena islet. Keep the 1808 parcel that holds each parish church listed for the edition free of houses, for its church where one is drawn, and leave open the 13 large 1808 units the 1500 export types as institutional, so no church or convent becomes a house. Remove the footprints of the churches, campanili and palaces described below. Remove the channels of the early landscape at working water. Reopen the canals filled between the edition and 1500 as a 2 m corridor either side of the later street. Only the Rio de la Maddalena qualifies (1398 or later), traced on OSM way 172200633 version 12. Remove the canal network of the edition (see [Canals](#canals)).
3. **Units.** Clip each 1500 roof unit to what remains. Keep its largest piece if it covers at least 12 m², survives a 0.9 m inward buffer and lies mostly inside the unwidened edge.
4. **Setting.** A unit is in a **core** when its interior point lies within 100 m of a parish church listed for the edition or within 60 m of the Rialto–San Marco spine. It is on **reclaimed** ground in a zone the research marks reclaimed, and otherwise in the **outskirts**. The spine construction gives 60 m as its buffer distance, which this module follows. Its text calls 60 m the width.
5. **Open plots.** Each unit beyond the cores becomes an open plot, yard or garden with a fixed share: 30% of the outskirts in c. 1200, 15% in c. 1346, and 40% of reclaimed ground, where the research describes lots laid out with houses sparse. Within 155 m of San Moisè in c. 1200 and of San Samuele in both editions, half the lots stay open, for the orchards and vineyards of 1144 and the fishponds and piscina still there in 1335. No source gives a share, so these are modeling assumptions graded C.
6. **Walls and coverings.** Draw masonry or timber, and tile or not, for each unit from the midpoint of the research range for its setting. Masonry is *altinella* brick in c. 1200 and Gothic brick in c. 1346. An untiled masonry house takes shingle, like the masonry house roofed with shingle at San Marco in 1161, and so does an untiled timber house in a core. Other untiled timber houses take straw thatch. Each draw is a hash of the edition, the unit and its purpose, so a rebuild reproduces it.
7. **Storeys and heights.** The research gives a storey range for each setting: one or two in the c. 1200 cores, one in the c. 1200 outskirts, two or three in the c. 1346 cores, and one or two elsewhere in c. 1346. Masonry houses take the top of the range and timber houses the bottom. No unit has more storeys than its 1500 estimate, so a few fall below the range. Masonry heights follow Dorigo's *domus a statio*: 30 Roman feet (8.88 m) for two storeys and 42 feet (12.43 m) for three, at 0.296 m a foot. One masonry storey is modeled as 4.45 m, half the two-storey height, which is an assumption. Those storeys are taller than the 3.1 m typology storey of the 1500 massing, so a masonry house can stand higher than its 1500 unit. Timber houses take the 3.1 m storey. A unit over a passage keeps its 3.1 m opening only with at least 2.4 m of house above it. Otherwise the passage is left open.
8. **Groups.** A group keeps its 1500 outline, clipped the same way, and summarizes its houses and plots. Groups whose outline overlaps a replaced representative group list it under `absorbs`. The four 1500 outline-only groups, two Giudecca frontage traces and two restored predecessors at the Dogana and the Trinità, are not carried back.

Each house record carries its setting, wall, covering, storeys, height, ridge bearing from true north and the 1500 storeys. The grades, reasoning and sources of each setting are stored once, under `profiles`, with separate grades and reasoning for open plots, which have no walls or roof. The reader joins them to the house or plot. A group's record summarizes its houses and plots setting by setting.

| Setting | Edition | Masonry (research range) | Tile (research range) | Open plots | Storeys |
| --- | --- | --- | --- | --- | --- |
| Core | c. 1200 | 30.7% (20–40) | 45.5% (30–60) | 4.3% | 1: 2,705, 2: 1,198 |
| Outskirts | c. 1200 | 5.2% (0–10) | 12.7% (5–20) | 30.6% | 1: 4,875 |
| Core | c. 1346 | 66.1% (45–85) | 87.4% (80–95) | 1.9% | 2: 3,476, 3: 998 |
| Outskirts | c. 1346 | 37.9% (25–50) | 65.4% (50–80) | 16.2% | 1: 3,610, 2: 2,172 |
| Reclaimed | c. 1346 | 22.3% (10–35) | 54.9% (40–70) | 41.7% | 1: 781, 2: 224 |

The core open-plot share is the San Moisè and San Samuele gaps.

## Piazza and Piazzetta lots in c. 1200

The 1808 register has no ordinary parcels on the south and west sides of Ziani's Piazza, on the Piazzetta or on the Molo. The Procuratie Nuove, the Libreria and the rebuilt Zecca stood there, and the Ala Napoleonica was being built, so the 1500 export has no roof units there and c. 1200 had about 34,000 m² of bare ground round the Piazza. In c. 1200 the lost buildings traced for 1500 in the [lost-buildings record](../../data/period-city/san-marco-lost-buildings.json) stand in for those lots, in the setting **Piazza and Piazzetta**. [Module](../../../scripts/period_city/medieval_blocks.py)

1. **Which traces.** The old south side of the procurators' houses, the Ospizio Orseolo, the two west wings, the five inns and the lean-to bread shops of the Piazzetta, the Beccheria and the old mint. Their uses in 1500 are not carried back. The four Granai di Terranova are left out, because di Lenardo et al. (2025, §3.4) date the decision to build them to 1341. San Geminiano and its tower are left out too: the church rebuilt in 1173 is attributable by c. 1200, but a church is not a house, so its site stays clear until it has a record of its own.
2. **Lots.** Each trace is cut across the long axis of its minimum rotated rectangle into lots of equal frontage, at most 30 feet (8.88 m at the Roman foot), the upper end of the small plots Dorigo's deeds describe. Each lot is clipped like a 1500 unit: to built ground, clear of the detailed sites, the canals and the houses already drawn, at least 12 m² and surviving a 0.9 m inward buffer.
3. **Houses.** Walls, coverings and storeys are drawn with the shares and storey range of the parish cores. No lot has more storeys than the eaves of its trace hold at 3.1 m a storey. As in the cores, every lot holds a house: the documented orchards of 1144 at San Moisè lay along the Grand Canal, and the 155 m disc that stands in for them is not applied to the Piazza's frontages. The ridge follows the trace. Every attribute is graded C, with the reasoning and sources of the setting's profile (di Lenardo et al. 2025, the lost-buildings record, Dorigo and the research layer).
4. **Terranova.** The island of the granaries, between its canals and the basin, is one open plot: the four granary outlines widened by their alleys of 8 Venetian feet (2.78 m). Di Lenardo et al. (§3.3) call the Rio dei Giardinetti the Rivus Terre Nove in 1173, so the island stays ground.

The lots number 50 on eight traces, with 17 masonry and 33 timber houses, 18 under tile and 32 under shingle. The summary lists them under `c1200.piazza`. The bare ground round the Piazza more than 4 m from any house, canal or site falls from 34,459 m² to 19,020 m², which is now mostly the Piazza and the Piazzetta themselves. The site of the Ala Napoleonica behind the west wings stays bare (about 3,000 m²): no source gives its lots before 1807. c. 1346 is unchanged.

## Churches, campanili and palaces

[Module](../../../scripts/period_city/medieval_landmarks.py) · [Data and sources](../../data/period-city/medieval-landmarks.json)

1. **Which churches.** A parish church of the research layer is drawn in an edition when its first secure date is at or before the edition and its parish point lies on an 1808 parcel. The Angelo Raffaele takes an earlier date than the research's 1330 from a secondary account of fires in 1106 and 1149, graded C. A church that a detailed site already draws or locates in either edition is left to that site in both: the Contarini basilica, San Stae, San Giacomo dall'Orio and San Zan Degolà, which the Santa Croce packet marks with labels, the San Giorgio abbey ground, the Spinale ground of Sant'Eufemia and the convent of Santi Biagio e Cataldo. The Frari and Santi Giovanni e Paolo stay with their sites, as building sites in c. 1346. Every other parish is listed in the summary under `landmarks.notDrawn` with its reason.
2. **The church.** Dorigo describes the preponderant plan of the Venetian churches of the eleventh to thirteenth centuries as three-aisled, with a low ratio of length to width, a portico on the front and a straight end wall, and gives 17.80 × 26.60 m (60 × 90 Roman feet) as the dimensions most recurrent in the oldest churches. Each church takes those dimensions, or its parcel's where the parcel is smaller, along the parcel's long axis. The whole church lies inside its parcel, placed on a 1 m grid as near the parish point as the parcel allows. Where it fits nowhere at full size it is scaled down in 5% steps to 70%, and where it still does not fit it is not drawn. The nave takes half the width. The end wall faces the more easterly end, which is an assumption. Apses are drawn only where a source records them: the three free apses of San Salvador after 1167 (Dorigo) and the round apses of San Pietro di Castello after 1120.
3. **Heights.** No eaves height of a medieval Venetian parish church is recorded. The nave walls take 9 m and the aisles 6.75 m, the heights of the atlas model of the Romanesque basilica of San Nicolò al Lido. The nave has a 22° tile gable and the aisles lean-to roofs. The churches therefore stand at about the height of the two-storey masonry houses, and lower than their later rebuilds.
4. **Campanili.** A campanile is drawn where a source dates the surviving tower to the edition and OpenStreetMap records its footprint and height. Those are San Samuele, twelfth century, in both editions, and San Zaccaria and San Nicolò dei Mendicoli, by 1300, in c. 1346. Dorigo lists their brick bell chambers among the Romanesque features of the eleventh to thirteenth centuries. Each tower takes the mapped height, with a pyramidal cap of the mapped roof height. The cap is drawn in tile, as OpenStreetMap records on the present caps of San Zaccaria and San Nicolò, since the medieval covering is not recorded. Towers not drawn are listed under `landmarks.campaniliNotDrawn` with their sources.
5. **Materials.** Walls are brick from the period library: small *altinella* brick, unless a source dates a rebuilding from 1275 by the edition, which takes Gothic brick. Santo Stefano, whose Augustinian hermits arrived at the end of the thirteenth century, takes Gothic brick in c. 1346. Roofs are clay tile. No stone, marble or *marmorino* is drawn.
6. **Palaces.** Ca' Barzizza, Ca' Businello, Ca' Donà-Dolcetti and Ca' Priuli-Bon are placed from the coordinates of the surviving buildings on Italian Wikipedia, each on the 1808 parcel it falls on. All four stand in c. 1346 only: Dorigo dates the first three to the early thirteenth century and Ca' Priuli-Bon to its second half, after c. 1200 ([`medieval-edges.json`](../../data/period-city/medieval-edges.json)). Ca' Barzizza takes Dorigo's 45 × 75 Venetian feet from its canal front, a rectangle that simplifies the extents of his T plan. The others take the parcel, since the chapter gives no measurement. Each takes 30 Roman feet, a portico and one loggia storey: Dorigo records no further storey, and the second loggias of Ca' Barzizza and Ca' Businello are rear or side loggias of the T plan. Ca' Molin is located at the Caserma Cornoldi but has no plan, so it is not drawn. Ca' Foscolo and the Ca' del Papa fragments remain unlocated, and the *domus a statio* is a type that sets the house heights. The summary gives each palace's status and reason.

Each church or palace has one record under `landmarks.records`, with six grades, the reasoning for each and the sources, in English and Italian. Its parts are features under `landmarks.features` that name their record. Churches are graded C on position, footprint, height, roof and appearance, and take the research's date grade, or C with a campanile. Palaces are graded C on every attribute: their positions are inferred from the modern coordinates of the surviving buildings and the 1808 parcels, and their footprints are simplified.

| Edition | Churches | Campanili | Palaces | Houses removed |
| --- | ---: | ---: | ---: | ---: |
| c. 1200 | 19 | 1 | 0 | 0 |
| c. 1346 | 28 | 3 | 4 | 4 |

The last column counts the houses no longer drawn compared with the build without landmarks, where a campanile or palace covers their parcel.

## Coverage

| Area | c. 1200 groups | Houses | Open plots | c. 1346 groups | Houses | Open plots |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cannaregio | 186 | 1,850 | 561 | 234 | 2,488 | 469 |
| Castello | 163 | 1,554 | 397 | 218 | 2,175 | 507 |
| Dorsoduro | 156 | 1,435 | 443 | 197 | 1,983 | 413 |
| San Marco | 250 | 1,717 | 584 | 241 | 1,952 | 298 |
| San Polo | 121 | 1,255 | 188 | 125 | 1,488 | 118 |
| Santa Croce | 93 | 1,017 | 163 | 101 | 1,226 | 115 |
| Giudecca | 0 | 0 | 0 | 0 | 0 | 0 |
| **Total** | **969** | **8,828** | **2,336** | **1,116** | **11,312** | **1,920** |

The gzips are 746 kB and 892 kB, about 6 MB and 7 MB unpacked. The parcels of 31 parish churches in c. 1200 and 33 in c. 1346 are kept for their churches. The summary lists them under `churchSites`. The 1808 register has no Giudecca parcels, so Giudecca keeps its representative groups and dated grounds.

**Replaced groups.** The block groups replace the seven representative groups of each edition at the Rialto market, San Polo, San Bartolomeo and the Merceria, Santa Croce, Cannaregio, Castello and Dorsoduro. Their records stay readable by ID and say that the block groups now draw the houses. Groups that overlap them link to them. Within 15 m, the block groups cover 75–100% of each replaced footprint. The uncovered quarter of the c. 1200 Castello example lies outside the dated edge, in the early landscape's Olivolo channel.

**Measured palaces.** Ca' Loredan, Ca' Farsetti, the patriarch's palace at San Silvestro, Ca' da Mosto and Ca' Palmieri-Pesaro keep their own models, and the groups are cut around them. The other eight entries of the research are described under [Churches, campanili and palaces](#churches-campanili-and-palaces).

## Canals

[medieval_canals.py](../../../scripts/period_city/medieval_canals.py) builds one canal network for each edition. A reach is one of two things, inside the edition's built ground: the edge widened by its 3 m simplification, with the dated zones repainted, as in step 1.

- **A canal of the 1808 survey.** The water polygons of the EPFL 1808 register, one reach for each.
- **A canal filled after the edition.** Each `canal-fill` event in the [register of dated changes](../../data/period-city/events.json) dated after the edition. The 1808 water or dated plan the event names is the reach. Without one, a canal filled after the 1808 survey is the 1808 water within 12 m of the pinned present street, as in the [city bake](period-city.md), and one filled before it is 2 m either side of the street, as in the 1500 block groups. The street comes from `event-ways.json`, the block references or the pinned Maddalena way. 1808 water that another fill names stays with that fill, and water the street does not cross is not the canal. Where two courses meet, the first in ID order keeps the junction. The 1808 reaches give up the ground an event reach takes, so no water has two records. Six fills have no course and are listed under `unresolvedEvents`. Their canals stay as 1808 reaches where the survey shows them.

Water wider than 20 m is left out, as the research edges leave it out: the Grand Canal, the Giudecca Canal and the basins are terrain and dated waterways. The structures, dated waterways, marshes, pavings and open precincts the early editions draw are cut out, as for the houses, so a reach never crosses dated evidence. Pieces under 20 m² or narrower than 1 m are slivers of the banks and are dropped. A canal open in neither the 1808 water nor the register is absent. The Rio Batario, filled when Ziani enlarged the Piazza in 1172–1178, is such a canal, and the exports record it under `excluded`. A canal dug later than the edition, such as the Rio Novo of 1932–1933, is absent because it is not in the 1808 water. A rio in ground that the research makes marsh, water or later land at the edition, such as the north of Cannaregio, is outside the built ground, so it is absent too.

| Edition | Reaches | From dated fills | Area |
| --- | ---: | ---: | ---: |
| c. 1200 | 239 | 32 | 21.6 ha |
| c. 1346 | 271 | 36 | 27.4 ha |

Each reach has six grades. Position is C: the 1808 course or the dated course is carried back on the persistence of the canal, and the published bank lines are inferred. Footprint is C: 1808 banks, or the assumed 4 m corridor of a later street. Height and roof do not apply. Appearance is C: open water in the channel colour. Date is the register's grade for the fill where a reach has one, and otherwise C. The reasoning and sources of each kind of reach are stored once, under `profiles`, in English and Italian. A reach's card gives the earliest and latest years of its fill with the register's links. For the Maddalena it also states that the register's two dates, 1398 and 1720, conflict and come from the same compiler.

The block module removes the whole network, widened by the 0.2 m simplification, from the built ground before it clips the houses, and the churches and palaces keep clear of it too, so a simplified house cannot reach into a canal. The 1808 parcels and the 1808 water do not overlap, and the 1500 groups already leave out the canals filled before 1808, so the cut trims only slivers. Without it, 70 houses in c. 1200 and 68 in c. 1346 overlapped a canal by more than 1 m², about 330 m² and 360 m² in all. In the published files the largest overlap is under 0.001 m², from coordinate rounding.

### Rio de la Carità and the Castello channel, checked on 9 December 2026

The two medieval exports identify the rio beside Santa Maria della Carità as `c1200-canal-rio-de-la-carita` and `c1346-canal-rio-de-la-carita`. Each uses 334 m² from the same reconstruction. The fill record identifies water parcel `way/716` in the 1808 register and the modern street on the filled course. [Canal fill and parcel](../../data/period-city/events.json) · [Canal exports](../../data/period-city/canals-c1346.geojson.gz)

On Fra Paolino’s plan, the Carità church symbol at pixel (854, 1622) and San Gregorio at (826, 1471) are on the Dorsoduro side of the main bend. Fine lines run beside the Carità symbol. Their endpoints do not identify a particular branch with enough confidence to trace the rio. In the 1500 woodcut, inspect the Carità compound at (488, 826) on the 3400-pixel proof. A narrow opening beside the compound meets the broad Grand Canal. This supports a side channel there in 1500. Neither image measures the banks of parcel 716, and the earlier c. 1200 edition still lacks evidence for that course at its own date. Position and footprint remain C for both medieval reaches. [Marciana fol. 7r, symbol readings and registration error](../early/paolino-registration.md) · [Cleveland impression and viewing scale](woodcut-1500.md) · [Woodcut controls](../../data/woodcut-controls.json)

The Castello channel provides a second comparison. The Marciana drawing separates the episcopal enclosure at (612, 1028) from the built-up bank by a band of water. In the 1500 print at (2940, 950), the church and detached tower occupy an island with a bridge to the built-up bank. This supports water separating the two sites at the depicted dates. The bridge, quay edges and channel width visible in 1500 cannot be assigned to c. 1346 from the earlier diagram. Its held-out errors of 226–238 m are larger than the features in question. [Paolino control points](../../data/early-work/paolino-controls.json) · [Woodcut controls](../../data/woodcut-controls.json)

## Rendering

MapLibre draws each house as a wall extrusion to the eaves in its wall material, and each open plot as a garden tint. Three.js adds the pitched roofs in the 3D view: one merged mesh per covering and one per wall material for the gable ends, at most five meshes for each edition. The ridge follows the 1500 frontage. The pitch follows the covering: 22° for tile, 30° for shingle and 42° for thatch, with the rise capped at 4.5 m and at the eaves height. Seen from above in the flat view, each house is drawn in the colour of its covering. The colours are the period material colours of [period-appearance.json](../../data/period-appearance.json). No Istrian stone or *marmorino* appears.

The church, campanile and palace walls extrude with the houses in their brick. Their roofs take meshes of their own, one per material for the roof surfaces and one for the gable ends: gables on naves and palaces, lean-to roofs on aisles, half cones on apses and pyramidal caps on campanili. Selecting any part, or a roof triangle, opens the record of its church or palace, which names the part selected.

The block groups and canals load after the style. The map reports busy until both of the current edition's requests arrive, and a failed request shows the map's retry message. Every house, church and palace is drawn at all three water levels. Inside the dated edges the terrain is dry at low and working water (see [the early lagoon](../early/early-lagoon.md#built-ground-of-the-dated-edges)). Where it floods at high water, the houses stand in the marsh. The canals are drawn below the houses in the channel colour of the water scenario. Selecting a wall, roof, open plot or canal opens its record. Each roof triangle names its house, so a click that meets only a roof still opens it. A record gives the six grades, the reasoning for each and the sources, in English and Italian, and links to its group's record. The evidence selector still lists the replaced representative groups. The evidence views colour the houses and roofs by grade.

**Performance.** Measured before the canals were added, with the orbit benchmark at the fixed Rialto camera (zoom 17.5, pitch 55), in mobile emulation at device pixel ratio 2 and four times CPU slowdown:

| Edition | Frame rate | Median | 95th percentile | Worst | First scene | Peak heap |
| --- | --- | --- | --- | --- | --- | --- |
| c. 1200 before | 60.1 fps | 16.7 ms | 19.0 ms | 26.7 ms | 0.76 s | 124 MB |
| c. 1200 after | 60.0 fps | 16.7 ms | 18.9 ms | 29.5 ms | 1.89 s | 196 MB |
| c. 1346 before | 60.1 fps | 16.6 ms | 18.9 ms | 26.9 ms | 0.81 s | 124 MB |
| c. 1346 after | 60.0 fps | 16.7 ms | 18.8 ms | 27.9 ms | 2.06 s | 184 MB |

A whole-city overview rotation at zoom 14.4 held 60 fps in both editions. No distance cut-off was needed.

The churches, campanili and palaces were measured the same way, without network throttling, against a build of the previous exports:

| Edition | Frame rate | Median | 95th percentile | Worst | First scene | Peak heap |
| --- | --- | --- | --- | --- | --- | --- |
| c. 1200 without | 60.1 fps | 16.6 ms | 18.1 ms | 27.0 ms | 1.45 s | 127 MB |
| c. 1200 with | 60.3 fps | 16.5 ms | 18.1 ms | 28.7 ms | 1.42 s | 123 MB |
| c. 1346 without | 60.2 fps | 16.6 ms | 18.2 ms | 28.8 ms | 1.83 s | 135 MB |
| c. 1346 with | 60.1 fps | 16.6 ms | 18.7 ms | 27.3 ms | 1.66 s | 127 MB |

## Open items

- **Canal positions against dated views.** The Carità pilot above locates a connection in 1500 and leaves the medieval bank lines open. Check further reaches near identifiable sites and record the date and level of detail that each depiction supports.
- **Fills without a course.** The Isola de' Sabbioni, the Convertite on the Giudecca, Sant'Agnese north, the Ballini and the Catecumeni fills have no pinned street or named polygon. Pin their streets in `event-ways.json` so their reaches take the event's date. The street of Rio dei Do Ponti Drio la Chiesa crosses no 1808 water except the Cristo's, which the register names for that fill. Name its 1808 polygon or check the alignment against the original sheet. [Canal exports](../../data/period-city/canals-c1346.geojson.gz)
- **Churches off the 1808 parcels.** The parish points of Santa Ternita, Santa Marina, San Stin and Sant'Agostin fall in campi rather than on a parcel, and Santa Croce della Giudecca has no 1808 parcels, so these churches are not drawn. Locate the demolished churches on the 1808 register.
- **Churches with no fit.** The parcel at the parish point of Santa Lucia is a convent ring around three courtyards, that of Santa Sofia a narrow piece of a larger parcel and that of Santi Simone e Giuda nearly round. The type fits nowhere inside them, even at 70%, so they are not drawn. Identify the 1808 church parcels themselves.
- **First dates after 1200.** San Polo, San Pantalon, Santa Marina, San Giovanni in Bragora, San Biagio, San Marziale, San Marcuola, San Simeone Profeta, Santi Simone e Giuda and San Nicolò dei Mendicoli are research cores in c. 1200, but their first secure dates are later, so their churches appear only in c. 1346, except Santa Marina, which has no parcel, and Santi Simone e Giuda, which fits nowhere in its parcel (see the note above). Earlier records, such as those in Castagnetti (1992), may move them back. San Trovaso has no secure date and is not drawn.
- **Convents.** Only the parish list of the research is drawn. Convent churches outside it, among them the Crociferi, Santa Chiara, Sant'Andrea de Zirada, San Lorenzo, the Servi, San Francesco della Vigna, the Celestia and the Vergini, need dated records first. The institutional precincts above stay open ground.
- **Campanili not drawn.** San Salvador's twelfth-century tower stayed unfinished in height until the nineteenth century, San Cassiano's thirteenth-century tower took its bell chamber in 1350, Dorigo's Romanesque bell chamber at San Polo conflicts with the usual date of 1362, and San Moisè's medieval tower is undated. Their medieval heights are needed. [Landmark data](../../data/period-city/medieval-landmarks.json)
- **Church sizes.** The 60 × 90-foot type and the 9 m nave probably understate the cathedral of San Pietro di Castello and the monastic churches of San Zaccaria and the Carità. A dated plan or section of any of them would refine the type.
- **Churches held by sites.** San Stae, San Giacomo dall'Orio and San Zan Degolà are labels in the Santa Croce packet. A volume there would need that packet to change its records.
- **Palaces.** Ca' Foscolo, whose two locators lie about 370 m apart, and the Ca' del Papa fragments remain unlocated. Ca' Molin needs a plan before it can be drawn.
- **Spine width.** The research's spine construction buffers by 60 m and its text gives 60 m as the width. This module follows the construction.
- **Assumptions to test.** Open-plot shares, the straw and shingle rule and the roof pitches are modeling assumptions graded C. Niero (2015) and Crouzet-Pavan's *Sopra le acque salse* (1992) may narrow them. Neither was read for this build.
