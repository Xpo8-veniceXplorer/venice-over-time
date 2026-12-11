# Settlement at Rivoalto and in the lagoon, c. 1100

This note supplies the terrain, the conjectural settlement, the churches and the detailed sites of the c. 1100 edition. It extends [settlement, c. 1000](settlement-1000.md), whose rule, houses, placement and water-and-yards block it keeps, and takes every parameter from the [c. 1000 and c. 1100 packet](early-1000-1100.md) ([data](../../data/early-1000-1100.json)): the edge of built ground, the parishes and their c. 1100 status, the ordinary houses table and the landmarks. Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard). No picture or survey survives from c. 1100.

The owner’s rule holds as at c. 1000: before 1500 conjectural massing may show a documented settlement with footprint, height and roof at grade D, in a style that can be switched off, its position C or better where a record locates the nucleus. After 900 no attribute of a detailed site may be D.

## Files of its own

c. 1100 extends #418’s generators rather than copying them, but keeps its inputs and outputs in files of its own, so that the c. 700, c. 840 and c. 1000 outputs, which hash their inputs, stay byte for byte:

- [archipelago_c1000.py](../../data/early-lagoon/archipelago_c1000.py) also writes [rivoalto-archipelago-c1100.json](../../data/early-lagoon/rivoalto-archipelago-c1100.json); [build.py](../../data/early-lagoon/build.py) writes the c. 1100 terrain to [geometry-c1100.json](../../data/early-lagoon/geometry-c1100.json).
- The settlement packet’s c. 1100 entries are in [early-settlement-1100.json](../../data/early-settlement-1100.json), which [early-settlement.mjs](../../../scripts/early-settlement.mjs) adds to the shared packet for c. 1100 only.
- The c. 1100 site records, and the state at c. 1100 of each record of c. 1000 or c. 1200 that the edition draws, are in [early-c1100-sites.json](../../data/early-c1100-sites.json).

`npm test` pins the hashes of #418’s terrain and settlement files and checks that the generator writes them unchanged.

## Terrain

- **Water.** The same fit as c. 1000 at the year 1100: low −0.91 m, working −0.66 m, high −0.41 m. The band is 0.25 m either side of working water, a centimetre wider than at c. 1000, so the open lagoon flats, 0.25 m below working water, read as marsh at low water.
- **The c. 1000 ground.** Every landform of c. 1000 stays at its height above the water: the firm ground and marsh of c. 840, the made ground of c. 1000, the narrower Grand Canal, the lakes and ponds, the salt pans, San Giorgio and the patches at the campanile and Palazzo Priuli Manfrin.
- **Church discs.** A disc of 80 m round each of the 26 churches the packet marks yes, yes-c or probable at c. 1100, centred on the parish core of `medieval-edges.json` or the packet’s locator; San Severo and San Boldo, which the packet locates only by their demolished churches’ 1808 parcels, stand on those parcels’ centroids. A disc fills the archipelago’s marsh with made ground at +0.45 m, as at c. 1000, and keeps off the firm ground, the lakes, the canal, the San Gregorio marsh and the five places where the packet puts no house at either date (north Cannaregio, west Dorsoduro, the San Gregorio marsh, east Castello and the Giudecca). It fills no open water, so the discs at San Giorgio, Murano and the Lido add nothing. Most of the discs’ ground was already firm or made at c. 1000; they add about 2 ha, and the Rialto group holds about 106 ha of firm and made ground.
- **San Nicolò.** The Lido shore at the monastery of 1053–1063 joins the terrain, as in c. 1200.
- **Not yet.** The Brenta reaches the lagoon only after 1143; the Piave Vecchia still enters it.

Positions are C where a text, parish or church places the ground; outlines, areas and heights are D.

## Households

The packet gives densities and no count, and no population is known for c. 1100. The counts follow from the packet’s densities on the ground each nucleus holds:

- **The civitas** keeps its planned rows. The packet raises its density from 20–35 to 25–40 households per ha; the middle of the range rises by 18%, so the strip’s 450 households of c. 1000 rise to 530, at 39 per ha on 13.5 ha.
- **The church hamlets and Rialto** stand at 8–20 households per ha (12–25 at c. 1000). Each keeps its households of c. 1000 where its ground holds them at no more than 20 per ha; where it holds fewer, it draws what the ground carries at 20 per ha. No record dates a loss before the fires of 1106: the difference comes from the packet’s lower densities.
- **Two new hamlets** stand at the working density of 14 per ha on the ground round their churches that no older hamlet holds nearer: San Stin, whose plots the Badoer divided in 1038, and San Benetto, where a two-storey timber house stood on the monastery’s ground in 1069. Sant’Agata (San Boldo) joins the Luprio hamlet of San Giacomo dall’Orio.
- **Torcello, Murano and Ammiana** are drawn as at c. 1000.

| Nucleus | Households (c. 1000) | Extent | Density |
| --- | ---: | ---: | ---: |
| Civitas strip | 530 (450) | 13.5 ha | 39.3 |
| San Zaccaria | 78 (80) | 3.9 ha | 19.9 |
| San Lorenzo and San Severo | 70 (70) | 3.7 ha | 18.9 |
| Olivolo | 120 (120) | 7.6 ha | 15.9 |
| Ca’ Foscari | 40 (45) | 2.0 ha | 19.9 |
| Malibran | 57 (70) | 2.9 ha | 19.9 |
| Ca’ Vendramin | 54 (65) | 2.7 ha | 19.9 |
| The Rialto rise | 80 (80) | 4.4 ha | 18.3 |
| The bend at San Polo | 100 (100) | 7.9 ha | 12.6 |
| Santi Apostoli | 64 (80) | 3.2 ha | 19.8 |
| San Zulian | 62 (70) | 3.1 ha | 19.8 |
| Santa Maria Formosa | 100 (100) | 5.6 ha | 18.0 |
| Sant’Antonin and San Martino | 80 (80) | 5.7 ha | 14.0 |
| Eastern Dorsoduro | 80 (80) | 5.7 ha | 14.0 |
| Rialto Nova and San Silvestro | 56 (80) | 2.8 ha | 20.0 |
| The upper bend | 100 (100) | 5.6 ha | 17.7 |
| Luprio, San Giacomo dall’Orio and San Boldo | 80 (80) | 6.2 ha | 13.0 |
| San Zan Degolà | 46 (55) | 2.4 ha | 19.6 |
| San Stin | 10 (—) | 0.7 ha | 14.3 |
| San Benetto | 30 (—) | 2.2 ha | 13.8 |

The Rialto archipelago draws 1,837 households, against 1,805 at c. 1000. Every count, extent and density is D. Rialto Nova loses ground to the market block and the San Silvestro vineyard, as the 1051 division puts shops and houses on the market ground.

## Houses

- **Type.** The packet’s ordinary house of 4 × 6 m to 5 × 10 m, its type the 5 × 9 m house of Torcello Area 1000: each house is drawn 4.5 or 5 m wide and 8, 9 or 10 m long, one storey with eaves at 2.6, 2.8 or 3.0 m, within the packet’s 2.5–3.2 m. c. 1000 keeps the sizes of the pre-1000 synthesis (2.0–2.8 m eaves, widths to 5.5 m), the departure [settlement, c. 1000](settlement-1000.md#houses) records. Each household has a shed or dependant’s house, as at c. 1000.
- **Upper floors.** 10% of the households (5–15%, the packet) have a two-level house, spread through each nucleus, with eaves at 5.5 m, within the packet’s 5.0–6.5 m for two storeys. Dorigo finds an upper floor in 4 of 57 deeds before 1100: C for the direction, D for the value.
- **Masonry.** 5% of the households (3–8%) have a masonry house: half the two-level houses, spread among them, drawn as Dorigo’s *domus maiores* at 8 × 15 m, the smallest of the packet’s 8–12 × 15–20 m, so that they fit the bank plots of the hamlets, with walls of reused Roman brick and of altinella brick in turn. Dorigo finds masonry in 3 of 57 deeds before 1100, and the oldest masonry reused Roman brick and stone. The atlas’s altinella brick starts in 1100. The other two-level houses keep the 5 × 9 m type.
- **Roofs.** Reed thatch at 50° and shingle at 40° on the two-level and masonry houses and on 6% of the rest. No curved clay tile on any house: the tile kiln is first recorded in 1197.

## The Rialto market

The market block of 300 × 240 Roman feet, about 89 × 71 m (Dorigo), stands at San Giovanni Elemosinario as a site record of open ground (`rialto-market-block`): position C, footprint C, date B from the Gradenigo division of 1051 and the Aurio gift of 1097. It is centred between San Giovanni Elemosinario and San Giacomo di Rialto, a metre off so that both churches stand inside it, its length along their 1808 church parcels; the deeds give neither its corners nor its bearing. The 1051 division lists empty plots and a garden on the market ground and no paving, so the block is drawn as the unpaved, settled ground of the edition (appearance C). Inside it, 124 timber stalls of 2.6 × 3.85 m (a *statio* measured 7–8 by 10–12 feet) stand in four rows, one along each long side and two back to back down the middle, with open market ground between: footprint, one storey (eaves at 2.6 m) and timber C from Dorigo, a shingle roof C from the deeds’ coverings for timber buildings, the layout of the rows and the pitch illustrative. No house stands in the block.

## Open ground and the edge of the town

- **The San Silvestro vineyard** (`san-silvestro-vineyard`), parcelled but unbuilt in 1098 with its rent reserved for the church and its belfry, is a locator beside the church (position C). The packet reads the date in Agazzi, who cites no deed read here, so it is C; the vineyard’s outline and size are unknown. A zone of the settlement keeps the houses off the 50 × 40 m nearest the church, so the vineyard stays open.
- **No continuous strip from Rialto to San Marco.** The Merceria became a continuous street only in the 13th century (Dorigo). As at c. 1000, about 30 m of open ground separates the San Zulian hamlet from the Rialto rise; no chain of buildings each within 25 m of the next joins the civitas to Rialto.
- **The forum of 942–959** stays on the San Bartolomeo bank, where the deed of 1112 still places it. Its extent is unknown, so at c. 1100 it is a locator, and a zone of the settlement keeps the houses off the 40 × 50 m drawn for it at c. 1000.

## Churches and the detailed sites

The scene draws every church the packet marks yes, yes-c or probable at c. 1100, and the three churches of c. 1000 the packet leaves out (San Servolo, San Samuele and San Paternian’s locator).

| Church | How drawn | Date |
| --- | --- | --- |
| San Marco | The Contarini church, a detailed site (below) | C |
| Churches of c. 1000 | The plan of their c. 1000 footprint, with a c. 1100 note | B where a record of 1100 or earlier names them, else C |
| San Stin, San Giovanni Elemosinario, San Benetto, Sant’Agostin | Plan at the parish core, on the 1808 church parcel’s axis | B (1038, 1051, 1069, 1088) |
| San Giacomo di Rialto, San Cassiano, Santa Maria Mater Domini, Sant’Agata (San Boldo) | Plan, as above; San Boldo on its 1808 parcel | C (probable: the Selvo tradition, the fires of 1106) |
| Santa Maria di Murano | The plan of its c. 1000 footprint, before its 12th-century rebuilding | B |
| San Nicolò al Lido | The surveyed basilica of the c. 1200 edition, on the Lido shore without the support patch of c. 1200, its roof in reused Roman flanged tiles (C) | C |

Every church but San Marco and San Nicolò is drawn as its plan on the ground, as the old castle is: the 13 × 18 m footprint of the generic early church from the measured churches of Equilo, or the footprint of c. 1000 for the churches carried over (position and footprint C). No source gives the height, roof or fabric of a parish church of c. 1100, so none is drawn: height, roof and appearance do not apply to a plan (N). c. 1000 keeps its church volumes.

**The ducal centre is a detailed site** and carries no D:

- **The Contarini church**, consecrated in 1094, survives as the core of today’s basilica. It is drawn with the body and low brick domes of the c. 1200 edition: the same surviving fabric and measured surveys give its plan (position A, footprint C) and its walls and low domes (height C, roof C, appearance C, Lorenzoni’s low domes and exposed brick). Its date is C: the Procuratoria’s chronology, the consecration record not read. The marble skin, the raised lead domes, the horses and the marble and bronze west front are later. The west narthex drawn for c. 1200 is left out, because no source read dates it to 1094.
- **The old castle** stands beside it as at c. 1000: the enclosure, towers and hall as plans on the ground without height (height and roof N), clipped where the Contarini church stands (52 m² of the enclosure, 6 m² of a tower). Date B for the enclosure and hall, C for the three towers.
- **The campanile** is the shaft of c. 1000: only its base, without height or roof, since no source gives its height before 1148.
- **The first San Marco** is gone.

**Torcello**, the other detailed site, shows the Orseolo cathedral begun in 1008 and raised in a second phase, in the form drawn for c. 1200 (all C), with its nave and aisle roofs, without the first church. Its roof is drawn in reused Roman flanged tiles (C): the surviving church has curved tiles, but the atlas dates the curved tiles of the lagoon’s kilns from 1197. The campanile and Santa Fosca are not drawn, because no source read dates them before 1100.

## What must not appear

- No Arsenale: the 1104 date is tradition.
- No bell tower, no bell chamber, and no first San Marco.
- No curved clay tile on any building; no marble skin, raised dome or horses on San Marco.
- No house in the market block, the San Silvestro vineyard, the zones without houses at either date, a lake, salt pan or mill lake.
- No Rialto bridge.

## Regenerating

```sh
node scripts/early-sea-levels.mjs
uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/archipelago_c1000.py
uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/build.py
node scripts/early-settlement.mjs
```

## Gaps

- **Low water.** At the fit’s low water the open lagoon flats read as marsh; the uncertain area grows from about 127 km² at c. 1000 to about 197 km². It follows from the curves, not from evidence for 1100.
- **Population.** None is known for c. 1100; the counts follow the packet’s densities on the ground each hamlet holds, and several hamlets draw fewer households than at c. 1000.
- **The market block’s corners and bearing.** Dorigo gives its size; Agazzi’s chapter could not be read for its plan.
- **The San Silvestro vineyard’s place and size** beside the church, and the deed behind Agazzi’s date of 1098.
- **San Marco’s west narthex** in 1094, and the day of the consecration and a primary record for 1063.
- **Torcello’s campanile and Santa Fosca** before 1100, and the cathedral’s roof covering in 1100.
- **The parishes marked unknown**, whose first records before 1100 the *Codice diplomatico veneziano* holds (ASVe).
