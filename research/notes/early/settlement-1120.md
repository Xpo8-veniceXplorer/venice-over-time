# Settlement at Rivoalto and in the lagoon, c. 1120

This note supplies the terrain, the conjectural settlement, the churches and the detailed sites of the c. 1120 edition, “After the great fires”. It builds on [settlement, c. 1100](settlement-1100.md), whose rules, houses, placement and market it keeps, and takes every parameter from the [c. 1120 packet](early-1120.md) ([data](../../data/early-1120.json)): the parishes and their c. 1120 status, the 52 selected church discs, the households rule, the ordinary houses table, the terrain changes, the fires and what must not appear. The Gradenigo canal front of 1051 comes from the [c. 1050 packet](early-1050.md) ([data](../../data/early-1050.json)). Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard). No picture or survey survives from c. 1120.

The owner’s rule holds as before: conjectural massing may show a documented settlement with footprint, height and roof at grade D, in a style that can be switched off, its position C or better where a record locates the nucleus. After 900 no attribute of a detailed site may be D.

## Files of its own

c. 1120 extends the generators of c. 1100 and keeps its inputs and outputs in files of its own, so that the c. 700, c. 840, c. 1000 and c. 1100 outputs stay byte for byte. [early-terrain-c1120.test.js](../../../test/early-terrain-c1120.test.js) pins their hashes.

- [archipelago_c1000.py](../../data/early-lagoon/archipelago_c1000.py) also writes [rivoalto-archipelago-c1120.json](../../data/early-lagoon/rivoalto-archipelago-c1120.json); [build.py](../../data/early-lagoon/build.py) writes the c. 1120 terrain to [geometry-c1120.json](../../data/early-lagoon/geometry-c1120.json). `landforms.py` lets c. 1120 inherit every landform of c. 1100, which inherits those of c. 1000.
- The settlement entries of c. 1120 are in [early-settlement-1120.json](../../data/early-settlement-1120.json). It names c. 1100 as the edition it `inherits` from: [early-settlement.mjs](../../../scripts/early-settlement.mjs) reads the c. 1100 file first and gives c. 1120 every c. 1100 parameter, nucleus entry and water-and-yards entry it does not give itself. c. 1160 can build on c. 1120 the same way.
- The c. 1120 site records, and the state at c. 1120 of each record of c. 1000, c. 1100 or c. 1200 that the edition draws, are in [early-c1120-sites.json](../../data/early-c1120-sites.json). A record listed there takes its c. 1120 evidence over its c. 1100 evidence, so the castle keeps the plans c. 1100 clipped round the Contarini church.

The [settlement output](../../data/early-settlement-c1120.geojson) uses all 52 church discs, the revised San Zaccaria volume and the [placement rules](#houses) below. The ground areas measure the reconstruction. No survey of these plots survives.

## Terrain

- **Water.** The same fit at the year 1120: low −0.94 m ZMPS (relative to 1897 mean sea level at Punta della Salute), working −0.69 m, high −0.44 m. The open flats lie 0.25 m below working water, at −0.94 m ZMPS. That is exactly the low level, where they read as marsh, as at c. 1100.
- **The c. 1100 ground.** Every landform of c. 1100 stays at its height above the water.
- **Church discs.** The 52 discs of `builtGround.c1120.parts[church-discs].selectedIds`, 80 m round each locator the packet gives. Of these, 47 also belong to c. 1100, Sant’Aponal among them, and five are new: San Lio, San Giacomo dall’Orio, Santa Croce di Luprio, San Cipriano di Murano and San Servolo. San Servolo’s church already stands at c. 1100 and gains only a disc. Twenty of the 47 were first assessed for this edition and are now [carried back to c. 1100](early-1120.md#the-edge-of-built-ground). The five new discs and the 20 carried back fill the archipelago’s marsh with made ground at +0.45 m, as at c. 1100, and also the tidal flats inside the later town (see Departures). They keep off the firm ground, the lakes, the canal, the San Gregorio marsh, the five zones without houses of c. 1100 and the 2002 survey’s channels, and they fill nothing at Murano or San Servolo. The model joins all 25 before intersecting the later town, so it also fills the flats left in the carried discs, among them Sant’Angelo, San Maurizio, San Trovaso, San Tomà and Sant’Agnese. Moving a church between the two groups does not change this fill. Sant’Aponal’s disc adds ground only where it meets marsh. San Teodoro’s disc keeps its ground although no church is drawn. Together the discs add 4.45 ha before the terrain partition. After it, made ground grows from 51.23 ha at c. 1100 to 55.55 ha and marsh islands shrink from 67.47 to 66.39 ha.
- **Rio Batario.** The rio stays open until Ziani’s works of 1172–78. Its course across the later Piazza follows the axis reconstructed by di Lenardo et al. ([2025, fig. 1](https://doi.org/10.3390/heritage8020075)), about 60 m from the basilica. We measured the axis on the figure after registering it on nine control points (RMS 0.61 m). The figure is itself a reconstruction, so the course is C and the banks are not surveyed. North of the square the model continues the rio a short way along the Rio del Cappello, using its water in the 1808 register. Carrying that water back to c. 1120 is an inference. The width of 16 m is also inferred, within the [8–20 m comparison for secondary canals](pre1000/land-and-water-use.md#4-canal-widths-and-bank-forms-for-the-model). [Berchet’s 5.10 m section](../../data/early-lagoon/README.md#rio-batario) is undated. Its alignment with this axis is unknown. The modelled width and depth are schematic (D). No made ground enters this course, including that of the San Geminiano and San Basso discs.
- **Salt pans.** The Luprio complex is gone soon after 1107 (Hocquet), and its ground is the flats and marsh of c. 840 again. One complex of 1106, `castello-salt-pans`, lies between the rio dell’Arsenal and the canal of San Pietro, taken as Hocquet’s rio di Castello (identification C). [archipelago_c1000.py](../../data/early-lagoon/archipelago_c1000.py) draws it at 280 × 260 m (7.28 ha) on the flats between the channels. That is about the largest rectangle that stays 10 m off the surveyed channels, the Olivolo channel and the canal of San Pietro, and clear of the San Pietro di Castello and San Daniele discs and the c. 1200 lake of San Daniele. It is smaller than the 10–15 ha Hocquet gives for a complex. [Hocquet, section 1](https://www.treccani.it/enciclopedia/le-saline_(Storia-di-Venezia)/) supports the general location between the two rii and the date (C), but gives no size or shape: the exact place, outline and area are inferred from the fit (D). The salt pans of Castello before 1046 stay present with their geometry held: no place is known for them.
- **Canal between San Daniele and San Pietro** (`san-pietro-canal`). A canal 30 m wide parts the two churches. The grant of June 1138 places San Daniele “in castello ex altera ripa nostri Episcopatus”, across the water from the bishopric ([Corner IV, pp. 185–187, doc. B](https://archive.org/details/ecclesiaeveneta02unkngoog/page/n236/mode/1up)). It gives no course or width. The course is inferred from the middle reach of the c. 1200 canal, and the width and both ends are inferred too (D). The grant is later than this edition, so showing the canal at c. 1120 is also D.
- **The pond beside the Olivolo channel.** The seeded pond on the channel’s Castello bank, near 12.3492 E, 45.4376 N, is cut back so that a 15 m rim of ground parts it from the channel, as at c. 1000. Pond and rim are schematic (D).
- **Unchanged.** No change at Metamauco, which is unlocated; no Brenta mouth at Fusina before 1143; the Lido shore at San Nicolò, Torcello and Murano as at c. 1100.

Positions are C where a text, parish or church places the ground; outlines, areas and heights are D.

## Households

The model places 1,964 households in the Rialto archipelago (1,126–3,005), against 1,877 (1,075–2,878) at c. 1100. The civitas keeps its [450 households (300–600)](settlement-1100.md#households). The 13 Rialto hamlets below account for 214 households. Seven of them replace the 127 inferred at c. 1100, a net difference of 87. The change follows from the ground assessed. With Torcello (160), Murano (105) and San Salvatore di Murano (3), the lagoon total reaches 2,232. These counts are conjectural (D). The fire accounts give no population figures.

The established groups retain their households, including 52 at Rialto Nova beside the shops on the canal. The model then assigns 14 households per available hectare around the following 14 churches, 13 at Rialto and one on Murano. Seven groups replace provisional estimates for c. 1100 at San Barnaba, San Basilio, Angelo Raffaele, San Nicolò dei Mendicoli, San Trovaso, San Vidal and San Samuele. All seven churches already stand at c. 1100, where San Salvatore di Murano also has its three households. A hamlet drawn first here therefore does not mean a church new here. No house is counted in both groups at the same date. The free ground is the area available after placing the older groups.

| Hamlet | Households | Free disc ground | Record |
| --- | ---: | ---: | --- |
| Sant’Angelo | 15 | 1.08 ha | Burned 5 April 1106 |
| San Maurizio | 3 | 0.19 ha | Burned 5 April 1106 |
| San Vidal | 19 | 1.33 ha | Burned 5 April 1106 |
| San Samuele | 17 | 1.18 ha | Burned 5 April 1106 |
| Sant’Agnese | 4 | 0.31 ha | Burned 5 April 1106 |
| San Trovaso | 28 | 2.00 ha | Burned 5 April 1106 |
| San Barnaba | 11 | 0.81 ha | Burned 5 April 1106 |
| San Basilio | 25 | 1.80 ha | Burned 5 April 1106 |
| Angelo Raffaele | 27 | 1.96 ha | Burned 5 April 1106 |
| San Nicolò dei Mendicoli | 25 | 1.75 ha | Burned 5 April 1106 (identification C) |
| San Paternian | 19 | 1.35 ha | Parish priest named in December 1097; burned 5 April 1106 (Dandolo alone) |
| Santa Croce di Luprio | 16 | 1.14 ha | Given to the Cluniacs in 1109 |
| San Tomà | 5 | 0.39 ha | *Confinio* named in the account of May 1110; deed of March 1121 |
| San Salvatore di Murano | 3 | 0.21 ha | Built by April 1068 |

San Provolo, San Basso, San Marcuola and San Lio get no hamlet: San Zaccaria, the civitas, Ca’ Vendramin and the hamlets round them hold all the land of their discs. San Geminiano and San Salvador already anchor the civitas and the Rialto rise. San Giacomo dall’Orio already names the Luprio settlement. The packet gives no separate group to Sant’Aponal, San Simeone Profeta or San Daniele: their records attest a church or parish, not a count of houses. San Cipriano and San Servolo have no houses, as the packet says, and nor do New Malamocco, the market block or the vineyard. San Lorenzo di Ammiana has no houses either, as at c. 1100: no source read locates homes on the islet. Torcello and Murano keep their households of c. 1100, but most of their buildings stand elsewhere than at c. 1100 (see Departures).

## Houses

- **Type, upper floors and roofs** as at c. 1100: houses of 4.5–5 × 8–10 m with eaves at 2.6–3.0 m; 10% of the households in a two-level house with eaves at 5.5 m; reed thatch at 50° and shingle at 40°, no curved clay tile.
- **Masonry.** 5% of the households (3–8%) have a masonry house, a domus maior of 8 × 15 m with walls of reused Roman brick and altinella brick in turn. At c. 1120 each stands in the first row on the bank, its timber buildings behind it on the plot, as the deed of July 1115 at San Zulian describes a stone house with a stone upper building on the bank beside timber and stone buildings (placement C). A nucleus with no first-row slot, Murano, whose houses stand in inland rows, places its masonry houses by the rule of c. 1100, in any of its slots: five, as at c. 1100. Where a nucleus's first row has no slot left for a domus maior, as in the civitas, the household has a timber two-level house and the next two-level house is masonry instead, so the drawn share is 4.9%.
- **Placement.** c. 1120 takes the [rules for landings, boats and ships](settlement-700-840.md#access-by-water) that hold at every date from c. 700. A garden or pen stands only where no water or marsh parts it from its house. No house, shed or landing stands within 20 m of the Olivolo trench, whose soils are read as [garden or orchard](settlement-700-840.md#how-the-houses-are-placed) (presence C, outline D).
- **Drawn.** Of 2,232 houses, 225 (10.1%) have an upper floor and 110 (4.9%) are masonry. Of the masonry houses, 105 stand in the first row and Murano’s five stand inland. The model draws 4,474 buildings in all and 1,361 landings.

## The Rialto market and the Gradenigo canal front

The market block of c. 1100 (`rialto-market-block`, position C, footprint C, date B) keeps its four rows of one-storey timber stalls, all 124 where c. 1100 draws them. Each stall takes its size, height, roof and timber from the deeds (C); the rows and their number are conjectural (D); and its colour is that of weathered timber and shingle, inferred from those materials (C).

**Who owned the shops.** The market was in several hands:

- **The Aurio row, public since 1097.** In May 1097 the brothers Tiso and Pietro Aurio, sons of Stefano, gave “unum ordinem nostrum de stationibus”, one row of shops with all its land, to the doge’s domain and “cuncto populo” of Venice in perpetuity ([Romanin I, pp. 396–397](https://archive.org/details/storiadocumentat01roma/page/396/mode/1up); date B). The row already stood “in mercato de Rivoalto”. One end met the Rialto canal, the other the Aurio family’s own *calle*, and one side the Gradenigo stalls. The deed gives one row, not the whole market, and does not count its shops.
- **The Gradenigo stalls.** They were still beside that row in 1097. No record read shows them sold or given away by 1120, so the model keeps them in the family’s hands (C).
- **The sale of 1112 is not about these shops.** In September 1112 Doge Ordelafo Falier sold Vitale Baseggio and others of his family public land across the canal, in the parish of San Bartolomeo, where coin had been struck until shortly before ([Cecchetti, quoted by Padovan, p. 83](https://archive.org/details/ArchivioVeneto12/page/83/mode/1up); date B). It neither founds nor transfers the market.

That the ownership of 1097 still held around 1120 is an inference (C). The drawn rows are conjectural, so none is marked as the public one.

The Gradenigo canal front of July 1051 stands on the bank of the Grand Canal at the north end of the market block, “supra canale de rivoalto” as the deed has it: one row of ten stalls of 2.6 × 3.85 m with a timber upper floor (two storeys, eaves at 5.2 m), timber walls and a shingle roof at 40°, as the c. 1050 packet defines them.

- **Where the row starts.** The deed puts Pietro Gradenigo’s three shares against the rio of San Giovanni Confessore, one end on the canal, with 58½ feet on the canal, and Gradonico’s share of 19½ feet beyond them. Dorigo has the rio close his first market quadrangle, which the market block follows; Agazzi has it turn north to the Grand Canal; either way it met the canal at the north end of the market ground ([c. 1050 note](early-1050.md#the-rialto-bank-in-july-1051)). The terrain draws no rio, so the row starts on the modelled bank where the block’s north-west side, carried on past its north corner, meets the Grand Canal: the nearest point of the bank to the rio’s mouth in Dorigo’s reading, which the block follows. From there it runs south-east along the bank, Pietro’s 58½ feet (20.3 m) and then Gradonico’s 19½ feet. Position C, with this reasoning in both languages on the record (`bank.mouth`).
- **How it stands.** The ten stalls stand side by side in one straight row, in the direction of the bank between the row’s ends, so that neighbours touch and never overlap; the row stands back so that no stall’s front comes within half a metre of the bank, and the fronts lie 0.5–1.3 m from it, the bank being slightly hollow there. The generator claims each stall and the water to 6 m beyond the bank, so no house, landing, plot, boat or ship stands between the row and the canal.
- **Grades.** Position, footprint, height, roof and appearance C and date B, from the deed of 1051; its colour is inferred from weathered timber and shingle (C). The row makes 134 stalls with the market’s 124. Ten stalls of 2.6 m make 26 m of the deed’s 78 feet, 27.1 m.

## Open ground and the edge of the town

- **The San Silvestro vineyard and the forum** stay open, as at c. 1100.
- **The former mint** (`rialto-mint`) is a locator on the San Bartolomeo bank at the foot of the later bridge, where the bridge left the riva della moneta: position C, footprint N, date B. It marks the land sold in September 1112, not a working mint. The deed was read in Cecchetti’s extract, which names the parish but no forum. Dorigo places the mint near the old forum.
- **No continuous strip from Rialto to San Marco.** No chain of buildings each within 25 m of the next joins the civitas and San Zulian to the Rialto rise and the market. The closest buildings in the two groups stand about 34 m apart from centre to centre.
- **The zones without houses** are the five discs of c. 1100: north Cannaregio, west Dorsoduro, the San Gregorio marsh, east Castello and the Giudecca.

## Churches and the detailed sites

The scene shows all 52 churches the packet selects, 50 as volumes and San Basso and San Teodoro as markers, each with its fire date, if any, in its record. The volume of a church burned in 1106 or 1117 marks its presence, not an intact building. No ruin or scorch is drawn, and no rebuilt form except the estimated new church at San Zaccaria.

| Church | How drawn | Date |
| --- | --- | --- |
| San Marco | The Contarini church and its west narthex, a detailed site (below) | B |
| San Zaccaria | Its own estimated volume for the church built after the fire of 1106: a body of 31.4 × 19.1 m with an apse projecting 4.7 m to the east (position and footprint C). The dimensions may vary by 5–10% and the position by about 3 m. The height and roof are schematic ([method](pre1000/rialto-archaeology.md#outlines-chosen-for-the-model)). Trevisan reconstructs three apses with only the central one projecting. He dates completion probably to 1116–1124, Dorigo nearer mid-century, so work may still be under way | Fire B, rebuilding C |
| Other churches of c. 1000 and c. 1100 | As at c. 1100, with a c. 1120 note and fire date | B where a record of 1120 or earlier names them, else C |
| San Teodoro | Marker on the north side of the basilica, as at c. 1100. A separate church had probably gone in the rebuilding begun in 1063. Neither fire list of 1106 names it, which says little about its fate ([evidence](pre1000/churches-and-elite.md#san-teodoro-after-976)) | C (fire of 976 B; absence inferred) |
| Sant’Aponal | As at c. 1100: generic church on the axis of its 1808 parcel RM. Neither fire list of 1106 names it ([reasoning](settlement-1100.md#santaponal)) | B (the parish priest named in October 1088) |
| San Simeone Profeta, San Daniele | Generic churches, as at c. 1100 | C (the identification of the records of 1081, and of 1084 and 1119) |
| San Giacomo dall’Orio | Generic church on its 1808 parcel, on that parcel’s axis | B (the *confinium* in the receipt of March 1120) |
| Sant’Angelo | Generic church on the centroid and axis of its 1808 parcel, as at c. 1100 | B (the fire of 5 April 1106 names Sant’Angelo). The parish priest of San Michele Arcangelo in January 1069 or 1070 is Sant’Angelo only by Corner’s inference (C), and [the deed gives no site](early-1000-1100.md#santangelo-san-maurizio-and-san-vidal-before-the-fire) |
| San Provolo, San Geminiano, San Maurizio, San Vidal, Sant’Agnese, San Trovaso, San Barnaba, San Basilio, Angelo Raffaele, San Marcuola | As at c. 1100: generic church at the parish core or the 1808 church parcel’s centroid, on the parcel’s axis; San Geminiano, which has no 1808 parcel, laid east–west | B (the fires of 1106 and 1117) |
| San Nicolò dei Mendicoli | As at c. 1100: generic church at its parish core | C (identification) |
| San Paternian | As at c. 1100: generic church on its 1808 parcel | B (the oath of [December 1097](https://www.digitale-sammlungen.de/en/view/bsb10004153?page=84) names its parish priest). Its part in the fire of April 1106 rests on Dandolo alone (C) |
| San Lio, San Salvador, Santa Croce di Luprio | Generic church on its parcel or parish core | C |
| San Tomà | Generic church at its parish core | B (the *confinio* named in the account of May 1110) |
| San Cipriano and San Salvatore di Murano | Generic churches at the streets that preserve their names, laid east–west | C at San Cipriano, B at San Salvatore |
| Santo Stefano and San Martino di Murano | [January 1054 record and August 1120 agreement](../registers/islands-murano.md). Markers without volumes, discs or houses | B |
| San Basso | A locator on its 1808 parcel (see Departures) | B (the fire of 5 April 1106). The priest of January 1093 is tied to this church by inference (C) |
| San Secondo | Marker on the present island, as at c. 1100, outside the packet’s 52. No disc, volume, houses or shoreline ([evidence](gaps-lagoon-medieval-sites.md#early-hospital-islands)) | A for the grant of September 1089, position C |

The generic church is the 13 × 18 m volume of c. 1000, 7 m high: position and footprint C, height, roof and appearance D, as these churches are not detailed sites. San Giacomo in Paludo and San Clemente have no marker, since their records begin in the 1140s, and Santa Maria della Carità is absent. Santa Scolastica also stays held, without marker, disc or volume: the annals name it in the April fire, but its site is unresolved between the oratory in the Corte di Santa Scolastica and Santi Filippo e Giacomo ([both readings](early-1120.md#contested-readings)).

**The ducal centre is a detailed site** and carries no D:

- **The Contarini church**, dedicated on 8 October 1094 (the annals; date B), drawn as at c. 1100. The fire of 5 April 1106 burned some part of it with the palace (Dandolo), and it was in use again; no record dates a change of form.
- **The west narthex** of the c. 1200 edition (`ducal-basilica-west`) in bare brick, without marble or bronze: position, footprint, height and roof C carried back from the surviving basilica, appearance C from Lorenzoni’s exposed brick, date C from Dandolo’s burial of Doge Vitale Michiel *in atrio ducalis capele* in 1102. It stands on the west side only, with no north or south arm. c. 1100 also draws it by default ([reasoning](settlement-1100.md#san-marcos-west-porch)). The reading without a narthex is the switchable alternative (see Contested readings).
- **The old castle** as at c. 1100: plans without height (height and roof N). The annals have the fire of 5 April 1106 burn San Marco with the doge’s palace, and Dandolo has Henry V lodge in the palace in 1116; that the hall of c. 1100 survived the fire is inferred (date C).
- **The campanile** is the shaft’s base only, height and roof N. Its reused Roman brick and stone are inferred from the Procuratoria and Dorigo, as at c. 1000 and c. 1100 (appearance C); the plan’s brick tint is not a recorded colour. On the relief the campanile and Santa Fosca at Torcello are drawn whole by their meshes, walls and roof together, on the ground of the zoom 14 relief, which alone levels a terrace under them, as under every scene model. The map extrudes no part of them, so the shaft and its roof share one ground height at every zoom (`towerMeshVolumes`); c. 1200, which has no relief, keeps their extruded shafts.
- **The small square** round the campanile base, in front of the Contarini church, takes the cited C grades c. 1160 gives it (corrections B): footprint C from Lorenzoni and the Batario crossing about 60 m from the basilica (di Lenardo et al., §3.1) round the 12 m base of 912 (Procuratoria), height C at the level of the ducal ground the basilica of 1094 and the tower stand on, and appearance C as trodden earth, since no source dates paving before Ziani’s works. It was D for footprint, height and appearance before, on a detailed site after 900.

**Burano and Mazzorbo.** Both island locators keep the [1064 evidence](../registers/answers-2026-12-14-early-lagoon.md#northern-lagoon-reg-1064-privilege). The privilege attributed to Paschal II repeats the list. Besta dates it to 1106, with doubts over its authenticity. [Castagnetti, n. 33](https://www.treccani.it/enciclopedia/insediamenti-e-populi_(Storia-di-Venezia)/), adds an independent reference to Mazzorbo in Henry V’s privilege of 22 May 1111. The island points still locate no church buildings or houses.

**Torcello** shows the Orseolo cathedral as at c. 1100, and the campanile and Santa Fosca in their c. 1200 forms and grades (all C), their roofs in reused Roman flanged tiles instead of curved tiles. The tower’s stages have an order but no year for the main brick shaft ([Gorini, cc. 383–385](https://www.openstarts.units.it/handle/10077/16071)). The default for Santa Fosca follows Lorenzoni’s proposed first half of the 11th century. [Trevisan, pp. 64–66](https://air.uniud.it/handle/11390/1088669), dates its apse cornices to about 1095–1125. In n. 26 he rejects Tigler’s date for the church, the second quarter of the 12th century. The cornices alone do not date the whole church. Forlati and Brunetti date the Greek-cross church to the late 12th century. Selecting that date omits this form of Santa Fosca. A [label marks the baptistery](north.md#baptistery-phases) (position and date C), with no plan or roof dated to this edition. The original [mosaics](north.md#cathedral-mosaics) of the apostles, south chapel and west wall date from the 11th century or about 1100 in the technical study. The Virgin now in the apse is later. **San Nicolò al Lido** and **Santa Maria di Murano** are drawn as at c. 1100. San Nicolò, in every edition that draws it, has no contact-shadow line: offset along the short segments of its apses, the line folded into dark streaks in the flat view. The ground the cathedral stands on, `torcello-cathedral-ground`, takes cited C grades since corrections B, as at c. 1050: raised occupation ground over the fifth-century walls under the portico (Housley, Ammerman and McClennen), the outline of the complex with the baptistery remains and the site of the standing Santa Fosca, and its modelled level, +0.20 m ZMPS or 0.89 m above the working water, as the model’s schematic setting of that ground beside their rule that floors stood at least 1 m above the mean sea (height C).

## What must not appear

No burned-area outline or ruin, no rebuilt form except the estimated new church at San Zaccaria, and no burned San Pietro di Castello; no geometry for old Metamauco and no houses at New Malamocco; no Arsenale; no height, bell chamber or spire on the campanile; no marble skin, raised domes or horses on San Marco and no marble or bronze on its narthex; no curved clay tile on any building; no Santa Maria della Carità; no Rialto bridge; no Luprio salt pans; no foundations after 1120; no Brenta mouth at Fusina; no San Nicolò tower and no volume for Santa Scolastica, San Basso, San Teodoro or San Secondo; no house in the market block, the vineyard, the zones without houses, a lake, a salt pan or a mill lake; no house, landing, plot, boat or ship on the later land of the medieval edges (`laterLand`), such as the water before the Arsenale dry docks; and nothing between the Gradenigo row and the canal. [early-c1120-edition.test.js](../../../test/early-c1120-edition.test.js) checks each.

## Departures from the packet

- **The discs fill tidal flats.** The disc rule of c. 1100 fills only the archipelago’s marsh. It would leave Sant’Angelo, San Maurizio and Santa Croce di Luprio in the water, on the earlier model’s tidal flats. The fire notices put houses beside the first two. Santa Croce, recorded in 1109, is not in them. The five new discs and the 20 carried back to c. 1100 can also fill the flats inside the later town (`laterTown` of the c. 840 archipelago). The model excludes the Grand Canal, lakes and other channels. They add about 4.4 ha beyond c. 1100 before the terrain partition. The earlier edition already has ground at twelve sites of the April fire, and houses in seven provisional neighbourhoods, six of them on the flats.
- **The zones without houses of c. 1000 lapse where the new hamlets stand.** At c. 1100 the broad polygon for west Dorsoduro already gives way to the 300 m western exclusion disc, allowing San Basilio, Angelo Raffaele and San Nicolò dei Mendicoli. At c. 1120 the Luprio–Dorsoduro marsh and the Frari–San Tomà ponds also lose their broad exclusions (`lapsedZones`). The five exclusion discs remain in force.
- **San Basso is a locator.** Its 1808 parcel lies a few metres from the Contarini church’s north flank, on ground the model draws 0.45 m lower than the ducal ground; the relief cannot set a volume there level with its own ground without lifting it onto the basilica’s terrace, so it is a locator, as at c. 1100.
- **San Geminiano has no volume before c. 1100.** The packet says San Geminiano was drawn as a church from c. 1000. It was a settlement anchor only at c. 1000. Its volume begins at c. 1100, where the church is inferred from the fire of 1106 (C).
- **New hamlets only on free ground.** The packet’s rule, read with “Each c. 1100 nucleus keeps its households”, gives the new hamlets only the disc land no older nucleus holds, so San Provolo, San Basso, San Marcuola and San Lio get none. The archipelago’s working count is 1,964 households.
- **The canal front** is 26 m, ten stalls of 2.6 m, not the 27 m the packet rounds the deed’s 78 feet to.
- **The canal front stands on the bank.** The c. 1050 packet runs the row along the block’s side nearer the canal (`marketCanalFront`), which the model draws 27–36 m from the Grand Canal, with the bank in between. The deed puts the stalls on the canal, so the row stands on the modelled bank, from the mouth of the rio of San Giovanni, where the deed puts Pietro Gradenigo’s shares. The terrain draws no rio, so the mouth is the point of the bank where the line of the block’s north-west side meets the canal, as Dorigo’s reading of the rio closing his quadrangle puts it; Agazzi’s reading would put it further north-west, towards the later Beccarie. The market’s rows keep all their stalls.
- **The northern nuclei move.** Torcello and Murano keep their households, but not their buildings’ places of c. 1100. The generator draws each house’s size from its id, which names the edition, so every edition lays its nuclei out afresh; at Murano the church of San Cipriano is also a new site the houses keep off (the campanile and Santa Fosca at Torcello and San Salvatore at Murano have stood since c. 1100, by corrections B), and Torcello’s masonry houses move to its first row. Of Torcello’s 318 buildings, 96 have exactly the same footprint as at c. 1100. The same holds for 88 of Murano’s 210.
- **Generic church grades at Murano.** San Cipriano and San Salvatore have generic footprints at C on the evidence of the measured churches of Equilo. The 13 × 18 m model implies no measured plan on Murano. Santa Maria di Murano keeps the date B of the charter of February 999. Its record cites Rando for the papal privilege of 1106.

## People at work

The [c. 1120 record](../../data/people/c1120.json) uses the same activities and rules as [c. 1100](../city/people-at-work.md). The map places 3,101 figures across the lagoon, including 1,704 around the houses, 1,103 gardeners and 232 herders on the settlement plots, 17 porters and 40 marketgoers at Rialto, three carriers at Torcello and two at San Nicolò. The gardeners and herders disappear when the conjectural settlement is switched off. These figures illustrate activity. The sources supply no headcount.

## Contested readings

The packet keeps two contested readings, and both switch, as the plan’s rule that contested readings stay switchable asks. The default follows the best-supported reading, and each switch, in the readings of the place where its site stands, cites the sources of both readings in English and Italian:

| Reading | Default | Alternative | Link | Sources |
| --- | --- | --- | --- | --- |
| San Marco’s west narthex | The bare brick narthex of c. 1200 (date C) | No narthex: the footprint leaves the flat view and its façade the 3D scene | `narthex=absent`, at San Marco | For the default: Dandolo (the atrium of 1102), Lorenzoni, the Procuratoria’s façade remains, and Zuliani in [Cantone 2016, p. 144](https://publ.actual-art.org/aptha/en/article/view/10529). For the alternative: Polacco, on the same page, if his early 12th-century change came after 1120 |
| Santa Fosca at Torcello | In the Orseolo works, drawn by default (C) | The Greek-cross church dates to the late 12th century and is omitted | `fosca=later` at Torcello around 1100, 1120 and 1160 | Lorenzoni (1992), [Forlati and Brunetti (1937)](https://www.treccani.it/enciclopedia/torcello_(Enciclopedia-Italiana)/) |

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

- **The extent of the fires.** No deed of 1106–1120 read describes the extent of the burned or rebuilt plots. The seven revised estimates reflect the available ground around the churches.
- **The flats under the new churches.** No record dates the fill under the churches of west Dorsoduro and the San Marco bend; the discs’ made ground on the flats is D.
- **The salt pan of 1106.** Its exact place, shape and extent, and which rio Hocquet’s source calls the rio di Castello.
- **The canal between San Daniele and San Pietro.** Its course, width and ends, and whether it was open before the grant of 1138.
- **Population.** None is known for c. 1120.
- **The parishes marked unknown.** For San Cipriano and San Servolo see the [follow-up on the printed grants](../registers/answers-2026-12-14-c1120-c1160.md#c1120-corner-documents).
