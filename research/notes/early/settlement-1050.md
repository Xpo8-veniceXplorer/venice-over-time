# Settlement at Rivoalto and in the lagoon, c. 1050

This note supplies the terrain, the conjectural settlement, the churches and the detailed sites of the c. 1050 edition, “The merchants of Rialto”. It builds on [settlement, c. 1000](settlement-1000.md), whose rules, houses, placement and water-and-yards block it keeps, and takes every parameter from the [c. 1050 packet](early-1050.md) ([data](../../data/early-1050.json)): the window, the 19 church discs, the households, the house shares, the Badoer house of 1038, the Gradenigo canal front of 1051, the landmarks and what must not appear. Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard). No picture or survey survives from c. 1050.

The owner’s rule holds as before: conjectural massing may show a documented settlement with footprint, height and roof at grade D, in a style that can be switched off, its position C or better where a record locates the nucleus. After 900 no attribute of a detailed site may be D.

## The window

c. 1050 shows the state the records document by July 1051. The latest record admitted is the Gradenigo division of July 1051; the first left out is the foundation of San Nicolò al Lido in 1053. Everything c. 1050 adds to c. 1000 rests on a record of 1009–1051: the Badoer division at San Stin of 24 April 1038, the masonry deeds of 1038 and 1048 and the Gradenigo division of 1051. The raised Torcello cathedral rests on Lorenzoni’s reading of the surviving church, not on a dated record, so it is switchable (see Readings).

## Files of its own

c. 1050 extends the generators of c. 1000 and keeps its inputs and outputs in files of its own, so that the outputs of c. 700 to c. 1160 stay byte for byte. [early-terrain-c1050.test.js](../../../test/early-terrain-c1050.test.js) pins their hashes.

- [archipelago_c1000.py](../../data/early-lagoon/archipelago_c1000.py) also writes [rivoalto-archipelago-c1050.json](../../data/early-lagoon/rivoalto-archipelago-c1050.json) from the c. 1000 ground; [build.py](../../data/early-lagoon/build.py) writes the c. 1050 terrain to [geometry-c1050.json](../../data/early-lagoon/geometry-c1050.json). `landforms.py` lets c. 1050 inherit every landform of c. 1000.
- The settlement entries are in [early-settlement-1050.json](../../data/early-settlement-1050.json), which `inherits` from c. 1000, not from c. 1100.
- The site records are in [early-c1050-sites.json](../../data/early-c1050-sites.json): the locators of the Rialto bank and the Torcello cathedral under works new at c. 1050, and the c. 1050 state of every record of c. 1000 or c. 1100 the edition draws. A record takes its c. 1050 evidence over its c. 1000 evidence.
- The people at work are in [c1050.json](../../data/people/c1050.json), the c. 1000 record for c. 1050.

## Terrain

- **Water.** The fit at the year 1050: low −0.93 m, working −0.68 m, high −0.44 m, 2 cm above c. 1000. At the low level the open lagoon reads as marsh, as at c. 1100.
- **The c. 1000 ground.** Every landform of c. 1000 stays at its height above the water, with the small square at San Marco, the Luprio salt pans and the San Giorgio mill lake.
- **Church discs.** A disc of 60 m round each of the packet’s 19 churches, on the centre of its c. 1100 disc, fills the archipelago’s marsh with made ground at +0.45 m, clear of the firm ground, the lakes, the canal, the San Gregorio marsh and the eight zones without houses that hold at c. 1050. They add 1.2 ha; the made ground grows from about 31.6 ha to 32.8 ha, all of it inside the made ground of c. 1100.
- **The small square** round the campanile base takes c. 1050 grades of its own: footprint, height and appearance C, from Lorenzoni’s square closing just west of the campanile, di Lenardo et al.’s Rio Batario, the level of the ducal ground the church and the tower’s base of 912 stand on, and no paving before Ziani (src/early-landscape.js, `terrain1050Grades`).
- **Held.** Hocquet’s salt pans at Castello before August 1046 stand at c. 1050 (date C) without a polygon, since he places them no closer than Castello.
- **Not yet.** No San Nicolò shore (1053–1063), no salt pans of 1106 in Castello, no Brenta mouth (1143).

## Households

No count exists for c. 1050. The c. 1000 densities stand, and only the two changes dated records locate are made: Rialto Nova loses the market ground of 1051 and keeps its c. 1000 density (65 households on 2.9 ha), and San Stin is new (6 households, 4–8). The Rialto archipelago draws 1,796 households (984–2,648), against 1,805 at c. 1000 and 1,916 at c. 1100; the lagoon 2,073 of 2,086 in all, against 2,082 at c. 1000, with Ammiana again holding 12 of its 25.

| Nucleus | c. 1000 | c. 1050 | Rule |
| --- | ---: | ---: | --- |
| Civitas strip | 450 | 450 | Unchanged |
| Rialto Nova and San Silvestro | 80 | 65 | Loses the market block of 1051 at its c. 1000 density |
| San Stin | — | 6 | The packet’s count: its 60 m disc’s free ground at 14 per ha; one household has the Badoer house |
| Every other nucleus | as drawn | unchanged | No record changes them between 1008 and 1051 |

## Houses

- **Type, upper floors and roofs** as at c. 1000: houses of 4.5–5.5 × 8–10 m with eaves of 2.0–2.8 m; 7.5% of the households in a two-level house of 5 × 9 m; reed thatch at 50° and shingle at 40°, no curved clay tile.
- **Masonry.** 3% of the households (2–5%), as the packet sets it, have a two-level *domus maior* of 8 × 15 m with eaves at 5.5 m, among the two-level houses, walled in reused Roman brick only: the atlas’s altinella brick starts in 1100. Masonry first appears in deeds in 1038 and 1048.
- **The Badoer house of 1038.** San Stin’s six households would round to no two-level or masonry house, so the hamlet sets its own counts (elite 1, masonry 1): one household has a masonry *domus maior* with an upper floor (position C, form D). The deed’s walls, arch, portico, vault, heated rooms, boathouse and court with a well go in the record (`fixedBuildings`), not the model.
- **Drawn.** 2,073 houses, 157 (7.6%) with an upper floor and 62 (3.0%) masonry; 4,023 buildings in all, against 4,043 at c. 1000, and 1,108 landings. Every house and shed stands wholly on firm ground at the working level.

## The Rialto bank in July 1051

The Gradenigo canal front of 1051 stands as c. 1100 and c. 1120 draw it: ten timber stalls of 2.6 × 3.85 m with an upper floor, eaves at 5.2 m, under shingle at 40°, side by side on the bank of the Grand Canal from the mouth of the rio of San Giovanni Confessore, each front at least 0.5 m behind the modelled bank, with no house, landing or boat between them and the water (position, footprint, height, roof, appearance and colour C, date B). The market block of c. 1100 is the market ground: open, unpaved settled ground with no house on it (position and footprint C, appearance C, date B). Locators mark the stalls of the Aurio heirs behind the front, the butchers’ stalls with their empty ground at the north end, and Pietro Gradenigo’s garden beside the Aurio stalls (position C, footprint N, date B): the deed gives neither their number nor their size. The four rows of 124 stalls of c. 1100, which follow the Aurio gift of 1097, are not drawn. The forum of 942–959 is a locator on the San Bartolomeo bank, as at c. 1100, and the houses keep off the 40 × 50 m drawn for it at c. 1000.

## Churches and the detailed sites

The scene draws the 22 churches the packet marks yes, yes (C) or probable, without the held Santo Stefano di Murano: the 19 churches of c. 1000, Santa Maria di Murano, San Stin and San Giovanni Elemosinario, each with a c. 1050 note. San Stin is dated by the Badoer division of 1038 and San Giovanni Elemosinario by the Gradenigo division of 1051 (date B each); both are the generic church of 13 × 18 m and 7 m of c. 1100 on the axis of their 1808 parcels. San Paternian stays a locator.

**The ducal centre** carries no D, as at c. 1000: the first San Marco in Dorigo’s plan with its atrium, the castle, its towers and hall as plans on the ground (height and roof N), and the campanile base only, 12 m square, without height or roof. The Procuratoria’s chronology records nothing at San Marco between 978 and 1063.

**Torcello**: the Orseolo cathedral begun in 1008, raised with two side apses and a finished crypt by about the middle of the century (Lorenzoni), in the form drawn at c. 1100, every attribute C, roofed in reused Roman flanged tiles. No campanile and no Santa Fosca. **Murano**: Santa Maria of 999 as at c. 1000.

## Readings

| Reading | Default | Alternative | Link | Sources |
| --- | --- | --- | --- | --- |
| The raising of the Torcello cathedral | The raised church by about 1050 | The works run past 1050: the scene draws only the church’s plan on the ground, `c1050-torcello-cathedral-works`, without height or roof (N) | `cathedral=works`, at Torcello | Lorenzoni, John the Deacon |

The switch follows the c. 1160 pattern (`c1050Readings` in state.js): the reading folds into the edition’s alternative-reading argument as the site it leaves out and the alternative it draws, which the site packets, the map style, the 3D meshes and the relief take. It restores from a shared link, also when c. 1050 is compared with today, and the Torcello card says which reading the scene shows.

## People at work

c. 1050 draws the people at work of c. 1000 ([record](../../data/people/c1050.json)): gardeners and herders at the gardens and pens of the conjectural settlement, and, from [island-people.json](../../data/island-people.json), the carriers at the Torcello quay (700–1120). `node scripts/people.mjs c1050` places 1,126, against 1,129 at c. 1000. A carrier at a landing who starts on dry ground keeps to it ([people.mjs](../../../scripts/people.mjs)); the people of every other edition are unchanged.

## What must not appear

No Contarini church, low brick dome, marble skin or horses; no bell chamber or campanile height; no larger square; no Rialto bridge, mint, San Giacomo, public stall row or four rows of 124 stalls, and no house in the market block; no curved clay tile, altinella brick or marble; no patriarch’s *domus maior* (1070), no San Benetto house (1069) or hamlet; no San Nicolò al Lido or its shore; no Torcello campanile or Santa Fosca; no pievi or churches at Burano or Mazzorbo; no San Salvatore di Murano; no Arsenale and no salt pans of 1106; no San Giovanni Elemosinario bell tower; no *confinia* named. [early-c1050-edition.test.js](../../../test/early-c1050-edition.test.js) checks each.

## Departures from the packet

- **The Gradenigo front stands on the bank, as at c. 1100 and c. 1120.** The packet proposes one row inside the market block (`rowsM`, `maxStalls`, `startAt`, `facing` on a market `rialto-market`). Since #449 c. 1100 and c. 1120 draw the same front on the bank of the Grand Canal from the rio’s mouth (`market.bank`, nucleus `gradenigo-canal-front`), so c. 1050 takes that entry, and the front stands in the same place at all three dates.
- **The Rialto Nova entry drops its `exclusions` list.** The market block is a site of c. 1050, and every site keeps the houses off, so the generator needs no list on the nucleus.
- **The Badoer house is drawn by the hamlet’s own counts.** The packet’s `fixedBuildings` entry records the deed; the generator draws the house from San Stin’s `elite` 1 and its new per-nucleus `masonry` 1.
- **The Torcello raising is switchable.** The packet takes the finished form as the best-supported reading and keeps the works running past 1050 as a contested reading; the scene offers it as the alternative.
- **Later land and firm ground.** c. 1050 also keeps every house, landing and plot off the later land of medieval-edges.json, as the packet’s list of absent ground asks and c. 1120 does, and every house and shed off the slivers of marsh and flat between land cells, as c. 1160 does.
- **The small square is C.** c. 1000 grades its footprint, height and appearance D; on a detailed site after 900 c. 1050 gives them cited C inferences, as c. 1160 does.
- **The campanile base’s note.** The c. 1000 note says a patch of ground over the tidal basin holds the base; since #449 the small square does, so the c. 1050 note leaves that sentence out.
- **Method and source ids.** The settlement cites this note as its method, where the packet’s parameters name the packet’s own note, which becomes a source. The packet’s `archipelago-c1000`, `early-settlement` and `period-appearance` ids are given as the settlement file’s `lagoon-c1050` and `early-1050`.
- **A place history moves a year.** The 11th-century entry for the Torcello campanile in place-histories.json, dated 1050 only as the middle of the century, moves to 1051 so that the c. 1050 card entry keeps its year.

## Generator features added

All are read only from c. 1050’s own entries, so the outputs of the other editions are byte for byte as they were:

- A nucleus entry may give its own `masonry` count, as it gives its own `elite` (scripts/early-settlement.mjs).
- c. 1050 carries a record over its c. 1000 evidence (`carriedBase` in src/early-sites.js), and its reading hides the sites it lists, as c. 1160’s do.
- A carrier at a landing who starts on dry ground does not walk onto the marsh (scripts/people.mjs); no other edition’s people change.

## Regenerating

```sh
node scripts/early-sea-levels.mjs
uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/archipelago_c1000.py
uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/build.py
node scripts/early-settlement.mjs
node scripts/people.mjs c1050
```

## Gaps

- **Population.** No count exists for c. 1050.
- **The Rialto bank.** How deep the Gradenigo strips ran, where the rio of San Giovanni met the canal, and how many stalls the Aurio heirs and the butchers held.
- **The end of the Torcello works.** A structural or archaeological date for the raising.
- **The salt pans at Castello before 1046.** Where they lay.
