# Settlement at Rivoalto and in the lagoon, c. 1120

This note supplies the terrain, the conjectural settlement, the churches and the detailed sites of the c. 1120 edition, “After the great fires”. It builds on [settlement, c. 1100](settlement-1100.md), whose rules, houses, placement and market it keeps, and takes every parameter from the [c. 1120 packet](early-1120.md) ([data](../../data/early-1120.json)): the parishes and their c. 1120 status, the 48 selected church discs, the households rule, the ordinary houses table, the terrain changes, the fires and what must not appear. The Gradenigo canal front of 1051 comes from the [c. 1050 packet](early-1050.md) ([data](../../data/early-1050.json)). Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard). No picture or survey survives from c. 1120.

The owner’s rule holds as before: conjectural massing may show a documented settlement with footprint, height and roof at grade D, in a style that can be switched off, its position C or better where a record locates the nucleus. After 900 no attribute of a detailed site may be D.

## Files of its own

c. 1120 extends the generators of c. 1100 and keeps its inputs and outputs in files of its own, so that the c. 700, c. 840, c. 1000 and c. 1100 outputs stay byte for byte. [early-terrain-c1120.test.js](../../../test/early-terrain-c1120.test.js) pins their hashes.

- [archipelago_c1000.py](../../data/early-lagoon/archipelago_c1000.py) also writes [rivoalto-archipelago-c1120.json](../../data/early-lagoon/rivoalto-archipelago-c1120.json); [build.py](../../data/early-lagoon/build.py) writes the c. 1120 terrain to [geometry-c1120.json](../../data/early-lagoon/geometry-c1120.json). `landforms.py` lets c. 1120 inherit every landform of c. 1100, which inherits those of c. 1000.
- The settlement entries of c. 1120 are in [early-settlement-1120.json](../../data/early-settlement-1120.json). It names c. 1100 as the edition it `inherits` from: [early-settlement.mjs](../../../scripts/early-settlement.mjs) reads the c. 1100 file first and gives c. 1120 every c. 1100 parameter, nucleus entry and water-and-yards entry it does not give itself. c. 1160 can build on c. 1120 the same way.
- The c. 1120 site records, and the state at c. 1120 of each record of c. 1000, c. 1100 or c. 1200 that the edition draws, are in [early-c1120-sites.json](../../data/early-c1120-sites.json). A record listed there takes its c. 1120 evidence over its c. 1100 evidence, so the castle keeps the plans c. 1100 clipped round the Contarini church.

## Terrain

- **Water.** The same fit at the year 1120: low −0.91 m, working −0.65 m, high −0.40 m. The low water lies 0.26 m below working water, so the open flats of the lagoon, 0.26 m below working water, read as marsh at low water, as at c. 1100.
- **The c. 1100 ground.** Every landform of c. 1100 stays at its height above the water.
- **Church discs.** The 48 discs of `builtGround.c1120.parts[church-discs].selectedIds`, 80 m round each locator the packet gives. The 28 discs of c. 1100 include San Salvatore di Murano and San Samuele. The 20 new discs fill the archipelago’s marsh with made ground at +0.45 m, as at c. 1100, and also the tidal flats inside the later town, since four still stand on the flats after the five earlier estimates (see Departures). They keep off the firm ground, the lakes, the canal, the San Gregorio marsh, the five zones without houses of c. 1100 and the 2002 survey’s channels, and they fill nothing at Murano or San Servolo. The model combines the discs carried back to c. 1100 with the 20 new ones before intersecting the later town. Around San Samuele this includes about 38 m² of additional slivers before the terrain partition. The mapped made ground grows from 40.88 to 52.69 ha.
- **Rio Batario.** Before Ziani’s enlargement of 1172–78, the rio crossed the later Piazza west of the campanile. Where the San Geminiano and San Basso discs would meet, we keep a strip 16 m wide clear of new fill through the north bend of the c. 1100 gap. The earlier banks still narrow it. This follows the [8–20 m comparison for secondary canals](pre1000/land-and-water-use.md#4-canal-widths-and-bank-forms-for-the-model). Both the course and the width are conjectural (D). The gap retains the earlier tidal-flat classification at working water. No measurement establishes its bed level.
- **Salt pans.** The Luprio complex is gone soon after 1107 (Hocquet), and its ground is the flats and marsh of c. 840 again. One complex of 1106, `castello-salt-pans`, lies between the rio dell’Arsenal and the canal of San Pietro, taken as Hocquet’s rio di Castello: 380 × 320 m (12.2 ha, the Luprio complex’s size) on the flats between the Olivolo channel, the later rio dell’Arsenal, and that canal, laid along the channel, clear of the San Pietro di Castello disc. Position C, footprint D, date C. The salt pans of Castello before 1046 stay present with their geometry held: no place is known for them.
- **Unchanged.** No change at Metamauco, which is unlocated; no Brenta mouth at Fusina before 1143; the Lido shore at San Nicolò, Torcello and Murano as at c. 1100.

Positions are C where a text, parish or church places the ground; outlines, areas and heights are D.

## Households

The model draws 2,047 households in the Rialto archipelago, against 1,926 at c. 1100. Across the lagoon it draws 2,327, against 2,206. These are conjectural counts (D). The fire accounts give no population figures.

The established groups retain their households, including 55 at Rialto Nova beside the shops on the canal. The model then assigns 14 households per available hectare around the following 14 churches. Six groups replace provisional estimates for c. 1100 at San Barnaba, San Basilio, Angelo Raffaele, San Trovaso, San Vidal and San Samuele. At the first five the church models take the place of the open cores reserved in the earlier edition. San Samuele already has a church in the earlier edition. No house is counted in both groups at the same date.

| Hamlet | Households | Free disc ground | Record |
| --- | ---: | ---: | --- |
| Sant’Angelo | 14 | 0.97 ha | Burned 5 April 1106 |
| San Maurizio | 1 | 0.08 ha | Burned 5 April 1106 |
| San Vidal | 18 | 1.32 ha | Burned 5 April 1106 |
| San Samuele | 11 | 0.75 ha | Burned 5 April 1106 |
| Sant’Agnese | 4 | 0.31 ha | Burned 5 April 1106 |
| San Trovaso | 28 | 2.00 ha | Burned 5 April 1106 |
| San Barnaba | 16 | 1.17 ha | Burned 5 April 1106 |
| San Basilio | 25 | 1.80 ha | Burned 5 April 1106 |
| Angelo Raffaele | 27 | 1.96 ha | Burned 5 April 1106 |
| San Nicolò dei Mendicoli | 25 | 1.75 ha | Burned 5 April 1106 (identification C) |
| San Paternian | 18 | 1.29 ha | Burned 5 April 1106 (Dandolo) |
| Santa Croce di Luprio | 16 | 1.14 ha | Given to the Cluniacs in 1109 |
| San Tomà | 8 | 0.54 ha | Deed of March 1121 |
| San Salvatore di Murano | 3 | 0.21 ha | Built before 1068 |

San Provolo, San Basso, San Marcuola and San Lio get no hamlet: San Zaccaria, the civitas, Ca’ Vendramin and the hamlets round them hold all the land of their discs. San Geminiano and San Salvador already anchor the civitas and the Rialto rise. San Cipriano and San Servolo have no houses, as the packet says, and nor do New Malamocco, the market block or the vineyard. Torcello, Murano and Ammiana keep their households of c. 1100, but most of their buildings stand elsewhere than at c. 1100 (see Departures).

## Houses

- **Type, upper floors and roofs** as at c. 1100: houses of 4.5–5 × 8–10 m with eaves at 2.6–3.0 m; 10% of the households in a two-level house with eaves at 5.5 m; reed thatch at 50° and shingle at 40°, no curved clay tile.
- **Masonry.** 5% of the households (3–8%) have a masonry house, a domus maior of 8 × 15 m with walls of reused Roman brick and altinella brick in turn. At c. 1120 each stands in the first row on the bank, its timber buildings behind it on the plot, as the deed of July 1115 at San Zulian describes a stone house with a stone upper building on the bank beside timber and stone buildings (placement C). A nucleus with no first-row slot, Murano, whose houses stand in inland rows, places its masonry houses by the rule of c. 1100, in any of its slots: five, as at c. 1100. Where a nucleus's first row has no slot left for a domus maior, as in the civitas, the household has a timber two-level house and the next two-level house is masonry instead, so the drawn share is 4.8%.
- **Drawn.** 2,327 houses, of which 10.1% have an upper floor and 111 (4.8%) are masonry, 106 of them in the first row and Murano's five in its inland rows; 4,667 buildings in all, against 4,419 at c. 1100, and 1,349 landings.

## The Rialto market and the Gradenigo canal front

The market block of c. 1100 (`rialto-market-block`, position C, footprint C, date B) keeps its four rows of one-storey timber stalls, all 124 where c. 1100 draws them. Each stall takes its size, height, roof and timber from the deeds (C); the rows and their number are conjectural (D); and its colour is that of weathered timber and shingle, inferred from those materials (C).

The Gradenigo canal front of July 1051 stands on the bank of the Grand Canal at the north end of the market block, “supra canale de rivoalto” as the deed has it: one row of ten stalls of 2.6 × 3.85 m with a timber upper floor (two storeys, eaves at 5.2 m), timber walls and a shingle roof at 40°, as the c. 1050 packet defines them.

- **Where the row starts.** The deed puts Pietro Gradenigo’s three shares against the rio of San Giovanni Confessore, one end on the canal, with 58½ feet on the canal, and Gradonico’s share of 19½ feet beyond them. Dorigo has the rio close his first market quadrangle, which the market block follows; Agazzi has it turn north to the Grand Canal; either way it met the canal at the north end of the market ground ([c. 1050 note](early-1050.md#the-rialto-bank-in-july-1051)). The terrain draws no rio, so the row starts on the modelled bank where the block’s north-west side, carried on past its north corner, meets the Grand Canal: the nearest point of the bank to the rio’s mouth in Dorigo’s reading, which the block follows. From there it runs south-east along the bank, Pietro’s 58½ feet (20.3 m) and then Gradonico’s 19½ feet. Position C, with this reasoning in both languages on the record (`bank.mouth`).
- **How it stands.** The ten stalls stand side by side in one straight row, in the direction of the bank between the row’s ends, so that neighbours touch and never overlap; the row stands back so that no stall’s front comes within half a metre of the bank, and the fronts lie 0.5–1.3 m from it, the bank being slightly hollow there. The generator claims each stall and the water to 6 m beyond the bank, so no house, landing, plot, boat or ship stands between the row and the canal.
- **Grades.** Position, footprint, height, roof and appearance C and date B, from the deed of 1051; its colour is inferred from weathered timber and shingle (C). The row makes 134 stalls with the market’s 124. Ten stalls of 2.6 m make 26 m of the deed’s 78 feet, 27.1 m.

## Open ground and the edge of the town

- **The San Silvestro vineyard and the forum** stay open, as at c. 1100.
- **The mint** (`rialto-mint`), recorded in September 1112 by the old forum, is a locator on the San Bartolomeo bank at the foot of the later bridge, where the bridge left the riva della moneta: position C, footprint N, date B (the deed read through Dorigo).
- **No continuous strip from Rialto to San Marco.** No chain of buildings each within 25 m of the next joins the civitas and San Zulian to the Rialto rise and the market. The nearest buildings of the two, at San Zulian and the Rialto rise, stand 32 m apart, centre to centre (30 m at c. 1100).
- **The zones without houses** are the five discs of c. 1100: north Cannaregio, west Dorsoduro, the San Gregorio marsh, east Castello and the Giudecca.

## Churches and the detailed sites

The scene draws all 48 churches the packet selects, each with its fire date, if any, in its record. The volume of a church burned in 1106 or 1117 marks its presence, not an intact building: no ruin, scorch or rebuilt form is drawn.

| Church | How drawn | Date |
| --- | --- | --- |
| San Marco | The Contarini church and its west narthex, a detailed site (below) | B |
| Churches of c. 1000 and c. 1100 | As at c. 1100, with a c. 1120 note and fire date | B where a record of 1120 or earlier names them, else C |
| San Provolo, San Geminiano, Sant’Angelo, San Maurizio, San Vidal, Sant’Agnese, San Trovaso, San Barnaba, San Basilio, Angelo Raffaele, San Marcuola | Generic church at the parish core or the 1808 church parcel’s centroid, on the parcel’s axis; San Geminiano, which has no 1808 parcel, laid east–west | B (the fires of 1106 and 1117) |
| San Nicolò dei Mendicoli | Generic church at its parish core | C (identification) |
| San Paternian | Generic church on its 1808 parcel, a locator until c. 1100 | C (Dandolo only) |
| San Lio, San Salvador, Santa Croce di Luprio, San Tomà | Generic church on its parcel or parish core | C |
| San Cipriano and San Salvatore di Murano | Generic church at the street locator that keeps its name, laid east–west | C |
| San Basso | A locator on its 1808 parcel (see Departures) | B |

The generic church is the 13 × 18 m volume of c. 1000, 7 m high: position and footprint C, height, roof and appearance D, as these churches are not detailed sites. Santa Scolastica, San Secondo and San Giacomo in Paludo stay held, and Santa Maria della Carità is absent.

**The ducal centre is a detailed site** and carries no D:

- **The Contarini church**, dedicated on 8 October 1094 (the annals; date B), drawn as at c. 1100. The fire of 5 April 1106 burned some part of it with the palace (Dandolo), and it was in use again; no record dates a change of form.
- **The west narthex** of the c. 1200 edition (`ducal-basilica-west`) in bare brick, without marble or bronze: position, footprint, height and roof C carried back from the surviving basilica, appearance C from Lorenzoni’s exposed brick, date C from Dandolo’s burial of Doge Vitale Michiel *in atrio ducalis capele* in 1102. The reading without a narthex, as at c. 1100, is the switchable alternative (see Contested readings).
- **The old castle** as at c. 1100: plans without height (height and roof N). The annals have the fire of 5 April 1106 burn San Marco with the doge’s palace, and Dandolo has Henry V lodge in the palace in 1116; that the hall of c. 1100 survived the fire is inferred (date C).
- **The campanile** is the shaft’s base only, height and roof N. Its reused Roman brick and stone are inferred from the Procuratoria and Dorigo, as at c. 1000 and c. 1100 (appearance C); the plan’s brick tint is not a recorded colour. On the relief the campanile and Santa Fosca at Torcello are drawn whole by their meshes, walls and roof together, on the ground of the zoom 14 relief, which alone levels a terrace under them, as under every scene model. The map extrudes no part of them, so the shaft and its roof share one ground height at every zoom (`towerMeshVolumes`); c. 1200, which has no relief, keeps their extruded shafts.
- **The small square** round the campanile base, in front of the Contarini church, takes the cited C grades c. 1160 gives it (corrections B): footprint C from Lorenzoni and the Batario crossing about 60 m from the basilica (di Lenardo et al., §3.1) round the 12 m base of 912 (Procuratoria), height C at the level of the ducal ground the basilica of 1094 and the tower stand on, and appearance C as trodden earth, since no source dates paving before Ziani’s works. It was D for footprint, height and appearance before, on a detailed site after 900.

**Burano and Mazzorbo.** Both island locators keep the [1064 evidence](../registers/answers-2026-12-14-early-lagoon.md#northern-lagoon-reg-1064-privilege). The privilege attributed to Paschal II repeats the list. Besta dates it to 1106, with doubts over its authenticity. [Castagnetti, n. 33](https://www.treccani.it/enciclopedia/insediamenti-e-populi_(Storia-di-Venezia)/), adds an independent reference to Mazzorbo in Henry V’s privilege of 22 May 1111. The island points still locate no church buildings or houses.

**Torcello** shows the Orseolo cathedral as at c. 1100, and the campanile and Santa Fosca in their c. 1200 forms and grades (all C), their roofs in reused Roman flanged tiles instead of curved tiles. The traditional 12th-century date for Santa Fosca, which leaves it out, is the switchable alternative (see Contested readings). **San Nicolò al Lido** and **Santa Maria di Murano** are drawn as at c. 1100. San Nicolò, in every edition that draws it, has no contact-shadow line: offset along the short segments of its apses, the line folded into dark streaks in the flat view. The ground the cathedral stands on, `torcello-cathedral-ground`, takes cited C grades since corrections B, as at c. 1050: raised occupation ground over the fifth-century walls under the portico (Housley, Ammerman and McClennen), the outline of the complex with the first baptistery’s remains (Calaon) and the site of the Santa Fosca of 1011 (Corner), and its modelled level, +0.24 m ZMPS or 0.89 m above the working water, as the model’s schematic setting of that ground beside their rule that floors stood at least 1 m above the mean sea (height C).

## What must not appear

No burned-area outline, ruin or rebuilt form, and no burned San Pietro di Castello; no geometry for old Metamauco and no houses at New Malamocco; no Arsenale; no height, bell chamber or spire on the campanile; no marble skin, raised domes or horses on San Marco and no marble or bronze on its narthex; no curved clay tile on any building; no Santa Maria della Carità; no Rialto bridge; no Luprio salt pans; no foundations after 1120; no Brenta mouth at Fusina; no San Nicolò tower and no volume for Santa Scolastica; no house in the market block, the vineyard, the zones without houses, a lake, a salt pan or a mill lake; no house, landing, plot, boat or ship on the later land of the medieval edges (`laterLand`), such as the water before the Arsenale dry docks; and nothing between the Gradenigo row and the canal. [early-c1120-edition.test.js](../../../test/early-c1120-edition.test.js) checks each.

## Departures from the packet

- **The new discs fill tidal flats.** The packet’s disc rule, as at c. 1100, fills only the archipelago’s marsh. Four further churches (Sant’Angelo, San Maurizio, San Nicolò dei Mendicoli and Santa Croce di Luprio) stand on the earlier model’s tidal flats, where that rule would leave them in the water without the houses the fire notices put beside them. The 20 new discs and the two carried back to c. 1100 can also fill the flats inside the later town (`laterTown` of the c. 840 archipelago). The model excludes the Grand Canal, lakes and other channels. Together the discs add about 11.8 ha beyond c. 1100. The earlier edition already includes six provisional neighbourhoods inferred from the fire of 1106.
- **The zones without houses of c. 1000 lapse where the new hamlets stand.** At c. 1100 the broad polygon for west Dorsoduro already gives way to the 300 m western exclusion disc, allowing San Basilio and Angelo Raffaele. At c. 1120 the Luprio–Dorsoduro marsh and the Frari–San Tomà ponds also lose their broad exclusions (`lapsedZones`). The five exclusion discs remain in force.
- **San Basso is a locator.** Its 1808 parcel lies a few metres from the Contarini church’s north flank, on ground the model draws 0.45 m lower than the ducal ground; the relief cannot set a volume there level with its own ground without lifting it onto the basilica’s terrace, so it is a locator, as San Paternian was at c. 1100.
- **San Geminiano has no earlier volume.** The packet says San Geminiano was drawn as a church from c. 1000; it was a settlement anchor only, so c. 1120 adds its volume.
- **New hamlets only on free ground.** The packet’s rule, read with “Each c. 1100 nucleus keeps its households”, gives the new hamlets only the disc land no older nucleus holds, so four new churches get none, and the archipelago draws 2,047 households rather than the larger figure the full discs would give.
- **The canal front** is 26 m, ten stalls of 2.6 m, not the 27 m the packet rounds the deed’s 78 feet to.
- **The canal front stands on the bank.** The c. 1050 packet runs the row along the block’s side nearer the canal (`marketCanalFront`), which the model draws 27–36 m from the Grand Canal, with the bank in between. The deed puts the stalls on the canal, so the row stands on the modelled bank, from the mouth of the rio of San Giovanni, where the deed puts Pietro Gradenigo’s shares. The terrain draws no rio, so the mouth is the point of the bank where the line of the block’s north-west side meets the canal, as Dorigo’s reading of the rio closing his quadrangle puts it; Agazzi’s reading would put it further north-west, towards the later Beccarie. The market’s rows keep all their stalls.
- **The northern nuclei move.** Torcello, Murano and Ammiana keep their households, but not their buildings’ places of c. 1100. The generator draws each house’s size from its id, which names the edition, so every edition lays its nuclei out afresh; at Murano the church of San Cipriano is also a new site the houses keep off (the campanile and Santa Fosca at Torcello and San Salvatore at Murano have stood since c. 1100, by corrections B), and Torcello’s masonry houses move to its first row. Of the c. 1120 buildings, 110 of Torcello’s 318, 88 of Murano’s 210 and 13 of Ammiana’s 23 have the same footprint as at c. 1100.
- **Generic church grades at Murano.** The packet grades the footprints of San Cipriano and San Salvatore di Murano D; the scene grades them C, as c. 1100 grades every generic church, from the measured churches of Equilo that give the 13 × 18 m volume. The packet makes Santa Maria di Murano’s status at c. 1120 probable (date C); the scene keeps the date B of the charter of February 999, as c. 1100 does, and its record cites Rando for the papal privilege of 1106.

## People at work

The [c. 1120 record](../../data/people/c1120.json) uses the same activities and rules as [c. 1100](../city/people-at-work.md). The generator places 1,386 people across the lagoon. It shows 1,071 gardeners and 240 herders on the settlement plots, plus 17 porters and 58 marketgoers at Rialto. The gardeners and herders disappear when the conjectural settlement is switched off. These figures illustrate activity. The sources supply no headcount.

## Contested readings

The packet keeps two contested readings, and both switch, as the plan’s rule that contested readings stay switchable asks. The default follows the best-supported reading, and each switch, in the readings of the place where its site stands, cites the sources of both readings in English and Italian:

| Reading | Default | Alternative | Link | Sources |
| --- | --- | --- | --- | --- |
| San Marco’s west narthex | The bare brick narthex of c. 1200 (date C) | No narthex, as at c. 1100: the footprint leaves the flat view and its façade the 3D scene | `narthex=absent`, at San Marco | Dandolo (the atrium of 1102), Lorenzoni, the Procuratoria’s façade remains |
| Santa Fosca at Torcello | In the Orseolo works, drawn at c. 1120 (Lorenzoni; date C) | The traditional 12th-century date, which no source read in the atlas supports: Santa Fosca absent | `fosca=later`, at Torcello | Lorenzoni (1992), Lorenzoni, “Venezia”, Enciclopedia dell’Arte Medievale (2000) |

The atlas’s site packets take one alternative reading per edition (`alternativeReading` in state.js): the Ca’ Loredan arcades at c. 1200, the timber houses at c. 540. c. 1120 extends it as little as it can: each reading has a URL parameter of its own, and `alternativeReading` folds the chosen ones into that one argument as the list of the sites they leave out, which the site packets, the map style, the 3D meshes and the relief already take. Both readings restore from a shared link, also when c. 1120 is compared with today. The houses keep off both sites in either reading; in the alternative their ground is left open.

## Generator features added

The c. 1120 edition inherits the Gradenigo frontage from c. 1100. Both editions use the placement rules for church discs and exclusions. Each edition has its own inputs and generates its own settlement file.

- `inherits` on an edition file (early-settlement.mjs).
- `bank` on a market (placeBankStalls): one straight row of stalls along the bank of a water zone from the mouth of the rio at one corner of its block (`bank.mouth`), side by side and touching, each front behind the bank and facing the water; the stalls and the water before them are claimed before the houses are placed, and the group is marked `on_bank`. `stall.storeys` gives the stalls an upper floor.
- `masonry.atBank`: a masonry house takes a first-row slot, or, in a nucleus without one, any slot, as at c. 1100.
- `laterLand`: the later-land zones of `medieval-edges.json` join the exclusions.
- A nucleus measured on a disc keeps the middle of each building within the disc and off the ground older nuclei hold.
- `yields` on a nucleus entry: the nucleus is placed after the others on the ground they do not hold, within its disc (`heldGround`), and its free disc ground is reported.
- `lapsedZones`: shared zones of c. 1000 an edition lets lapse.
- The corners as the output rounds them are tested for marsh at high water.

## Regenerating

```sh
node scripts/early-sea-levels.mjs
uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/archipelago_c1000.py
uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/build.py
node scripts/early-settlement.mjs
node scripts/people.mjs c1120
```

## Gaps

- **The extent of the fires.** No deed of 1106–1120 read describes burned or rebuilt plots, so the hamlets keep the households of c. 1100.
- **The flats under the new churches.** No record dates the fill under the churches of west Dorsoduro and the San Marco bend; the discs’ made ground on the flats is D.
- **The salt pan of 1106.** Its extent, and which rio Hocquet’s source calls the rio di Castello.
- **Population.** None is known for c. 1120.
- **Later land at c. 1000 and c. 1100.** Those editions do not apply the later-land exclusion and, byte for byte as they stand, draw a few Olivolo houses, landings, boats and ships on the water before the Arsenale dry docks (`bake-arsenale-before-dry-docks`): 5 buildings and 4 landings at c. 1000, 9 buildings and 9 landings at c. 1100.
- **The parishes marked unknown**, and the documents behind Corner’s dates for San Cipriano, San Servolo and the Carità.
