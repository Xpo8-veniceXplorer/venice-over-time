# Minor islands source register, 1500 to Today

This register collects the evidence for the `minor-islands` area of the lagoon islands plan (`docs/islands-3d-plan.md`): San Servolo, San Lazzaro degli Armeni, San Clemente, Sacca Sessola, La Grazia, Santo Spirito, Poveglia, Lazzaretto Vecchio, San Secondo, San Giorgio in Alga and Sant'Angelo della Polvere, and the small fortified islands of the central and southern lagoon: the octagons, Campana, Ex Poveglia, Fisolo, the Trezze, Campalto and Tessera. It covers `minor-islands/1500`, `/c1729`, `/1846`, `/c1863`, `/c1886`, `/1913`, `/1997` and `/today`, and adds new evidence for c. 1200 and c. 1346. It changes no data and no scene. The dated events, and for each edition and island the best open source with the grade it supports for each attribute, are in [the event list](../../data/islands/minor-islands-events.json).

**This note is withheld from the public site** (`"public": false`). Its section on the Austrian cadastre records what the island sheets show, and [human-only action 30](../../../docs/human-actions.md#actions), which extends action 1 to the island groups, is open. Until it is filed nothing read on those sheets enters the bake, the event list or any published file. The event list is CC BY 4.0 and holds no sheet reading.

It registers 39 new sources and cites 13 that the directory already holds: the record of the Austrian series and six sheet records of its Giudecca e isole group, the 1994 and 2000 orthophotos, the regional aerial photo library, the CTRN layer, the Veneto LiDAR and the Ministry's record of Poveglia.

| Kind | New | Editions they serve best |
| --- | ---: | --- |
| Archive catalogue record: the Austrian cadastre group Giudecca e isole | 1 | 1846 (held) |
| Dated maps: Visentini's lagoon map (1777), von Zach's survey (1798–1805) in its 2005 edition and its printed reduction, the second military survey (1818–1829) and two IGM 1:25,000 sheets of 1887 | 6 | c. 1729, 1846, c. 1886, 1913 |
| Dated views: nine of Visentini's island plates (1735–1738), and Succi's account of their states | 10 | c. 1729 |
| Primary texts: *Venezia e le sue lagune*, vol. II part 1 (1847), and the 1875 report of a visit to San Clemente | 2 | 1846, c. 1886 |
| Survey pages and photographs: the Comune di Venezia island inventory (c. 2001) and six pages of its exhibition comparing photographs of 1978 and 1998 | 7 | 1997 |
| Heritage and archive guides: two Carte da legare histories, the Spazi della Follia record of San Clemente, the Città metropolitana record of San Servolo and the regional catalogue record of the San Lazzaro convent | 5 | c. 1863 to Today |
| Scholarship: San Servolo (2025), San Lazzaro (2022), Lazzaretto Vecchio (2025), Santo Spirito (2026) and an Ateneo Veneto lecture on Sacca Sessola (2025) | 5 | c. 1729 to Today |
| Reference entries: Italian Wikipedia on Sacca Sessola, La Grazia and Santo Spirito | 3 | dates only |

It also adds page links to two books already registered: eight chapters of Corner's *Notizie storiche* (1758) and ten pages of *Venezia e le sue lagune*, vol. II part 2 (1847).

## Method

- **The Austrian sheets.** The ASVe catalogue API gives each sheet's IIIF manifest but no description, so which island lies on which sheet was read from the key sheets (*fogli d'unione*) and the sheets themselves, at 1,000 to 1,600 pixels wide, on 11 December 2026. Nothing was traced. The Giudecca e isole sheet records are already in the directory. The Malamocco group's sheets are being indexed by another agent and its group record is registered by the Lido register, so this register links neither.
- **Visentini's plates.** The ETH Library holds the original copper plates of the *Isolario Veneto* and publishes photographs of them under the Public Domain Mark. A photographed plate is a mirror image: flip it before comparing it with a map. A plate grades only what it shows, and only at its own date: presence, height, roof and appearance at B for 1735–1738, form and material but never colour. Carried to c. 1729 it is C by persistence. It dates nothing on its own.
- **Corner and *Venezia e le sue lagune*.** Both were read in the Internet Archive scans. Chapters were found by searching the scans' text. Dates that matter were checked on the page image where the text layer was doubtful; the entries say which.
- **Web pages, theses and records** were read on 11 December 2026. Where only part of a document was read, the entry says so. No search-result summary is used.
- **Grades** follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard): A measured, B depicted, C inferred, D placeholder, N not applicable. Each attribute is graded separately. A survey, view or photograph grades attributes at its own date; carried to another edition it is C by persistence, unless dated evidence fixes the attribute at that edition. A date is A only from a primary record read here; none is, so every date in the event list is C. "Survey" is the date of the observation and "published" the date of the print.
- **Positions.** Every position in the event list is the centre of today's OpenStreetMap island outline, a label-only locator. Placing a building, or an earlier shoreline, needs a historical fit first. Because its locators and ids come from OpenStreetMap, the event list is under ODbL 1.0, © OpenStreetMap contributors, as [LICENSE-RESEARCH.md](../../../LICENSE-RESEARCH.md) requires.
- **Modern outlines in older editions.** A modern outline enters a historical edition only where dated evidence shows that building standing then. Otherwise it is held.

## The islands

| Island | OSM | First dated presence | Today |
| --- | --- | --- | --- |
| San Servolo | way 172262441 | 819 (monks) | Venice International University and other bodies |
| San Lazzaro degli Armeni | way 23074594 | 1182 (hospital) | Mekhitarist monastery |
| San Clemente | way 23074603 | 1141 (hospice) | Hotel |
| La Grazia | way 47207246 | 1264 (grant) | Former hospital, privately owned |
| Santo Spirito | way 23074615 | Before 1409 (canons) | Ruins, State property |
| Sant'Angelo della Polvere | way 23124038 | Before 1474 (nuns) | Ruins |
| San Secondo | way 23074644 | 1034 (nuns) | Ruin |
| San Giorgio in Alga | way 23074658 | 1228 (consecration) | Ruins |
| Lazzaretto Vecchio | way 8418972 | 1249 (church, after the 1847 text); 1423 (lazaret) | Future lagoon museum |
| Poveglia | relation 3375307 | 9th century (settlement) | Abandoned |
| Sacca Sessola | way 23074620 | 1860–1870 (made) | Hotel |
| Ottagono di Poveglia, Ottagono Alberoni, Ottagono San Pietro | ways 95196479, 160484107, 157328491 | Mid-16th century, after the 1847 text | Abandoned or private |
| Ottagono Abbandonato | way 146055198 | Unsettled | Abandoned |
| Campana | way 93486706 | Unsettled: an octagon in 1847, a battery in c. 2001 | Abandoned |
| Ex Poveglia, Fisolo, Trezze, Campalto, Tessera | ways 23077212, 23077219, 157271376, 23077271, 23033444 | 19th century (batteries), undated | Abandoned, gas company, marsh island, private house |

**Islands that carry buildings.** In about 2001 the Comune's inventory gives buildings or ruins on every island in the table except Fisolo, where only Second World War bunker footings remain, and Campana and Campalto, where it reports only traces. Tessera has three buildings and a villa. The batteries are held in every edition before 1997 until a dated source places them.

**Lost islands.** San Marco in Boccalama became uninhabitable soon after 1328 and is last recorded in the sixteenth century. San Leonardo in Fossamala is an optional site for c. 1100. Both are in the [early lagoon note](../early/early-lagoon.md) and the [southern lagoon packet](../early/pre1000/southern-lagoon.md), which cite their sources. Neither has a position fitted to a dated map, so neither may be placed until one is.

**Islands not yet made.** Sacca Sessola is absent before 1860. La Grazia is absent before the mid-13th century, when its marsh rose. San Lazzaro, San Servolo and San Clemente were each enlarged by filling, so their shorelines change between editions (see the events).

**Left to other areas or to the coordinator.** San Giuliano, with its Napoleonic fort, now joins the mainland park. Isola dei Petroli and the Isola Nuova delle Tresse are 20th-century port fills at Marghera. Carbonera and Buel del Lovo appear in the Comune's inventory but lie in the northern lagoon. None is covered here.

## The Austrian cadastre (restricted)

Everything in this section is read on the sheets and stays `restricted` under action 30.

**ASVe, Mappe austriache, group 7 "Città di Venezia – Giudecca e isole".** [Group record](https://asve.arianna4.cloud/patrimonio/109dd85d-64d3-4ff4-a352-01309cdf4a03). Twelve catalogue entries: the key sheet, sheets 1–10 and a folder of six *Rettifica 1841* sheets. The key sheet ([record](https://asve.arianna4.cloud/patrimonio/a42e13a6-f3cb-4360-89a0-2ff361b10d1c)) says the map was "desunta dal vero originale di campagna dell'anno 1809", checked on 5 April 1830, corrected after the 1830 census campaign (28 March 1831), revised on 28 December 1832, corrected again after the valuation visit of 4 March 1839, corrected in 1841 (signed 21 March 1842) and approved by the Giunta del Censimento on 20 January 1846. Its scale bar reads "nel rapporto di 1 a 1000". So the 1846 edition would show the islands as surveyed in 1809 and corrected to 1841.

The islands are drawn as separate insets, not in their true positions, so each island needs its own fit.

- **Sheet VIII** ([record](https://asve.arianna4.cloud/patrimonio/ecdf1e9d-c99e-4b27-a270-a40c2875b85c)): Santo Spirito, Certosa, Sant'Angelo della Polvere, San Secondo and San Giorgio in Alga. The key sheet labels Santo Spirito's inset "S. Pietro"; the sheet reads "S. Spirito". On Santo Spirito, Sant'Angelo and San Secondo no building is shaded as a church.
- **Sheet IX** ([record](https://asve.arianna4.cloud/patrimonio/e3014d59-026a-470f-aa7e-d41cdc203e08)): Sant'Elena, San Servolo, La Grazia, San Lazzaro and San Clemente. San Clemente shows a cross-shaped church and about sixteen small detached buildings in rows, the Camaldolese cells.
- **Sheet X** ([record](https://asve.arianna4.cloud/patrimonio/c59408d1-534c-4f19-bbd7-97b8a1a2f6aa)): Lazzaretto Vecchio, a small building in the Canal dei Marani and San Giuliano with its fort.
- **Rettifica 1841, sheets 5 and 6** ([5](https://asve.arianna4.cloud/patrimonio/2b2eb713-e1df-46ea-9132-82c0088518a4), [6](https://asve.arianna4.cloud/patrimonio/6f4efec9-9ba0-4285-95ea-7a4bc30d4f2d)) repeat the same insets with the buildings coloured. Sheet 6 carries a publication note of May 1843.

**ASVe, Mappe austriache, group 10 "Malamocco".** Its group record is registered by the Lido register (PR #391), so it is not linked here. Nineteen entries: the key sheet, sheets 1–17 and six *Rettifica 1841* sheets. The key sheet names the commune "Malamocco con Alberoni, Lido e Poveglia", from a field original of 1808, corrected in 1830–1832 and 1841 and approved on 20 January 1846, at 1:2000. These sheets are in true position. Sheet X shows Poveglia cut in two by a canal, the octagon marked "S" with two small square works, and farther south a "Fortino della Ca' Rossa", by position probably the Ottagono Abbandonato. Sheet XV shows an octagon near Alberoni whose label, at the resolution read, ends "del Fisolo"; by position it is probably the Ottagono Alberoni.

The Campalto key sheet (group 19) shows no island off the shore. Group 14 (Bottenigo con Marghera) and group 10's Rettifica sheets were not read for the islands.

## Sources by edition

### c. 1200 and c. 1346

**Flaminio Corner, *Notizie storiche delle chiese e monasteri di Venezia, e di Torcello* (1758).** Already in the directory. The island chapters give dated foundations. They summarise documents, so each date is C.

- [San Secondo, p. 274](https://archive.org/details/notiziestoriched00corn/page/n341/mode/1up): a small church and nunnery built by the Baffo family in 1034. Doge Vitale Falier granted revenues on 7 September 1089.
- [Sant'Angelo di Contorta, p. 466](https://archive.org/details/notiziestoriched00corn/page/n539/mode/1up): an old Benedictine nunnery, suppressed in 1474. Carmelites from 1518 until about 1555, when the public authority took the island.
- [San Clemente, p. 485](https://archive.org/details/notiziestoriched00corn/page/n558/mode/1up): Pietro Gattilesso's hospice for pilgrims "in una elevata Palude contigua al Canal Orfano", which Dandolo dates to 1141. Given to the canons of the Carità in 1432.
- [San Servolo, p. 488](https://archive.org/details/notiziestoriched00corn/page/n561/mode/1up): Benedictine monks from 819. In February 1109 the island went to the nuns of Santi Basso e Leone, fleeing Malamocco. The top of the page ends the San Clemente chapter (see c. 1729).
- [Santo Spirito, p. 493](https://archive.org/details/notiziestoriched00corn/page/n566/mode/1up): canons regular from "tempi remoti". Given to the Cistercians of Brondolo on 24 March 1409. On the same page, the Senate made Santa Maria di Nazareth the plague hospital in 1423.
- [San Lazzaro, p. 497](https://archive.org/details/notiziestoriched00corn/page/n570/mode/1up): Leone Paolini's hospital and church of San Leone, given to the cathedral of Castello in 1182.
- [San Giorgio in Alga, p. 500](https://archive.org/details/notiziestoriched00corn/page/n573/mode/1up): built by the Gattara family and consecrated on 27 April 1228.
- [La Grazia, p. 544](https://archive.org/details/notiziestoriched00corn/page/n625/mode/1up): a marsh rose near San Giorgio Maggiore in the mid-13th century. On 12 October 1264 the abbot granted it to Fra Lorenzo for a pilgrims' hospice. Corner finds no record that anything was built. A Ferrarese layman lived there with his family until 1327.

**Paolino's map (c. 1346).** Already registered. The atlas's [control points](../../data/early-work/paolino-controls.json) place "s. laz." at San Lazzaro and Santa Maria di Nazareth at the Lazzaretto Vecchio: both islands are shown in c. 1346, B for presence.

**What the evidence supports.** In c. 1200: churches with small communities on San Servolo, San Clemente, San Lazzaro, San Secondo and Santo Spirito, and Poveglia's settlement around San Vitale, as the [southern lagoon packet](../early/pre1000/southern-lagoon.md) sets out. San Giorgio in Alga and the Lazzaretto are held, and La Grazia is absent. In c. 1346, add San Giorgio in Alga, Santa Maria di Nazareth and Sant'Angelo's nunnery, and La Grazia as marsh or one house. Presence C, form D, except San Lazzaro, a proposed detailed site, whose every attribute is C with its reason recorded.

### 1500

The [woodcut label register](../../data/woodcut-labels.json) places the church, bell tower and convent of San Secondo, the only island of this area on the woodcut: B for presence, height and roof. Nothing else in this register depicts the islands within 30 years of 1500.

**Lazzaretto Vecchio, from a 2025 thesis.** E. Queiroz de Oliveira, *The Generalato of the Lazzaretto Vecchio in Venice* (University of Padua, supervised by L. Galeazzo). [PDF](https://thesis.unipd.it/retrieve/89ec7bce-dcd3-420d-92af-5231ed24697a/QueirozDeOliveira_Emanuelle.pdf). Read in part, by searching the text. The prior's house, a two-storey range about 39 × 12 m, was built between 1423 and 1478 at the south-west end. The Tezon Vecchio, about 115 × 14 m with a double-pitched tile roof, followed in 1565, and more *tezoni* along the north, east and south sides after the plague of 1630–1631. It cites dated drawings at ASVe: Domenico Gallo and Nicolò Dal Cortivo's map of the Malamocco shore (1552, Savi ed esecutori alle acque, Lidi, dis. 5), a drawing of 1715 (SEA, Atti, b. 141, dis. 31) and Vanzan Manocchi's plan of 1813 (I.R. Magistrato di sanità marittima, b. 60, dis. 1). It dates gunpowder houses on the lagoon islands from 1565: cubic buildings with stone pyramid roofs. Reuse: unverified.

**What the evidence supports.** San Secondo at B from the woodcut. The Lazzaretto Vecchio's prior's house at C. The other religious islands at C for presence and D for form; San Lazzaro, the leper hospital until about 1479 and then a refuge for beggars, at C throughout. Poveglia as a small, largely deserted island around San Vitale after its evacuation in the War of Chioggia, recorded in the Ministry's [abandoned-heritage record](https://beniabbandonati.cultura.gov.it/beni/isola-di-poveglia-e-ottagono/). No octagon: the 1847 text dates them to Sanmicheli's time. No Sacca Sessola.

### c. 1729

**Antonio Visentini, island plates of the *Isolario Veneto*.** Holder: ETH Library, Graphische Sammlung (the copper plates, inv. 2014.373.1–24). Rights: Public Domain Mark 1.0. ETH dates the island plates 1735–1738 and the title, map and index plates 1777. Each is a view of one island from the water, about 8 × 18 cm, in an ornamental frame. B for presence, height, roof form and appearance at 1735–1738, and C by persistence at c. 1729; footprints stay C; not georeferenceable.

- [San Clemente, plate III](https://doi.org/10.16903/ethz-grs-2014.0373.7): a two-storey baroque church front with a dome and a tall bell tower with a lantern, low houses and a wall along the water.
- [San Giorgio in Alga, plate VIII](https://doi.org/10.16903/ethz-grs-2014.0373.12): a gabled church, a tall bell tower with an octagonal top, conventual ranges and a walled garden.
- [La Grazia, plate IX](https://doi.org/10.16903/ethz-grs-2014.0373.13): a Gothic church front with pinnacles, a square bell tower and a range of houses.
- [San Lazzaro, plate XI](https://doi.org/10.16903/ethz-grs-2014.0373.15): a small church with a bell gable and long monastery ranges behind a wall. No tall bell tower yet.
- [Lazzaretto Vecchio, plate XII](https://doi.org/10.16903/ethz-grs-2014.0373.16): a square bell tower, a church roof and long low ranges with many chimneys behind a high wall.
- [Poveglia, plate XVI](https://doi.org/10.16903/ethz-grs-2014.0373.20): San Vitale's church with a pyramid-roofed bell tower, a three-storey house and a walled quay with ships beyond.
- [San Secondo, plate XVIII](https://doi.org/10.16903/ethz-grs-2014.0373.22): a church front with a pediment, a tall bell tower with an octagonal top and the convent ranges.
- [San Servolo, plate XIX](https://doi.org/10.16903/ethz-grs-2014.0373.23): a large church with a bell tower and conventual buildings behind a wall, perhaps before the rebuilding of 1734–1759.
- [Santo Spirito, plate XX](https://doi.org/10.16903/ethz-grs-2014.0373.24): a church with an arcaded front, a tall slender bell tower and a three-storey block.

Sant'Angelo della Polvere is not among the twenty plates.

**Visentini's lagoon map, plate 2 of the 1777 edition.** [ETH](https://doi.org/10.16903/ethz-grs-2014.0373.2). "Isolario di Venezia" marks each island with a symbol and a name, among them Sant'Angelo della Polvere, Poveglia and, south of Poveglia, a "Bastion". No Sacca Sessola. B for presence in 1777, C by persistence at c. 1729.

**Dario Succi on the states of the plates.** [artericerca.com](http://www.artericerca.com/ven_set/Visentini/Antonio_Visentini_I%20disegni%20preparatori.htm). The preparatory drawings are at Windsor (Royal Library, vol. 147). The first state illustrates Pasquali's edition of Guicciardini's *Istoria d'Italia* (1738–1740); Viero reissued the plates with the map and index in 1777, and Battaggia printed a third state, probably in the 1830s. Reuse: unverified.

**Corner (1758)** dates changes of this period. San Clemente became a Camaldolese hermitage: the house was finished and the Virgin's image brought in on 8 September 1646; the church was later enlarged, given a marble front for Bernardo Morosini and consecrated on 15 May 1750 ([p. 488](https://archive.org/details/notiziestoriched00corn/page/n561/mode/1up)). In 1758 Corner names Discalced Carmelites at San Giorgio in Alga and Minori Osservanti at Santo Spirito.

**Anton von Zach, *Topographisch-geometrische Kriegskarte von dem Herzogthum Venedig* (1798–1805).** [Fondazione Benetton edition](https://fbsr.it/en/pubblicazione/kriegskarte-1798-1805/). The manuscript military survey at about 1:28,800 in the Kriegsarchiv in Vienna, published in facsimile with its military descriptions (ed. M. Rossi, 2005, 120 sheets). Its printed reduction, *Il Ducato di Venezia* in four sheets (1801–1805), is sold by the IGM ([sheet 3](https://igmi.esercito.difesa.it/prodotto/390452/)), whose description, after Marinelli, calls it "la prima carta esatta e scientifica" of the Venetian provinces. Neither was seen. The nearest measured map to c. 1729 that covers every island. Reuse: unverified.

**The second military survey, Lombardy and Venice (1818–1829).** [Arcanum Maps](https://maps.arcanum.com/en/map/secondsurvey-lombardy/). Georeferenced sheets at 1:28,800, after Timár and others (2006). The viewer refused automated access, so the island sheets were not seen. A check on each island's outline before the cadastre, not on its buildings. Reuse: under Arcanum's terms, unverified.

**What the evidence supports.** Each religious island as a church, bell tower and conventual ranges, from Visentini, at C by persistence for presence, height, roof and appearance, with footprints at C carried back from later surveys with the dated changes removed. San Lazzaro during Mekhitar's rebuilding (1717–1740), with no tall tower. San Giorgio in Alga rebuilt after its fire of July 1716. Sant'Angelo almost deserted after the lightning of 1589. The Lazzaretto Vecchio's long ranges at C. The octagons of Poveglia, Alberoni and San Pietro at C for presence. No Sacca Sessola; the batteries held.

### 1846

The Austrian sheets would give footprints at A, but they are held under action 30. **The open baseline for 1846 is *Venezia e le sue lagune* (1847)**, which describes each island as it stood, carried forward from c. 1729 with the dated changes, at C.

***Venezia e le sue lagune*, vol. II part 2 (1847).** Already in the directory, with rights cleared. Pages added here:

- [p. 487](https://archive.org/details/veneziaelesuelag22corr/page/487/mode/1up), Poveglia: dismantled by public order in the War of Chioggia; a lazaret recently set up there for ships' quarantine. The paragraph on Malamocco just before counts Poveglia in that commune.
- [p. 488](https://archive.org/details/veneziaelesuelag22corr/page/488/mode/1up), Santo Spirito: a church by Jacopo Sansovino; the Minori Osservanti from 1672; in 1806 the island was given to the navy's soldiers and the buildings made into powder stores, "al qual uso servono tuttavia". It does not say when the church came down.
- [pp. 488–489](https://archive.org/details/veneziaelesuelag22corr/page/489/mode/1up), San Clemente: only a window of the 12th-century hospital survives in the island's wall; the Camaldolese held it from 1641 (or 1644); it is now a place of confinement for disciplined clergy of the kingdom; the church of the mid-17th century has a front of three orders paid for by Bernardo Morosini, and a separate chapel copies the Santa Casa of Loreto.
- [p. 490](https://archive.org/details/veneziaelesuelag22corr/page/490/mode/1up), San Secondo: the church was rebuilt in 1608; after the suppressions the island became a powder store, "ed ora vi si cercherebbero inutilmente gli antichi edifizii".
- [p. 491](https://archive.org/details/veneziaelesuelag22corr/page/491/mode/1up), checked on the page image: San Giorgio in Alga had Discalced Carmelites from 1690, and a fire in July 1716 ("altri scrive 1717") destroyed the church and part of the monastery. Sant'Angelo della Polvere took its name from the arquebus powder made there; "un fulmine caduto nel 1589 distrusse ogni cosa", and the island has been almost deserted since the 18th century. The often repeated date 1689 was not found in a source read.
- [p. 492](https://archive.org/details/veneziaelesuelag22corr/page/492/mode/1up), La Grazia: the Hieronymites were suppressed in 1668 and Capuchin nuns followed in 1669; after the recent suppression "l'isola fu ridotta ad ortali". It does not mention a powder magazine.
- [p. 496](https://archive.org/details/veneziaelesuelag22corr/page/496/mode/1up), checked on the page image: San Servolo's nuns left in 1615; nuns from Candia from 1648 to 1715; then the Fatebenefratelli, for whom the convent, attributed to Giovanni Scalfarotto, and the church, by Temanza, were built from 1734 to 1759, the church consecrated two years later.
- [p. 497](https://archive.org/details/veneziaelesuelag22corr/page/497/mode/1up), San Lazzaro: Mekhitar restored or almost rebuilt church and convent and built the bell tower from scratch, "nella cui cima è un indizio del gusto orientale".
- [p. 498](https://archive.org/details/veneziaelesuelag22corr/page/498/mode/1up), Lazzaretto Vecchio: the church of Santa Maria di Nazaret existed by 1249; the island became the plague hospital in the 15th century.

***Venezia e le sue lagune*, vol. II part 1 (1847), p. 46.** [Internet Archive](https://archive.org/details/veneziaelesuelag21corr/page/46/mode/1up). A new volume for the directory, of the same publication. "Alcune batterie murate di forma ottagona, e però chiamate ottagoni, sorgono isolate nell'interno della laguna. Sono gli ottagoni di Poveglia, Campana, Alberoni, San Pietro e Caroman, costruiti a' tempi del Sammicheli." It names Santo Spirito among the islands with other defences, and "le fortificazioni di Campalto" near Fort Marghera. Reuse: public domain (1847).

**S. Fatuzzo and F. Panarotto, "Gestione e coordinamento della documentazione storica … dell'isola di San Servolo" (2025).** [PDF](https://www.research.unipd.it/retrieve/5ced9ac4-d0ec-4a4f-b541-5a7f9c59140c/1061_1080_Fatuzzo_Panarotto.pdf). University of Padua repository; proceedings of the 46th UID conference, FrancoAngeli, open access. The hospital, founded in 1716, was built between 1733 and 1766. The Napoleonic cadastre of 1809 (ASVe, Catasto napoleonico) is the first complete plan: a convent with three cloisters, the church and the cemetery, joined to two long ward buildings separated by courts. The island was doubled to the south in 1822–1824, enlarged at the north-east in 1849 and brought to its present size by the fill of 1863–1867. A colonnaded entrance was built in 1858 and an infirmary wing in 1864–1867. Whole wings were demolished by 1905, the infirmary in 1903, and new pavilions were completed by 1936. The drawings are in ASVe, Ufficio del Genio Civile, bb. 737 and 740, and the Archivio di San Servolo, b. 893. Reuse: unverified.

**E. Harutyunyan and A. Samuelyan, "Regeneration issues of the Armenian Mekhitarist Congregation monastic complex on San Lazzaro Island" (2022).** [Athena Publishing](https://www.athena-publishing.com/series/atssh/ahti-22/articles/166/view). AHTI 2022 proceedings. The island measured 7,900 m² before 1815, 13,700 m² after the fill to the north in 1815, 16,970 m² in 1912 and about three hectares after the fills of 1947 onward. Mekhitar received the island in 1717 and finished the monastery in 1740. A printing pavilion followed in 1789, the printing wing in 1823–1825, the boundary wall of the 1815 fill in 1836, a round library room in 1866, a museum and observatory in 1869–1875, an extended apse in 1899, a manuscript tower in 1967 and the fire of 1975 that destroyed the 1866 room. Its figures come from the Mekhitarist archive, including a plan of 1696 and a photograph of 1947. It also gives 7,000 m², conflicting, for the original area. Reuse: unverified.

**Regione del Veneto, regional heritage catalogue, convent of the Mekhitarist Fathers (CRV-A_0001379).** [Record](https://beniculturali.regione.veneto.it/xway-front/application/crv/engine/crv.jsp?query=%28%5Bser_gen%5D%3D%22CRV-A_0001379%22%29&verbo=queryplain&view=%40completa). National catalogue number 0500242312. A plan around a square cloister, a vestibule dated 1496, the cession of 8 September 1717 (quoting a Mekhitarist history), a main block of two levels and a south corner of three, hipped roofs of clay pantiles. B for storeys and roof form at the record's date, C by persistence in earlier editions. Reuse: unverified.

**What the evidence supports.** From the open sources: what stood on each island and its use at C, with San Lazzaro's two and three levels and roofs at C by persistence from the regional record, and the octagons of Poveglia, Alberoni and San Pietro at C. Santo Spirito and San Secondo were powder stores whose old buildings were gone or converted; San Clemente kept its church, cells and Loreto chapel; La Grazia's church is held between 1810 and 1849 (see the open questions). No Sacca Sessola; the batteries held.

### c. 1863

**Carte da legare: Ospedale psichiatrico provinciale San Clemente.** [History](https://cartedalegare.cultura.gov.it/guida-agli-archivi/veneto/ospedale-psichiatrico-provinciale-san-clemente-di-venezia/la-storia). Ministero della Cultura, guide to the archives of former asylums, updated 29 April 2013. The women's asylum was planned in 1855–1857. Of the convent only the church was kept; the rest was demolished. Building began in 1858 and lasted until early 1873; it opened on 1 July 1873. It was evacuated from November 1917 to October 1919, took both sexes from 1935 and closed on 22 April 1992. Reuse: unverified.

**Carte da legare: Ospedale psichiatrico provinciale San Servolo.** [History](https://cartedalegare.cultura.gov.it/guida-agli-archivi/veneto/ospedale-psichiatrico-provinciale-san-servolo-di-venezia/la-storia). Updated 21 June 2016. Founded in 1715 for soldiers; patrician patients from 1725, all patients from 1797; the soldiers left in 1808; men only from 1834; closed on 13 August 1978. Its founding date differs from Fatuzzo and Panarotto's 1716. Reuse: unverified.

**Ateneo Veneto, "Sacca Sessola e le isole della cura" (lecture of 19 March 2025).** [Ateneo Veneto](https://ateneoveneto.org/it/corso-di-storia-della-sanita-2025-iii-lezione/). The announcement of N.-E. Vanzan Marchini's lecture. Sacca Sessola was made between 1860 and 1870 from the spoil of the Santa Marta port, bought by the Comune in 1875 and used as the general petroleum depot until 1892. A hospital for cholera and then tuberculosis was planned from 1904. The island passed to the body that became INPS in 1927; the Achille De Giovanni lung hospital opened in 1936 and closed in 1979; it later became a hotel. Reuse: unverified.

**Italian Wikipedia, "Sacca Sessola".** [it.wikipedia](https://it.wikipedia.org/wiki/Sacca_Sessola). Read 11 December 2026. 16.03 ha, made in the southern lagoon on the Codas di Reziol in 1860–1870. Reuse: CC BY-SA 4.0.

**What the evidence supports.** San Clemente as a building site at C: the church standing, the convent gone, the asylum unfinished. San Servolo with its 1849 fill and 1858 entrance at C, its last fill under way. Sacca Sessola forming, with no buildings.

### c. 1886

**"A visit to St. Clement's Asylum, Venice" (1875).** [PubMed Central](https://pmc.ncbi.nlm.nih.gov/articles/PMC5112067/). *Journal of Psychological Medicine and Mental Pathology* 1 (1875), pp. 132–133. Licence CC BY-NC 4.0. The island "has recently been enlarged". The asylum, opened early in 1873, is "quadrilateral in shape, containing eleven long corridors", the day corridors 135 m long, joined by wings of about 85 yards. B for its form in 1875, C by persistence in c. 1886.

**Gli Spazi della Follia: Ospedale psichiatrico provinciale di San Clemente.** [Record](https://spazidellafollia.unicam.it/it/complesso-manicomiale/ospedale-psichiatrico-provinciale-di-san-clemente-venezia). By V. Raimondo, M. A. Crippa and C. Uva, in the national survey of asylum buildings: the asylum's names (1873–1903, 1904–1931, 1931–1978), its present hotel use and its listing. Only the first part was read. Reuse: unverified.

**IGM, Carta d'Italia 1:25,000, sheet 51 II NE "Venezia", 1887.** [IGM shop](https://igmi.esercito.difesa.it/prodotto/910434/). Istituto Geografico Militare, Florence; scan file SI003586, for sale. The shop also lists editions of 1908, 1910, 1918, 1927, 1931 and 1940. Not seen. The first measured survey of the islands after the cadastre: outlines and large buildings at A, at 1:25,000, once obtained.

**IGM, sheet 51 II SE "Malamocco", 1887.** [IGM shop](https://igmi.esercito.difesa.it/prodotto/910422/). File SI003592; editions of 1908, 1910, 1927, 1931 and 1940 also listed. Not seen. Which island falls on which sheet, 51 II NE, NO, SE or SO, is unchecked.

**What the evidence supports.** San Clemente as the quadrilateral asylum around its kept church, at C by persistence from the 1875 report. San Servolo at its final size with the new infirmary wing, C until the Genio Civile drawings are read. San Lazzaro with the 1866 library room, C. Sacca Sessola as a petroleum depot whose buildings are unknown, D. Outlines at A only once the 1887 IGM sheets are obtained.

### 1913

The IGM sheets of 1908 and 1910 are the nearest surveys before this edition: A at their own dates, C by persistence for 1913. Dated changes: San Servolo lost its infirmary and other wings in 1903–1905; San Lazzaro reached 16,970 m² with a new boathouse in 1912; Sacca Sessola was planned as a hospital from 1904. The 1847 text names "le fortificazioni di Campalto", and the Comune (c. 2001) says Tessera held the navy's radio station early in the 20th century, but neither dates a battery island.

**What the evidence supports.** The c. 1886 state with the dated demolitions at C, and outlines from the 1908–1910 sheets, once obtained, at C by persistence. The batteries stay held.

### 1997

Build 1997 from the dated flights, not by subtracting from Today: start from Today's outlines and keep, remove or restore each building against the [1994 black-and-white](https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0) and [2000 colour](http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map) orthophotos, which bracket the edition, and the flights of the regional [aerial photo library](https://idt2.regione.veneto.it/portfolio/aereofototeca/). Extent and footprints are A only where both flights show the outline unchanged; where they differ, each records its own date and the 1997 footprint is held, or C with the reason. No outline is admitted unless a flight shows the building standing. Heights carried from Today are C by persistence.

**Comune di Venezia, "Isole minori della laguna di Venezia" (c. 2001).** [Archived index](https://web.archive.org/web/20010724192704/http://www.comune.venezia.it:80/isole/isolehome.asp). Archived by the Internet Archive in 2001–2002. One data page per island gives owner, area, number of buildings, former and present use, condition and year of abandonment. Santo Spirito: 2.53 ha, five buildings, a former powder magazine, abandoned in 1965. Poveglia: 7.25 ha, eleven buildings, a former long-stay hospital, abandoned in 1968. Lazzaretto Vecchio: 2.53 ha, 8,400 m² of buildings, military until 1965, then a temporary dog shelter. San Secondo: 1.31 ha, one building, abandoned in 1961. Sant'Angelo: 0.53 ha, four ruined buildings. San Giorgio in Alga: 1.33 ha, three ruined buildings. San Clemente: 6.8 ha, abandoned in 1992. La Grazia: 4 ha, partly in hospital use. Sacca Sessola: 17.5 ha, conceded in 1995 to a marine science centre. The battery pages say the Trezze, Campalto, Campana, Ex Poveglia and Tessera were built and fortified in the 19th century; the octagon pages say the Republic fortified the Ottagono Abbandonato and Ottagono Alberoni in the War of Chioggia. Reuse: unverified. B for ruin and use at its own date, C by persistence for 1997.

**Comune di Venezia, exhibition "Isole abbandonate della laguna, venti anni dopo".** Pages for [Poveglia](https://web.archive.org/web/20010501135111/http://www.comune.venezia.it:80/isole/mostra/poveglia.asp), [Santo Spirito](https://web.archive.org/web/20010430153733/http://www.comune.venezia.it:80/isole/mostra/spirito.asp), [San Secondo](https://web.archive.org/web/20010503200714/http://www.comune.venezia.it:80/isole/mostra/secondo.asp), [Sant'Angelo della Polvere](https://web.archive.org/web/20010429211250/http://www.comune.venezia.it:80/isole/mostra/polvere.asp), [La Grazia](https://web.archive.org/web/20010708165048/http://www.comune.venezia.it:80/isole/mostra/grazia.asp?ipo=&C=&Nuovo=1) and [Sacca Sessola](https://web.archive.org/web/20010726120128/http://www.comune.venezia.it:80/isole/mostra/sessola.asp). Photographs of 1978 beside photographs of 1998, captioned by year, with a short history of each island. Reproduction forbidden. B for presence, ruin and height in 1978 and 1998, C by persistence for 1997.

**What the evidence supports.** Footprints at A where both flights agree, otherwise held or C; heights, ruins and use at C by persistence. San Clemente and Poveglia abandoned but standing; Sacca Sessola's hospital disused; the batteries and octagons present, most as ruins.

### Today

Footprints come from the [CTRN building layer](https://gaia.arpa.veneto.it/layers/geonode:v_edifici), a measured survey at its own date. A footprint is A for Today only where that outline agrees with the OpenStreetMap outline (intersection over union at least 0.8, areas within 10%) or with a current dated orthophoto; otherwise C with the reason. An OpenStreetMap outline locates an island but is not itself A. Heights wait on a surface model or a dated eaves height. A LiDAR height is A only from a surface model, never from the bare-earth DTM: check which surface the registered [Veneto LiDAR](http://www.pcn.minambiente.it/geoportal/catalog/search/resource/details.page?uuid=m_amte%3A299FN3%3A6ad216c2-614b-4eb6-94d8-deefee09ba48) provides for the islands south of 45.40° N before relying on it.

**Città metropolitana di Venezia, "Isola di San Servolo".** [Record](https://patrimonio.cittametropolitana.ve.it/immobile/isola-di-san-servolo). The owner's description: 4.82 ha, nearly ten times the original sand bank; a monumental core around the Benedictine site and blocks built from the mid-19th to the early 20th century on newer land. Reuse: unverified.

**L. Chiavacci, G. Dellabartola and A. Pettineo, "Scan-to-BIM per l'analisi del patrimonio architettonico-paesaggistico dell'isola di Santo Spirito" (2026).** [FLORE](https://flore.unifi.it/handle/2158/1436100). University of Florence, in the ERC project Venice's Nissology: a laser and photographic survey of the ruins. Only the abstract was read. A measured source for the ruins if the data can be had. Reuse: unverified.

**Italian Wikipedia, "Santo Spirito (isola)".** [it.wikipedia](https://it.wikipedia.org/wiki/Santo_Spirito_(isola)). Read 11 December 2026. 2.53 ha, five buildings, State property; canons from 1140, Cistercians of Brondolo from 1380 (Corner and the 1847 text give 1409), the Hermits from 1430. Reuse: CC BY-SA 4.0.

**Italian Wikipedia, "Santa Maria della Grazia (isola)".** [it.wikipedia](https://it.wikipedia.org/wiki/Santa_Maria_della_Grazia_(isola)). Read 11 December 2026. About 4 ha, made of the city's rubble. The convent passed to Capuchin nuns until the Napoleonic suppressions, became a powder magazine whose explosion destroyed the church in 1849, and later housed an infectious-diseases hospital. Sold in 2016; the sale was annulled in 2018 and upheld by the Council of State in 2019. Its notes cite newspapers only. Reuse: CC BY-SA 4.0.

## Dated events

The full list is in [minor-islands-events.json](../../data/islands/minor-islands-events.json). Every date is C: each comes from a later summary of a document, not from the document itself.

| Date | Island | Event |
| --- | --- | --- |
| 1034 | San Secondo | Church and nunnery |
| 1109 | San Servolo | Nuns of Santi Basso e Leone, after the monks of 819 |
| 1141 | San Clemente | Pilgrims' hospice (the 1847 text layer reads 1151) |
| 1182 | San Lazzaro | Hospital and church of San Leone |
| 1228 | San Giorgio in Alga | Church consecrated |
| 1264–1327 | La Grazia | Marsh granted for a hospice; no building recorded |
| 1379–1380 | Poveglia | Evacuated in the War of Chioggia |
| 1409 | Santo Spirito | Given to the Cistercians of Brondolo |
| 1423–1478 | Lazzaretto Vecchio | Plague hospital; prior's house |
| 1474–1555 | Sant'Angelo | Nunnery suppressed; Carmelites; taken for public use |
| 1565 | Lazzaretto Vecchio | Tezon Vecchio |
| 1589 | Sant'Angelo | Lightning destroys the powder works |
| 1646; 1750 | San Clemente | Camaldolese hermitage; church consecrated after its new front |
| 1716 | San Giorgio in Alga | Fire destroys church and part of the monastery |
| 1717–1740 | San Lazzaro | Ceded to Mekhitar; monastery and bell tower built |
| 1733/1734–1759/1766 | San Servolo | Hospital and church rebuilt |
| 1782 | Poveglia | Sanità station |
| 1806 | Santo Spirito | Convent suppressed; powder stores |
| 1806–1847 | San Secondo | Powder store; old buildings gone |
| 1810–1849 | La Grazia | Gardens (1847 text) or a powder magazine that exploded in 1849 (Wikipedia): contested |
| 1815; 1823–1825 | San Lazzaro | Fill to the north; printing wing |
| 1822–1824 | San Servolo | Island doubled to the south |
| 1849–1867 | San Servolo | Fills, entrance and infirmary wing |
| 1858–1873 | San Clemente | Convent demolished, asylum built |
| 1860–1870 | Sacca Sessola | Island made from port spoil |
| 1875–1892 | Sacca Sessola | Petroleum depot |
| 1903–1905 | San Servolo | Wings demolished |
| 1912 | San Lazzaro | Boathouse moved; 16,970 m² |
| 1917–1919 | San Clemente | Asylum evacuated |
| 1936 | Sacca Sessola | Lung hospital opens |
| 1947–1949 | San Lazzaro | Fills to about 3 ha |
| 1961–1992 | Several | San Secondo 1961, Santo Spirito 1965, Poveglia 1968, San Servolo 1978, San Clemente 1992 |

## Open questions

Recorded in [the gap file](../../directory/gaps/islands-minor.json).

- `minor-islands-reg-octagon-dates`. The 1847 text dates the octagons to Sanmicheli's time; the Comune (c. 2001) to the War of Chioggia. The Ottagono Abbandonato is not in the 1847 list, and Campana is an octagon in 1847 but a battery in c. 2001.
- `minor-islands-reg-battery-dates`. Ex Poveglia, Fisolo, the Trezze, Campalto and Tessera are undated 19th-century batteries.
- `minor-islands-reg-la-grazia-1849`. Gardens after the suppression (1847) or a powder magazine that exploded in 1849 (Wikipedia); and the infectious-diseases hospital is undated.
- `minor-islands-reg-sacca-sessola-phases`. Sacca Sessola's phases between 1875 and 1936 rest on one lecture announcement.
- `minor-islands-reg-open-baseline-maps`. No map with established reuse terms shows the islands' footprints between 1809 and 1913.
- `minor-islands-reg-napoleonic-sheets`. The 1808–1809 Napoleonic sheets of the islands are not located.
- `minor-islands-reg-genio-civile-drawings`. The ASVe Genio Civile drawings of San Servolo (and probably San Clemente) are unread.
- `minor-islands-reg-igm-sheets`. The IGM sheets of 1887–1910 are for sale only, and which island falls on which sheet is unchecked.
- `minor-islands-reg-1500-views`. Nothing but the woodcut depicts the islands near 1500.
- `minor-islands-reg-area-boundary`. Whether San Giuliano, the Marghera port fills, Carbonera and Buel del Lovo belong to an island area.

## Not verified

- The plates' exact year: ETH gives 1735–1738, the Royal Collection "published 1738" for the Poveglia drawing and Succi 1738–1740 for the first state.
- Benedetto Bordone's lagoon map (1528) was located in Wikimedia Commons' copy of the 1534 edition, but its page was not found, so it is not registered.
- The Treccani chapter on the San Servolo and San Clemente asylums (Salviato, 2002) was opened but only its first section read. It is not registered.
- *Venezia e le sue lagune* cites A. A. Frari, *Cenni storici sull'isola di Poveglia* (1837), and a *Descrizione dell'isole che circondano la città di Venezia* (Mora, 18th century). Neither was found.
- The Mapire viewer of the second military survey refused automated access, so whether each island is legible on its sheets was not checked.
