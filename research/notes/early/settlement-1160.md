# Settlement at Rivoalto and in the lagoon, c. 1160

This note supplies the terrain, the conjectural settlement, the churches and the detailed sites of the c. 1160 edition, “The Morosini campanile”. It builds on [settlement, c. 1120](settlement-1120.md), whose rules, houses, placement, market and canal front it keeps, and takes every parameter from the [c. 1160 packet](early-1160.md) ([data](../../data/early-1160.json)): the parishes and their c. 1160 status, the 58 selected church discs, the new hamlets, the house shares, the terrain changes, the readings and what must not appear. Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard). No picture or survey survives from c. 1160.

The owner’s rule holds as before: conjectural massing may show a documented settlement with footprint, height and roof at grade D, in a style that can be switched off, its position C or better where a record locates the nucleus. After 900 no attribute of a detailed site may be D.

## Files of its own

c. 1160 extends the generators of c. 1120 and keeps its inputs and outputs in files of its own, so that the outputs of c. 700 to c. 1120 stay byte for byte. [early-terrain-c1160.test.js](../../../test/early-terrain-c1160.test.js) pins their hashes.

- [archipelago_c1000.py](../../data/early-lagoon/archipelago_c1000.py) also writes [rivoalto-archipelago-c1160.json](../../data/early-lagoon/rivoalto-archipelago-c1160.json), reading the c. 1120 ground from its own file; [build.py](../../data/early-lagoon/build.py) writes the c. 1160 terrain to [geometry-c1160.json](../../data/early-lagoon/geometry-c1160.json). `landforms.py` lets c. 1160 inherit every landform of c. 1120.
- The settlement entries are in [early-settlement-1160.json](../../data/early-settlement-1160.json), which `inherits` from c. 1120.
- The site records are in [early-c1160-sites.json](../../data/early-c1160-sites.json): the churches, the filled Rio Batario and the palace dock new at c. 1160, and the c. 1160 state of every record of c. 1000, c. 1100, c. 1120 or c. 1200 the edition draws. A record takes its c. 1160 evidence over its c. 1120 and c. 1100 evidence.
- The people at work are in [c1160.json](../../data/people/c1160.json).

## Terrain

- **Water.** The fit at the year 1160: low −0.90 m, working −0.64 m, high −0.38 m.
- **The c. 1120 ground.** Every landform of c. 1120 stays at its height above the water, with the Castello salt pans of 1106 and without the Luprio pans.
- **Church discs.** The 58 discs of `builtGround.c1160`, 80 m round each locator. The 48 discs of c. 1120 add nothing new. The 10 new discs fill marsh and, inside the later town, tidal flats with made ground at +0.45 m, as the discs new at c. 1120 do, clear of the firm ground, the lakes, the canal, the San Gregorio marsh, the zones without houses, the 2002 survey’s channels and the salt pans. They add 6.6 ha before the terrain partition. After it assigns overlaps to the other features, the mapped made ground grows from 52.69 to 57.12 ha.
- **The Brenta.** The terrain draws the inflow `brenta-sant-ilario` on the c. 1200 course. The site record `medieval-brenta-north-course` uses its schematic corridor (position, footprint and date C). The second outlet south of Fusina is omitted. The pin marks the Fusina 1 finds. For the alternative dates 1142 and 1143, the subsequent peace and the uncertainty over the mouths, see [the Brenta register](../registers/lido-mainland-edge.md#the-brenta-cut-and-the-peace).
- **Unchanged.** The Rio Batario gap and the palace dock stay water, the dock marked by the locator `c1160-ducal-dock` in the basin’s inlet west of the ducal ground (Associazione Piazza San Marco, MUVE, di Lenardo et al.; position and date C, no outline); no ground at New Malamocco or Old Metamauco.
- **The small square** round the campanile takes c. 1160 grades of its own: footprint, height and appearance C, from Lorenzoni’s square closing just west of the campanile, di Lenardo et al.’s Rio Batario about 60 m from the basilica, the level of the ducal ground the basilica and the tower’s base of 912 stand on, and no paving before Ziani (src/early-landscape.js, `terrain1160Grades`).

## Households

No population is known for c. 1160. The densities stay those of c. 1100 and c. 1120. Each nucleus and hamlet of c. 1120 keeps its household target. Ammiana draws 12 of its 25, as at c. 1120, because its firm ground holds no more. Two other groups fall short. San Salvatore di Murano draws two of three households and Santa Maria in Broglio three of four (see Departures). The hamlets of the new churches are counted by the generator from their ground: 14 households per ha (8–20) on the land of the church’s 80 m disc that none of the 48 discs of c. 1120 covers, outside the sites, the zones without houses, the later land and the buildings already placed. Only those discs are left out: the ground the older nuclei hold beyond them, out to their extent, is not, so a new hamlet’s houses may stand inside an older nucleus’s extent, as all of San Daniele’s, its two-level house among them, stand inside Olivolo’s. The Rialto archipelago draws 2,126 of its 2,127 households (range 1,172–3,120), against 2,040 at c. 1120. The lagoon draws 2,419 of 2,434 in all, against 2,320.

| Hamlet | Households | Free disc ground | Record |
| --- | ---: | ---: | --- |
| San Daniele | 10 | 0.69 ha | Given to the Cistercians, June 1138 |
| Santa Maria della Carità | 16 | 1.17 ha | Founded about 1120–1124; church by 1134 |
| San Stae, extending Santa Maria Mater Domini | 12 | 0.83 ha | 1127 |
| San Giovanni Grisostomo, extending Santi Apostoli | 17 | 1.21 ha | Confinio, January 1152 |
| San Matteo, extending San Giovanni Elemosinario | 15 | 1.06 ha | Founded February 1156 |
| San Luca, extending San Paternian | 6 | 0.41 ha | Dandolo houses, 1147 |
| Santa Maria in Broglio, extending San Moisè | 3 of 4 | 0.28 ha | Before June 1144 |
| Santi Filippo e Giacomo, extending San Teodoro | 7 | 0.47 ha | Before November 1153 |
| San Martino di Murano, extending Santa Maria | 14 | 0.98 ha | Vicar recorded in 1054, associated buildings reported in 1137 |

The available ground in the table sets the household estimate. The model rounds its target extent to the nearest tenth of a hectare, then measures the land out to that extent or the last house or shed, whichever is farther. At San Stae it counts twelve households from 0.83 ha and places them on 0.80 ha.

Santa Ternita has no hamlet (see Departures). No houses stand at San Cipriano, at San Servolo, in the market block, in the vineyard or at New Malamocco.

## Houses

- **Type, upper floors and roofs** as at c. 1120: houses of 4.5–5 × 8–10 m; 10% of the households in a two-level house; reed thatch at 50° and shingle at 40°, no curved clay tile.
- **Masonry.** 7% of the households (5–10%, up from 3–8%), as the packet sets it: domus maiores of 8 × 15 m with walls of reused Roman brick and altinella brick in turn and shingle roofs, as the walled house at San Marco of 1161 was shingled. Each stands in the first row on the bank, as the deed of 1115 at San Zulian describes; Murano, whose houses stand in inland rows, places its masonry houses among them. Where a first row is full the household has a timber two-level house, so the drawn share is 6.3%.
- **Drawn.** Of 2,419 houses, 245 (10.1%) have an upper floor and 150 (6.2%) are masonry. The model draws 4,820 buildings in all, against 4,650 at c. 1120, and 1,334 landings. Every house and shed stands wholly on firm ground at the working level (see Departures).

## The Rialto market, the canal front and San Matteo

The market block of c. 1100 keeps its four rows of one-storey timber stalls, as at c. 1120: size, height, roof and timber C from the deeds, rows and number conjectural (D), colour C from timber and shingle. The Gradenigo canal front of 1051 stands as at c. 1120 on the Grand Canal bank from the mouth of the rio of San Giovanni, position, footprint, height, roof, appearance and colour C, date B. By February 1156 the stalls had multiplied: San Matteo was founded “su una minuscola area libera fra il moltiplicarsi delle stationes”, and Dorigo recognises the 12th-century market between the rio di San Silvestro and the rivus Magadessus. No source gives the market’s spread, stalls or rows, so the block is not moved and no rows are added; San Matteo stands at its own church parcel about 84 m north-west of the block, and the market block’s record and the Rialto card say what the scene does not draw. The mint and the forum stay locators. No bridge crosses the Grand Canal.

## Churches and the detailed sites

The scene draws the 58 churches the packet selects: the 48 of c. 1120, each with a c. 1160 note, and 10 new churches as the generic church of 13 × 18 m and 7 m (position and footprint C, height, roof and appearance D), on the axis of their 1808 parcels where one is identified, otherwise laid east–west. San Basso and Santa Ternita are locators. The notes add the fires and records of 1120–1167: Olivolo burned with the bishop’s house on 17 December 1120 and was rebuilt; Angelo Raffaele burned again in 1149; Dorigo puts San Lorenzo and San Zaccaria towards mid-century, while Trevisan (2016, pp. 54–66) dates the completion of San Zaccaria probably to 1116–1124; San Tomà is recorded by the deed of 1121 and San Salvador by the deed of 1153 (date B each). The [grant of February 1109](../registers/islands-murano.md) places the land on Murano. Pietro Gradenigo’s *confinio S. Salvatoris* may be San Salvador at Rialto (C). Murano’s San Salvatore has separate evidence.

**The ducal centre** carries no D:

- **The Contarini church** as at c. 1120, low brick domes and bare walls. Magno’s 16th-century annal has it “ornar de tavole de marmo” in 1159; the Procuratoria and Dorigo date the marble skin after 1204, so it stays bare brick.
- **The west narthex** as at c. 1120, on the record of 1102 (date C), with the reading without it switchable.
- **The old castle**, its towers and hall as at c. 1120, plans on the ground (height and roof N).
- **The campanile** at its full height: the c. 1200 record’s 12 m square shaft, 60 m high, flat-topped, without belfry or spire (position A, footprint C, height C, roof N, appearance C, date B from the charter of January 1152). It is one extrusion on one ground at every zoom. Its bare brick is a grade C inference, not an observation: the Procuratoria dates the raising to 1148–1156 and describes the present brick shaft, rebuilt as it was after its fall in 1902, and Dorigo has the century’s masonry in altinella brick; no record describes the surface in 1160 (`campanile-shaft-1160` in period-appearance.json).
- **The small square** with the Rio Batario open, its 1156 filling switchable, and its own C grades (see Terrain).
- **The palace dock** is a locator in the water before the palace.

**Torcello** as at c. 1120, the campanile and Santa Fosca drawn whole by their meshes on one ground at every zoom, by default. Another reading keeps only the cathedral and tower. A third omits the tower as well. **San Nicolò al Lido** as at c. 1120; its card cites the Lido monk’s account, chapters 44–45, pp. 278–280, with the editors’ note a on p. 280, for the tower of 1100, which is not drawn. **Murano**: Santi Maria e Donato in the apse form of c. 1200, dated by its floor of September 1141 (date B), with its ground and canal carried back from c. 1200 (999, 1141); the body measures 24.1 × 37.6 m over the buttresses. The gables of the nave, choir and transept, the aisle lean-tos and the apse cone follow the surveyed church (roof C). The model uses the colour of reused flanged tiles and leaves the walls behind the apse plain (appearance C). San Salvatore and San Cipriano have generic churches as at c. 1120. San Martino changes from a marker to a generic church after the description of the church and its properties in April 1137. Santo Stefano has a marker at the later campo, with the [judgment of January 1153](../registers/islands-murano.md) for its date. **Burano and Mazzorbo** keep their island locators from c. 1100. The [list of 1064](../registers/answers-2026-12-14-early-lagoon.md#northern-lagoon-reg-1064-privilege) gives Burano two pievi and Mazzorbo one. [Rando, nn. 86–88](https://www.treccani.it/enciclopedia/le-strutture-della-chiesa-locale_(Storia-di-Venezia)/), identifies a single priest from Burano among the eight signatories of 1151. His signature neither counts active churches nor dates a church at Mazzorbo. The ground the cathedral stands on, `torcello-cathedral-ground`, takes cited C grades since corrections B, as at c. 1050: raised occupation ground over the fifth-century walls under the portico (Housley, Ammerman and McClennen), the outline of the complex with the first baptistery’s remains (Calaon) and the site of the standing Santa Fosca, and its modelled level, +0.25 m ZMPS or 0.89 m above the working water, as the model’s schematic setting of that ground beside their rule that floors stood at least 1 m above the mean sea (height C).

## Contested readings

| Reading | Default | Alternative | Link | Sources |
| --- | --- | --- | --- | --- |
| San Marco’s west narthex | The bare brick narthex (date C) | No narthex, as at c. 1100 | `narthex=absent`, at San Marco | Dandolo, Lorenzoni, the Procuratoria |
| The Rio Batario | Open until Ziani’s works | Filled in 1156: the filled ground `c1160-rio-batario-filled`, the rio’s gap in the terrain up to its mouth, about 1,770 m², raised in the relief to the San Geminiano ground beside it (`raisesTo`), only at the pixels inside it; the square, the basin beyond the mouth and the dock keep their levels | `batario=filled`, at San Marco | Associazione Piazza San Marco, di Lenardo et al., Italian Wikipedia |
| Torcello | Cathedral, campanile and Santa Fosca | The cathedral with the campanile, or the cathedral alone | `fosca=later` or `torcello=cathedral-only` | Lorenzoni (1992), [Forlati and Brunetti (1937)](https://www.treccani.it/enciclopedia/torcello_(Enciclopedia-Italiana)/) |

Each switch follows the c. 1120 pattern (`c1160Readings` in state.js): the readings fold into the one alternative-reading argument as the sites they leave out or the alternative they draw, which the site packets, the map style, the 3D meshes and the relief take. Each reading restores from a shared link, also when c. 1160 is compared with today, and each switch says which reading the scene shows. The houses keep off every reading’s sites.

## People at work

c. 1160 draws the people at work of c. 1120 ([record](../../data/people/c1160.json)) with the same activities and rules, the market-goers dated to 1160: gardeners, herders, porters at the market and people coming and going round it. No place they anchor to changes at c. 1160; the market rule’s reasoning adds the stalls of 1156. `scripts/people.mjs` also adds, after the edition’s record, the island rules of [island-people.json](../../data/island-people.json) whose years cover 1160: `island-nicolo` places two carriers delivering on the lagoon side of San Nicolò al Lido, an inference from the monastery’s boat channel serving its western range (Bernardello and Merlo, 2021, pp. 68–75; position C). `node scripts/people.mjs c1160` places 11,033 figures across the lagoon. These include 9,591 around the houses, 1,064 gardeners, 235 herders, 17 market porters, 124 marketgoers and the two carriers.

## What must not appear

No belfry, cornice or spire on the campanile; no Ziani palace, Procuratie, enlarged Piazza, filled Rio Batario (by default) or dock, columns or paving; no marble skin, raised domes or horses on San Marco; no Rialto bridge; no Arsenale; no patriarch’s palace, Ca’ Farsetti, Ca’ Loredan or domus a statio; no curved clay tile on any house; no houses on the Giudecca, at Santa Marta, on the San Gregorio palude or in north Cannaregio; no San Lazzaro, San Giorgio in Alga, Santa Maria degli Angeli, Sant’Adriano or Santi Biagio e Cataldo; no geometry at Old Metamauco and only a [church marker](early-1160.md#santa-maria-at-new-malamocco) at New Malamocco; no disc or volume for Santa Scolastica, San Secondo, San Giacomo in Paludo or San Clemente; no moved market block and no new stall rows. [early-c1160-edition.test.js](../../../test/early-c1160-edition.test.js) checks each.

## Departures from the packet

- **Santa Ternita is a locator without a hamlet.** The model’s Olivolo tidal channel covers its parish core and its whole disc, so no volume can stand there and no ground is free for houses. The packet founds a hamlet there; the scene draws the church as a locator at its parish core and no hamlet.
- **Ca’ Farsetti is not switchable.** The packet keeps Dorigo’s identification of Ca’ Farsetti with the Dandolo house rebuilt in 1147–1156 as a switchable reading. The only model, the c. 1200 arcade record, carries roof D, which a detailed site may not carry after 900, and the packet itself doubts the identification, so the reading is described here and not drawn.
- **Extensions are groups of their own.** The packet says the seven other new discs extend the hamlet of the nearest c. 1120 church without saying how their households are counted. Each is drawn as a group of its own beside the hamlet it extends, at the working density of 14 per ha on the land of its disc that no c. 1120 disc covers.
- **New hamlets are counted against the c. 1120 discs.** c. 1120 measured a new hamlet’s ground outside the ground older nuclei hold out to their extent. At c. 1160 that ground covers almost every new disc, though the packet founds hamlets there, so a hamlet new at c. 1160 takes the land of its disc that no c. 1120 disc covers (`olderDiscs`). The ground older nuclei hold beyond those discs is not left out, so all of San Daniele’s houses stand inside Olivolo’s extent.
- **The new discs fill tidal flats**, as the discs new at c. 1120 do; the packet’s rule names marsh only.
- **The Carità’s volume moves 1 m** from its locator to stand wholly on the model’s land.
- **The c. 1120 hamlets’ ground shifts.** Each keeps its households, except Murano San Salvatore below, but the free ground the generator reports for some of them moves by up to 0.26 ha (Sant’Angelo 0.97 to 1.20 ha, San Maurizio 0.08 to 0.34 ha), since the nuclei placed before them lay out afresh with c. 1160’s masonry share, sites, gaps and firm-ground rule.
- **San Maurizio is drawn below the density band.** It keeps its one household of c. 1120, but its house now stands further from the church, so the drawn extent is 0.25 ha, 4 households per ha against the packet’s 8–20. Its record says so.
- **Murano San Salvatore draws 2 of its 3 households.** Murano’s houses keep off the Donato canal drawn at c. 1160, so Murano holds more ground round its anchors, and the hamlet’s free ground falls from 0.21 to 0.10 ha.
- **The Donato ground and canal are carried back from c. 1200.** Murano’s houses, yards and plots keep off the canal, where the first bake of c. 1160 stood 53 roof units and 15 plots. The relief cuts the canal to the water through the raised Murano flats (`cutsRelief`). The houses may stand on the ground, which the c. 1200 record calls the church and its settled bank (`settled`). The ground is drawn dry at every water level, so the 16 roof units wholly on it stay at high water, as on made ground, though the terrain under them reads as marsh then; the 7 that cross its edge onto the marsh are hidden at high water. The ground has no height or roof (N), and its settled surface is appearance C.
- **Santi Maria e Donato’s roofs are C.** Rahtgens (1903, figs. 3–6, pp. 71–75, 96) assigns the nave, choir and transept to one campaign. The main ridge reaches 17.1 m and the transept ends flush with the aisles. The timbers he dated are later, so the slopes in 1160 are inferred. The map uses reused flanged tiles in 1160 and curved tiles in 1200 and 1346. A rent payable in coppi shows local supply by December 1197. It dates neither the first use of coppi nor this roof. The plain walls omit traces of early openings recorded before and during restoration.
- **The Torcello baptistery label is not drawn.** The packet’s continuity list carries it to c. 1160, but its own landmark table gives it to c. 1200 only, so the scene follows the table.
- **The Torcello groups are not drawn.** As at c. 1120, the Torcello settlement nucleus replaces `medieval-torcello-groups`, the c. 1200 groups that carry the San Giovanni Evangelista nunnery of 994–1024.
- **Two gaps keep Rialto from San Marco.** The houses of c. 1160 would join Rialto to the civitas by a chain of buildings each within 25 m of the next: the hamlet of San Giovanni Grisostomo filled the gap east of the Rialto forum that the houses of c. 1120 leave, and two Rialto-rise units reached the ground at San Lio. Two zones without houses, `san-giovanni-grisostomo-gap` and `san-lio-gap`, keep that open ground, as the packet asks until the Merceria became continuous in the 13th century; their outlines are the model’s (D). San Giovanni Grisostomo’s hamlet takes 17 households on the ground left.
- **Every house and shed stands wholly on firm ground.** The terrain leaves slivers of marsh and flat between land cells, narrower than the test at points a metre apart; c. 1160 also keeps footprints off any cell edge with marsh or flat 2 cm to one side (`firmGround`).
- **San Luca has no domus maior.** Its hamlet’s 6 households at 7% give no masonry house, and the Dandolo houses “de sancto Luca” of 1147 have no place, size or fabric in the chronicle; Dorigo’s identification of them with Ca’ Farsetti is the reading not drawn above.
- **The two churches of San Salvador.** The card for Rialto distinguishes the donor’s possible parish in 1109 from its attestation in 1153.

## Generator features added

All are read only from c. 1160’s own entries, so the outputs of the earlier editions are byte for byte as they were:

- Yielding hamlets are placed edition by edition in inheritance order, each edition’s on the ground none of the earlier passes holds (`introducedIn`), so the hamlets of c. 1120 claim their ground before the churches new at c. 1160.
- `yields.perHa`: a hamlet counts its households, two-level and masonry houses from the free ground of its disc; `olderDiscs` measures that ground outside the discs of the edition before; `archipelagoHouseholds.fromNuclei` sums the working value from the nuclei.
- Carried site evidence chains through the editions it builds on (src/early-sites.js).
- A site ground marked `settled` keeps no house off (scripts/early-settlement.mjs); `firmGround` adds the sliver test to `containsQuad` (src/early-settlement-placement.js); c. 1160 lists its own `neverZones`, those of c. 1120 and its two gaps.
- A reading’s filled ground with `raisesTo` stands in the relief at the ground of the point it names, raising only the pixels inside it; a water site with `cutsRelief` is cut to the water in the relief (src/early-relief.js).
- A `settled` ground counts as land at high water for the houses on it (scripts/early-settlement.mjs).

## Regenerating

```sh
node scripts/early-sea-levels.mjs
uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/archipelago_c1000.py
uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/build.py
node scripts/early-settlement.mjs
node scripts/people.mjs c1160
```

## Gaps

- **Santa Ternita’s ground**: where the parish’s stone house, vineyard and fishpond of 1130 stood against the model’s Olivolo channel.
- **The market’s spread by 1156** towards the rivus Magadessus, its stalls and San Matteo’s plot.
- **The capella of 1152**: whether it was the bell chamber.
- **Population.** None is known for c. 1160.
- **The palace dock’s outline** and depth before Ziani filled it.
