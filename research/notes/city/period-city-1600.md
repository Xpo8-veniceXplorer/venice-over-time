# c. 1600 · Palladio and the stone Rialto

This note sets out the edition between the 1500 woodcut and the c. 1729 Ughi plan. It lists what changed between 1500 and c. 1600 that a rooftop camera would see, with dates and sources, and says whether the atlas already has geometry for each change. The [packet](../../data/period-city/c1600.json) holds the same list as data. Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard). Dated changes already in the [event register](../../data/period-city/events.json) are cited by id and not re-researched here.

The edition id is `c1600`.

## How to build it

Build c. 1600 back from c. 1729, not forward from 1500. Most of the 16th-century city survives into the Ughi plan. Start from the c. 1729 geometry, remove or revert every change dated after 1600 (listed below), and add back the few buildings standing in 1600 that were gone by 1729. Then check the result against a plan or view of 1597–1630.

## How the bake builds it

The edition id is `c1600`, at slot 0.5 between 1500 and c. 1729, with mask bit 8 ([`slots.py`](../../../scripts/period_city/slots.py)). It has no plan or view of its own to bake from, so the bake draws the other editions first and then [`c1600.py`](../../../scripts/period_city/c1600.py) builds c. 1600 back from their runs, following the decisions in [`c1600-build.json`](../../data/period-city/c1600-build.json). The eight other editions keep their walls, roofs and surfaces.

- **Built back.** A wall, roof or surface that stands in both 1500 and c. 1729 already covers slot 0.5. One that first stands in c. 1729 is extended to it. Its card keeps its c. 1729 evidence, and its date row opens with the reason: it stands on the same outline in 1500 and in c. 1729, or first stands on that outline in c. 1729, and no dated change between 1600 and c. 1729 touches its site, so its c. 1729 state is carried back to 1600, with the date at C at most (`src/c1600-cards.js`). Nothing that stands only in 1500 stands in c. 1600 outside the sites below.
- **Changes after 1600.** Inside the site of each of the 26 reverted events, c. 1600 shows the 1500 state: the features there that stand only in 1500 are extended to slot 0.5, and those that first stand in c. 1729 are left out. A site is the union of the walls and surfaces that cite the event in either edition and the event’s own geometry. A feature belongs to the site where at least half of it lies. San Stae, rebuilt from 1678 with no event row, is reverted inside the plans of its two landmark models. The Ghetto Novissimo enclosure of 1633 dates no house, so its houses keep their c. 1729 state.
- **Works under way.** The Prigioni Nuove (1589–1614), San Pietro di Castello (1596–1619), San Lorenzo (1592–1602), San Nicola da Tolentino (1591–1602), San Luca (1550–1617), the Teatro San Luca (1595–1622), San Francesco di Paola (begun in 1588 and first described as rebuilt by Stringa in 1604) and San Giovanni Grisostomo’s bell tower (built “in questi giorni” by Stringa’s account of 1604) draw nothing of either edition in c. 1600. A site locator marks each, with position and footprint C, height, roof and appearance N because no building is drawn, and the event’s date grade.
- **Procuratie Nuove.** The c. 1729 range is cut back to ten arcades from its east end, at 3.43 m an arcade, the module of Longhena’s seven bays in di Lenardo et al. (2025). All six attributes are C. The rest of the south side is a site locator.
- **Fondamente Nove.** The ground that c. 1729 draws behind its quay, lagoon in 1500, is bare reclaimed ground without buildings in c. 1600. The band is the 1500 lagoon polygon less the water that c. 1729 or today draws, so it stops at the c. 1729 quay and the rii that reach that quay stay open, as no source closes them in 1600: the sacche were filled from 1588, and on 11 June 1599 the last sacca by the Crociferi still lacked 50 passi of embankment. A unit whose c. 1729 state reaches into the band keeps its 1500 state where that lies behind the band, on the old land; otherwise its c. 1729 state is cut back at the band. The cards say which: a house kept in its 1500 state names its c. 1729 successor reaching into the band, and a cut wall says it is cut at the band.
- **San Giorgio Maggiore.** The church stands complete and a site locator 6 m deep marks the façade across its whole front towards the basin, which was under way or not begun. The church’s walls give way to the locator in c. 1600.
- **Nested pieces.** Where a unit’s 1500 state stands in c. 1600 inside a reverted site, a c. 1729 piece of the same unit lying mostly inside it is left out, as at Palazzo Mocenigo.
- **Giving way.** In c. 1600 alone, a wall that also stands in 1500 or c. 1729 is left out where at least half of it stands in open water that c. 1600 draws, which takes out two volumes in the water before San Giorgio’s harbour wall. It is cut back where it reaches into the bare Fondamente Nove band or the façade strip. The other editions keep these walls as they are.
- **Cards.** Each c. 1600 card of a wall shared with 1500 or c. 1729 leads its date row with why the wall stands in 1600: kept on the same outline from both editions; carried back from c. 1729 onto an outline that 1500 draws too, or that 1500 does not draw, with the source the card cites; or kept from 1500 inside the site of a later change, which the card names, or behind the Fondamente Nove band. No dated change between 1600 and c. 1729 touches its site, so presence in 1600 is inferred and the date is C at most. Where the card lists a change begun by c. 1729 but ended after it, such as Santa Fosca’s rebuilding of 1679–1741, the card says that c. 1729 still draws the state before it, and Ca’ Vendramin’s names Scamozzi’s enlargement of 1614 in place of “no dated change”. The bake writes what the cards need beyond a wall’s own run to [`c1600-cards.json`](../../data/period-city/c1600-cards.json): the walls carried back that 1500 does not draw on the same outline, why each wall kept from 1500 keeps that state, and the kind and run of each surface standing in c. 1600. A wall whose c. 1600 card grades it otherwise than its shared run, a date of A or B, which the card caps at C, or the grades the build sets in `c1600Grades`, is drawn for c. 1600 alone with the card’s grades, so the grade view reads what the card says. A site locator grades its outline C and the building it does not draw N, open water has no height, and a surface carried back from c. 1729 grades its appearance C at most (`src/c1600-cards.js`); the grade view reads the same grades (`src/city-evidence.js`). The Zecca’s card takes the Zecca’s own event in place of the Library’s. The cards of the parcels that locate Ca’ Vendramin Calergi and the Fabbriche Vecchie and Nuove show those dated changes, and Ca’ Vendramin’s footprint is D because its parcel of 1808 includes the wing as Scamozzi enlarged it in 1614.
- **Chimneys and altane.** c. 1600 draws the chimney forms that both 1500 and c. 1729 draw, the funnel and the flared square, and the timber altana, with the sources of both (`research/data/roof-fitting-rules.json`).
- **Surfaces.** Seven c. 1729 or 1500 surfaces are built back: the c. 1729 Arsenale water and Rio de Castelo, the c. 1729 San Cassiano theatre site, and the four 1500 theatre sites of the reverted halls. The bake records every decision under `c1600` in [`bake-overrides.json`](../../data/period-city/bake-overrides.json).
- **Islands.** The five island areas are built back the same way from their dated inputs (`research/data/islands/<area>.json`): island walls, block groups and dated surfaces that first stand in c. 1729 are extended to slot 0.5, and keep their c. 1729 grades, which are C and D with no B. The build’s `islands` table decides every island event whose dates reach past 1600 and begin by 1729, other than a depiction or a record of presence (`research/data/islands/<area>-events.json`). Its `unlisted` rows decide the changes that an input or a model’s evidence dates but no event row records. Taken back to their 1500 state: Palazzo Giustinian at Murano, rebuilt for the bishops from 1689; San Martino’s bell tower at Burano, which Wikipedia dates to 1703–1714 (Marra’s 16th-century date is an open question); on the Lido, Santa Maria Elisabetta, a parish from 1627 consecrated in 1671, and Malamocco’s bell tower, which Levi dates to the seventeenth century; and Poveglia’s bell tower, first shown by Visentini in 1735–1738, which nothing carries back to 1600. Drawn in a state of their own: San Nicolò al Lido, the Romanesque basilica with the bell tower beside it that Gallo’s drawing of 1559 shows, whose shaft Levi dates to the fifteenth century, and the east, south and west ranges round the cloister of 1530, with the dormitory raised in 1584, stopping clear of the basilica’s south aisle as the blocks of 1500 do, before the church of 1627–1628; its north range, whose present form Bernardello and Merlo date to about 1620, is held; and Santi Maria e Donato without its south annex, which Rahtgens dates only to the sixteenth or seventeenth century, its card recording the old baptistery that stood until 1719. The other landmark models keep their c. 1729 state: San Martino, which the 2023 Patriarchate report calls late 16th-century; the Sant’Andrea fort of Visentini’s view, finished in 1570–71, whose lunette of 1646–50 neither edition draws; and the Tezon Grande, standing by 1593. Each area’s card has a c. 1600 note of its own rather than c. 1729’s, and so does each island wall’s c. 1600 card. Two findings of the independent review of 7eb2636d8 come from the base map, which every edition before Today shares: the excavated baptistery site at Torcello drawn as water, and the battery islands of the 1870s drawn as today’s land. Both are open questions in the research directory.
- **Bridges.** Ordinary bridges are not drawn. The layer of c. 1729 to 1997 (`src/bridges-period.js`) draws only its six editions, and its records date no crossing before 1618, so c. 1600’s crossings wait on those that the 1500 layer and the c. 1729 records both draw, and on a dated record of their material (open question `c1600-ordinary-bridges`).

### Boats

The [c. 1600 boat record](../../data/boats/c1600.json) follows the [boats method](boats-method.md).

- **Types.** The gondola, rowing boat and cargo boat of the 1500 record, whose forms are supported in 1600, are carried forward with their grades no better than C. Italian Wikipedia dates the gondola’s change towards today’s form to 1600–1700 and the all-black finish to the Senate’s sumptuary decrees from 1609, so the form of about 1500 stands.
- **Densities.** No view of about 1600 has been counted. The moored densities and the boats under way lie between those counted for 1500 on the woodcut and for c. 1729 on Canaletto’s views, weighted by date: 1600 is 100 of the 229 years between them. Each range takes in both editions’ ranges. All are graded C.
- **Ships and galleys.** None is placed. The 1500 ship and galley forms are supported only to 1500, and the c. 1729 ones only from the 1700s, apart from the galea of 1550–1730. No view of about 1600 has been read for the vessels in the basin or the Arsenale. Arzenti’s view and Scolari’s plan are the candidates, an open question in the research directory.

### Wellheads and the flagstaff

c. 1600 keeps all fifteen wellheads and the San Luca flagstaff that 1500 draws from the woodcut ([decision](../../data/period-city/campo-fixtures-c1600.json), [1500 fixtures](campo-fixtures-1500.md)). Each footprint stays on open ground in both c. 1600 and c. 1729. Public cistern wells stayed in use: the city counted about 180 public wells in 1858. A pedestal with the emblems of the Carità and the painters still stands at San Luca, a later replacement. Position, footprint, height and appearance keep their 1500 grades, all C. The date falls from B to C, as no view of about 1600 has been read for them.

### Comparisons

The built edition was compared by eye with the Rijksmuseum impression of Scolari’s plan (RP-P-1952-235, the Commons file at 3,840 pixels) and with Arzenti’s view (the Commons file at 3,840 pixels), at the Rialto, Piazzetta, basin and Grand Canal mouth cameras. Neither was traced or measured.

- **The Scolari impression shows a state after 1631.** It draws Santa Maria della Salute with its dome beside the label of the Trinità, San Giorgio Maggiore with its finished façade and dome beside the old pointed campanile, a continuous range labelled Procuratie Nuove on the south side of the Piazza, and a quay with built lots along the whole Fondamente Nove. Each of these is later than 1600, so at those sites c. 1600 follows the dated records instead: the Trinità, which stood until 1631, the façade under way, ten arcades and a bare reclaimed band. The impression agrees with c. 1600 on the stone Rialto, the Library, the Zecca, the Procuratie Vecchie and the Redentore, which all stood by 1600.
- **Arzenti’s colours.** The view shows red-brown roofs, plaster in pink, ochre and cream, white Istrian stone on the Library, the Procuratie Vecchie, the Doge’s Palace and the stone Rialto with its arcaded shop rows, and a brick campanile under its spire. The c. 1600 palette, joined from 1500 and c. 1729, falls within that range. The view is 20–30 years later and schematic, so it supports C and grades no colour B.

## Source image

No plan of c. 1600 has a measured basis. The candidates below grade presence and form at B only for the state each depicts, at its own date. None grades footprint. For the c. 1600 edition they are comparisons: an attribute is graded B from one of them only where feature-level evidence, such as a dated record, shows that the depicted state already stood in 1600. Otherwise they support C.

| Candidate | Date | Holder and link | Rights | What it shows | Use |
| --- | --- | --- | --- | --- | --- |
| **Stefano Scolari (publisher), *Venetia*, bird’s-eye plan engraved on four sheets** | 1603–1655 (museum) | Rijksmuseum, RP-P-1952-235. [Object record](https://www.rijksmuseum.nl/en/collection/object/Plattegrond-van-Venetie--dd80e1521e14c3b3480a11d587384621) · [Commons file, 7,874 × 4,686 px](https://commons.wikimedia.org/wiki/File:Plattegrond_van_Venetië_Venetia_(titel_op_object),_RP-P-1952-235.jpg) | Public domain (Rijksmuseum) | Whole city with buildings in elevation, north up, a dedication and a numbered key. Sheet 578 × 982 mm | **Recommended as the source link and comparison.** The open, high-resolution plan nearest to 1600. Its date window is wide, and whether the plate copies Salvioni’s plan of 1597 is not settled. Check the Procuratie Nuove, San Giorgio’s façade and the Prigioni to date the state shown |
| Gian Battista Arzenti, *View of Venice*, oil on canvas, 205 × 475 cm | 1620–1630 | Museo Correr, Cl. XVI n. 0020. [Commons file, 9,625 × 3,640 px](https://commons.wikimedia.org/wiki/File:(Venice)_Veduta_di_Venezia_-_Gian_Battista_Arzenti_-_Museo_Correr.jpg) | Public-domain painting; photograph released on Commons | Bird’s-eye view in colour. The stone Rialto bridge, the Piazza and the Arsenale are legible | Colour comparison. The only colour source near 1600. Its colours are B for 1620–1630, but for c. 1600 only where evidence shows the surface was unchanged since 1600; otherwise C. It is 20–30 years late and schematic |
| Anonymous copy after Giacomo Franco’s plan, *Venetia* | Prototype: Franco’s plan of 1597. The copy’s first state is undated and later than 1597. The linked impression is the fifth of seven states, with Stefano Mozzi Scolari’s address, 1640–1660 | Dealer record only: [Antiquarius](https://www.antiquarius.it/it/cartografia-rara/9928-venetia.html), citing Schulz (1970), p. 61, nn. 60–63. Swaen cites the same numbers for the plan it gives to Scolari after Salvioni, so both appear to describe one plate | Not found in an open collection | Plan, 540 × 400 mm, with views of the Piazzetta and the new Rialto bridge. Schulz notes that the Redentore and the Zitelle are named but not drawn | Not usable until an open copy of an early state is found |
| Bernardo Salvioni, plan of Venice | 1597 | Cited by [Swaen](https://www.swaen.com/listing/venetia/23189) as the model for Scolari’s smaller plan; Schulz 1970, p. 61, nn. 60–63 | Not found in an open collection | — | Find a copy. It would date the Scolari plate |
| Giacomo Franco, title print with a small plan and the Rialto bridge | 1610 | Rijksmuseum BI-1971-265-2. [Object record](https://www.rijksmuseum.nl/en/collection/object/Titelprent-met-plattegrond-van-Venetie--d5bf36a78a041d34adf3a84e1a6d5ceb) | Public domain (Rijksmuseum) | Small plan, 227 × 176 mm | Too small for geometry |
| Matthäus Merian, bird’s-eye view | 1636 | [Commons file](https://commons.wikimedia.org/wiki/File:1636_bird%27s_eye_view_of_Venice_by_Matth%C3%A4us_Merian.jpg) | Public domain | Whole city | Too late for c. 1600 |

Other plans of the 17th century on Commons are listed in its [category](https://commons.wikimedia.org/wiki/Category:17th-century_maps_of_Venice). The file titled “Venice 1610” there is the Braun and Hogenberg plan after Zaltieri, 1565, and does not show the stone bridge. [Commons](https://commons.wikimedia.org/wiki/File:Venice_1610.jpg)

## What changed between 1500 and c. 1600

“State” is the state at 1600. “Atlas” says what the existing geometry already covers. Event ids refer to `research/data/period-city/events.json`, whose rows record each change as absent in 1500 and present by c. 1729.

### San Marco

| Change | Earliest | Latest | State | Sources | Atlas |
| --- | --- | --- | --- | --- | --- |
| Campanile belfry and gilded spire rebuilt by Pietro Bon after the 1511 earthquake; angel set on 6 July 1513 | 1511 | 1513 | Complete | [Procuratoria, campanile](https://www.basilicasanmarco.it/basilica/campanile-2/) | 1500 shows the plank roof. Later editions show the spire. [City landmarks](city-landmarks.md) |
| Procuratie Vecchie rebuilt after the fire | 1514 | 1538 | Complete | `procuratie-vecchie-rebuilt` | Covered by the event |
| San Geminiano rebuilt | 1505 | 1557 | Complete | `san-geminiano-rebuilt` | Covered |
| Zecca rebuilt by Sansovino | 1536 | 1545 | Complete | `zecca-rebuilt` | Covered |
| Libreria Sansoviniana | 1537 | 1588 | Complete. Works ran until the meat market was cleared in 1588 | `libreria-sansoviniana-built` | Covered |
| Loggetta at the foot of the campanile | 1537 | 1549 | Complete | [Procuratoria, Loggetta](https://www.basilicasanmarco.it/basilica/campanile-2/la-loggetta/). The campanile page dates its placing to July 1542 | `loggetta-built`. The c. 1729 stock carries it |
| Old south side demolished for the Procuratie Nuove | 1581 | 1591 | Complete | `procuratie-nuove-site-cleared` | Covered |
| Procuratie Nuove | 1583 | 1660 | **Under construction.** The first ten arcades, at the Library end, stood when Scamozzi was dismissed in 1597. Twenty stood by 1611 | `procuratie-nuove-built` (Morolli 1994, through [it.wikipedia](https://it.wikipedia.org/wiki/Procuratie_Nuove)) | Cut the c. 1729 form back to the first ten arcades (C). Progress between 1597 and 1611 is open |
| Torre dell’Orologio: tower 1496–1499, side wings 1506 | 1496 | 1506 | Complete, without the additions of 1757 | [it.wikipedia](https://it.wikipedia.org/wiki/Torre_dell'Orologio_(Venezia)) | 1500 has the tower. c. 1729 has the 1506 wings. Today’s top storey of 1757 must not appear |
| Doge’s Palace canal wing | 1483 | 1565 | Complete. The fires of 1574 and 1577 changed rooms, not the outside | `doges-palace.json`; [MUVE](https://palazzoducale.visitmuve.it/en/building-and-history/) | Covered |
| Prigioni Nuove on the Riva: designed 1563 by Rusconi, resumed 1589 by Antonio da Ponte, finished 1614 by Antonio and Tommaso Contin | 1589 | 1614 | **Under construction** | [Ministero della cultura](https://cultura.gov.it/luogo/palazzo-delle-prigioni) | `prigioni-nuove-built`. The c. 1729 roof unit carries the finished block; c. 1600 marks the site |
| Ponte dei Sospiri | 1600 | 1614 | **Absent or just begun** | 1600–1603 ([it.wikipedia](https://it.wikipedia.org/wiki/Ponte_dei_Sospiri)) against 1614 ([MUVE, Prigioni](https://palazzoducale.visitmuve.it/percorsi-e-collezioni/le-prigioni/)) | Not in the event register. Leave out of c. 1600 |

### Rialto

| Change | Earliest | Latest | State | Sources | Atlas |
| --- | --- | --- | --- | --- | --- |
| Fire of 1514; Fabbriche Vecchie by Scarpagnino | 1520 | 1522 | Complete | [Canal Grande catalogue](https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-sinistro/57-fabbriche-vecchie) | `fabbriche-vecchie-built`. c. 1729 has the market (`san-polo-market-c1729.json`) |
| Palazzo dei Camerlenghi rebuilt and enlarged | 1520s | 1520s | Complete | [Agazzi 2023](https://iris.unive.it/retrieve/feb91477-e2c6-42cc-9fa0-cd2145971ba6/AGAZZI_2023_RIALTO_978-88-6969-670-1-ch-02.pdf), citing Calabi and Morachiello 1987, pp. 82–90 | c. 1729 frontage exists (`src/camerlenghi-frontage.js`) |
| Fabbriche Nuove by Sansovino | 1554 | c. 1556 | Complete | [Canal Grande catalogue](https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-sinistro/59-fabbriche-nuove) | `fabbriche-nuove-built`. c. 1729 has it |
| Stone Rialto bridge | 1588 | 1591 | Complete | `rialto-stone-bridge` | Covered |
| San Giacomo di Rialto replanned | 1601 | 1601 | **Not yet** | `san-giacomo-di-rialto-replanned` | Revert to the 1500 form |
| Fondaco dei Tedeschi rebuilt after the fire of January 1505 | 1505 | Not checked | Complete (C) | [City landmarks](city-landmarks.md). The completion year was not checked here | Covered by the Fondaco model |

### Grand Canal palaces

| Change | Earliest | Latest | State | Sources | Atlas |
| --- | --- | --- | --- | --- | --- |
| Ca’ Vendramin Calergi | 1481 | 1509 | Complete, before Scamozzi enlarged its garden wing in 1614 | [it.wikipedia](https://it.wikipedia.org/wiki/Ca%27_Vendramin_Calergi), citing Priuli via Brusegan | `ca-vendramin-calergi-built`. The c. 1729 roof units include the 1614 wing |
| Ca’ Corner della Ca’ Granda by Sansovino | after 1532 | not read | Complete by 1600 (C) | [it.wikipedia](https://it.wikipedia.org/wiki/Palazzo_Corner_della_Ca%27_Granda), citing Morresi 2000: authorised after 1532, Sansovino engaged 1537, estimate filed 1543 | c. 1729 stock. Completion year open |
| Palazzo Grimani di San Luca by Sanmicheli | 1556 or 1561 | 1575 | Complete | [Canal Grande catalogue](https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-destro/152-palazzo-grimani-di-san-luca) (1556–1557 to 1575); [Web Gallery of Art](https://www.wga.hu/html/r/rusconi1/grimani.html) (1561–1575) | c. 1729 stock |
| Palazzo Soranzo Cappello | 1550 | 1600 | Complete or nearly | `palazzo-soranzo-cappello-built` | Covered |
| Palazzo Mocenigo at San Stae enlarged | 1600 | 1630 | **Not yet** | `palazzo-mocenigo-san-stae-enlarged` | Revert |

### Giudecca, San Giorgio and the basin

| Change | Earliest | Latest | State | Sources | Atlas |
| --- | --- | --- | --- | --- | --- |
| Il Redentore | 1577 | 1592 | Complete | `redentore-built` | Covered |
| Le Zitelle | 1581 | 1588 | Complete | `zitelle-built`, `zitelle-church-built` | Covered |
| San Giorgio Maggiore church by Palladio | 1565 | 1611 | **Body complete; façade under way or not begun** (1597–1610 or 1607–1611) | `san-giorgio-maggiore-church` | c. 1729 form needs the façade removed or marked as a site. The old campanile stands (`san-giorgio-campanile-rebuilt`) |
| Santissima Trinità at the Dogana point | — | 1631 | **Standing** | `trinita-cleared-for-salute` | Restore it. The Salute (`salute-built`, 1631–1687) is absent |
| Dogana da Mar | — | 1676 | **The earlier customs house** | `dogana-da-mar-built` | Revert to the earlier building |

### Castello and the Arsenale

| Change | Earliest | Latest | State | Sources | Atlas |
| --- | --- | --- | --- | --- | --- |
| Arsenale Novissimo: covered slips of San Cristoforo 1527, Novissima Granda and Loreto 1544, Novissimetta from 1545 | 1527 | after 1545 | Complete | [veneziamuseo, Novissimo](http://www.veneziamuseo.it/ARSENAL/schede_arsenal/arsenal_novissimo.htm) · [Novissimetta](https://www.veneziamuseo.it/ARSENAL/schede_arsenal/novissimetta.htm) | `arsenale-novissimo-slips-built`. Covered by the c. 1729 Arsenale |
| Gaggiandre water slips attributed to Sansovino | 1568 | 1573 | Complete | [Venice the Future, caption](https://www.venicethefuture.com/schede/it/316-aliusid=316.htm) (*secondary only*) | c. 1729 Arsenale |
| Corderie (Tana) rebuilt by Antonio da Ponte, 315 m long | 1579 | 1583 | Complete | [veneziamuseo, Tana](https://www.veneziamuseo.it/ARSENAL/schede_arsenal/tana_tanetta.htm), citing the façade inscription | c. 1729 Arsenale |
| San Francesco della Vigna rebuilt, with its campanile | 1534 | 1582 | Complete | `san-francesco-della-vigna-rebuilt`, `san-francesco-della-vigna-campanile-built` | Covered. The façade’s own date was not checked |
| San Pietro di Castello rebuilt | 1596 | 1619 | **Under construction** | `san-pietro-di-castello-rebuilt` | Mark as a site |
| San Lorenzo rebuilt | 1592 | 1602 | **Under construction** | `san-lorenzo-rebuilt` | Mark as a site |
| San Giorgio dei Greci | 1539 | 1577 | Complete | `san-giorgio-dei-greci-built` | Covered |

### Waterfronts and new land

| Change | Earliest | Latest | State | Sources | Atlas |
| --- | --- | --- | --- | --- | --- |
| Zattere stone quay, decreed 8 February 1519 m.v. | 1520 | 1729 | **Unknown extent** | `zattere-quay` | No completion date. Show the 1500 shore with a partial quay, marked uncertain |
| Fondamente Nove quay | 1588 | 1607 | **Under construction** | `fondamente-nove-quay` | Partial. Its extent in 1600 is open |
| Sacche behind the Fondamente Nove filled and sold | 1588 | 1641 | **Partly filled** | `fondamente-nove-sacche-filled` | Sales from 1593. Show as reclaimed ground, few buildings |

### Other dated changes already in the register

These are complete by 1600 and covered by their events: `san-salvador-rebuilt` (1507–1534), `san-sebastiano-rebuilt` (1506–1548), `san-zulian-rebuilt` (1553–1580), `san-fantin-rebuilt` (1507–1564), `santi-apostoli-rebuilt` (1575), `san-trovaso-rebuilt` (1584–1591), `san-felice-rebuilt` (1531), `san-giuseppe-di-castello-built` (1512–1525), `san-martino-castello-rebuilt` (1546), `san-giovanni-di-malta-rebuilt` (1565), `san-gallo-church-built` (1581), `san-francesco-di-paola-rebuilt` (1588), `ospedaletto-church-built` (1575), `san-giovanni-grisostomo-campanile-built` (1590), `santo-stefano-campanile-restored` (1585), `carmini-chancel-rebuilt` (1507–1514), `san-rocco-dome-completed` (1507), `scuola-dalmata-seat-built` (1501–1552) and `san-giovanni-in-bragora-rebuilt` (1475–1505). Under way in 1600: `san-nicola-da-tolentino-built` (1591–1602), `san-luca-rebuilt` (1550–1617) and `teatro-san-luca-built` (1595–1622).

## Changes after 1600 to remove from c. 1729

Every event that starts after 1600 and is present by c. 1729 must be reverted. In the register these are: `santa-maria-formosa-campanile-built`, `angelo-raffaele-rebuilt`, `san-beneto-rebuilt`, `teatro-san-moise-built`, `ca-pesaro-built`, `trinita-cleared-for-salute`, `salute-built`, `san-moise-rebuilt`, `ghetto-novissimo`, `sant-antonin-rebuilt`, `teatro-san-samuele-built`, `santa-maria-di-nazareth-built`, `teatro-sant-angelo-built`, `dogana-da-mar-built`, `carmini-campanile-rebuilt`, `san-trovaso-campanile-rebuilt`, `teatro-san-giovanni-grisostomo-built`, `santa-maria-del-giglio-restored`, `san-vidal-rebuilt`, `san-samuele-restructured`, `santa-sofia-restructured`, `eremite-church-built`, `san-marziale-rebuilt`, `santa-maria-della-fava-rebuilt`, `san-giacomo-di-rialto-replanned` and `palazzo-mocenigo-san-stae-enlarged`. Events that end after 1600, such as the Procuratie Nuove and San Giorgio’s façade, need a partial state.

## Edition title and note

The packet's `editionNote` ([c1600.json](../../data/period-city/c1600.json)) gives them:

**c. 1600 · Palladio and the stone Rialto / 1600 circa · Palladio e il Rialto di pietra**

- EN: By 1600 the stone Rialto bridge of 1588–1591 spans the Grand Canal, and Palladio’s Redentore and San Giorgio Maggiore face the basin. Sansovino’s Library, Mint and Loggetta frame the Piazzetta, while the Procuratie Nuove and the new prisons are still rising. Built back from the c. 1729 plan with dated records, and compared by eye with Arzenti’s view of 1620–1630 and with an impression of Scolari’s plan that shows the city after 1631.
- IT: Nel 1600 il ponte di Rialto in pietra, costruito nel 1588–1591, scavalca il Canal Grande, e il Redentore e San Giorgio Maggiore di Palladio guardano il bacino. La Libreria, la Zecca e la Loggetta di Sansovino incorniciano la Piazzetta, mentre le Procuratie Nuove e le nuove prigioni sono ancora in costruzione. Ricostruzione a ritroso dalla pianta del 1729 circa con documenti datati, confrontata a vista con la veduta di Arzenti del 1620–1630 e con un esemplare della pianta di Scolari che mostra la città dopo il 1631.

## Gaps

- How many Procuratie Nuove arcades beyond the ten of 1597 stood in 1600.
- The extent of the Zattere and Fondamente Nove quays in 1600.
- Whether San Giorgio’s façade was begun by 1600.
- The date and model of the Scolari plate, and an open copy of Salvioni’s plan (1597), Franco’s plan (1597) or an early state of the copy after Franco.
- The Bridge of Sighs: 1600–1603 or 1614.
- Primary records for the event rows of the Loggetta (`loggetta-built`), the Prigioni (`prigioni-nuove-built`), the Fabbriche Vecchie and Nuove (`fabbriche-vecchie-built`, `fabbriche-nuove-built`), Ca’ Vendramin (`ca-vendramin-calergi-built`) and the Arsenale slips (`arsenale-novissimo-slips-built`). None was found online, so each row says what is missing and keeps date grade C.
- The Venice Project Center traced and named 219 features on Merian’s view (`merian-1636`). They are a reading list for this edition, not evidence. [Names on the woodcut](woodcut-labels.md#their-other-maps)
