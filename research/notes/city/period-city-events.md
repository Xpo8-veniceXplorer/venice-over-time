# Dated events for the citywide rebuild

[`research/data/period-city/events.json`](../../data/period-city/events.json) lists dated changes to land, water, block extents or building presence that a rooftop camera would see. The citywide pipelines use it to carry the 1808 cadastre forward to 1846–1913 and back to 1500 and c. 1729, and to take 1997 back from the CTRN survey. It answers step 3 of [Research before modeling](../../../docs/citywide-3d-delivery-plan.md#research-before-modeling). [`test/period-city-events.test.js`](../../../test/period-city-events.test.js) checks the schema.

## Method

**Reuse first.** The district notes, district packets, edition sources, landmark notes, `research/data/places.json` and the dated surfaces of the city bake were read before any new research. Every event that rests on that work names the repository files in `repoEvidence` and cites the same external records they cite. Geometry points at existing features where they exist: surface IDs in `public/city/revisions.geojson` (the output of `scripts/city-geography.py`), feature IDs in `research/data/district-work/`, and stock footprint IDs in the bake script.

**Then the gaps.** The online research used three kinds of source:

- Studies that cite archive records: Svalduz and Carraro in *Insula Quaderni* 17, Galeazzo in *Ateneo Veneto* (2019), Randolfi in *Insula Quaderni* 4, and Menichelli.
- Primary records that could be read online: the *Gazzetta di Venezia* for 1870–1899 on archive.org, the 1808 register transcribed by EPFL, the Austrian cadastre sheets of 1838–1846 through the archive’s IIIF service, and dated plans and photographs already registered in the atlas.
- Secondary histories and lists, cited as such.

**The 1808 check.** The Napoleonic cadastre is a dated survey that falls between the c. 1729 and 1846 editions. Its sheets record surveys of 1808–09, so ranges bracketed by it use 1808 as the earliest year and 1809 as the latest. Every canal fill was tested against it. Each present street on a filled course was taken from OpenStreetMap (Overpass, 27 November 2026). Points were sampled about every 4 m along it, and the EPFL 1808 class under each point was recorded: water, street, building or courtyard. The shares are quoted in each record. Above about 40% water, the canal was still open in 1808. Below 5% water, with mostly street or building, it was already filled. Water at the very ends of a street, where it meets a surviving canal, is discounted; this applies to Via Eugenia (7%) and Santi Apostoli (6%). Anything else between is inconclusive. Those records have no primary record and say why.

Three canals were checked differently. The Rio de Sant’Andrea was checked at its western end. The Rio de la Crea, whose surviving street is a 9 m stub, was checked against the 1808 water polygon on its filled reach. The San Leonardo and Rio de la Crea records carry the changed reach as a polygon, and the full route is only the `site`. The vector edition is weakest at canal banks (its authors aligned it to OSM), so the 1808 sheets themselves still need a check (see open items).

**Fields.** `earliest` and `latest` are the supported bounds of the change, from its first visible works to the first record of the completed state. `effect` assigns each edition slot (0 = 1500 … 7 = Today) to `before` or `after`. A slot whose nominal year falls inside the range carries an `effectNote` with the chosen default and how to settle it. Nominal years are 1500, 1729, 1846, 1863, 1886, 1913, 1997 and 2026. `geometryRef` is a list. Each entry has a role (`before`, `after`, `both` or `site`) and one of four types: an OSM way, relation or node; a repository feature ID; EPFL 1808 feature IDs with their `geometry_id` (null for water and street features, which have none); or a lon/lat polygon with its derivation. `primaryRecord.inspected` says whether the record itself was read for this list. A record cited only through a study stays `false`. An optional bilingual `cardNote` qualifies the date on the card of a wall the event dates, where the source gives the date only as probable.

**Kinds.** The seven kinds in the brief are used, plus `canal-cut` for four changes that turn land into water: the Rio Novo, the removal of the Arsenale Isolotto, the reopened Rio de la Crea and the three-way break of the Sacca San Biagio. None of the seven fits these, and a pipeline has to treat them as the reverse of a fill.

**Date grades in the 29 November 2026 audit (`2f3c21c0`).** The directory recounts the grades from the event register for each published collection. The grades follow the plan's [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard):

- **A:** a primary record read online fixes the dates. The test enforces this. There are 12: the railway bridge, the Strada Nova from Santi Apostoli to Santa Sofia, Campo Manin, the Arsenale dry docks and their 1887–90 extension, Via XXII Marzo, the first Molino Stucky, the 1901–08 Pescheria, the collapse of the Santa Ternita bell tower, the stone Rialto bridge (1588–1591), and the fall and rebuilding of the San Marco campanile (1902, 1903–1912), from dated wire reports in the Library of Congress.
- **B:** a dated depiction brackets the change, a study cites a specific dated record that was not read, or two independent secondary sources agree. Since the [source audit](event-sources-audit.md), this must hold at each end of the range, including the start of works. There are 38.
- **C:** a single secondary account, compiled lists from one author, or brackets between plans of unknown survey date, or independent support at one end of the range only. There are 121.

Every canal fill taken from the two lists is C, because the Conoscere Venezia list and the Wikipedia list both come from Zucchetta and are not independent. Via Eugenia is B: a decree is cited and the 1808 survey agrees. Where the 1808 survey contradicts a listed year, the record says so and the range is narrowed.

**After the 10 December 2026 audit.** The register holds 230 events: 13 at A, 51 at B and 166 at C. The new A is the 1996 Fenice fire, from a dated wire report. 88 events have a primary record, and 23 more rest on two secondary sources marked `"independent": true`. The other 119 keep date grade C, and each says in `corroborationPending` what is missing. [`test/dated-change-rule.test.js`](../../../test/dated-change-rule.test.js) enforces the rule, and the research directory counts the 119 as one open question. [Second pass](event-sources-audit.md#second-pass-10-december-2026)

## Coverage at the 29 November 2026 audit

Each event goes into one bucket:

- **1500→1808:** `latest` ≤ 1808.
- **1808→1913:** `earliest` ≥ 1808 and `latest` ≤ 1913.
- **1913→1997:** `earliest` ≥ 1913 and `latest` ≤ 1997.
- **After 1997:** `earliest` > 1997.
- **Across:** any range that crosses 1808, 1913 or 1997.

Area rows count an event once in each area it names, so they sum to more than the bottom row. San Marco includes San Giorgio Maggiore, and Castello includes Sant’Elena.

| Area | 1500→1808 | 1808→1913 | 1913→1997 | After 1997 | Across | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cannaregio | 9 | 19 | 3 | 2 | 2 | 35 |
| Castello | 4 | 12 | 4 | 1 | 6 | 27 |
| Dorsoduro | 5 | 15 | 4 | 1 | 3 | 28 |
| Giudecca | 3 | 7 | 4 | 1 | 2 | 17 |
| San Marco | 21 | 12 | 4 | 0 | 2 | 39 |
| San Polo | 4 | 10 | 0 | 0 | 0 | 14 |
| Santa Croce | 6 | 6 | 8 | 1 | 1 | 22 |
| All events | 49 | 78 | 23 | 5 | 16 | 171 |

The 16 events that cross a boundary are:

- six that straddle 1808, mostly canal fills and the Napoleonic gardens
- the San Giorgio harbour wall and the Santa Marta beach, which also straddle 1808 and are each bracketed between two depictions
- the Rio Morto, the Rio dei Sechi, the Marittima western mole, the Junghans factory, the Piemonte dock and the later Sant’Elena fill, each of which crosses 1913
- the Fenice reconstruction, which runs from 1996 to 2004, and the second ex-Fregnan lot, whose works ran from November 1995 to January 1998

By kind, there are 44 canal fills, 61 constructions, 31 demolitions, 13 reclamations, 10 bridges, 6 quays, 4 canal cuts and 2 street cuts.

Seven events end after 17 September 1997: the Fenice reconstruction (1996–2004), the reopening of the Rio de la Crea, the Junghans conversion, the second ex-Fregnan lot, the Ponte della Costituzione, the new Australian pavilion and the court in the Santa Marta Cubo. They are kept because 1997 comes from modern surveys, and these changes must be removed from them.

## What the 1808 check changed

- **Rio di San Leonardo was filled in two stages.** Ughi shows the whole reach open. At 1 m sampling, the 1808 vector shows water for the first 55 m east of the Cannaregio Canal and street from there to the eastern end. Each reach has its own polygon, split at 56 m. The 1787 date in one list fits the eastern reach and the 1818 date fits the western one, but neither list names a reach, so the assignment is provisional until the original sheet is checked. The atlas result is the same either way (water in c. 1729, street in 1846).
- **Via Eugenia (Via Garibaldi) was already a street in 1808.** The share is 93% street along way 987533468. This supports the 1807 date and rules out 1810–12.
- **Rio Barba Frutariol and Rio dei Nomboli were still open in 1808.** This rules out the 1806 and 1802–05 dates in the Wikipedia list. Their ranges now start at 1808.
- **Fills dated before 1808 are confirmed** at San Paternian, Bagatin, Persemolo, Santi Apostoli, Franceschi, Sant’Antonin, San Tomà, Parucheta, Pergola, Lanza, Assassini and Mandola. Rio Terà Sant’Andrea is street in 1808 too, consistent with the c. 1500 date for that reach.

The Sacca della Misericordia is not an event. Galeazzo (2019, p. 54) shows that Contin's 1607 proposal to fill it was never carried out, so it stays water in every edition.

## Churches demolished after 1808

The bake carries every 1808 parcel into 1846–1913 unless an event removes it. To find the demolished churches it was still drawing, every register entry with the quality “CHIESA” (about 120) was matched against the list of demolished churches in [Chiese di Venezia](https://it.wikipedia.org/wiki/Chiese_di_Venezia). Former churches are matched too: they are registered under other qualities, with “altre volte” or “soppressa” in the description, such as the Anconetta (“Locale altre volte ad uso di Chiesa”, quality LOCALE). Eighteen demolitions of a church, oratory or bell tower were added, each pointing at its EPFL 1808 building features:

- **Corpus Domini, Santa Maria dei Servi and Santa Marina (B).** The Austrian cadastre sheets Cannaregio XI, Cannaregio VIII and Castello II were read through the archive’s IIIF service.
  - **Corpus Domini.** Cannaregio XI shows the convent ground as one unbuilt parcel and the church front as the “Campo del Corpus Domini”.
  - **Servi.** Cannaregio VIII shows the church nave, the west and east wings and most of both cloisters as open parcels. Buildings still stand on both fondamente: the north range, the north-east cloister’s frontage, a block north of the church’s north-west corner, the south chapels and a small building by the passage. The sheet was fitted to the 1808 vector at three points with residuals under 1 m. The event records the cleared and the surviving parts as separate polygons cut from the 1808 outlines. Only the east wing is cleared whole, so a bake has to cut the other parcels.
  - **Santa Marina.** Castello II shows houses, not a church.
- **Sant’Agostin (C in the event register).** Tassini’s 1872 edition reports demolition in progress. His 1885 account (p. 62) dates the complete clearance of the church to 1873. Levi (1890, §2, p. 14) gives 1872 for the church and tower and 1873 for the workers’ houses. [San Polo source check](../registers/gaps-west-san-polo-sites.md#levis-explicit-date-for-the-santagostin-tower)
- **The Santa Ternita bell tower (A).** The *Gazzetta di Venezia* of 15 December 1880 reports its collapse, and gives it as 22 m tall.
- **The Santa Maria Nova bell tower (B)**, demolished in January 1839. Levi (1890) and the encyclopaedia agree independently.
- **Twelve more (C):** San Vio, San Mattio, Santa Maria in Broglio, the Umiltà, San Boldo, San Severo, the Incurabili church, Sant’Angelo, the Santa Ternita church, the Santa Maria Nova church, San Stin and the Anconetta oratory (1855). Each rests on Tassini’s *Curiosità veneziane* (1872) and Wikipedia, which may not be independent, or on one of them alone.

For Santa Marina in Castello, Moschini (1815, vol. II, p. 668) writes “già atterrata” when describing the transfer of the Marcello monument. This testimony conflicts with the reported 1820 demolition.

**Next city bake.** Update the Lattuga clause in the Moschini secondary source note for `santa-marina-demolished` to record that San Nicolò della Lattuga was already demolished by 1815 (vol. II, p. 507). Refresh both medieval canal datasets, which store the checksum of the entire `events.json` file.

**Prossima rigenerazione dei dati della città.** Aggiornare il passaggio sulla Lattuga nella nota della fonte secondaria di Moschini per `santa-marina-demolished`, indicando che San Nicolò della Lattuga era già demolita entro il 1815 (vol. II, p. 507). Rigenerare i due dataset dei rii medievali, che registrano il checksum dell’intero file `events.json`.

Where houses or a public building replaced a church, the bake’s church rule carries a modern outline lying mostly on the church parcel back to 1846, as part of the church. Two replacements are now dated: the Santa Marina houses are the demolition’s after state, from 1846, and the San Vio chapel (1864–72) has its own construction event, from c. 1886. San Severo’s prisons and the Albergo Luna at the Ascensione have no replacement footprint or date in the list yet, so their modern outlines remain undated.

### Footprints for three constructions

- **Cotonificio Veneziano.** The 1883 block survives as the IUAV Cotonificio (OSM way 138843454), with grade C for the footprint. The c. 1886 and 1913 plans draw one block of the same proportions. Its 55 m offset on the registered plans matches San Nicolò dei Mendicoli and the Terese beside it. The Wagner & Debes plan that defines c. 1886 labels the mill, so the event now runs from 1882 to the c. 1886 plan, with completion reported in 1883, and c. 1886 shows it.
- **First Santa Lucia station (1861).** No defensible building footprint was found. The guidebook plans merge the passenger building with the train shed and sit 35–40 m off at the Scalzi, and the building was replaced. Only the yard extent is traced.
- **Palazzo dell’Esposizione (1894–95).** No defensible footprint was found. The palace reused Meduna’s Cavallerizza and the 1887 Palazzo dei Concerti and was enlarged until 1977, so today’s outline is not the 1895 one. Only the guidebook site mark is traced.

## Churches and towers built or rebuilt after an edition

The bake carries a modern church, bell-tower or monument outline back at its Today height, on the assumption that it persisted. The San Marco re-check after I5 and the follow-up re-check after I5 found churches that stood in their present form in 1500 or c. 1729 although they were built or rebuilt later. The I6 sweep checked every church, convent church, scuola and bell tower that the bake carried back in its present form to an edition from 1500 to 1913. Each OpenStreetMap outline was matched through Wikidata to its Italian Wikipedia article, and the article's dates for the present building were compared with each edition year. The cited revision of each article is pinned in the event.

58 construction events (C) were added. A rebuilding, a restructuring that gave a church its present appearance, and a partial rebuilding of a chancel or a tower each count. [`church-rebuilds.json`](../../data/period-city/church-rebuilds.json) gives what the bake draws in each edition before each event:

- **The earlier church (`earlier`).** Where an earlier church stood on the site, the present outline's parts stand at 9 m, the nave eaves of the atlas type for parish churches (`churchType` in [`medieval-landmarks.json`](../../data/period-city/medieval-landmarks.json)), graded C. The card says what stood there and what replaced it. This applies to San Moisè and San Fantin, San Salvador, San Giovanni in Bragora and 35 more churches in 1500, and to 13 of them in c. 1729. Parts that a source dates on their own follow their own event: San Francesco della Vigna's bell tower, begun in 1543, and San Rocco's dome, finished in 1507, stand in 1500 as part of the earlier church. The Carmini chancel, rebuilt in 1507–14, does too, although no OpenStreetMap way maps it, so its event pins the stock outline as a polygon.
- **Nothing (`omitted`).** Where no earlier building on the site is recorded, as at San Giorgio dei Greci, the Pietà, the Gesuati and the Torre di Porta Nuova, the present outline is left out. The edition's 1808 roof units stay off its whole footprint, and a church, bell-tower or chapel parcel lying mostly inside it does not stand at all.
- **A stand-in (`standin`).** Where the same or an earlier building stood but no source gives its form, the present outline stands in at its present height with height D. This applies to the San Salvador bell tower, finished only in 1895, from 1500 to c. 1886; to the Sant'Antonin and Carmini towers; to the Santo Stefano tower, which lost its spire in 1585; and to the Scuola di San Giorgio degli Schiavoni in 1500.

An edition that falls inside a construction range shows the earlier state unless the source records the new church in use by then. The event's `effectNote` says which. The rule also covers parts that the storey rule keeps at their Today height off the 1808 records, and kept walls at their Today height, which keep their own treatment. Bell towers and apses that predate their church's rebuilding, or that no source dates, keep their own carry-back (`keep`), and their cards say why. A part can take its own treatment (`parts`), as the Angelo Raffaele and San Francesco di Paola towers do, and an edition its own text and grades (`editions`), as San Maurizio does in c. 1729 (see [the I7 bake](period-city.md#the-i7-bake)). [`bake-i6-corrections.json`](../../../public/reviews/district-audits/bake-i6-corrections.json) lists every case by row and edition, and every church checked that holds, with its reason.

## Gaps from the district audits

The 1997 and Today district audits found six gaps. Five events were added and four records were corrected.

- **Australian pavilion (Castello).** Philip Cox’s pavilion (1988) and its replacement by Denton Corker Marshall (2014–15) are separate events, so the 1997 scene must not show the 2015 building. The Cox outline is not digitized. OSM created way 138800546 in November 2011, before the replacement, but moved its vertices about 6 m in October 2015 and added one in 2022, so its history yields no Cox outline. The 9 July 1998 frame shows a smaller roof in the north-east part of the present outline, so the Cox event gives the site only.
- **Santa Marta housing (Dorsoduro).** The IACP quarter, 1924–34, rests on De Battisti Besi’s reading of the ATER files, Conoscere Venezia and Bauwelt. Its 21 present blocks are the ones on Zorzi’s 1931 plan. The six houses on Calle de le Case Nove are left out (see [Not yet covered](#not-yet-covered)).
- **The Cubo court (Dorsoduro).** The frames of 9 July 1998, 2006 and 30 May 2012 show a continuous roof with two light wells. OSM mapped the 421 m² court on 31 May 2024. A dated photograph shows the court open on 19 December 2019. The event ties the opening to the 2017–19 student-residence conversion at grade C, so 1997 keeps the roof whole.
- **Accademia bridge (1984–86).** The designer’s project list, the Art Bonus page and the municipality date the rebuild, which kept Miozzi’s profile. The footprint does not change.
- **La Fenice.** The event now ends at the final delivery of 8 May 2004. The theatre had reopened for its inaugural week on 14 December 2003.
- **Santa Lucia.** Tassini, writing in 1863, dates the church’s destruction to 1860, and the sanctuary dates the demolition of church and convent to 1861–63. The demolition now spans 1860–63, and c. 1863 still shows the church gone. The *Dizionario Biografico degli Italiani* confirms the 1934–35 station competition. The Giacomelli photograph of the Rio Novo (cat. GN000217) was inspected in a reproduction, so the Rio Novo date keeps grade B.

**For the next re-bake.** These events do not change the tiles by themselves: `scripts/period_city/blocks.py` skips constructions after 1809, and the 1997 pipeline drops stock only through [`post-1997.json`](../../data/period-city/post-1997.json). Two actions follow. Remove wall `osm-19222710-6063f4898fab2e71`, the 2015 pavilion, from 1846–c. 1886, where it is carried back, and from 1997, keeping it in Today. Roof over the court of wall `osm-23758150-0fbc4444c2cdf5fc`, the Cubo, in 1997, keeping it open in Today.

## Theatre halls and the Piazza’s lost buildings

The San Marco final reviews of 1500 and c. 1729 found two causes that need dated events ([1500 record](../../../public/reviews/district-audits/san-marco-1500-independent-final.json), [c. 1729 record](../../../public/reviews/district-audits/san-marco-c1729-independent-final.json)). Eleven events were added.

- **Theatre halls (C, San Cassiano B).** The block export carried the halls that the 1808 register names as theatres back to 1500 as single palazzi, such as San Benedetto at 15.5 m. Every register entry with the quality “TEATRO” was checked. Seven are halls, and each now has a construction event with its 1808 outline as `after` geometry: San Benedetto (1755–56), Sant’Angelo with its two timber porticoes (1676–77), San Moisè (1620–40), San Samuele (1655–56) and San Luca (1595–1622) in San Marco, San Giovanni Grisostomo (1677–78) in Cannaregio and San Cassiano in Santa Croce. San Cassiano’s 1808 hall is the theatre lengthened in 1763 by demolishing two houses. A theatre stood there from 1581, but no source maps it, so the outline is masked in c. 1729 too. A demolition event dates its end to 1812; the houses built in its place are not traced. La Fenice already had an event. The other entries are houses or rooms let to a theatre. Each date rests on the Italian and English encyclopedia entries, which are not independent, so six are C. San Cassiano’s 1763 rebuilding is B: the 1847 *Venezia e le sue lagune* dates it independently.
- **San Geminiano rebuilt (B), 1505–1557.** The encyclopedia entry and Balletti and others (2020) agree that Cristoforo da Legname began the new church in 1505 and Sansovino completed it in 1557. The woodcut shows the Gothic church before the works.
- **Procuratie Vecchie rebuilt (C), 1514–1538**, after the fire of 1512, including the five bays on the west side of the Piazza that Sansovino finished.
- **Zecca rebuilt (C), 1536–1545.** The sources differ on 1536 or 1537 for the start.

Six existing events now name the traced buildings of [`san-marco-lost-buildings.json`](../../data/period-city/san-marco-lost-buildings.json) as their `before` or `after` state. [The city bake](period-city.md#lost-buildings-of-piazza-san-marco) lists the changes for the next re-bake.

## Defaults that need checking

These are the slots where the evidence does not settle the state. Each record carries the default and the source that would settle it.

- **Rio Morto (Rio Terà Farsetti):** 1915 against 1851, affecting 1846 to 1913. The default keeps the water until 1913.
- **Fills straddling 1846:** Lista di Spagna and Pensieri default to the majority date. Combatti’s plan, surveyed in 1846, draws the filled reaches of the San Silvestro and Carampane canals as streets, which settles both. Rio Terà del Cristo and Drio la Chiesa are unresolved between 1818 and 1850. Romanelli’s 1818 covers only the Guglie–Anconetta reach of the Do Ponti. Check the plan revised through 1846 and the Austrian sheets.
- **Maddalena in 1500 and San Paternian in c. 1729.** Check the woodcut and Ughi.
- **Rio dei Sechi:** a partial fill before 1898 at an unknown place.
- **Ala Napoleonica in 1846 and c. 1863.** Correr dates completion only to the Austrian period.
- **Junghans in c. 1886 and 1913:** the first Giudecca plant is undated.
- **San Stin in 1846.** Closed in 1810 and demolished “a few years later”. The default is after; the Austrian San Polo sheet would settle it.
- **Arsenale Piemonte dock in 1913.** The event defaults to before, but the bake shows the headland in 1913. One of them has to change once the 1903–17 works are dated.
- **Marittima western mole doubling (1907–15)** in 1913, and **Sant’Elena’s fill after 1911** in 1913. Both default to before, which matches the bake. The Sant’Elena fill has no dated depiction between 1913 and the August 1996 aerial. Its footprint is the part of the 1997 trace outside the 1913 traces and the parade ground. The Baedeker neatline clips the 1913 trace on the east, so that edge may include older land.
- **Rio de la Crea:** only the last ~57 m before the Cannaregio Canal was filled in 1834 and reopened. The 1998 decision and the 21 July 2012 OSM mapping bound the reopening; 1997 keeps the street.
- **Molino Stucky:** the first mill (1883–84) is dated by the *Gazzetta*. The later phases (1890–96, 1907, 1920–25) rest on one secondary history, and the c. 1886 trace is an approximate group.

## Not yet covered

These visible changes still lack the dating or geometry needed for an event:

- the Clock Tower wings, which the bake already starts in c. 1729
- the completion of the Corderie
- the Arsenale Novissimo and Gaggiandre
- San Simeon Piccolo and the Gesuati, both under construction around 1729
- Ca’ Pesaro and Ca’ Rezzonico
- the Scalzi church and the rebuilt Fondaco dei Tedeschi
- the fills of the Isola delle Vergini (1869–71), the Darsena delle Galeazze (1810), the Sacca de la Toleta (1777) and the Rio de le Erbe
- the Magazzini generali (1885–96), the Marittima silo demolition (1978) and the ex-Saffa housing (1981–85)
- the date of the Campo di Marte reclamation in Dorsoduro
- the Strada Nova from Santa Sofia to Santa Fosca, which the 1871 notice does not cover
- the building-up of the Fondamente Nove lots, where the sales date only the land and Palazzo Donà (begun 1610) is the one dated building
- the six houses on Calle de le Case Nove at Santa Marta, probably the railway workers’ houses that Fano already records behind the Magazzini Generali in 1920 (De Battisti Besi, p. 122)
- San Provolo, made into houses in 1818, and San Giovanni Laterano, whose oratory went within a few years of the 1806 suppression: converted rather than cleanly demolished, with no dated outline of what was kept
- the Celestia church, demolished after 1810 on no dated source
- the churches of San Daniele (demolished 1839) and the Santo Sepolcro, which the register folds into their convents’ large outlines (relation/59 and relation/96), so no church outline can be removed on its own
- the replacement footprints and dates for San Severo’s prisons (after 1829) and the Albergo Luna on the Ascensione site
- San Nicolò della Lattuga (dei Frari) was demolished by 1815. In describing the provenance of a Crucifixion panel, Moschini (vol. II, p. 507) calls its former home the “chiesa atterrata di s. Niccolò de’ Frari”. The bake carries the combined convent and court footprint of parcel 11728 (geometry 1923, relation/629 and relation/439) into 1846–1913. The exact demolition year and the church’s separate footprint remain open. [San Polo source check](../registers/gaps-west-san-polo-sites.md#the-church-and-the-suppressed-convent-at-the-frari)
- Levi dates the Sant’Agostin bell tower’s demolition to 1872. Its footprint within the mixed 1808 parcel SH (geometry 15921), which also contains the cemetery and part of a rented house, still needs a dated plan. At the next city bake, update the geometry note for `sant-agostin-demolished` with the tower date and this footprint limit. / Levi data al 1872 la demolizione del campanile di Sant’Agostin. Una pianta datata deve ancora distinguerne il sedime all’interno del mappale misto SH del 1808, che comprendeva anche il cimitero e parte di una casa in affitto. Alla prossima rigenerazione dei dati della città, aggiornare la nota sulla geometria di `sant-agostin-demolished` con la data del campanile e il limite relativo al sedime.
- buildings that went up on the cleared Corpus Domini ground and have no footprint: a long range and a house on the Austrian sheet, the railway wax works (c. 1863), warehouses (c. 1886) and Direzione Compartimentale (1913)
- the Patronato for women released from prison, begun on the Servi site on 30 June 1862, which OpenStreetMap maps only as part of larger blocks

The *Gazzetta di Venezia* run on archive.org (1870–74 and 1880–99, with gaps) produced five of the nine grade-A dates, and it is the quickest route to more.

## Open items that need a person

Archive and reading-room work. No agent can do these, so they are recorded here as open:

1. **ASVe, Savi ed esecutori alle acque.** Reg. 330, cc. 24r–v and Senato, Terra, reg. 21, cc. 87r–v (Zattere decree, 8 February 1519 m.v.). Reg. 347, cc. 4v–5r and c. 23r, and reg. 323 (Fondamente Nove terminazione and lot sales, 1590–1641).
2. **ASVe, Prefettura dell’Adriatico.** B. 230, b. 307 fasc. 1 and b. 468 fasc. 10 (Napoleonic gardens, 1809–10). Also the *Bollettino delle leggi del Regno d’Italia*, 1807, part III, decree n. 261.
3. **Archivio Municipale di Venezia.** 1890-1894, I/4/11 and Contratti C/2 n. 1862 (Sant’Elena, 1884–89). 1915-1920, I/4/10 (Sant’Elena, 1920). The municipal works files for each nineteenth-century canal fill.
4. **The original Napoleonic cadastre sheets (ASVe, Censo stabile)**, unless a usable online copy turns up, at the canal banks where the vector edition gives an ambiguous or two-stage result: San Leonardo, Ballini, Sant’Isepo, Do Ponti and Gesù e Maria.
5. **Printed sources not found online:** Società veneta (1881), pp. 56–78; Morolli (1994) on the Procuratie Nuove; Miozzi’s 1932 report on the Accademia bridge; Ballio’s article on its 1984–86 rebuild in *L’Industria Italiana delle Costruzioni* no. 194 (December 1987).
6. **IUAV archives:** the Cappai–Mainardis construction photographs of the ex-Fregnan first lot.
7. **ATER Venezia archive.** Santa Marta, fald. 460 and 462 (the IACP estates, 1920–34), cited by De Battisti Besi.

The independent research review of this list is recorded with its pull request.
