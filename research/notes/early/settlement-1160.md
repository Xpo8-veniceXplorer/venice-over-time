# Settlement at Rivoalto and in the lagoon, c. 1160

This note supplies the terrain, the conjectural settlement, the churches and the detailed sites of the c. 1160 edition, “The Morosini campanile”. It builds on [settlement, c. 1120](settlement-1120.md), whose rules, houses, placement, market and canal front it keeps, and takes every parameter from the [c. 1160 packet](early-1160.md) ([data](../../data/early-1160.json)): the parishes and their c. 1160 status, the 58 selected church discs, the new hamlets, the house shares, the terrain changes, the readings and what must not appear. Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard). No picture or survey survives from c. 1160.

The owner’s rule holds as before: conjectural massing may show a documented settlement with footprint, height and roof at grade D, in a style that can be switched off, its position C or better where a record locates the nucleus. After 900 no attribute of a detailed site may be D.

## Files of its own

c. 1160 extends the generators of c. 1120 and keeps its inputs and outputs in files of its own, so that the outputs of c. 700 to c. 1120 stay byte for byte. [early-terrain-c1160.test.js](../../../test/early-terrain-c1160.test.js) pins their hashes.

- [archipelago_c1000.py](../../data/early-lagoon/archipelago_c1000.py) also writes [rivoalto-archipelago-c1160.json](../../data/early-lagoon/rivoalto-archipelago-c1160.json), reading the c. 1120 ground from its own file; [build.py](../../data/early-lagoon/build.py) writes the c. 1160 terrain to [geometry-c1160.json](../../data/early-lagoon/geometry-c1160.json). `landforms.py` lets c. 1160 inherit every landform of c. 1120.
- The settlement entries are in [early-settlement-1160.json](../../data/early-settlement-1160.json), which `inherits` from c. 1120.
- The site records are in [early-c1160-sites.json](../../data/early-c1160-sites.json): the churches and the filled Rio Batario new at c. 1160, and the c. 1160 state of every record of c. 1000, c. 1100, c. 1120 or c. 1200 the edition draws. A record takes its c. 1160 evidence over its c. 1120 and c. 1100 evidence.
- The people at work are in [c1160.json](../../data/people/c1160.json).

## Terrain

- **Water.** The fit at the year 1160: low −0.90 m, working −0.64 m, high −0.38 m.
- **The c. 1120 ground.** Every landform of c. 1120 stays at its height above the water, with the Castello salt pans of 1106 and without the Luprio pans.
- **Church discs.** The 58 discs of `builtGround.c1160`, 80 m round each locator. The 48 discs of c. 1120 add nothing new. The 10 new discs fill marsh and, inside the later town, tidal flats with made ground at +0.45 m, as the discs new at c. 1120 do, clear of the firm ground, the lakes, the canal, the San Gregorio marsh, the zones without houses, the 2002 survey’s channels and the salt pans. They add 6.6 ha; the made ground grows to about 63 ha.
- **The Brenta.** Since Padua’s cut of 1143 the Brenta enters the lagoon at the Sant’Ilario delta, with a branch south of Fusina (Bondesan and Furlanetto, §13). The terrain draws the inflow `brenta-sant-ilario` on the course of the c. 1200 edition, and the site record `medieval-brenta-north-course` carries the c. 1200 ribbon back (position and footprint C, date C).
- **Unchanged.** The Rio Batario gap and the palace dock stay water; no ground at New Malamocco or Old Metamauco.

## Households

No population is known for c. 1160. The densities stay those of c. 1100 and c. 1120. Each nucleus and hamlet of c. 1120 keeps its households. The hamlets of the new churches are counted by the generator from their ground: 14 households per ha (8–20) on the land of the church’s 80 m disc that none of the 48 discs of c. 1120 covers, outside the sites, the zones without houses, the later land and the buildings already placed. The Rialto archipelago draws 2,135 households (range 1,174–3,125), against 2,047 at c. 1120, and the lagoon 2,430 in all, against 2,327.

| Hamlet | Households | Free disc ground | Record |
| --- | ---: | ---: | --- |
| San Daniele | 10 | 0.69 ha | Given to the Cistercians, June 1138 |
| Santa Maria della Carità | 16 | 1.17 ha | Founded about 1120–1124; church by 1134 |
| San Stae, extending Santa Maria Mater Domini | 11 | 0.80 ha | 1127 |
| San Giovanni Grisostomo, extending Santi Apostoli | 20 | 1.46 ha | Confinio, January 1151 |
| San Matteo, extending San Giovanni Elemosinario | 15 | 1.05 ha | Founded February 1156 |
| San Luca, extending San Paternian | 6 | 0.41 ha | Dandolo houses, 1147 |
| Santa Maria in Broglio, extending San Moisè | 3 of 4 | 0.29 ha | Before June 1144 |
| Santi Filippo e Giacomo, extending San Teodoro | 7 | 0.47 ha | Before November 1153 |
| San Martino di Murano, extending Santa Maria | 15 | 1.05 ha | Standing by April 1137 |

Santa Ternita has no hamlet (see Departures). No houses stand at San Cipriano, at San Servolo, in the market block, in the vineyard or at New Malamocco.

## Houses

- **Type, upper floors and roofs** as at c. 1120: houses of 4.5–5 × 8–10 m; 10% of the households in a two-level house; reed thatch at 50° and shingle at 40°, no curved clay tile.
- **Masonry.** 7% of the households (5–10%, up from 3–8%), as the packet sets it: domus maiores of 8 × 15 m with walls of reused Roman brick and altinella brick in turn and shingle roofs, as the walled house at San Marco of 1161 was shingled. Each stands in the first row on the bank, as the deed of 1115 at San Zulian describes; Murano, whose houses stand in inland rows, places its masonry houses among them. Where a first row is full the household has a timber two-level house, so the drawn share is 6.3%.
- **Drawn.** 2,430 houses, 10.2% with an upper floor and 152 (6.3%) masonry; 4,848 buildings in all, against 4,667 at c. 1120, and 1,329 landings.

## The Rialto market, the canal front and San Matteo

The market block of c. 1100 keeps its four rows of one-storey timber stalls, as at c. 1120: size, height, roof and timber C from the deeds, rows and number conjectural (D), colour C from timber and shingle. The Gradenigo canal front of 1051 stands as at c. 1120 on the Grand Canal bank from the mouth of the rio of San Giovanni, position, footprint, height, roof, appearance and colour C, date B. By February 1156 the stalls had multiplied: San Matteo was founded “su una minuscola area libera fra il moltiplicarsi delle stationes”, and Dorigo recognises the 12th-century market between the rio di San Silvestro and the rivus Magadessus. No source gives the market’s spread, stalls or rows, so the block is not moved and no rows are added; San Matteo stands at its own church parcel about 84 m north-west of the block, and the market block’s record and the Rialto card say what the scene does not draw. The mint and the forum stay locators. No bridge crosses the Grand Canal.

## Churches and the detailed sites

The scene draws the 58 churches the packet selects: the 48 of c. 1120, each with a c. 1160 note, and 10 new churches as the generic church of 13 × 18 m and 7 m (position and footprint C, height, roof and appearance D), on the axis of their 1808 parcels where one is identified, otherwise laid east–west. San Basso and Santa Ternita are locators. The notes add the fires and records of 1120–1167: Olivolo burned with the bishop’s house on 17 December 1120 and was rebuilt; Angelo Raffaele burned again in 1149; San Zaccaria and San Lorenzo were rebuilt towards mid-century; San Tomà is recorded by the deed of 1121 (date B); San Salvador by the deed of 1153.

**The ducal centre** carries no D:

- **The Contarini church** as at c. 1120, low brick domes and bare walls. Magno’s 16th-century annal has it “ornar de tavole de marmo” in 1159; the Procuratoria and Dorigo date the marble skin after 1204, so it stays bare brick.
- **The west narthex** as at c. 1120, on the record of 1102 (date C), with the reading without it switchable.
- **The old castle**, its towers and hall as at c. 1120, plans on the ground (height and roof N).
- **The campanile** at its full height: the c. 1200 record’s 12 m square shaft, 60 m high, flat-topped, without belfry or spire (position A, footprint C, height C, roof N, appearance C, date B from the charter of January 1151). It is one extrusion on one ground at every zoom.
- **The small square** with the Rio Batario open, its 1156 filling switchable.

**Torcello** as at c. 1120, the campanile and Santa Fosca drawn whole by their meshes on one ground at every zoom, with the cathedral-only reading switchable. **San Nicolò al Lido** as at c. 1120. **Murano**: Santi Maria e Donato in the apse form of c. 1200, dated by its floor of September 1141 (date B; roof C in reused Roman flanged tiles), San Salvatore and San Cipriano as at c. 1120, and San Martino new; Santo Stefano stays unknown.

## Contested readings

| Reading | Default | Alternative | Link | Sources |
| --- | --- | --- | --- | --- |
| San Marco’s west narthex | The bare brick narthex (date C) | No narthex, as at c. 1100 | `narthex=absent`, at San Marco | Dandolo, Lorenzoni, the Procuratoria |
| The Rio Batario | Open until Ziani’s works | Filled in 1156: the filled ground `c1160-rio-batario-filled` | `batario=filled`, at San Marco | Associazione Piazza San Marco, di Lenardo et al., Italian Wikipedia |
| Torcello | Cathedral, campanile and Santa Fosca | The cathedral alone, as at c. 1100 | `torcello=cathedral-only`, at Torcello | Lorenzoni (1992, 2000) |

Each switch follows the c. 1120 pattern (`c1160Readings` in state.js): the readings fold into the one alternative-reading argument as the sites they leave out or the alternative they draw, which the site packets, the map style, the 3D meshes and the relief take. Each reading restores from a shared link, also when c. 1160 is compared with today, and each switch says which reading the scene shows. The houses keep off every reading’s sites.

## People at work

c. 1160 draws the people at work of c. 1120 ([record](../../data/people/c1160.json)) with the same activities and rules, the market-goers dated to 1160: gardeners, herders, porters at the market and people coming and going round it. No place they anchor to changes at c. 1160; the market rule’s reasoning adds the stalls of 1156. `node scripts/people.mjs c1160` places 1,389.

## What must not appear

No belfry, cornice or spire on the campanile; no Ziani palace, Procuratie, enlarged Piazza, filled Rio Batario (by default) or dock, columns or paving; no marble skin, raised domes or horses on San Marco; no Rialto bridge; no Arsenale; no patriarch’s palace, Ca’ Farsetti, Ca’ Loredan or domus a statio; no curved clay tile on any house; no houses on the Giudecca, at Santa Marta, on the San Gregorio palude or in north Cannaregio; no San Lazzaro, San Giorgio in Alga, Santa Maria degli Angeli, Sant’Adriano or Santi Biagio e Cataldo; no geometry at Old Metamauco and no village at New Malamocco; no disc or volume for Santa Scolastica, San Secondo, San Giacomo in Paludo or San Clemente; no moved market block and no new stall rows. [early-c1160-edition.test.js](../../../test/early-c1160-edition.test.js) checks each.

## Departures from the packet

- **Santa Ternita is a locator without a hamlet.** The model’s Olivolo tidal channel covers its parish core and its whole disc, so no volume can stand there and no ground is free for houses. The packet founds a hamlet there; the scene draws the church as a locator at its parish core and no hamlet.
- **Ca’ Farsetti is not switchable.** The packet keeps Dorigo’s identification of Ca’ Farsetti with the Dandolo house rebuilt in 1147–1156 as a switchable reading. The only model, the c. 1200 arcade record, carries roof D, which a detailed site may not carry after 900, and the packet itself doubts the identification, so the reading is described here and not drawn.
- **Extensions are groups of their own.** The packet says the seven other new discs extend the hamlet of the nearest c. 1120 church without saying how their households are counted. Each is drawn as a group of its own beside the hamlet it extends, at the working density of 14 per ha on the land of its disc that no c. 1120 disc covers.
- **New hamlets are counted against the c. 1120 discs.** c. 1120 measured a new hamlet’s ground outside the ground older nuclei hold out to their extent. At c. 1160 that ground covers almost every new disc, though the packet founds hamlets there, so a hamlet new at c. 1160 takes the land of its disc that no c. 1120 disc covers (`olderDiscs`).
- **The new discs fill tidal flats**, as the discs new at c. 1120 do; the packet’s rule names marsh only.
- **The Carità’s volume moves 1 m** from its locator to stand wholly on the model’s land.
- **The c. 1120 hamlets’ ground shifts slightly.** Each keeps its households, but the free ground the generator reports for five of them moves by up to 0.19 ha (Sant’Angelo 0.97 to 1.14 ha, San Maurizio 0.08 to 0.27 ha), since the nuclei placed before them lay out afresh with c. 1160’s masonry share and sites.
- **Santi Maria e Donato’s roof is C.** The c. 1200 record grades it D; at c. 1160 it is the low roof of the standing apse carried back, in reused Roman flanged tiles.

## Generator features added

All are read only from c. 1160’s own entries, so the outputs of the earlier editions are byte for byte as they were:

- Yielding hamlets are placed edition by edition in inheritance order, each edition’s on the ground none of the earlier passes holds (`introducedIn`), so the hamlets of c. 1120 claim their ground before the churches new at c. 1160.
- `yields.perHa`: a hamlet counts its households, two-level and masonry houses from the free ground of its disc; `olderDiscs` measures that ground outside the discs of the edition before; `archipelagoHouseholds.fromNuclei` sums the working value from the nuclei.
- Carried site evidence chains through the editions it builds on (src/early-sites.js).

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
- **The capella of 1151**: whether it was the bell chamber.
- **Population.** None is known for c. 1160.
