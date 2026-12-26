# Minor islands source register, 1500 to Today

This register collects the evidence for the `minor-islands` area of the [lagoon islands plan](../../../docs/islands-3d-plan.md): San Servolo, San Lazzaro degli Armeni, San Clemente, Sacca Sessola, La Grazia, Santo Spirito, Poveglia, Lazzaretto Vecchio, San Secondo, San Giorgio in Alga, Sant'Angelo della Polvere, Isola Nuova delle Tresse, and every other in-bounds island no other area holds: the octagons, Campana, Ex Poveglia, Fisolo, the Trezze battery, Campalto, Tessera, Carbonera, Spignon, Buel del Lovo and San Giuliano, with San Giacomo in Paludo and Santa Cristina, which the model draws in this area and the burano-torcello register researches. It covers `minor-islands/1500`, `/c1729`, `/1846`, `/c1863`, `/c1886`, `/1913`, `/1997` and `/today`, and adds evidence for c. 1200 and c. 1346, which belong to the `lido-mainland-edge` and `northern-lagoon` areas. The San Servolo follow-up also covers the early editions from 421, using the church already modelled from c. 840 through c. 1160.

The [event list](../../data/islands/minor-islands-events.json) gives the dated events; for each edition and island, the best open source with a separate grade for extent, footprint, height, roof, appearance and shoreline; and an inventory that gives every island in the footprint an owner or a documented exception. It is under ODbL 1.0, because its locators, ids and inventory come from OpenStreetMap (© OpenStreetMap contributors), as [LICENSE-RESEARCH.md](../../../LICENSE-RESEARCH.md) requires. It holds no reading of the Austrian cadastre sheets. Those readings are in a [restricted companion note](islands-minor-cadastre.md), withheld from the public site while [human-only action 30](../../../docs/human-actions.md#actions) is open.

It registers 45 new sources and cites 15 that the directory already holds: the Austrian series record and six Giudecca e isole sheet records, the 1994 and 2000 orthophotos, the regional aerial photo library, the CTRN layer, the Veneto LiDAR, the Ministry's record of Poveglia, the INA report on San Marco in Boccalama and the Archeosub page on its sources.

| Kind | New | Editions they serve best |
| --- | ---: | --- |
| Archive catalogue record: the Austrian cadastre group Giudecca e isole | 1 | 1846 (held) |
| Dated maps: the anonymous lagoon map of Viero's 1777 edition, von Zach's survey (1798–1805) in its 2005 edition and its printed reduction, and two IGM 1:25,000 sheets of 1887 | 5 | c. 1729, 1846, c. 1886, 1913 |
| Dated views: nine of Visentini's island plates (1735–1738), and Succi's account of their states | 10 | c. 1729 |
| Primary texts: *Venezia e le sue lagune*, vol. II part 1 (1847), and the 1875 report of a visit to San Clemente | 2 | 1846, c. 1886 |
| Survey pages and photographs: the Comune di Venezia island inventory (c. 2001) and six pages of its exhibition comparing photographs of 1978 and 1998 | 7 | 1997 |
| Heritage and archive guides: two Carte da legare histories, the Spazi della Follia record of San Clemente, the Città metropolitana record of San Servolo and the regional catalogue record of the San Lazzaro convent | 5 | c. 1863 to Today |
| Scholarship: San Servolo (2025), San Lazzaro (2022), Lazzaretto Vecchio (2025), Santo Spirito (2026), the Tresse containment fill (2007) and an Ateneo Veneto lecture on Sacca Sessola (2025) | 6 | c. 1729 to Today |
| Press and aggregator: VeneziaToday on the Tresse (2019) and the Artificial Islands entry on it | 2 | 1997, Today |
| Reference entries: Italian Wikipedia on Sacca Sessola, La Grazia, Santo Spirito, Sant'Angelo della Polvere, Spignon, the Motte di Volpego and the Parco San Giuliano | 7 | dates and presence only |

The original register also linked ten pages of Corner’s *Notizie storiche* (1758) and ten of *Venezia e le sue lagune*, vol. II part 2 (1847). The San Servolo follow-up adds p. 489 of the *Notizie*, four links into Corner’s *Ecclesiae Venetae* V (1749) and p. 162 of John the Deacon in Monticolo’s edition (1890). The build's review added p. 304 of part 1, on the free port of 1829.

## Method

- **Grades** follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard): A measured, B depicted, C inferred, D placeholder, N not applicable. Each attribute is graded separately. A survey, view or photograph grades attributes at its own date; carried to another edition it is C by persistence, unless dated evidence fixes the attribute at that edition. A date is A only from a primary record read here; none is, so every date in the event list is C.
- **Holding.** Where no dated evidence supports an attribute at an edition, it is held (`null` in the event list): no geometry is drawn. A modern outline enters a historical edition only where a dated source shows that building standing then. Each admitted outline is listed under `retained` with its evidence.
- **Positions.** Every event location is the centre of today's OpenStreetMap island outline, a label-only locator; San Marco in Boccalama, under water, is placed approximately at the Motte di Volpego. Placing a building, or an earlier shoreline, needs a historical fit first.
- **Visentini's plates.** The ETH Library publishes photographs of the original copper plates under the Public Domain Mark. A photographed plate is a mirror image. A plate grades only what it shows, and only at 1735–1738: presence, height, roof and appearance at B, form and material but never colour. It dates nothing on its own.
- **Corner and *Venezia e le sue lagune*.** Both were read in the Internet Archive scans. Chapters were found by searching the scans' text, and dates that matter were checked on the page images; the entries say which.
- **Web pages, theses and records** were read on 11 December 2026. Where only part of a document was read, the entry says so. No search-result summary is used.

## The islands

| Island | OSM | First dated presence | Today |
| --- | --- | --- | --- |
| San Servolo | way 172262441 | 819 (monks) | Venice International University and other bodies |
| San Lazzaro degli Armeni | way 23074594 | 1182 (hospital) | Mekhitarist monastery |
| San Clemente | way 23074603 | About 1141–1143 (church and hospital, after Dandolo) | Hotel |
| La Grazia | way 47207246 | 1264 (grant) | Former hospital, privately owned |
| Santo Spirito | way 23074615 | Before 1409 (canons) | Ruins, State property |
| Sant'Angelo della Polvere | way 23124038 | Before 1474 (nuns) | Ruins |
| San Secondo | way 23074644 | September 1089 (church); 1034 is tradition | Ruin |
| San Giorgio in Alga | way 23074658 | 1228 (consecration) | Ruins |
| Lazzaretto Vecchio | way 8418972 | 1249 (church, after the 1847 text); 1423 (lazaret) | Future lagoon museum |
| Poveglia | relation 3375307 | 9th century (settlement) | Abandoned |
| Sacca Sessola | way 23074620 | 1860–1870 (made) | Hotel |
| Ottagono di Poveglia, Ottagono Alberoni, Ottagono San Pietro | ways 95196479, 160484107, 157328491 | Mid-16th century, after the 1847 text | Abandoned or private |
| Ottagono Abbandonato | way 146055198 | Unsettled | Abandoned |
| Campana | way 93486706 | Unsettled: an octagon in 1847, a battery in c. 2001 | Abandoned |
| Ex Poveglia, Fisolo, Trezze battery, Campalto, Tessera, Carbonera | ways 23077212, 23077219, 157271376, 23077271, 23033444, 4720054 | 19th century (batteries), undated | Abandoned, gas company, marsh island, private house, three buildings |
| Isola Nuova delle Tresse | way 107637330 | 20th century (tipping), about 0.5 km² by 1994 | Dredged-sediment containment island |
| Spignon | lighthouse way 146173719 | First mapped 1886, after Wikipedia | Ruined lighthouse with four small buildings |
| San Marco in Boccalama | Under water | 1328 (priory defended) | Lost |
| Buel del Lovo | way 57688940 | Undated (fish-canning works) | Abandoned industrial buildings |
| San Giuliano | way 40917075 | An old toll tower, gone by 1847; later buildings undated | Within the Parco San Giuliano |
| San Giacomo in Paludo, Santa Cristina | ways 23077378, 23077749 | About 1146 (marsh granted for a hospice, after Dandolo); before 1325 (burano-torcello register) | Ruins; private |

**Two Tresse.** The Trezze battery, between Tronchetto and Marghera on the Vittorio Emanuele canal, is the 19th-century fortified islet that OpenStreetMap names "Isola delle Tresse" (way 157271376). Isola Nuova delle Tresse (way 107637330), opposite Porto Marghera's second industrial zone, is a 20th-century fill of rubble and refuse, later a basin for dredged sediment; the Artificial Islands entry also calls it "Isola delle Tresse". The event list keeps them apart, and excludes the Nuova's fill from every edition before 1900, holding it in 1913.

**Every in-bounds island.** The event list's `inventory` takes every island and islet that OpenStreetMap tags in the footprint (12.24°–12.52° E, 45.33°–45.56° N; snapshot of 11 December 2026), with Spignon and the Motte di Volpego, which it does not tag as islands, and the lost San Marco in Boccalama. Where the model's [production areas](../../data/production-areas.geojson) hold an island, that area is its owner; elsewhere the inventory proposes one or records an exception:

| Disposition | Islands |
| --- | ---: |
| minor-islands, with buildings or a dated history | 27 |
| minor-islands, researched in the burano-torcello register (San Giacomo in Paludo, Santa Cristina) | 2 |
| minor-islands, ground with no building known (Isola del Bacan, Monte dell'Oro, the Motta San Lorenzo, the Motta dei Cunicci, the Motte di Volpego and four unnamed islets) | 9 |
| Held by another area: the city areas, the San Michele work, murano, burano-torcello, sant-erasmo, lido (by the model's production areas, by name or by the polygon the island lies in) | 37 |
| Proposed for burano-torcello as "small islands around" Burano and Torcello, not in the model's areas, otherwise minor-islands | 51 |
| Proposed for sant-erasmo, in the Vignole and Sant'Erasmo shallows, not in the model's areas, otherwise minor-islands | 5 |
| Exception: part of the mainland (Forte Marghera and its moat islets) | 6 |
| Exception pending: the Porto Marghera port fills (Isola dei Petroli and one islet) | 2 |
| Exception pending: islets off the Cavallino–Treporti shore | 6 |

The proposals and pending exceptions are recorded as an open question for the coordinator.

**Lost and ground.** San Marco in Boccalama is placed at c. 1346 below. The Motte di Volpego, small mounds south of Fusina near which it stood, carry no building, with an ISPRA tide gauge nearby: ground and water, not stock. Monte dell'Oro, the Motta San Lorenzo (San Lorenzo di Ammiana) and the Motta dei Cunicci are archaeological sites of the northern lagoon before 1500; from 1500 no building is known on them, so they too are ground.

**The model's extra islands.** San Giacomo in Paludo and Santa Cristina are researched in the burano-torcello register, whose dated events this area uses; here they are held before 1997 until their outlines are fitted. Buel del Lovo, a fish-canning works abandoned after the war in the Comune's inventory, is undated and held before 1997. San Giuliano is an islet at Punta San Giuliano, now within the Parco San Giuliano, laid out from 1990 on ground long used as a dump ([Wikipedia](https://it.wikipedia.org/wiki/Parco_San_Giuliano)); the 1847 text ([p. 490](https://archive.org/details/veneziaelesuelag22corr/page/490/mode/1up)) records an old toll tower of San Giuliano and a former convent nearby, of which "nulla più resta quivi d'antico al presente". No open source read here dates any later building on it, so it is held before 1997.

**Islands not yet made.** Sacca Sessola is absent before 1860, and La Grazia before the mid-13th century. San Lazzaro, San Servolo and San Clemente were enlarged by dated fills, so their shorelines before those fills are held.

## Sources by edition

### c. 1200 and c. 1346

**Flaminio Corner, *Notizie storiche delle chiese e monasteri di Venezia, e di Torcello* (1758).** Already in the directory. The island chapters give dated foundations. They summarise documents, so each date is C.

- [San Secondo, p. 274](https://archive.org/details/notiziestoriched00corn/page/n341/mode/1up): a small church and nunnery built by the Baffo family in 1034, which Corner gives as old tradition. The first record is Doge Vitale Falier's grant of September 1089, indiction 13, to the church of Santi Secondo ed Erasmo and those who live there. It survives in a copy of 1276 quoted in a judgment of 1284 ([Corner, *Ecclesiae Venetae* VI, p. 31](https://archive.org/details/ecclesiaeveneta02pasqgoog/page/n47/mode/1up), [p. 32](https://archive.org/details/ecclesiaeveneta02pasqgoog/page/n48/mode/1up)). The date is A. The grant names no nuns, island or day; 7 September is Corner's summary. The position on this island is C. An abbess is first named in July 1138 ([p. 5](https://archive.org/details/ecclesiaeveneta02pasqgoog/page/n19/mode/1up)).
- [Sant'Angelo di Contorta, p. 466](https://archive.org/details/notiziestoriched00corn/page/n539/mode/1up): an old Benedictine nunnery, suppressed in 1474. Carmelites from 1518 until about 1555, when the public authority took the island. This establishes the nunnery only before 1474.
- [San Clemente, p. 485](https://archive.org/details/notiziestoriched00corn/page/n558/mode/1up): Pietro Gattilesso's hospice for pilgrims "in una elevata Palude contigua al Canal Orfano", which Corner dates to 1141 on Dandolo's authority. Dandolo states no year: a marginal addition puts the church and hospital between Doge Polani's eleventh and thirteenth years, about 1141–1143 ([p. 239](https://archive.org/details/rerumitalicarums121card/page/239/mode/1up)). The bishop of Castello gave up his claim to the place in October 1156 ([Corner's index, p. 50](https://archive.org/details/adecclesiasvene00corngoog/page/n62/mode/1up); [*Notizie storiche*, p. 486](https://archive.org/details/notiziestoriched00corn/page/n559/mode/1up)); the act itself was not read. Given to the canons of the Carità in 1432.
- San Giacomo in Paludo: Dandolo dates Orso Badoer's grant of marsh between Murano and Mazzorbo, for a pilgrims' hospice, to Polani's sixteenth year, about 1146 ([p. 241](https://archive.org/details/rerumitalicarums121card/page/241/mode/1up)). Corner's 1046 is a century out, as [Cicogna V, p. 493](https://archive.org/details/delleinscrizioni05cico/page/n502/mode/1up), shows. The entry dates a grant of land, not a finished building. The "hospitale S. Jacobi" of 1186 is probably this one (C; [evidence](../early/gaps-lagoon-medieval-sites.md#early-hospital-islands)).
- [San Servolo, p. 488](https://archive.org/details/notiziestoriched00corn/page/n561/mode/1up): The [819 charter](https://saame.it/fonte/documenti-veneziani-venezia-2/) requires monks or clerics to maintain services on San Servolo. The page begins with the end of the San Clemente chapter. [Page 489](https://archive.org/details/notiziestoriched00corn/page/n562/mode/1up) gives 1109 for the nuns. The printed charter and commentary disagree on the year.

  [John the Deacon, p. 162](https://archive.org/details/cronachevenezian00mont/page/n205/mode/1up) names the church at Otto III’s night landing in 1001. The [grant printed by Corner, *Ecclesiae Venetae* V, pp. 107–108](https://archive.org/details/ecclesiaeveneta00pasqgoog/page/n127/mode/1up) conveys the church near the *canalem orphani* and its land, stone and timber buildings, vineyard, waters and service books to Abbess Vita and the nuns of Santi Basso e Leone of Metamauco. It requires the community to move. The charter prints February 1109, indiction II. [Corner’s commentary, p. 96](https://archive.org/details/ecclesiaeveneta00pasqgoog/page/n116/mode/1up) reads III and converts the Venetian year to February 1110. Use either February until an independent edition or the exemplar resolves the indiction. The date of the grant within that range is A. The church’s exact position, plan and continued use at the intervening dates remain inferences.

  In [April 1205, p. 109](https://archive.org/details/ecclesiaeveneta00pasqgoog/page/n129/mode/1up) Pietro Ziani gave a later Abbess Vita land and stone houses in San Giovanni at Rialto. These were possessions of the convent across the water from San Servolo. [Page 98](https://archive.org/details/ecclesiaeveneta00pasqgoog/page/n118/mode/1up) records Maria Bono in 1324 and Caterina Viadro in 1341. The c. 1200 and c. 1346 markers identify the island without inventing the medieval shoreline or the convent plan.
- [Santo Spirito, p. 493](https://archive.org/details/notiziestoriched00corn/page/n566/mode/1up): canons regular from "tempi remoti"; the Cistercians of Brondolo from 24 March 1409. The Senate made Santa Maria di Nazareth the plague hospital in 1423.
- [San Lazzaro, p. 497](https://archive.org/details/notiziestoriched00corn/page/n570/mode/1up): Leone Paolini's hospital and church of San Leone, given to the cathedral of Castello in 1182.
- [San Giorgio in Alga, p. 500](https://archive.org/details/notiziestoriched00corn/page/n573/mode/1up): built by the Gattara family and consecrated on 27 April 1228.
- [p. 505](https://archive.org/details/notiziestoriched00corn/page/n578/mode/1up) and [p. 506](https://archive.org/details/notiziestoriched00corn/page/n579/mode/1up), read on the page images: an island near the Paduan border with three churches, Santa Maria (founded in 960 by the Odoalda family), San Leonardo, which received the plague dead in 1347, and San Marco, served by Augustinian canons and built by the Rava family. In 1328 Fra Niccolò, prior of San Marco "di Lama", obtained lagoon ground to defend the monastery against the waters. Priors are named in 1381, 1382 and 1383 at "San Marco di Bocalama". In 1437 the plague dead were taken to San Marco and San Leonardo of Boccalama, and in 1441 the priory was united to the seminary.
- [La Grazia, p. 544](https://archive.org/details/notiziestoriched00corn/page/n625/mode/1up): a marsh risen in the mid-13th century, granted on 12 October 1264 for a pilgrims' hospice. Corner finds no record that anything was built. A Ferrarese layman lived there until 1327.

**San Marco in Boccalama, excavated.** D'Agostino and Medas, [INA Quarterly 30.1 (2003)](https://nauticalarch.org/wp-content/uploads/2016/02/INAQ2003-30-1.pdf), already in the directory: an island in the south-central lagoon, now under water, with an Augustinian monastery abandoned toward the end of the 14th century; two hulls of the early 14th century reused, probably as the base of a boat shed tied to the *cavana* named in 1328; the island recorded by photogrammetry at 1:20 and 1:50 in 2001. It locates the island only on a small-scale map (fig. 1). [Archeosub](https://www.archeosub.it/articoli/laguna/smbfonti.htm), also in the directory, places it between the Motte di Volpego and the canale Campanella.

**Italian Wikipedia, "Motte di Volpego".** [it.wikipedia](https://it.wikipedia.org/wiki/Motte_di_Volpego). Read 11 December 2026: small mounds south of Fusina, at 45.3892° N, 12.2633° E, near which San Marco in Boccalama stood. Reuse: CC BY-SA 4.0.

**Poveglia before the War of Chioggia.** [Daniele di Chinazzo, *Cronaca della guerra di Chioggia*, Daelli edition (1864), p. 74](https://archive.org/details/cronacadellaguer00chin/page/n83/mode/1up), read on the page image, says that when the Genoese withdrew in October 1379 they destroyed houses at Malamocco and Poveglia, leaving churches standing. The passage dates the destruction. It supplies neither the date of the inhabitants’ removal nor a plan of either village. [Angelo Antonio Frari (1837), p. 41](https://archive.org/details/cennistoricisull00frar/page/41/mode/1up), also checked on the page image, gives 1379 or 1380 for the transfer to Venice. The 1847 text on p. 487 below cites Frari. These two later accounts cannot be counted as independent witnesses. The c. 1346 settlement is an inference from the earlier [local records](lido-mainland-edge.md) and the later report of houses. No castle, octagonal fort or count of dwellings follows from this evidence.

**Paolino's map (c. 1346).** Already registered. The atlas's [control points](../../data/early-work/paolino-controls.json) place "s. laz." at San Lazzaro and Santa Maria di Nazareth at the Lazzaretto Vecchio: both islands are shown in c. 1346, B for presence.

**First markers.** San Secondo has a marker from c. 1100, San Clemente and San Giacomo in Paludo from c. 1160. Each is a locator on today's island (position C). No ground, shoreline or building is drawn for them in the early editions, because no source gives one ([evidence](../early/gaps-lagoon-medieval-sites.md#early-hospital-islands)).

**What the evidence supports.** In c. 1200: churches with small communities on San Servolo, San Clemente, San Lazzaro, San Secondo and Santo Spirito, and Poveglia's settlement, as labels. In c. 1346, add San Giorgio in Alga and Santa Maria di Nazareth as labels, and La Grazia as marsh or one house. San Marco in Boccalama is present in c. 1346, the priory defended after 1328 with priors to 1383: a label at an approximate position, with no geometry until the excavation survey or a dated map is fitted. Sant'Angelo's nunnery is held until a dated record places it before 1346. San Lazzaro, a proposed detailed site, carries C massing from the type of a small hospital church, with that reason recorded.

### 1500

The [woodcut label register](../../data/woodcut-labels.json) places the church, bell tower and convent of San Secondo, the only island of this area on the woodcut: B at its own date for presence, height and roof form. A view gives no footprint. Nothing else in this register depicts the islands within 30 years of 1500.

**Lazzaretto Vecchio, from a 2025 thesis.** E. Queiroz de Oliveira, *The Generalato of the Lazzaretto Vecchio in Venice* (University of Padua, supervised by L. Galeazzo). [PDF](https://thesis.unipd.it/retrieve/89ec7bce-dcd3-420d-92af-5231ed24697a/QueirozDeOliveira_Emanuelle.pdf). Read in part, by searching the text. The prior's house, a two-storey range about 39 × 12 m, was built between 1423 and 1478 at the south-west end. The Tezon Vecchio, about 115 × 14 m with a double-pitched tile roof, followed in 1565, and more *tezoni* after the plague of 1630–1631. It cites dated drawings at ASVe: Domenico Gallo and Nicolò Dal Cortivo's map of the Malamocco shore (1552, Savi ed esecutori alle acque, Lidi, dis. 5), a drawing of 1715 (SEA, Atti, b. 141, dis. 31) and Vanzan Manocchi's plan of 1813 (I.R. Magistrato di sanità marittima, b. 60, dis. 1). The OpenStreetMap outline named "Tezon Grande" (way 396672641) measures about 65 × 43 m, not 115 × 14 m, so it is not admitted for any historical edition. Reuse: unverified.

**What the evidence supports.** San Secondo at B from the woodcut, geometry held. The Lazzaretto Vecchio's prior's house at C for height, footprint held. The other religious islands as labels. San Lazzaro, the leper hospital until about 1479 and then a refuge for beggars, at C. Poveglia as a largely deserted island around San Vitale after its evacuation in the War of Chioggia, recorded in the Ministry's [abandoned-heritage record](https://beniabbandonati.cultura.gov.it/beni/isola-di-poveglia-e-ottagono/). San Marco in Boccalama held. The octagons held. Sacca Sessola absent, and so are the six battery islands, Ex Poveglia, Campalto, Tessera, the Trezze, Fisolo and Carbonera, which the Comune's pages date to the nineteenth century (see 1997) and no source shows earlier.

### c. 1729

**Antonio Visentini, island plates of the *Isolario Veneto*.** Holder: ETH Library, Graphische Sammlung (the copper plates, inv. 2014.373.1–24). Rights: Public Domain Mark 1.0. ETH dates the island plates 1735–1738. Each is a view of one island from the water, about 8 × 18 cm, in an ornamental frame. B at 1735–1738 for presence, height, roof form and appearance; C by persistence at c. 1729; no footprint; not georeferenceable.

- [San Clemente, plate III](https://doi.org/10.16903/ethz-grs-2014.0373.7): the church façade, of two orders under a curved crowning gable with sculpture, and a tall bell tower with a lantern. To its left, behind trees, a separate ribbed cupola with a lantern, perhaps the Loreto chapel the 1847 text describes. The church's own roof is hidden and stays unresolved.
- [San Giorgio in Alga, plate VIII](https://doi.org/10.16903/ethz-grs-2014.0373.12): a gabled church, a tall bell tower with an octagonal top, conventual ranges and a walled garden.
- [La Grazia, plate IX](https://doi.org/10.16903/ethz-grs-2014.0373.13): a Gothic church front with pinnacles, a square bell tower and a range of houses.
- [San Lazzaro, plate XI](https://doi.org/10.16903/ethz-grs-2014.0373.15): a small church with a bell gable and long monastery ranges behind a wall. No tall bell tower yet.
- [Lazzaretto Vecchio, plate XII](https://doi.org/10.16903/ethz-grs-2014.0373.16): a square bell tower, a church roof and long low ranges with many chimneys behind a high wall.
- [Poveglia, plate XVI](https://doi.org/10.16903/ethz-grs-2014.0373.20): San Vitale's church with a pyramid-roofed bell tower, a three-storey house and a walled quay.
- [San Secondo, plate XVIII](https://doi.org/10.16903/ethz-grs-2014.0373.22): a church front with a pediment, a tall bell tower with an octagonal top and the convent ranges.
- [San Servolo, plate XIX](https://doi.org/10.16903/ethz-grs-2014.0373.23): a large church with a bell tower and conventual buildings behind a wall, perhaps before the works of 1734–1759.
- [Santo Spirito, plate XX](https://doi.org/10.16903/ethz-grs-2014.0373.24): a church with an arcaded front, a tall slender bell tower and a three-storey block.

Sant'Angelo della Polvere is not among the twenty plates.

**The lagoon map of the 1777 edition.** [ETH](https://doi.org/10.16903/ethz-grs-2014.0373.2). ETH catalogues the plate as anonymous, published by Teodoro Viero, and dates it 1777: it belongs to Viero's edition, not to Visentini's plates of 1735–1738. Titled "Isolario di Venezia", it marks each island with a symbol and a name, among them Sant'Angelo della Polvere and Poveglia, and shows no Sacca Sessola. A single "Bastion" is drawn just south of Poveglia; its position supports only the Ottagono di Poveglia, so it is tied to that site alone. B for presence at 1777, C by persistence at c. 1729.

**Dario Succi on the states of the plates.** [artericerca.com](http://www.artericerca.com/ven_set/Visentini/Antonio_Visentini_I%20disegni%20preparatori.htm). The preparatory drawings are at Windsor (Royal Library, vol. 147). The first state illustrates Pasquali's edition of Guicciardini's *Istoria d'Italia* (1738–1740); Viero reissued the twenty plates with a map and index in 1777, and Battaggia printed a third state, probably in the 1830s. Reuse: unverified.

**Corner (1758)** dates changes of this period. San Clemente became a Camaldolese hermitage: the house was finished and the Virgin's image brought in on 8 September 1646; the church was later enlarged, given a marble front for Bernardo Morosini and consecrated on 15 May 1750 ([p. 488](https://archive.org/details/notiziestoriched00corn/page/n561/mode/1up)). At San Giorgio in Alga a fire on 11 July 1716 consumed the church and much of the monastery, which "ben presto nobilmente restò compito" ([p. 505](https://archive.org/details/notiziestoriched00corn/page/n578/mode/1up)).

**Anton von Zach, *Topographisch-geometrische Kriegskarte von dem Herzogthum Venedig* (1798–1805).** [Fondazione Benetton edition](https://fbsr.it/en/pubblicazione/kriegskarte-1798-1805/). The manuscript military survey at about 1:28,800 in the Kriegsarchiv, Vienna, published in facsimile with its military descriptions (ed. M. Rossi, 2005). Its printed reduction, *Il Ducato di Venezia* in four sheets (1801–1805), is sold by the IGM ([sheet 3](https://igmi.esercito.difesa.it/prodotto/390452/)). Neither was seen. The nearest measured map to c. 1729 that covers every island; before it is graded, record each sheet's coverage, terms and fit. Reuse: unverified.

**The second military survey (1818–1829)**, georeferenced by Arcanum ([viewer](https://maps.arcanum.com/en/map/secondsurvey-lombardy/)), is registered by the [Sant'Erasmo register](islands-sant-erasmo.md); its viewer refused automated access, so the island sheets were not seen.

**What the evidence supports.** Each religious island as a church, bell tower and conventual ranges from Visentini: C by persistence for presence, height, roof and appearance. Geometry held, because no open plan of the period has been read, except Poveglia's bell tower, admitted at C because the Ministry records the old tower surviving. San Lazzaro during Mekhitar's rebuilding (1717–1740), with no tall tower, at C. San Giorgio in Alga rebuilt after its fire of 1716. Sant'Angelo ruined after lightning in 1589 or 1689 (see the events). The octagons of Poveglia, Alberoni and San Pietro as labels at C; the Ottagono Abbandonato and Campana held. Sacca Sessola absent, and so are the six battery islands: Viero's map draws only the bastion south of Poveglia, and the Comune's pages date the batteries to the nineteenth century.

### 1846

The Austrian sheets would give footprints at A, but they are held under action 30. **The open baseline for 1846 is *Venezia e le sue lagune* (1847)**, which says island by island what stood and what had gone. Geometry is held except for the buildings that a dated source shows standing, listed under `retained` in the event list.

***Venezia e le sue lagune*, vol. II part 2 (1847).** Already in the directory, with rights cleared. Pages added here:

- [p. 487](https://archive.org/details/veneziaelesuelag22corr/page/487/mode/1up), Poveglia: dismantled by public order in the War of Chioggia; a lazaret recently set up there for ships' quarantine; the church is spoken of in the past tense. The paragraph on Malamocco just before counts Poveglia in that commune.
- [p. 488](https://archive.org/details/veneziaelesuelag22corr/page/488/mode/1up), Santo Spirito: a church by Jacopo Sansovino; the Minori Osservanti from 1672; in 1806 the island was given to the navy's soldiers and the buildings made into powder stores, "al qual uso servono tuttavia". It does not say which buildings survived, nor when the church came down.
- [pp. 488–489](https://archive.org/details/veneziaelesuelag22corr/page/489/mode/1up), San Clemente: only a window of the hospital survives in the island's wall; the Camaldolese held it from 1641 (or 1644); it is now a place of confinement for disciplined clergy; the church of the mid-17th century has a front of three orders paid for by Bernardo Morosini, and a separate chapel copies the Santa Casa of Loreto.
- [p. 490](https://archive.org/details/veneziaelesuelag22corr/page/490/mode/1up), San Secondo: the church was rebuilt in 1608; after the suppressions the island became a powder store, "ed ora vi si cercherebbero inutilmente gli antichi edifizii". The old buildings were gone; what the powder store looked like is not said, so nothing is drawn.
- [p. 491](https://archive.org/details/veneziaelesuelag22corr/page/491/mode/1up), checked on the page image: San Giorgio in Alga had Discalced Carmelites from 1690, and a fire in July 1716 ("altri scrive 1717") destroyed the church and part of the monastery. Sant'Angelo della Polvere took its name from the arquebus powder made there; "un fulmine caduto nel 1589 distrusse ogni cosa", and the island has been almost deserted since the 18th century.
- [p. 492](https://archive.org/details/veneziaelesuelag22corr/page/492/mode/1up), La Grazia: the Hieronymites were suppressed in 1668 and Capuchin nuns followed in 1669; after the recent suppression "l'isola fu ridotta ad ortali". It does not mention a powder magazine.
- [p. 495](https://archive.org/details/veneziaelesuelag22corr/page/495/mode/1up), San Servolo: the Benedictines from 819 and the nuns of Malamocco from 1109.
- [p. 496](https://archive.org/details/veneziaelesuelag22corr/page/496/mode/1up), read on the full-resolution page image: San Servolo's nuns left in 1615; nuns from Candia held it from 1648 to 1715; then the Fatebenefratelli, for whom the convent, attributed to Giovanni Scalfarotto, and the church, by Temanza, were built: "Furono questi lavori cominciati nel 1734, terminati nel 1759, e la chiesa consacrata due anni dopo." In the image the third digit of 1734 has a rounded top, unlike the flat-topped 5 of 1725 and 1759 on the same lines. This account is kept apart from Fatuzzo and Panarotto's 1733–1766.
- [p. 497](https://archive.org/details/veneziaelesuelag22corr/page/497/mode/1up), San Lazzaro: Mekhitar restored or almost rebuilt church and convent and built the bell tower from scratch, "nella cui cima è un indizio del gusto orientale".
- [p. 498](https://archive.org/details/veneziaelesuelag22corr/page/498/mode/1up), Lazzaretto Vecchio: the church of Santa Maria di Nazaret existed by 1249; the island became the plague hospital in the 15th century.

***Venezia e le sue lagune*, vol. II part 1 (1847), p. 46.** [Internet Archive](https://archive.org/details/veneziaelesuelag21corr/page/46/mode/1up). A new volume for the directory, of the same publication. "Alcune batterie murate di forma ottagona, e però chiamate ottagoni, sorgono isolate nell'interno della laguna. Sono gli ottagoni di Poveglia, Campana, Alberoni, San Pietro e Caroman, costruiti a' tempi del Sammicheli." It names Santo Spirito among the islands with other defences, and "le fortificazioni di Campalto" near Fort Marghera, and adds "una grande quantità di batterie erette, durante il primo dominio dell'attual reggimento", the first Austrian rule of 1798–1805, "verso Torcello, Mazorbo, ecc.", without naming them. Reuse: public domain (1847).

***Venezia e le sue lagune*, vol. II part 1 (1847), p. 304.** [Internet Archive](https://archive.org/details/veneziaelesuelag21corr/page/304/mode/1up). Read in the volume's text on 12 December 2026. The note on the free port gives its boundary of 1829: from the Garzina battery facing the Sant'Erasmo inlet to the mouth of the Bisato canal "in Carbonera", then "alla distrutta batteria di Campalto", and below San Secondo "per la distrutta batteria all'incontro dei tre canali" of the Tresse, to the fort of San Pietro in Volta. The Campalto and Tresse batteries therefore stood before 1829 and were ruined by then; neither their building nor their outlines are dated. "Carbonera" here names a place, not a battery. Reuse: public domain (1847).

**S. Fatuzzo and F. Panarotto, "Gestione e coordinamento della documentazione storica … dell'isola di San Servolo" (2025).** [PDF](https://www.research.unipd.it/retrieve/5ced9ac4-d0ec-4a4f-b541-5a7f9c59140c/1061_1080_Fatuzzo_Panarotto.pdf). University of Padua repository; proceedings of the 46th UID conference, FrancoAngeli, open access. Their account: the hospital, founded in 1716, was built between 1733 and 1766. The Napoleonic cadastre of 1809 (ASVe, Catasto napoleonico) is the first complete plan: a convent with three cloisters, the church and the cemetery, joined to two long ward buildings. The island was doubled to the south in 1822–1824, enlarged at the north-east in 1849 and brought to its present size by the fill of 1863–1867. A colonnaded entrance was built in 1858 and an infirmary wing in 1864–1867. Wings were demolished by 1905, the infirmary in 1903, and new pavilions completed by 1936. Drawings: ASVe, Ufficio del Genio Civile, bb. 737 and 740; Archivio di San Servolo, b. 893. Reuse: unverified.

**E. Harutyunyan and A. Samuelyan, "Regeneration issues of the Armenian Mekhitarist Congregation monastic complex on San Lazzaro Island" (2022).** [Athena Publishing](https://www.athena-publishing.com/series/atssh/ahti-22/articles/166/view). AHTI 2022 proceedings, published under CC BY-NC 4.0. Its figures 1 and 2, a plan of 1696 and a photograph of 1947, are credited to the Mekhitarist archive, and figure 4 to two ENSACF students; their reuse needs those holders. The island measured 7,900 m² before 1815, 13,700 m² after the fill to the north in 1815, 16,970 m² in 1912 and about three hectares after the fills of 1947 onward. Mekhitar received the island in 1717 and finished the monastery in 1740. A printing pavilion followed in 1789, the printing wing in 1823–1825, the boundary wall of the 1815 fill in 1836, a round library room in 1866, a museum and observatory in 1869–1875, an extended apse in 1899, a manuscript tower in 1967, and the fire of 1975 that destroyed the 1866 room. It gives a church inscription of 1348, and a conflicting 7,000 m² for the original area.

**Regione del Veneto, regional heritage catalogue, convent of the Mekhitarist Fathers (CRV-A_0001379).** [Record](https://beniculturali.regione.veneto.it/xway-front/application/crv/engine/crv.jsp?query=%28%5Bser_gen%5D%3D%22CRV-A_0001379%22%29&verbo=queryplain&view=%40completa). National catalogue number 0500242312. A plan around a square cloister, a vestibule dated 1496, the cession of 8 September 1717, a main block of two levels and a south corner of three, hipped roofs of clay pantiles. B for storeys and roof form at the record's date, C by persistence earlier. Reuse: unverified.

**What the evidence supports.** Presence and use at C from the 1847 text. Admitted outlines, each at C: San Clemente's church (standing in 1847, kept in 1858–1873), San Servolo's church of 1734–1759, San Lazzaro's bell tower built by Mekhitar, and Poveglia's bell tower. Held: Santo Spirito's converted powder stores, San Secondo's powder store (its old buildings gone), San Clemente's Loreto chapel, La Grazia's church (contested between 1810 and 1849), and San Lazzaro's church, whose outline includes the 1899 apse. The octagons of Poveglia, Alberoni and San Pietro as labels. Sacca Sessola absent; the batteries held on today's ground, since Campalto and the Tresse battery stood before 1829 (p. 304) and nothing dates the other four (open question `c1600-battery-islands`).

### c. 1863

**Carte da legare: Ospedale psichiatrico provinciale San Clemente.** [History](https://cartedalegare.cultura.gov.it/guida-agli-archivi/veneto/ospedale-psichiatrico-provinciale-san-clemente-di-venezia/la-storia). Ministero della Cultura, guide to the archives of former asylums, updated 29 April 2013. The women's asylum was planned in 1855–1857. Of the convent only the church was kept; the rest was demolished. Building ran from 1858 to early 1873; it opened on 1 July 1873. Evacuated from November 1917 to October 1919, it took both sexes from 1935 and closed on 22 April 1992. Reuse: unverified.

**Carte da legare: Ospedale psichiatrico provinciale San Servolo.** [History](https://cartedalegare.cultura.gov.it/guida-agli-archivi/veneto/ospedale-psichiatrico-provinciale-san-servolo-di-venezia/la-storia). Updated 21 June 2016. Founded in 1715 for soldiers; patrician patients from 1725, all patients from 1797; the soldiers left in 1808; men only from 1834; closed on 13 August 1978. Its 1715 differs from Fatuzzo and Panarotto's 1716. Reuse: unverified.

**Ateneo Veneto, "Sacca Sessola e le isole della cura" (lecture of 19 March 2025).** [Ateneo Veneto](https://ateneoveneto.org/it/corso-di-storia-della-sanita-2025-iii-lezione/). The announcement of N.-E. Vanzan Marchini's lecture: Sacca Sessola made between 1860 and 1870 from the spoil of the Santa Marta port, bought by the Comune in 1875 and used as the general petroleum depot until 1892; a hospital for cholera and then tuberculosis planned from 1904; passed to the body that became INPS in 1927; the Achille De Giovanni lung hospital opened in 1936 and closed in 1979. Reuse: unverified.

**Italian Wikipedia, "Sacca Sessola".** [it.wikipedia](https://it.wikipedia.org/wiki/Sacca_Sessola). Read in full on 11 December 2026. It agrees on the fill of 1860–1870 and the transfer to the Comune in 1875. It then says works for an infectious-diseases hospital began in 1892; after the cholera of 1911 the building was converted and enlarged in 1914 as the San Marco tuberculosis hospital; a neo-Romanesque church and a recreation pavilion followed in 1921–1923; the old pavilions were demolished in 1942. Its 1892 works conflict with the lecture's depot to 1892 and hospital plans from 1904. Reuse: CC BY-SA 4.0.

**What the evidence supports.** San Clemente as a building site: the church standing and admitted, the convent gone, the asylum's form unknown. San Servolo with its 1849 fill and 1858 entrance, its church admitted. Sacca Sessola forming, with no building and its shoreline held.

### c. 1886

**"A visit to St. Clement's Asylum, Venice" (1875).** [PubMed Central](https://pmc.ncbi.nlm.nih.gov/articles/PMC5112067/). *Journal of Psychological Medicine and Mental Pathology* 1 (1875), pp. 132–133. Licence CC BY-NC 4.0. The asylum is "quadrilateral in shape, containing eleven long corridors", on an island that "has recently been enlarged". It says the asylum opened "at the beginning of 1873", where the archive guide gives 1 July 1873, and gives the day corridors as "one hundred and thirty-five Italian metres, or about one hundred and seventy yards", two measures that differ by some 20 m. Both discrepancies are kept. The report is used for the quadrilateral arrangement and the corridor count only, until a plan gives dimensions: B for that arrangement in 1875, C by persistence in c. 1886.

**Gli Spazi della Follia: Ospedale psichiatrico provinciale di San Clemente.** [Record](https://spazidellafollia.unicam.it/it/complesso-manicomiale/ospedale-psichiatrico-provinciale-di-san-clemente-venezia). By V. Raimondo, M. A. Crippa and C. Uva, in the national survey of asylum buildings: the asylum's names (1873–1903, 1904–1931, 1931–1978), its present hotel use and its listing. Only the first part was read. Reuse: unverified.

**IGM, Carta d'Italia 1:25,000, sheet 51 II NE "Venezia", 1887.** [IGM shop](https://igmi.esercito.difesa.it/prodotto/910434/). Istituto Geografico Militare, Florence; scan file SI003586, for sale; the shop also lists editions of 1908, 1910, 1918, 1927, 1931 and 1940. **IGM, sheet 51 II SE "Malamocco", 1887.** [IGM shop](https://igmi.esercito.difesa.it/prodotto/910422/). File SI003592, with editions of 1908, 1910, 1927, 1931 and 1940. Neither was seen, and which island falls on which sheet (51 II NE, NO, SE or SO) is unchecked. Before they are graded, record each sheet's survey date as against its print date, its coverage, its reuse terms, a local fit with held-out checks, and the resolution at which it draws buildings. At 1:25,000 buildings are generalized symbols, so they are presence evidence, never footprints.

**Italian Wikipedia, "Spignon".** [it.wikipedia](https://it.wikipedia.org/wiki/Spignon). Read 11 December 2026: a 15 m lighthouse on a 160 m² island west of the Malamocco port mouth, built in the second half of the 19th century and "indicato per la prima volta in una mappa del 1886" (the map is not named), with four minor buildings, now in ruins. Reuse: CC BY-SA 4.0.

**What the evidence supports.** San Clemente as the quadrilateral asylum around its kept church, at C, footprint held. San Servolo at its final size, C until the Genio Civile drawings are read. San Lazzaro with the 1866 library room, C. Sacca Sessola as the petroleum depot, its buildings unknown and held. Spignon's lighthouse admitted at C.

### 1913

The IGM issues of 1908 and 1910 are the nearest listed editions before this one; they are unseen, and their survey dates are open (see c. 1886). Dated changes: San Servolo lost its infirmary and other wings in 1903–1905. San Lazzaro reached 16,970 m² with a new boathouse in 1912, and its church outline, with the 1899 apse, is admitted from this edition. Sacca Sessola is contested between a hospital built from 1892 and used in the cholera of 1911 (Wikipedia) and one only planned from 1904 (Ateneo). Tessera held the navy's radio station early in the 20th century, after the Comune's page, but nothing dates a battery island.

**What the evidence supports.** The c. 1886 state with the dated demolitions at C. For Sacca Sessola, presence of hospital buildings at C at best, footprint unresolved. The batteries held.

### 1997

Build 1997 from the dated flights, not by subtracting from Today: start from Today's outlines and keep, remove or restore each building against the orthophotos. The registered layers, [1994 black-and-white](https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0) and [2000 colour](http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map), carry layer names, not capture dates: the Murano register found an August 1996 capture in the "1994" layer. No frame identifier or capture date was recorded here for these islands, and the regional [aerial photo library](https://idt2.regione.veneto.it/portfolio/aereofototeca/) was not queried frame by frame. So extent, footprint and shoreline are C for 1997, and a building is admitted only where both layers show it. A would need the frame identifier, the capture date, the coverage and a measured agreement for each island.

**Comune di Venezia, "Isole minori della laguna di Venezia" (c. 2001).** [Archived index](https://web.archive.org/web/20010724192704/http://www.comune.venezia.it:80/isole/isolehome.asp). Captured by the Internet Archive in 2001–2002. One data page per island gives its owner, area, number of buildings, former and present use, condition and year of abandonment: Santo Spirito, 2.53 ha, five buildings, a former powder magazine, abandoned in 1965; Poveglia, 7.25 ha, eleven buildings, a former long-stay hospital, abandoned in 1968; Lazzaretto Vecchio, 2.53 ha, 8,400 m² of buildings, military until 1965, then a temporary dog shelter; San Secondo, 1.31 ha, one building, abandoned in 1961; Sant'Angelo, 0.53 ha, four ruined buildings; San Giorgio in Alga, 1.33 ha, three ruined buildings; Carbonera, 0.4 ha, three buildings; San Clemente, 6.8 ha, abandoned in 1992; La Grazia, 4 ha, partly in hospital use; Sacca Sessola, 17.5 ha, conceded in 1995 to a marine science centre. The battery history pages, reread on 12 December 2026, say the Trezze, Campalto, Campana and Ex Poveglia, "come tutte le batterie", were built and fortified in the 19th century and that Tessera "venne fortificata nel XIX secolo"; Fisolo's calls it one of the four smallest batteries, with bunkers of the Second World War, and Carbonera's data page gives no former use; the octagon pages say the Republic fortified the Ottagono Abbandonato and the Ottagono Alberoni in the War of Chioggia. B at its own date for ruin and use, C by persistence for 1997. Reuse: unverified.

**Comune di Venezia, exhibition "Isole abbandonate della laguna, venti anni dopo".** Pages for [Poveglia](https://web.archive.org/web/20010501135111/http://www.comune.venezia.it:80/isole/mostra/poveglia.asp), [Santo Spirito](https://web.archive.org/web/20010430153733/http://www.comune.venezia.it:80/isole/mostra/spirito.asp), [San Secondo](https://web.archive.org/web/20010503200714/http://www.comune.venezia.it:80/isole/mostra/secondo.asp), [Sant'Angelo della Polvere](https://web.archive.org/web/20010429211250/http://www.comune.venezia.it:80/isole/mostra/polvere.asp), [La Grazia](https://web.archive.org/web/20010708165048/http://www.comune.venezia.it:80/isole/mostra/grazia.asp?ipo=&C=&Nuovo=1) and [Sacca Sessola](https://web.archive.org/web/20010726120128/http://www.comune.venezia.it:80/isole/mostra/sessola.asp). Photographs of 1978 beside photographs of 1998, captioned by year, with a short history of each island. Reproduction forbidden. B at 1978 and 1998, C by persistence for 1997.

**Isola Nuova delle Tresse.** [VeneziaToday, 25 November 2019](https://www.veneziatoday.it/cronaca/isola-tresse-fanghi-scavi-laguna-venezia.html): Italia Nostra has watched the island since 1994, and its capacity was to be enlarged again. Favaretti and others, ["Modalità di coltivazione e comportamento nel tempo di una colmata di fanghi dragati nella Laguna di Venezia"](https://www.research.unipd.it/handle/11577/1779819) (2007): embanked cells of dredged mud behind a perimeter bentonite cut-off; only the abstract was read. The [Artificial Islands entry](https://artificialislands.org/island/isola-nuova-delle-tresse), an aggregator that cites no sources: rubble and refuse tipped at Bottenighi through the 20th century; about 0.5 km² in 1994, raised and widened in stages since; no building. Reuse: unverified.

**What the evidence supports.** Every island's extent, footprint, height, roof, appearance and shoreline at C, admitted only where both orthophoto layers show the building. Isola Nuova delle Tresse is land, not stock: its extent and shoreline are graded C apart from its buildings, which are N because none is recorded, and its shoreline changes with each stage, so only a dated survey fixes it. Before 1900 it is excluded: remove today's land of the fill and draw lagoon in its place. Its 1913 state is held.

### Today

Building footprints come from the [CTRN building layer](https://gaia.arpa.veneto.it/layers/geonode:v_edifici), a survey of its own, earlier date, and from OpenStreetMap, which gives no survey date. Their agreement does not fix the present state, so footprints are C until checked against a dated current measurement, such as a dated orthophoto. The shoreline is graded separately: OpenStreetMap's coastline is undated and the CTRN building layer does not measure shorelines, so it is C until a dated survey of the shore is read. Heights wait on a surface model or a dated eaves height, never the bare-earth DTM; the registered [Veneto LiDAR](http://www.pcn.minambiente.it/geoportal/catalog/search/resource/details.page?uuid=m_amte%3A299FN3%3A6ad216c2-614b-4eb6-94d8-deefee09ba48) has not been checked for these islands south of 45.40° N.

**Città metropolitana di Venezia, "Isola di San Servolo".** [Record](https://patrimonio.cittametropolitana.ve.it/immobile/isola-di-san-servolo). The owner's description: 4.82 ha, nearly ten times the original sand bank; a monumental core around the Benedictine site and blocks built from the mid-19th to the early 20th century on newer land. Reuse: unverified.

**L. Chiavacci, G. Dellabartola and A. Pettineo, "Scan-to-BIM per l'analisi del patrimonio architettonico-paesaggistico dell'isola di Santo Spirito" (2026).** [FLORE](https://flore.unifi.it/handle/2158/1436100). University of Florence, in the ERC project Venice's Nissology: a laser and photographic survey of the ruins. Only the abstract was read. A dated measurement of the ruins if the data can be had. Reuse: unverified.

**Italian Wikipedia, "Santo Spirito (isola)".** [it.wikipedia](https://it.wikipedia.org/wiki/Santo_Spirito_(isola)). Read 11 December 2026. 2.53 ha, five buildings, State property; canons from 1140, Cistercians of Brondolo from 1380 (Corner and the 1847 text give 1409), the Hermits from 1430. Reuse: CC BY-SA 4.0.

**Italian Wikipedia, "Santa Maria della Grazia (isola)".** [it.wikipedia](https://it.wikipedia.org/wiki/Santa_Maria_della_Grazia_(isola)). Read 11 December 2026. About 4 ha, made of the city's rubble; Capuchin nuns until the Napoleonic suppressions; a powder magazine whose explosion destroyed the church in 1849; later an infectious-diseases hospital; sold in 2016, the sale annulled in 2018 and upheld by the Council of State in 2019. Its notes cite newspapers only. Reuse: CC BY-SA 4.0.

**Italian Wikipedia, "Sant'Angelo della Polvere".** [it.wikipedia](https://it.wikipedia.org/wiki/Sant%27Angelo_della_Polvere). Read 11 December 2026, with its references. A Benedictine monastery founded in 1060 by Doge Domenico Contarini, later held by nuns until 1474; a powder store from 1555; on 29 August 1689 lightning set off 800 barrels of powder and ruined the walled island with four corner towers, citing the Comune's island pages; a small military post in a late-18th-century drawing, kept in the Napoleonic cadastre; the post-1866 sheds that still stand. Its 1689 conflicts with the 1847 text's 1589. Reuse: CC BY-SA 4.0.

## Dated events

The full list is in [minor-islands-events.json](../../data/islands/minor-islands-events.json). Every date there is C. The register identifies 1034 for San Secondo as tradition. It gives an interval for San Clemente and distinguishes the grant for a hospice on San Giacomo in Paludo from the construction of the building.

| Date | Island | Event |
| --- | --- | --- |
| September 1089 | San Secondo | First record of the church (date A). The foundation in 1034 is tradition; an abbess is named in July 1138 |
| February 1109 or 1110 | San Servolo | Grant to the nuns of Santi Basso e Leone. Their arrival is undated |
| About 1141–1143 | San Clemente | Church and pilgrims' hospital, after Dandolo (Corner gives 1141; the 1847 text layer reads 1151) |
| About 1146 | San Giacomo in Paludo | Marsh granted for a pilgrims' hospice, after Dandolo; Corner's 1046 is an error |
| 1182 | San Lazzaro | Hospital and church of San Leone |
| 1228 | San Giorgio in Alga | Church consecrated |
| 1264–1327 | La Grazia | Marsh granted for a hospice; no building recorded |
| 1328; 1381–1383; 1441 | San Marco in Boccalama | Priory defended; priors named; united to the seminary |
| 1379–1380 | Poveglia | Evacuated in the War of Chioggia |
| 1409 | Santo Spirito | Given to the Cistercians of Brondolo |
| 1423–1478 | Lazzaretto Vecchio | Plague hospital; prior's house |
| 1474–1555 | Sant'Angelo | Nunnery suppressed; Carmelites; taken for public use |
| 1565 | Lazzaretto Vecchio | Tezon Vecchio |
| 1589 or 29 Aug 1689 | Sant'Angelo | Lightning destroys the powder works: contested |
| 1646; 1750 | San Clemente | Camaldolese hermitage; church consecrated after its new front |
| 11 Jul 1716 | San Giorgio in Alga | Fire; monastery soon rebuilt |
| 1717–1740 | San Lazzaro | Ceded to Mekhitar; monastery and bell tower built |
| 1734–1759 (1847); 1733–1766 (2025) | San Servolo | Convent and church rebuilt: two accounts |
| 1782 | Poveglia | Sanità station |
| 1806 | Santo Spirito | Convent suppressed; powder stores |
| 1806–1847 | San Secondo | Powder store; old buildings gone |
| 1810–1849 | La Grazia | Gardens (1847) or a powder magazine that exploded in 1849 (Wikipedia): contested |
| 1815; 1823–1825 | San Lazzaro | Fill to the north; printing wing |
| 1822–1824 | San Servolo | Island doubled to the south |
| 1849–1867 | San Servolo | Fills, entrance and infirmary wing |
| 1858–1873 | San Clemente | Convent demolished, asylum built |
| 1860–1870 | Sacca Sessola | Island made from port spoil |
| 1875–1892 | Sacca Sessola | Petroleum depot |
| 1892 or 1904 to 1914 | Sacca Sessola | Infectious-diseases hospital works or plans: contested |
| By 1886 | Spignon | Lighthouse first mapped |
| 1903–1905 | San Servolo | Wings demolished |
| 1912 | San Lazzaro | Boathouse moved; 16,970 m² |
| 1917–1919 | San Clemente | Asylum evacuated |
| 1936 | Sacca Sessola | Lung hospital opens |
| 1947–1949 | San Lazzaro | Fills to about 3 ha |
| 20th century to 1994; 1994 on | Isola Nuova delle Tresse | Tipped fill; dredged-sediment basin |
| 1961–1992 | Several | San Secondo 1961, Santo Spirito 1965, Poveglia 1968, San Servolo 1978, San Clemente 1992 |

## Open questions

Recorded in [the gap file](../../directory/gaps/islands-minor.json). On 11 December 2026 the [follow-up source checks](gaps-minor-islands-and-torcello.md) identified a public-domain lagoon chart from the 1840–1913 interval, Admiralty 1483, published in 1893 and corrected through August 1901. They also document the 2024 AGEA imagery at all 37 present island locators. The IGM licences, ASVe permissions and pending area assignments have separate entries.

- `minor-islands-reg-octagon-dates`. The octagons' dates and names conflict.
- `minor-islands-reg-battery-dates`. The 19th-century batteries are undated. Settled 14 December 2026: [answers-2026-12-14-islands.md](answers-2026-12-14-islands.md).
- `c1600-battery-islands` (in the c. 1600 gap file). Whether each battery island stood in 1846 and c. 1863.
- `minor-islands-reg-la-grazia-1849`. Gardens or a powder magazine after 1810; the hospital undated.
- `minor-islands-reg-sacca-sessola-phases`. Hospital works from 1892 or plans from 1904.
- `minor-islands-reg-sant-angelo-lightning`. Lightning in 1589 or on 29 August 1689; and the nunnery before 1474.
- `minor-islands-reg-napoleonic-sheets`. The 1808–1809 Napoleonic sheets of the islands are not located.
- `minor-islands-reg-genio-civile-drawings`. The Genio Civile drawings of San Servolo are unread.
- `minor-islands-reg-igm-sheets`. The IGM sheets are for sale only, and unread.
- `minor-islands-reg-1997-frames`. The orthophoto layers' capture dates and frames over the islands.
- `minor-islands-reg-boccalama-position`. San Marco in Boccalama's position is known only approximately.
- `minor-islands-reg-1500-views`. Nothing but the woodcut depicts the islands near 1500.
- `minor-islands-reg-area-boundary`. The proposed owners and pending exceptions in the inventory.

## Not verified

- The plates' exact year: ETH gives 1735–1738, the Royal Collection "published 1738" for the Poveglia drawing and Succi 1738–1740 for the first state.
- Benedetto Bordone's lagoon map (1528) was located in Wikimedia Commons' copy of the 1534 edition, but its page was not found, so it is not registered.
- The Treccani chapter on the San Servolo and San Clemente asylums (Salviato, 2002) was opened but only its first section read. It is not registered.
- *Venezia e le sue lagune* cites A. A. Frari, *Cenni storici sull'isola di Poveglia* (1837), and a *Descrizione dell'isole che circondano la città di Venezia* (Mora, 18th century). Neither was found.
- The engraving by Coronelli that Wikipedia says shows Sant'Angelo in ruins was not found.
