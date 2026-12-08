# c. 1200 and c. 1346 · Edges of built ground

This note explains [medieval-edges.json](../../data/period-city/medieval-edges.json), the research layer for the block groups of c. 1200 and c. 1346. For each of the seven production areas and both editions it gives the edge of built ground, the parish cores, a material mix, the dated fires and other events, the later land that must be water or marsh, and the measured palaces. It builds on [c. 1200 and c. 1346](../early/early-1200-1346.md), the [medieval packet](../early/medieval.md) and the [lagoon packet](../early/early-lagoon.md), and does not change them. No survey of either date exists. Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard) as the [event list](period-city-events.md) applies it. A date is A when a primary record read here fixes it and B when a study cites a specific dated record that was not read here. It is C when a single secondary account reports it or when it is inferred. A modern church or shore carried back to a medieval date is position C.

## Method

**No Dorigo plates.** The plates of Dorigo’s *Venezia romanica* (2003) are in copyright and not online, so none of the geometry is traced from them. The edges are built instead from dated records located by parish. Three texts carry most of the weight, all read in full online:

- Dorigo’s *Storia di Venezia* chapter of 1995 for deeds, fires, materials, the Badoer lake and the palaces. [Treccani](https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/)
- Crouzet-Pavan’s chapter of 1995 on the thirteenth-century conquest of the marshes, front by front. [Treccani](https://www.treccani.it/enciclopedia/la-conquista-e-l-organizzazione-dello-spazio-urbano_(Storia-di-Venezia)/)
- Crouzet-Pavan’s chapter of 1997 on the public reclamations of 1300–1346, roofs, gutters and fire rules. [Treccani](https://www.treccani.it/enciclopedia/sviluppo-e-articolazione-della-citta_(Storia-di-Venezia)/)

The online chapters carry no page numbers, so the data cites the chapter and the note numbers they give. Licensing or redrawing the plates stays open as a human item.

**Subtract dated zones from today’s land.** Each area starts from its OSM district boundary minus the wide water of the bundled OpenFreeMap extract. A 10 m opening keeps rii narrower than about 20 m inside, so the result is an envelope of built ground, not a canal network. Fifty-one dated zones are then painted in file order for each edition, and the last active zone wins. Each zone has a state per edition:

- **built**: houses, yards, campi and gardens between houses
- **reclaimed**: filled in the preceding few decades, lots laid out, houses sparse
- **open**: dry ground without houses
- **marsh**: paludes or velme
- **water**: open water

Water, marsh and open zones are removed. Built and reclaimed zones restore modern land. Painting uses the published zone geometry, unsimplified and rounded to about 0.1 m. Given the starting land, the zones in the file reproduce the edges. The starting land itself needs two more inputs: `research/data/production-areas.geojson` and the bundled OpenFreeMap tiles in `public/modern/14`. Only the edges are simplified, by 3 m. The edge is what remains as built or reclaimed. A zone that has no state for an edition is skipped. The `stateAreasM2` of each edge reports how the area’s land divides between the states.

**Order.** The dated fronts come first. Next come the city bake’s 1500 water surfaces, because anything water in 1500 was water in c. 1346 and c. 1200. Among them is the rio di Castello, filled for Via Eugenia in 1807–1809. It bounds the Castello fronts and is about 18 m wide, so it is painted as water at both dates. Other filled rii narrower than about 20 m stay inside the envelope like open ones; the [event list](../../data/period-city/events.json) dates them. The 1500 land surfaces of Santa Lucia, Santa Chiara and the Sant’Elena islet come last. The bake traces are copied into the file in the bake’s own offset form so they can be compared line by line with `scripts/city-geography.py`. That file is not edited.

**Reuse.** Eleven zones reuse polygons of the medieval and lagoon packets by ID: the Badoer lake and its remnant, the Dominican grant, the San Daniele lake, the Arsenale yards and basin, the Sant’Eufemia core and the Santi Biagio e Cataldo church and convent. Other zone lines are traced on named OSM canal centre lines, street lines and churches in the bundled extract. Each zone’s `derivation` names its anchors.

**Regenerate.**

```sh
uv run --python 3.13 --with 'shapely==2.2.0' --with 'mapbox-vector-tile==2.1.0' python -B -m scripts.period_city.medieval_edges
node --test test/period-city-medieval-edges.test.js
```

The script rewrites only the zone geometries and the `edges` block, and a second run leaves the file unchanged. The test checks:

- all 14 area–editions are present
- every polygon is valid and inside the city bounds, with no crossing rings and no overlapping members
- every claim has a source with a URL
- the painted areas add up
- every parish core and located palace lies inside the built ground of its editions
- no built ground of c. 1200 is lost by c. 1346. `lostSinceC1200M2` is computed exactly before simplification and must stay under 1 m², the slivers left by rounding the zones; San Polo has 0.11 m². The published polygons are also sampled.
- every zone reclaimed by c. 1346 states its c. 1200 condition
- ground whose last active zone is water, marsh or open lies outside the edges, sampled zone by zone
- the filled rio di Castello is water at both dates
- a parish core whose first secure date does not reach an edition states its basis for that edition

## How the block-group builder should use it

1. Intersect each 1808 block with the edge of its area and edition. Outside the edge, the block is absent. Use the zone that covers it for marsh, open ground or water.
2. Inside the edge, assign the material setting. **Core** is the ground within 100 m of a parish church listed for that edition, plus the Rialto–San Marco spine. **Reclaimed** is ground in a reclaimed zone. **Outskirts** is the rest.
3. Draw roof and wall shares from `materialMix.shares` for the setting and edition. These are modeling assumptions graded C, not sourced figures.
4. Model the palaces with measured plans as individual forms. The five already modeled keep their medieval-packet IDs.

[scripts/period_city/medieval_blocks.py](../../../scripts/period_city/medieval_blocks.py) follows these steps. [Block groups for c. 1200 and c. 1346](period-city-medieval-blocks.md)

**Parish dates.** Each `firstSecureDate` is a range of years (`earliest`, `latest`) from the earliest record verified here, which is not the foundation. San Trovaso’s is unresolved. Where the range does not reach an edition, `editionBasis` gives the reason the church is listed. Usually that is Crouzet-Pavan’s statement that the parish network was complete in the twelfth century.

## Coverage by area–edition

Areas are in hectares of the modern land of each production area, including its boundary islands. A share of 100% means full coverage of the provisional envelope, not a city without gaps. Grades are for position, footprint and date of the edge.

| Area | Edition | Built ground (ha) | Modern land (ha) | Share | Reclaimed (ha) | Marsh or open (ha) | Water (ha) | Uncertainty | Grades |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Cannaregio | c. 1200 | 65.7 | 131.9 | 50% | 0 | 53.2 | 12.9 | ±200 m | C D C |
| Cannaregio | c. 1346 | 83.1 | 131.9 | 63% | 16.9 | 35.8 | 12.9 | ±150 m | C D B |
| Castello | c. 1200 | 62.8 | 164.0 | 38% | 0 | 44.8 | 56.3 | ±200 m | C D C |
| Castello | c. 1346 | 102.6 | 164.0 | 63% | 33.0 | 4.6 | 56.7 | ±150 m | C D B |
| Dorsoduro | c. 1200 | 58.4 | 90.4 | 65% | 0 | 10.3 | 21.7 | ±200 m | C D C |
| Dorsoduro | c. 1346 | 78.3 | 90.4 | 87% | 17.6 | 2.8 | 9.2 | ±150 m | C D B |
| San Marco | c. 1200 | 57.5 | 57.5 | 100% | 0 | 0 | 0 | ±60 m | C C B |
| San Marco | c. 1346 | 57.5 | 57.5 | 100% | 0 | 0 | 0 | ±50 m | C C B |
| San Polo | c. 1200 | 25.5 | 30.9 | 82% | 0 | 2.7 | 2.8 | ±120 m | C D B |
| San Polo | c. 1346 | 30.5 | 30.9 | 99% | 5.1 | 0.4 | 0 | ±100 m | C D B |
| Santa Croce | c. 1200 | 36.1 | 90.5 | 40% | 0 | 8.2 | 46.3 | ±200 m | C D C |
| Santa Croce | c. 1346 | 40.2 | 90.5 | 44% | 3.7 | 4.4 | 45.9 | ±150 m | C D B |
| Giudecca | c. 1200 | 3.9 | 80.4 | 5% | 0 | 56.2 | 20.3 | ±200 m | C D C |
| Giudecca | c. 1346 | 28.7 | 80.4 | 36% | 15.1 | 31.2 | 20.3 | ±150 m | C D B |

- **Cannaregio.** In c. 1200, built ground is the Grand Canal belt up to the Rio della Misericordia and the Rio di Santa Caterina. Dorigo reads Paolino’s north front as the city breaking into marsh, and the long Gothic lots as the fruit of that reclamation. By c. 1346 the San Marziale and San Marcuola fills of the 1330s, the Santa Caterina front (from 1254) and the Canaleclo banks, which Paolino shows lined with houses, are added. So is the Santa Lucia ground of the city bake’s 1500 edition, newly reclaimed in c. 1346. In c. 1200 only a 40 m pad at the church is dry ground. A church of Santa Lucia stood in the city from the second half of the twelfth century and a new one was consecrated in 1313. The marsh around it in c. 1200 is an inference from the parish’s fourteenth-century advance.
- **Castello.** The north and east fronts are the most dated in the city: the Dominicans (1234), the Vergini (about 1224, extended in 1239), the hermits at San Pietro (1242), Sant’Anna (1297), San Domenico and Gualtieri’s hospital (1317–1324), and the Arsenale Nuovo (1325–1326).
- **Dorsoduro.** San Gregorio was reclaimed by contract from 1200, its last marsh gone by about 1300. The Angelo Raffaele lake was drained in 1330–1334 and Santa Marta was built up from 1318. San Basilio was still marsh early in the fourteenth century.
- **San Marco.** The whole envelope is built ground at both dates. Crouzet-Pavan says the fishponds and marsh of San Samuele, San Maurizio and San Salvador were drained by the end of the thirteenth century, but a public piscina at San Samuele was still there in 1335 (Grazie, reg. 6, c. 52). Dorigo records orchards and vineyards along the Canal at San Moisè in 1144. None of these is located, so they are open plots inside the edge. The builder should leave gaps there in c. 1200, and at San Samuele in c. 1346 too.
- **San Polo and Santa Croce.** The Badoer lake is the main gap in c. 1200. The Frari lake was filled in the last third of the thirteenth century. Santa Chiara (after 1237) and the Zirada (hospital 1329, convent 1346) mark the western edge.
- **Giudecca.** Only Sant’Eufemia’s core and the Santi Biagio e Cataldo church are built in c. 1200, consistent with the lagoon packet’s shoals. By c. 1346 a canal-front strip and Giudecca Nuova (1329–1334) are built or reclaimed.

## Fires and other dated events

The file lists 37 events. The fires that set the fabric of c. 1200 are those of 976, January and April 1106, 1117, 1120, 1149 and 1167. Dorigo reads the twelfth-century fires as pushing building toward brick. The **fire of 1105** in the task brief is the January fire: Sanudo writes January 1105 and Dorigo 28 January 1106. Reading Sanudo’s year as starting on 1 March, as Venetian dating did, would reconcile them, but that is an inference. Sanudo’s account starts it at Santi Apostoli and carries it across the Grand Canal to San Cassiano, Santa Maria Mater Domini, San Boldo, Sant’Agostin and San Stin. [Conoscere Venezia](https://www.conoscerevenezia.it/?p=38281)

No dated **Rialto fire** between 1200 and 1346 was found. A grazia cited by Crouzet-Pavan (Grazie, reg. 13, c. 41) recalls that ‘all Rialto had burned’. Register 13 follows register 11 of 1341, so the grazia is from 1341 or later. The fire it recalls is undated and could be earlier. The commune banned lights in the Rialto shops after the evening bell from 1291. The great Rialto fire of 1514 is after both editions. Between the editions, the changes to the fabric come from reclamation, the 1310 demolition of the Querini house, the Arsenale Nuovo, the paving of the Merceria (1269–1272) and the spread of tiles and gutters (required on new houses from 1334).

## Later land absent at each date

Each row lists the dated fills from the [citywide event list](../../data/period-city/events.json) (merged in PR #218) and the zone that removes the ground.

| Place | c. 1200 | c. 1346 | Dated fill | Events |
| --- | --- | --- | --- | --- |
| Fondamente Nove | Lagoon | Lagoon | Quay 1588–1607, sacche filled and sold 1593–1641. The 1500 woodcut shows the shore about 100 m back. | `fondamente-nove-quay`, `fondamente-nove-sacche-filled` |
| Zattere | Kept | Kept | Stone quay decreed 8 February 1519 m.v. (1520). No fill date found, and timber dried there in 1325. The quay must not be carried back. | `zattere-quay` |
| Giudecca south and interior | Marsh | Marsh or garden | Behind a 90 m canal-front strip (modeling rule), from the 1500 woodcut and the lagoon packet | `junghans-factory` |
| Giudecca Nuova | Velma | Reclaimed | Lots of 1329–1334 ([Crouzet-Pavan 1997](https://www.treccani.it/enciclopedia/sviluppo-e-articolazione-della-citta_(Storia-di-Venezia)/)) | none |
| Sacca Fisola and Sacca San Biagio | Water | Water | Sacca Fisola 1839–1960. Sacca San Biagio 1863–1886 in the event list, the 1930s–1950s in Italian Wikipedia | `sacca-fisola-first-patch`, `sacca-fisola-completed`, `sacca-san-biagio-reclaimed` |
| Sant’Elena | Water, church islet unbuilt | Water, islet built | 1881–1889 and the 1920s. Relics 1211. | `sant-elena-first-reclamation`, `sant-elena-1920s-reclamation` |
| Castello gardens and the rio di Castello | Water | Water | Sacca di Sant’Antonio filled 1807–1846. The rio di Castello filled for Via Eugenia in 1807–1809 is water at both dates. | `giardini-napoleonici-reclamation`, `via-eugenia-fill` |
| Arsenale north and docks | Marsh or water | Marsh or water | Novissimo from 1473. Paludo degli Ebrei filled 1875–1880. | `arsenale-dry-docks`, `arsenale-isolotto-removed` |
| Piazzale Roma, rail yards, Stazione Marittima, Tronchetto, Campo di Marte | Water | Water | 1846–1969 | `piazzale-roma`, `santa-lucia-rail-yard`, `stazione-marittima-first-basin`, `stazione-marittima-west-mole`, `tronchetto-reclaimed` |

## Measured palaces

Dorigo gives measured plans for Ca’ Loredan (70 × 100 Roman feet), Ca’ Farsetti (79 × 100), Ca’ da Mosto (48 × 30 Venetian feet), Ca’ Barzizza (45 × 75 Venetian feet) and the front of Ca’ Palmieri-Pesaro (25 + 96 + 24 Roman feet). He dates Ca’ Businello, Ca’ Donà-Dolcetti, Palazzo Foscolo, Ca’ Priuli-Bon and Ca’ Molin at the Bragora to the thirteenth century from their fabric. He also gives the usual domus a statio as 60 × 90 Roman feet and 30 or 42 feet high. The patriarch’s palace at San Silvestro (1156–1164) is kept separate from the portico fragments in Ca’ del Papa. Dorigo dates those to about the mid-thirteenth century and reads them, tentatively, as an enlargement of the palace, so they appear in c. 1346 only. The seven palaces and fragments without models are listed without coordinates until they are located against the 1808 parcels.

## Contested readings

- **The year of the first 1106 fire.** Dorigo’s 1106 is followed. Sanudo’s 1105 is recorded.
- **Where Giudecca Nuova begins.** The data puts the boundary between old and new ground 60 m east of Santa Croce della Giudecca, because the monastery was a landmark of the 1254 plan and received the first lot in 1329. The perpendicular drainage canal Crouzet-Pavan describes could instead be the Rio de la Croce, about 200 m further west.
- **The size of the Badoer lake.** The packet polygon runs from the Frari to San Giacomo dell’Orio, but it covers Campo San Stin, documented on the lake margin from 1038. A 40 m disc there is kept as built ground. Crouzet-Pavan calls the marsh ‘vast’, which may mean it was wider than the packet’s 3.5 ha.
- **The Ghetto Nuovo island** rests on one secondary account of consolidation from 1350.
- **Santa Lucia in c. 1200.** The sanctuary history dates the first church to the second half of the twelfth century but does not place it. The pad assumes it stood where the 1313 church stood until 1861.
- **North-east Castello in the lagoon packet** is land at working water in c. 1200 and marsh in c. 1346. Both are unbuilt here.
- **Sant’Elena.** The city bake’s historic islet lies about 300 m south-west of the church site used by the woodcut controls. This file uses the church site.
- **Sacca San Biagio.** The event list dates the first patch to 1863–1886 from the city plans. Italian Wikipedia dates the island to the 1930s–1950s. Both are after 1346, so the edges do not depend on it.
- **Material shares.** No source gives a share for either date, and Dorigo’s 200 domus count merchant houses by function, with no citywide house total to divide by. The ranges are modeling assumptions. The deeds and the fourteenth-century roof rules support only the direction of change. The c. 1346 core masonry range is wide (45–85%) because evidence for a single range across every parish core is limited.

## Questions for the reviewer

1. Does the San Marco edge at 100% of modern land overstate c. 1200, given the open plots at San Moisè and the fishponds at San Samuele?
2. Is a 90 m canal-front strip on the Giudecca defensible, or should c. 1346 keep only the dated institutions?
3. Should the Canaleclo east bank south of the Rio di San Girolamo be marsh in c. 1200? No record decides it.
4. Are the c. 1346 core ranges of 45–85% masonry and 80–95% tile too high for the parishes away from Rialto and San Marco?

## Open items

- **Human:** license or redraw Dorigo’s plates. Order the ASVe Grazie registers 8–13 to date the San Trovaso straw roof and the Rialto grazia, both in register 13.
- **Sources not read:** Crouzet-Pavan, *Sopra le acque salse* (1992), for parish-level maps; Niero (2015) in full; Schulz (2004), of which only a review was read.
- **Coordinator:** the Sant’Elena islet discrepancy in the city bake.

Each item is also recorded in the file’s `openItems`.
