# Block groups for c. 1200 and c. 1346

The two exports give the early renderer an ordinary city for c. 1200 and c. 1346 in the six sestieri. They are built back from the [1500 block groups](period-city-blocks.md) with the [medieval research layer](period-city-medieval.md): its dated edges of built ground, parish cores, material mix and later land. No survey of either date exists. Every house is graded C, with its reasoning recorded. The detailed sites keep their own models and the groups are cut around them. [c. 1200 export](../data/period-city/blocks-c1200.geojson.gz) · [c. 1346 export](../data/period-city/blocks-c1346.geojson.gz) · [Counts and checks](../data/period-city/medieval-blocks-summary.json)

## Rebuild

```sh
uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m scripts.period_city.medieval_blocks
node --test test/period-city-medieval-blocks.test.js
```

The module reads the 1500 export, `medieval-edges.json` and `events.json`. It calls [early_sites.mjs](../scripts/period_city/early_sites.mjs) for the site features each edition draws and the working-water channels of the early landscape. Rebuild after any change to those inputs, to the early site files or to `data/early-lagoon/geometry.json`. Both gzips have sorted feature IDs and JSON keys and a zero modification time. Coordinates are WGS 84 at seven decimal places, after a 0.2 m simplification in UTM zone 33N. [Module](../scripts/period_city/medieval_blocks.py)

## Method

1. **Built ground.** Start from the edge of built ground of each area for the edition, widened by the 3 m that simplified it, so the 1808 canal fronts stay whole. Repaint the dated zones over the widened edge. Ground that a zone makes water, marsh or open at the edition, including every place in the research's list of later land, is removed exactly.
2. **What stays clear.** Remove the footprints of every structure, waterway, marsh and paving the early editions already draw, so the detailed sites and the individually evidenced buildings keep their own models. Remove the open precincts the sites draw as ground: the Rialto market, the Arsenale yards, the Olivolo episcopal ground, the Dominican precinct, the western Giudecca convent ground and the San Giorgio abbey. Remove the dated institutional zones of the research: the Arsenale Vecchio and Nuovo ground, the Crociferi hospital, the Dominican grant, the Zirada hospital, Santa Croce della Giudecca, Santi Biagio e Cataldo, the Santa Lucia church pad, Santa Chiara and the Sant'Elena islet. Leave open the 1808 parcel that holds each parish church listed for the edition, and the 13 large 1808 units the 1500 export types as institutional, so no church or convent becomes a house. Remove the channels of the early landscape at working water. Reopen the canals filled between the edition and 1500 as a 2 m corridor either side of the later street. Only the Rio de la Maddalena qualifies (1398 or later), traced on OSM way 172200633 version 12.
3. **Units.** Clip each 1500 roof unit to what remains. Keep its largest piece if it covers at least 12 m², survives a 0.9 m inward buffer and lies mostly inside the unwidened edge.
4. **Setting.** A unit is in a **core** when its interior point lies within 100 m of a parish church listed for the edition or within 60 m of the Rialto–San Marco spine. It is on **reclaimed** ground in a zone the research marks reclaimed, and otherwise in the **outskirts**. The spine construction gives 60 m as its buffer distance, which this module follows. Its text calls 60 m the width.
5. **Open plots.** Each unit beyond the cores becomes an open plot, yard or garden with a fixed share: 30% of the outskirts in c. 1200, 15% in c. 1346, and 40% of reclaimed ground, where the research describes lots laid out with houses sparse. Within 155 m of San Moisè in c. 1200 and of San Samuele in both editions, half the lots stay open, for the orchards and vineyards of 1144 and the fishponds and piscina still there in 1335. No source gives a share, so these are modeling assumptions graded C.
6. **Walls and coverings.** Draw masonry or timber, and tile or not, for each unit from the midpoint of the research range for its setting. Masonry is *altinella* brick in c. 1200 and Gothic brick in c. 1346. An untiled masonry house takes shingle, like the masonry house roofed with shingle at San Marco in 1161, and so does an untiled timber house in a core. Other untiled timber houses take straw thatch. Each draw is a hash of the edition, the unit and its purpose, so a rebuild reproduces it.
7. **Storeys and heights.** The research gives a storey range for each setting: one or two in the c. 1200 cores, one in the c. 1200 outskirts, two or three in the c. 1346 cores, and one or two elsewhere in c. 1346. Masonry houses take the top of the range and timber houses the bottom. No unit has more storeys than its 1500 estimate, so a few fall below the range. Masonry heights follow Dorigo's *domus a statio*: 30 Roman feet (8.88 m) for two storeys and 42 feet (12.43 m) for three, at 0.296 m a foot. One masonry storey is modeled as 4.45 m, half the two-storey height, which is an assumption. Those storeys are taller than the 3.1 m typology storey of the 1500 massing, so a masonry house can stand higher than its 1500 unit. Timber houses take the 3.1 m storey. A unit over a passage keeps its 3.1 m opening only with at least 2.4 m of house above it. Otherwise the passage is left open.
8. **Groups.** A group keeps its 1500 outline, clipped the same way, and summarizes its houses and plots. Groups whose outline overlaps a replaced representative group list it under `absorbs`. The four 1500 outline-only groups, two Giudecca frontage traces and two restored predecessors at the Dogana and the Trinità, are not carried back.

Each house record carries its setting, wall, covering, storeys, height, ridge bearing from true north and the 1500 storeys. The grades, reasoning and sources of each setting are stored once, under `profiles`, with separate grades and reasoning for open plots, which have no walls or roof. The reader joins them to the house or plot. A group's record summarizes its houses and plots setting by setting.

| Setting | Edition | Masonry (research range) | Tile (research range) | Open plots | Storeys |
| --- | --- | --- | --- | --- | --- |
| Core | c. 1200 | 30.6% (20–40) | 45.4% (30–60) | 4.4% | 1: 2,645, 2: 1,168 |
| Outskirts | c. 1200 | 5.2% (0–10) | 12.7% (5–20) | 30.7% | 1: 4,799 |
| Core | c. 1346 | 66.1% (45–85) | 87.4% (80–95) | 2.0% | 2: 3,379, 3: 979 |
| Outskirts | c. 1346 | 37.8% (25–50) | 65.5% (50–80) | 16.1% | 1: 3,565, 2: 2,141 |
| Reclaimed | c. 1346 | 21.7% (10–35) | 54.6% (40–70) | 41.6% | 1: 581, 2: 161 |

The core open-plot share is the San Moisè and San Samuele gaps.

## Coverage

| Area | c. 1200 groups | Houses | Open plots | c. 1346 groups | Houses | Open plots |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cannaregio | 186 | 1,853 | 558 | 234 | 2,479 | 468 |
| Castello | 155 | 1,383 | 368 | 184 | 1,710 | 296 |
| Dorsoduro | 156 | 1,434 | 443 | 197 | 1,975 | 413 |
| San Marco | 236 | 1,677 | 580 | 236 | 1,954 | 303 |
| San Polo | 121 | 1,251 | 188 | 126 | 1,473 | 118 |
| Santa Croce | 92 | 1,014 | 164 | 100 | 1,215 | 115 |
| Giudecca | 0 | 0 | 0 | 0 | 0 | 0 |
| **Total** | **946** | **8,612** | **2,301** | **1,077** | **10,806** | **1,713** |

The gzips are 717 kB and 832 kB, about 6 MB and 7 MB unpacked. The parcels of 31 parish churches in c. 1200 and 33 in c. 1346 stay open. The summary lists them under `churchSites`. The 1808 register has no Giudecca parcels, so Giudecca keeps its representative groups and dated grounds.

**Replaced groups.** The block groups replace the seven representative groups of each edition at the Rialto market, San Polo, San Bartolomeo and the Merceria, Santa Croce, Cannaregio, Castello and Dorsoduro. Their records stay readable by ID and say that the block groups now draw the houses. Groups that overlap them link to them. Within 15 m, the block groups cover 70–100% of each replaced footprint. The uncovered parts of the Castello examples lie in the early landscape's Olivolo channel or on a reserved church parcel.

**Measured palaces.** Ca' Loredan, Ca' Farsetti, the patriarch's palace at San Silvestro, Ca' da Mosto and Ca' Palmieri-Pesaro keep their own models, and the groups are cut around them. The other eight entries in the research have no coordinates yet and are listed in the summary.

## Rendering

MapLibre draws each house as a wall extrusion to the eaves in its wall material, and each open plot as a garden tint. Three.js adds the pitched roofs in the 3D view: one merged mesh per covering and one per wall material for the gable ends, at most five meshes for each edition. The ridge follows the 1500 frontage. The pitch follows the covering: 22° for tile, 30° for shingle and 42° for thatch, with the rise capped at 4.5 m and at the eaves height. Seen from above in the flat view, each house is drawn in the colour of its covering. The colours are the period material colours of [period-appearance.json](../data/period-appearance.json). No Istrian stone or *marmorino* appears.

The block groups load after the style. The map reports busy until the current edition's request arrives, and a failed request shows the map's retry message. Where the terrain of a water scenario puts channel, marsh or mudflat under half or more of a footprint, the unit is not drawn, as the representative groups were at high water. A footprint with no wet-ground boundary inside its bounding box takes the class of its ground. Any other footprint is sampled on a five-by-five grid. Selecting a wall, roof or open plot opens its record. Each roof triangle names its house, so a click that meets only a roof still opens it. A record gives the six grades, the reasoning for each and the sources, in English and Italian, and links to its group's record. The evidence selector still lists the replaced representative groups. The evidence views colour the houses and roofs by grade.

**Performance.** Measured with the orbit benchmark at the fixed Rialto camera (zoom 17.5, pitch 55), in mobile emulation at device pixel ratio 2 and four times CPU slowdown:

| Edition | Frame rate | Median | 95th percentile | Worst | First scene | Peak heap |
| --- | --- | --- | --- | --- | --- | --- |
| c. 1200 before | 60.1 fps | 16.7 ms | 19.0 ms | 26.7 ms | 0.76 s | 124 MB |
| c. 1200 after | 60.0 fps | 16.7 ms | 18.9 ms | 29.5 ms | 1.89 s | 196 MB |
| c. 1346 before | 60.1 fps | 16.6 ms | 18.9 ms | 26.9 ms | 0.81 s | 124 MB |
| c. 1346 after | 60.0 fps | 16.7 ms | 18.8 ms | 27.9 ms | 2.06 s | 184 MB |

A whole-city overview rotation at zoom 14.4 held 60 fps in both editions. No distance cut-off was needed.

## Open items

- **Olivolo channel.** The early landscape's working-water Olivolo channel covers 5.6 ha of 1808 houses inside the c. 1200 edge and 11.9 ha inside the c. 1346 edge, and `c1346-lagoon-1` another 1.1 ha. The groups leave them out so nothing stands in water. The research edges and the lagoon geometry need reconciling. [Lagoon geometry](../data/early-lagoon/geometry.json)
- **High water.** The terrain puts marsh under at least half of 41% of the c. 1200 footprints and 30% of the c. 1346 footprints at high water, so those are not drawn in that scenario. If the dated edges should take precedence over the terrain at high water, change the rule in [early-block-groups.js](../src/early-block-groups.js).
- **Canals.** No medieval canal network is drawn, so the rii between groups read as ground. The research keeps rii narrower than about 20 m inside the edges.
- **Churches and convents.** The early editions model few churches. Their parcels, and the institutional precincts above, stay open ground.
- **Palaces without coordinates.** Locate Ca' Barzizza, Ca' Businello, Ca' Donà-Dolcetti, Palazzo Foscolo, Ca' Priuli-Bon, Ca' Molin, the Ca' del Papa portico and the *domus a statio* type against the 1808 parcels. [Research palaces](../data/period-city/medieval-edges.json)
- **Spine width.** The research's spine construction buffers by 60 m and its text gives 60 m as the width. This module follows the construction.
- **Assumptions to test.** Open-plot shares, the straw and shingle rule and the roof pitches are modeling assumptions graded C. Niero (2015) and Crouzet-Pavan's *Sopra le acque salse* (1992) may narrow them. Neither was read for this build.
