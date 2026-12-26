# Settlement at Rivoalto and in the lagoon, c. 1100

This note supplies the terrain, the conjectural settlement, the churches and the detailed sites of the c. 1100 edition. It extends [settlement, c. 1000](settlement-1000.md), whose rule, houses, placement and water-and-yards block it keeps, and uses the [c. 1000 and c. 1100 packet](early-1000-1100.md) ([data](../../data/early-1000-1100.json)) for the edge of built ground, the parish records, ordinary houses and landmarks. The [fire list for April 1106](early-1120.md#the-fires) supplies evidence for five further neighbourhoods. Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard). No picture or survey survives from c. 1100.

The owner’s rule holds as at c. 1000: before 1500 conjectural massing may show a documented settlement with footprint, height and roof at grade D, in a style that can be switched off, its position C or better where a record locates the nucleus. After 900 no attribute of a detailed site may be D.

## Files of its own

The c. 1100 edition uses the shared generators with its own inputs and outputs. Changes to its packet leave the input hashes of earlier editions intact.

- [archipelago_c1000.py](../../data/early-lagoon/archipelago_c1000.py) also writes [rivoalto-archipelago-c1100.json](../../data/early-lagoon/rivoalto-archipelago-c1100.json); [build.py](../../data/early-lagoon/build.py) writes the c. 1100 terrain to [geometry-c1100.json](../../data/early-lagoon/geometry-c1100.json).
- The settlement packet’s c. 1100 entries are in [early-settlement-1100.json](../../data/early-settlement-1100.json), which [early-settlement.mjs](../../../scripts/early-settlement.mjs) adds to the shared packet for c. 1100 only.
- The c. 1100 site records, and the state at c. 1100 of each record of c. 1000 or c. 1200 that the edition draws, are in [early-c1100-sites.json](../../data/early-c1100-sites.json).

`npm test` checks the earlier editions’ input hashes and compares the generated settlements with the stored outputs.

## Terrain

- **Water.** The same fit as c. 1000 at the year 1100: low −0.91 m, working −0.66 m, high −0.41 m. The band is 0.25 m either side of working water, a centimetre wider than at c. 1000, so the open lagoon flats, 0.25 m below working water, read as marsh at low water.
- **The c. 1000 ground.** Every landform of c. 1000 stays at its height above the water: the firm ground and marsh of c. 840, the made ground of c. 1000, the narrower Grand Canal, the lakes and ponds, the salt pans, San Giorgio and the patches at the campanile and Palazzo Priuli Manfrin.
- **Church discs.** A disc of 80 m round each of the 28 churches the packet marks yes, yes-c or probable at c. 1100, centred on the parish core of `medieval-edges.json` or the packet’s locator; San Severo and San Boldo, which the packet locates only by their demolished churches’ 1808 parcels, stand on those parcels’ centroids. A disc fills the archipelago’s marsh with made ground at +0.45 m, as at c. 1000, and keeps off the firm ground, the lakes, the canal, the San Gregorio marsh and the five places where the packet puts no house at either date (north Cannaregio, west Dorsoduro, the San Gregorio marsh, east Castello and the Giudecca). It fills no open water, so the discs at San Giorgio, Murano and the Lido add nothing. The discs add about 3.4 ha, including about 0.67 ha at San Samuele. The privilege dates the chapel. The extent of reclamation is a model choice.
- **Five sites named in 1106.** On 5 April 1106 the *Annales Venetici breves* record churches burning *cum omnibus adiecenciis casis*, with all the adjoining houses (Simonsfeld, p. 70). The [parish records](../../data/early-1120.json) put San Trovaso and Angelo Raffaele at the later parish cores and San Barnaba, San Basilio and San Vidal at the centres of the 1808 church parcels. San Vidal is across the Grand Canal in San Marco. At all five points the c. 1000 terrain shows tidal flats. We infer that some land was already habitable six years before the fire (C). The annals give no date of reclamation, shoreline or count of houses.
- **Extent of the inferred ground.** The 80 m radius defines where to search for house sites. For the shoreline the model uses the same seeded patches as the c. 1000 reclamations, with the area of an 80 m disc, a 1.5 aspect ratio and the direction of the nearest Grand Canal reach. Each patch uses the parish identifier as its seed. The model limits the fill to the later town and leaves the surveyed and modelled channels, lakes, firm ground, San Gregorio marsh and five exclusion discs untouched. This adds about 9 ha to the model. The broad western Dorsoduro exclusion in earlier editions would cover both San Basilio and Angelo Raffaele. Its 300 m western exclusion disc remains in force.
- **San Nicolò.** The Lido shore at the monastery of 1053–1063 joins the terrain, as in c. 1200.
- **Not yet.** The Brenta reaches the lagoon only after 1143; the Piave Vecchia still enters it.

Positions are C where a text, parish or church places the ground; outlines, areas and heights are D.

## Households

The packet gives densities and no count, and no population is known for c. 1100. The counts follow from the packet’s densities on the ground each nucleus holds:

- **The civitas** keeps its planned rows. The packet raises its density from 20–35 to 25–40 households per ha. The midpoint rises by 18%, so the strip’s 450 households of c. 1000 rise to 530, at 37.1 per ha on 14.29 ha.
- **The church hamlets and Rialto** stand at 8–20 households per ha (12–25 at c. 1000). The model allows up to 20 households per hectare on each settlement’s [own bank of the Grand Canal](settlement-700-840.md). Ca’ Foscari keeps its original target of 40 even where the extension towards San Barnaba increases the available ground. No record dates a loss before the fires of 1106.
- **Two new hamlets** stand at the working density of 14 per ha on the ground round their churches that no older hamlet holds nearer: San Stin, whose plots the Badoer divided in 1038, and San Benetto, where a two-storey timber house stood on the monastery’s ground in 1069. Sant’Agata (San Boldo) joins the Luprio hamlet of San Giacomo dall’Orio.
- **Six groups inferred from the fire.** San Samuele joins the five sites on the flats. The [privilege of 1064](../registers/answers-2026-12-14-early-lagoon.md#northern-lagoon-reg-1064-privilege) names its chapel at Rialto, and the annals record it burning with the houses beside it in April 1106. The older settlements take their ground first. Each of the six groups then receives 14 households per hectare of remaining land within 80 m of the church site, rounded to the nearest household. At the five sites on the flats a 24 m square centred on each locator keeps buildings and yards clear of the possible church site. Its dimensions allow the generic 13 × 18 m church at any angle. The date of the fire is secure. The presence of each neighbourhood around 1100 is inferred. At San Samuele the drawn church itself reserves its footprint. No fire damage appears in this edition.
- **Torcello, Murano and Ammiana** keep their household targets of c. 1000.
- **San Salvatore di Murano** (corrections B), whose church the judge Domenico Mauro built before April 1068 (Castagnetti, n. 216), has the hamlet c. 1120 draws: 14 households per ha on the ground of its 80 m disc that the Murano nucleus does not hold, 0.20 ha, so 3 households (2–4), from [early-settlement-corrections.json](../../data/early-settlement-corrections.json), which c. 1120 does not inherit; c. 1120 keeps its own entry.

| Nucleus | Households (c. 1000) | Extent | Density |
| --- | ---: | ---: | ---: |
| Civitas strip | 530 (450) | 14.29 ha | 37.1 |
| San Zaccaria | 78 (80) | 3.9 ha | 19.9 |
| San Lorenzo and San Severo | 70 (70) | 3.7 ha | 18.9 |
| Olivolo | 120 (120) | 7.50 ha | 16.0 |
| Ca’ Foscari | 40 (33) | 3.03 ha | 13.2 |
| Malibran | 57 (70) | 2.86 ha | 20.0 |
| Ca’ Vendramin | 54 (65) | 2.89 ha | 18.7 |
| The Rialto rise | 80 (80) | 4.50 ha | 17.8 |
| The bend at San Polo | 100 (100) | 7.96 ha | 12.6 |
| Santi Apostoli | 64 (80) | 3.2 ha | 19.8 |
| San Zulian | 62 (70) | 3.1 ha | 19.8 |
| Santa Maria Formosa | 100 (100) | 5.6 ha | 18.0 |
| Sant’Antonin and San Martino | 80 (80) | 5.7 ha | 14.0 |
| Eastern Dorsoduro | 80 (80) | 5.7 ha | 14.0 |
| Rialto Nova and San Silvestro | 52 (75) | 2.64 ha | 19.7 |
| The upper bend | 100 (100) | 5.6 ha | 17.7 |
| Luprio, San Giacomo dall’Orio and San Boldo | 80 (80) | 6.2 ha | 13.0 |
| San Zan Degolà | 43 (50) | 2.18 ha | 19.8 |
| San Stin | 10 (—) | 0.7 ha | 14.3 |
| San Benetto | 30 (—) | 2.2 ha | 13.8 |
| San Barnaba | 2 (—) | 0.12 ha | 16.7 |
| San Basilio | 22 (—) | 1.56 ha | 14.1 |
| Angelo Raffaele | 22 (—) | 1.57 ha | 14.0 |
| San Trovaso | 25 (—) | 1.78 ha | 14.0 |
| San Vidal | 4 (—) | 0.30 ha | 13.3 |
| San Samuele | 16 (—) | 1.17 ha | 13.7 |
| San Salvatore di Murano | 3 (—) | 0.20 ha | 15.0 |

The Rialto archipelago draws 1,921 households, against 1,783 at c. 1000. The six inferred groups account for 91 households on 6.50 ha. The Ca’ Foscari settlement occupies much of the land near San Barnaba but none across the canal at San Samuele. Every count, extent and density is D. Rialto Nova loses ground to the market block and the San Silvestro vineyard, as the 1051 division puts shops and houses on the market ground.

## Houses

- **Type.** The packet’s ordinary house of 4 × 6 m to 5 × 10 m, its type the 5 × 9 m house of Torcello Area 1000: each house is drawn 4.5 or 5 m wide and 8, 9 or 10 m long, one storey with eaves at 2.6, 2.8 or 3.0 m, within the packet’s 2.5–3.2 m. c. 1000 keeps the sizes of the pre-1000 synthesis (2.0–2.8 m eaves, widths to 5.5 m), the departure [settlement, c. 1000](settlement-1000.md#houses) records. The model allows one shed or dependant’s house per household.
- **Household yards.** Each secondary building stands behind its main house, within 25 m measured centre to centre, on the same stretch of firm ground. If the line between them crosses water or marsh, or no suitable plot is available, the model omits the shed. The 25 m limit is a placement choice (D). The model draws 2,201 main houses across the lagoon. With 2,073 secondary buildings and 134 shops and stalls, it draws 4,408 buildings in all.
- **Upper floors.** 10% of the households (5–15%, the packet) have a two-level house, spread through each nucleus, with eaves at 5.5 m, within the packet’s 5.0–6.5 m for two storeys. Dorigo finds an upper floor in 4 of 57 deeds before 1100: C for the direction, D for the value.
- **Masonry.** 5% of the households (3–8%) have a masonry house: half the two-level houses, spread among them, drawn as Dorigo’s *domus maiores* at 8 × 15 m, the smallest of the packet’s 8–12 × 15–20 m, so that they fit the bank plots of the hamlets, with walls of reused Roman brick and of altinella brick in turn. Dorigo finds masonry in 3 of 57 deeds before 1100, and the oldest masonry reused Roman brick and stone. The atlas’s altinella brick starts in 1100. The other two-level houses keep the 5 × 9 m type.
- **Roofs.** Reed thatch at 50° and shingle at 40° on the two-level and masonry houses and on 6% of the rest. No curved clay tile on any house: the tile kiln is first recorded in 1197.

## The Rialto market

The market block of 300 × 240 Roman feet, about 89 × 71 m (Dorigo), stands at San Giovanni Elemosinario as a site record of open ground (`rialto-market-block`): position C, footprint C, date B from the Gradenigo division of 1051 and the Aurio gift of 1097. It is centred between San Giovanni Elemosinario and San Giacomo di Rialto, a metre off so that both churches stand inside it, its length along their 1808 church parcels; the deeds give neither its corners nor its bearing. The 1051 division lists empty plots and a garden on the market ground and no paving, so the block is drawn as the unpaved, settled ground of the edition (appearance C). Inside it, 124 timber stalls of 2.6 × 3.85 m (a *statio* measured 7–8 by 10–12 feet) stand in four rows, one along each long side and two back to back down the middle, with open market ground between: footprint, one storey (eaves at 2.6 m) and timber C from Dorigo, a shingle roof C from the deeds’ coverings for timber buildings, the layout of the rows and the pitch illustrative. No house stands in the block.

The [Gradenigo division of July 1051](early-1050.md) separately describes shops on the Grand Canal with upper floors. Dorigo relates the donation of 1097 to this frontage. The model shows ten two-storey timber shops here by c. 1100 and retains them in c. 1120. Ten is an estimate from the deed’s frontage and the width of a shop. The reconstructed bank and position of the junction with the rio di San Giovanni are inferred. The frontage leaves 2.79 ha at Rialto Nova, room for 55 households at the model limit of 20 per hectare.

## Open ground and the edge of the town

- **The San Silvestro vineyard** (`san-silvestro-vineyard`), parcelled but unbuilt in 1098 with its rent reserved for the church and its belfry, is a locator beside the church (position C). The packet reads the date in Agazzi, who cites no deed read here, so it is C; the vineyard’s outline and size are unknown. A zone of the settlement keeps the houses off the 50 × 40 m nearest the church, so the vineyard stays open.
- **No continuous strip from Rialto to San Marco.** The Merceria became a continuous street only in the 13th century (Dorigo). As at c. 1000, about 30 m of open ground separates the San Zulian hamlet from the Rialto rise; no chain of buildings each within 25 m of the next joins the civitas to Rialto.
- **The forum of 942–959** stays on the San Bartolomeo bank, where the deed of 1112 still places it. Its extent is unknown, so at c. 1100 it is a locator, and a zone of the settlement keeps the houses off the 40 × 50 m drawn for it at c. 1000.

## Churches and the detailed sites

The scene draws every church the packet marks yes, yes-c or probable at c. 1100, and two other churches from c. 1000 (San Servolo and San Paternian’s locator).

| Church | How drawn | Date |
| --- | --- | --- |
| San Marco | The Contarini church, a detailed site (below) | C |
| San Samuele | The generic volume of c. 1000 at the later parish core | A for presence by 1064. Kehr VII/2, p. 90 no. 9 corrects the copy’s 1164 in Besta, pp. 443–444. No foundation date or plan is known. |
| Other churches of c. 1000 | As at c. 1000, with a c. 1100 note | B where a record of 1100 or earlier names them, else C |
| San Stin, San Giovanni Elemosinario, San Benetto, Sant’Agostin | Generic church at the parish core, on the 1808 church parcel’s axis | B (1038, 1051, 1069, 1088) |
| San Giacomo di Rialto, San Cassiano, Santa Maria Mater Domini, Sant’Agata (San Boldo) | Generic church, as above; San Boldo on its 1808 parcel | C (probable: the Selvo tradition, the fires of 1106) |
| Santa Maria di Murano | As at c. 1000, before its 12th-century rebuilding | B |
| San Salvatore di Murano | Generic church by Rio Terà San Salvador. The [decree of April 1068](../registers/islands-murano.md) names the builder | B for continued use, position C |
| Santo Stefano and San Martino di Murano | Markers by the later campo and fondamenta. Their vicars appear in January 1054. Neither marker adds ground or houses | B for continued use, position C |
| San Nicolò al Lido | The surveyed basilica of the c. 1200 edition, on the Lido shore without the support patch of c. 1200, its roof in reused Roman flanged tiles (C) | C |

The generic church is the 13 × 18 m volume of c. 1000, 7 m high: position and footprint C, height, roof and appearance D, as these churches are not detailed sites.

**The ducal centre is a detailed site** and carries no D:

- **The Contarini church**, consecrated in 1094, survives as the core of today’s basilica. It is drawn with the body and low brick domes of the c. 1200 edition: the same surviving fabric and measured surveys give its plan (position A, footprint C) and its walls and low domes (height C, roof C, appearance C, Lorenzoni’s low domes and exposed brick). Its date is C in the drawn record, from the Procuratoria’s chronology. The *Annales Venetici breves* give the day, 8 October 1094 ([MGH SS 14, p. 70](https://archive.org/details/gri_33125006186684/page/70/mode/1up)), read for [c. 1120](early-1120.md#written-anchors), which grades the date B. The marble skin, the raised lead domes, the horses and the marble and bronze west front are later. The west narthex drawn for c. 1200 is left out, because no source read dates it to 1094.
- **The old castle** stands beside it as at c. 1000: the enclosure, towers and hall as plans on the ground without height (height and roof N), clipped where the Contarini church stands (52 m² of the enclosure, 6 m² of a tower). Date B for the enclosure, C for the three towers and, since corrections B, C for the hall: John the Deacon dates the repairs after 976 and the works on the palace, not the hall, so its survival is inferred, as at c. 1000, c. 1050 and c. 1120.
- **The campanile** is the shaft of c. 1000: only its base, without height or roof, since no source gives its height before 1148.
- **The small square** round the campanile base, in front of the Contarini church, takes the cited C grades c. 1160 gives it (corrections B): footprint C from Lorenzoni and the Batario crossing about 60 m from the basilica (di Lenardo et al., §3.1) round the 12 m base of 912 (Procuratoria), height C at the level of the ducal ground the basilica of 1094 and the tower stand on, and appearance C as trodden earth, since no source dates paving before Ziani’s works.
- **The first San Marco** is gone.

**Burano and Mazzorbo.** The [privilege of 30 June 1064](../registers/answers-2026-12-14-early-lagoon.md#northern-lagoon-reg-1064-privilege) lists two pievi of Burano (*ambas burianas*) and one of Mazzorbo (*maiorbiensem*). Kehr corrects the copy’s date. The A grade applies to the list under the bishop of Torcello. The phrase *constructas et construendas* leaves the date of any particular building open. The two island locators of the c. 1200 packet are used here (position C). No church plan or group of houses is drawn.

**Torcello**, the other detailed site, shows the Orseolo cathedral begun in 1008 and raised in a second phase, in the form drawn for c. 1200 (all C), with its nave and aisle roofs, without the first church. Its roof is drawn in reused Roman flanged tiles (C): the surviving church has curved tiles, but the atlas dates the curved tiles of the lagoon’s kilns from 1197. Since corrections B the campanile and Santa Fosca stand beside it in their c. 1120 forms and grades (all C), with roofs of reused Roman flanged tiles: the regional record dates the whole campanile to the 11th century, after Lorenzetti (1939), and Lorenzoni puts Santa Fosca in the Orseolo works of the first half of that century, so by c. 1100, when that century has ended, both stand. Santa Fosca’s traditional 12th-century date, which no source read supports, is c. 1120’s `fosca=later` reading; c. 1100 has no reading switch, and adding one would touch the state, URL, site, reader, app and map code, so its card states the alternative in its text instead. The ground the cathedral stands on, `torcello-cathedral-ground`, takes cited C grades since corrections B, as at c. 1050: raised occupation ground over the fifth-century walls under the portico (Housley, Ammerman and McClennen), the outline of the complex with the first baptistery’s remains (Calaon) and the site of the Santa Fosca of 1011 (Corner), and its modelled level, +0.23 m ZMPS or 0.89 m above the working water, as the model’s schematic setting of that ground beside their rule that floors stood at least 1 m above the mean sea (height C).

## What must not appear

- No Arsenale: the 1104 date is tradition.
- No bell tower, no bell chamber, and no first San Marco.
- No curved clay tile on any building; no marble skin, raised dome or horses on San Marco.
- No house in the market block, the San Silvestro vineyard, the zones without houses at either date, a lake, salt pan or mill lake.
- Nothing on the later land of medieval-edges.json (corrections B): before the correction c. 1100 drew 9 buildings, 9 landings, 11 boats and 2 ships on `bake-arsenale-before-dry-docks` east of Olivolo, water in the city bake’s 1500 edition traced on Ughi’s bank (position B, date C). The rule comes from [early-settlement-corrections.json](../../data/early-settlement-corrections.json), so the c. 1100 file, which c. 1120 and c. 1160 hash, stays as it was. Olivolo keeps its 120 households and 80 boats; 239 of its 240 buildings find room, on 77 landings instead of 82. The later land also displaced three of Olivolo’s six boats under way. Their places are now chosen as before and kept reserved, so every boat of the other hamlets lies where it did, and the three are refitted in Olivolo’s own water, clear of the later land and of the water clearance; none had to be dropped. The fish fences of Sant’Antonin, beside Olivolo, still move with Olivolo’s new landings and boats.
- No Rialto bridge.

## Bank rows

The starting vertex of a closed polygon can move when the geometry library combines the ground around the churches. The house generator samples a row from each end of a run of bank, so even a rotation of an unchanged ring can shift buildings. The [settlement corrections](../../data/early-settlement-corrections.json) retain 17 starting vertices from the earlier c. 1100 terrain, at commit `f676432cd`, on unchanged banks elsewhere. They affect the order of sampling only. A vertex that no longer belongs to a bank is ignored.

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
- **San Marco’s west narthex** in 1094, and a primary record for 1063.
- **Torcello’s campanile and Santa Fosca**: a dated stage of the campanile and a primary date for Santa Fosca, and the cathedral’s roof covering in 1100.
- **The parishes marked unknown**, whose first records before 1100 the *Codice diplomatico veneziano* holds (ASVe).
