# Answers of 14 December 2026: the islands

Risposte del 14 dicembre 2026: le isole.

This note answers open questions in the gap files of the islands group: `islands-minor`, `islands-lido`, `islands-murano`, `islands-sant-erasmo`, `islands-burano-torcello`, their `-build` files, `islands-cadastre-clearance` and `san-michele`. It covers the entries with status `source` or `contested`. Each section is headed by the entry id. It gives the answer, the sources read with their pages, the grade under the plan's [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard) and the change it implies for the map. The changes are collected for a builder at the end. This note changes no data.

Of the 56 entries with status `source` or `contested` at the start, three are settled and removed from their gap files, twenty-one are advanced (the Murano orthophoto among them, returned after review), and three record a search that found nothing. Three advanced entries change status from `contested` to `source`: Santo Stefano di Murano, Sant'Angelo della Polvere and Sacca Sessola. The other 29 were not reached in this round; their work records are unchanged. Most of those need archive copies, full-resolution aerial frames, a coordinator's decision or a builder's fit rather than a new reading.

The most useful new sources are Zanetti's *Guida di Murano* (1866), found in full in a Florence scan; the *Gazzetta Uffiziale di Venezia* of 1860–1865 on the Internet Archive; two Austro-Hungarian 1:75,000 sheets corrected to 1908, which name every lagoon fort and battery; five more of Visentini's island plates of 1735–1738; the Met's Tironi drawings; and Gargioni's georeferenced plan of the Certosa (2025).

## Settled

### islands-lido-c1863-bathing

Fisola's establishment stood on the Lido in the early 1860s. Two dated records in the *Gazzetta Uffiziale di Venezia* show it, and a third shows bathing at the Lido in between.

- **16 June 1860.** A paid notice, [June 1860, p. 544](https://archive.org/details/GUV1860-06/page/n62/mode/1up): “Per la corrente stagione estiva, sono approntate le tende dei BAGNI FISOLA, per ambo i sessi, con lezioni del nuoto, sulla spiaggia del mare a S. M. Elisabetta del Lido, con caffè Restaurant, barche omnibus, e carreggiabili.” For the summer the establishment was a set of bathing tents on the beach, with a café-restaurant.
- **June 1862.** A paid notice, [June 1862, p. 514](https://archive.org/details/GUV1862-06/page/n25/mode/1up): “Sono aperti i bagni al Lido fino a tutto settembre.” It names no owner.
- **23 May 1865.** The police notice on the forts of the lidi, printed in the [issue of 31 May 1865, no. 123, p. 1](https://archive.org/details/GUV1865-05/page/n100/mode/1up). Article 6 forbids walking on the beach near the forts, “fatta eccezione di quella parte del lido, che sia dietro a S. Elisabetta, ai due lati dello Stabilimento balneario di Giovanni Fisola fino al limite segnato sulla spiaggia con due iscrizioni”. One inscription stood to the north, level with the land of the Duke of Brunswick, and one to the south, level with Fisola's own land.

The summer issues of 1859 have no notice of the Fisola baths. That fits Nicoletto's closure in 1859, for the war, but not a closure until 1867: the baths reopened in 1860 and stood in 1865. So the rebuilding of 1867 to 108 cabins followed an establishment that had worked in the early 1860s; whether it opened in 1866, a war year, was not checked.

- **Grade.** Presence in 1865: date A, a primary official notice. Presence in 1860: date A, a dated notice. Presence at c. 1863: C, inferred from seasonal notices of 1860, 1862 (which does not name Fisola) and 1865. Position: C, on the beach behind Santa Maria Elisabetta, between the Brunswick land and Fisola's land; no plan places it. Form: B for 1860 only, bathing tents with a café-restaurant; the form of 1865 is not described. Footprint: held.
- **Map.** In `research/data/islands/lido-events.json`, `bathing-establishment-1857` runs to 1866, and its note gives the three records. In `research/data/islands/lido.json`, the c. 1863 text no longer says the establishment was closed from 1859 to 1867. The locator at the sea end of the Gran Viale stays approximate, since the 1865 text puts it behind Santa Maria Elisabetta.

### minor-islands-reg-battery-dates

The settle test asked for a dated military plan or IGM sheet showing each battery island. Two sheets of the Austro-Hungarian 1:75,000 special map, both with corrections to 24 October 1908 and a legend that classifies fortifications, name all six. The [Venezia–Padova sheet](https://archive.org/details/rcin.org.pl.WA51_174950_PANC583-316-r1908_Venezia-Padova-Zone-24_144071), Zone 24 Col. VI, states in its margin that it was drawn from the Italian 1:25,000 map of 1894–1896. The [Porto di Lido sheet](https://archive.org/details/rcin.org.pl.WA51_174916_PANC583-315-r1908_Venezia-Porto-di-Lido_144072), Zone 24 Col. VII, joins it on the east.

| Inventory name | 1908 name | Symbol | Position on the sheet |
| --- | --- | --- | --- |
| Poveglia | Batt.a Lag. Poveglia | unmaintained work, still defensible | open lagoon west of Poveglia, south of the Batt.a di Laguna Podo |
| Fisolo | Batt.e di Laguna Fisolo | masonry work with open rampart | south-west of Poveglia, by the Canale Fisolo |
| Campalto | Batt.a Lag. Campalto | unmaintained work | north of the railway bridge, east of the Canale di Campalto |
| Tessera | Batt.a Lag. Tessera | gun emplacement | Seno di Tessera, by the Canale degli Angeli |
| Carbonera | Batt.a Carbonera | masonry work | north of Murano, by the Canale Carbonera |
| Tresse | Batt.a Lag. Tresse | unmaintained work | west of the railway station, by the aqueduct pumping works |

The sheets also name the Batt.a di Laguna Podo and, in the northern lagoon, Batt.a S. Marco, the Ridotto Mazzorbo, the Ridotto Crevan and Batt.a S. Antonio at Torcello.

- **Grade.** Presence of each battery by 1908: B, depicted on a dated military map. Presence on the 1894–1896 base: C, since the corrections may have added them. Position: C, at 1:75,000. Start of works: not dated; the Genio civile inventory still gives use by 1873–1877.
- **Map.** The six battery islands can be drawn in 1913 at C, matched to today's islands by the 1908 names, and in c. 1886 at C from the inventory's 1873–1877 files. Campalto, Tresse and Poveglia were already unmaintained by 1908.

### sant-erasmo-reg-certosa-monastery-plan

A dated plan of the monastery survives and has been georeferenced. Gargioni's master's thesis at Padua, [*The 16th-Century Island of La Certosa in the Venice Lagoon*](https://thesis.unipd.it/retrieve/cd3d37ee-dcd0-4508-b8a6-fda6e212a035/gargioni_matheus.pdf) (2025), reproduces and reads three dated drawings in the ASVe:

- **Miscellanea mappe, dis. 1262** (fig. 10, pp. 32–33): a plan of the whole island and the monastery of the beginning of the 17th century, 750 × 1060 mm, scaled in Venetian feet, with a legend of the rooms' functions.
- **S. Andrea della Certosa, b. 36, dis. 1** (fig. 11): a 16th-century ground plan of the church, in Venetian feet, with measurements, including heights.
- **Miscellanea mappe, dis. 825** (fig. 19): a 17th-century bird's-eye view, used for the great cloister.

The thesis georeferences the plan in QGIS with a Helmert transformation on surviving structures (section 4.2, figs. 32–35), and overlays it on a military-period plan of the island (fig. 35). The monastery lay in the south-east part of the island, inside today's boundary walls. The church stood on the north side of the complex, as a single nave running west to east, with the lay brothers' choir under a quincunx of domes, the monks' choir and the sanctuary. The small cloister lay beside it, the great cloister with the monks' cells to the south, and the lay brothers' cloister, whose remains survive, to the west. The thesis also places the monks' hay barn under today's *casa dell'ortolano*, and the enclosed garden under the military storage buildings near the boundary. The church was built about 1490–1510: its foundations were laid by 1502 and Basaiti's altarpiece is dated 1510 (pp. 44–45).

- **Grade.** Footprint of the church and cloisters at c. 1600: B, from a scaled plan of the early 17th century; the church's dimensions from its measured 16th-century plan. Position: C, since the thesis reports no residuals for its fit. Church date: C, about 1490–1510.
- **Map.** In `research/data/islands/sant-erasmo.json`, the Certosa at c. 1600 and c. 1729 can draw the church, the small and great cloisters and the cells from the georeferenced plan, checked against the surviving lay brothers' cloister and the *casa dell'ortolano*. 1500 keeps the church under construction (C). The builder should trace from the ASVe drawing itself where possible; the thesis's figures guide the placement.

## Advanced

### islands-murano-1997-orthophoto-date

**Returned to open after review, 14 December 2026, with status `rights`.** The flight date is settled, but the test also asks for the reuse terms. Viewing with credit is not a licence for traced outlines, as `city-west-santa-croce-port-1997` records, and row 16 of `docs/human-actions.md` still asks the ministry. / **Riaperta dopo la revisione, 14 dicembre 2026, con stato `rights`.** La data del volo è risolta, ma la verifica chiede anche le condizioni di riuso. La consultazione con citazione non è una licenza per i contorni ricalcati, come registra `city-west-santa-croce-port-1997`, e la riga 16 di `docs/human-actions.md` lo chiede ancora al ministero.

The flight date was already recorded: on 11 December 2026 the national date layer OI.DATEVOLO.1994 returned AIMA record 128090w, August 1996, at Murano, Serenella and San Mattia. A repeat query on 14 December returned a database error from the service, so the 11 December reading stands. The open part was the reuse terms, which the national metadata now give.

- The images: the metadata record of the [1994–1996 black-and-white orthophotos, zone UTM32](http://www.pcn.minambiente.it/geoportal/csw?SERVICE=CSW&VERSION=2.0.2&REQUEST=GetRecordById&outputSchema=http%3A%2F%2Fwww.isotc211.org%2F2005%2Fgmd&elementSetName=full&ID=m_amte:299FN3:4dca3621-4baa-49ee-90b5-33ca42a4bb4e), which covers the Veneto, sets no access limit and one condition of use: “Questo servizio è ad accesso pubblico. Citare sempre la fonte del servizio.” The service's own capabilities say “Nessuna condizione applicata” and “Nessuno”. The [Geoportale FAQ](https://gn.mase.gov.it/portale/faq) puts every dataset except the orthophotos under CC BY 4.0. So the images may be viewed with the source cited. They are not under an open licence, and viewing terms are not a licence for traced outlines, so tracing waits on human-actions row 16.
- The dates: the metadata record of the [flight-date polygons](http://www.pcn.minambiente.it/geoportal/csw?SERVICE=CSW&VERSION=2.0.2&REQUEST=GetRecordById&outputSchema=http%3A%2F%2Fwww.isotc211.org%2F2005%2Fgmd&elementSetName=full&ID=m_amte:299FN3:bd78d3e0-4f64-4c80-bd33-4ea6e17b8a29) puts them under CC BY 4.0.

- **Grade.** Date of the Murano imagery: A, August 1996, from the flight-date record. Rights: the images `holder` (public viewing, cite the source); the date polygons `cleared` (CC BY 4.0).
- **Map.** The 1997 Murano source note cites AIMA 128090w, August 1996, with the credit “Ministero dell'Ambiente e della Sicurezza Energetica, Geoportale Nazionale”. No image is republished. The full outline comparison stays with `islands-murano-build-1997-frames`.

### minor-islands-reg-sant-angelo-lightning

Cicogna's *Inscrizioni veneziane* V (1842), [p. 452 and notes 1–2](https://archive.org/details/bub_gb_qWMI9V_FbdIC/page/n456/mode/1up), settles the year. The other copy on the Internet Archive lacks pp. 452–453.

- In 1569, not 1555 as Corner wrote, the island was given over to powder making. Note 1 quotes Agostini's chronicle: on 13 September 1569 the Senate decided to take “il luogo di Santo Angelo di Concordia nel quale ci stavano due soli frati del Carmine, il qual luogo è quasi rovinato … per far la polvere dell'artiglieria”, to build low walls around it, lower the bell tower and set guards.
- The works served until 29 August 1689, when lightning fired the powder stores and every building was flattened, leaving a few ruins of the old monastery in the marsh. Note 2: “Anche qui malamente il Cornaro pone l'anno 1589 … Il fulmine avvenne nel 1689, come dal contemporaneo Coronelli e da altri manoscritti.” Cicogna quotes Coronelli's *Isolario* II, p. 54: on the fatal day of 29 August 1689, at the fourth hour, lightning struck the stores, which held 800 barrels of powder, burned the whole island and flattened the buildings, so that in 1697 only heaps of stone and sulphur on the shore were left.
- Coronelli also describes the island before and after. Before the fire it was ringed by a thick wall with four towers at the four corners, with one marble gate reached by a landing stage and a cavana with another gate. In 1697 a keeper's hut and a cistern stood there.
- The 1589 of *Venezia e le sue lagune* (1847), p. 491, derives from Corner. The 1689 of the Comune's pages and Wikipedia agrees with Coronelli.
- The nunnery before 1346 is still not documented. Cicogna (p. 450) cites Dandolo and Sanudo for Doge Domenico Contarini (1043–1070) as founder of a house of monks; the nuns are first named by Corner's abbesses of 1398, 1418 and 1424. A judgement of 1508 shows nuns still living there after the union of 1474 with Santa Croce, so the house was inhabited in 1500.

- **Grade.** Destruction on 29 August 1689: date C, a near-contemporary printed account quoted by a careful editor; A needs the artillery or Senate record. Powder works from 1569: date C, a chronicle quoted by Cicogna. The walled island with four corner towers before 1689: form C, from Coronelli's text. The monks' house under Contarini: C.
- **Status.** Changed from `contested` to `source`: 1589 is Corner's error.
- **Map.** In `research/data/islands/minor-islands-events.json` and the register, the lightning is 29 August 1689. 1500 keeps the Benedictine house, still inhabited. c. 1600 shows the powder works: low walls, the lowered bell tower and, before 1689, a walled island with four corner towers (C). c. 1729 shows ruins with a keeper's hut and a cistern (C, by persistence from 1697).

### minor-islands-reg-octagon-dates

The 1908 sheets name three octagons at their present positions: “Ottagono” at the Alberoni and “Ottagono S. Pietro” on the Venezia–Padova sheet, both with the symbol for unmaintained works, and “Ottagono Poveglia” beside Poveglia. Campana appears only as the Canale Campana, with a small unlabelled islet mark beside it. The Abbandonato is not named, and Caroman is off these sheets. The maps date no foundation, so the conflict between Sanmicheli's time and the War of Chioggia stands.

- **Grade.** Presence of the Alberoni, San Pietro and Poveglia octagons by 1908: B. Foundation: unresolved.

### islands-lido-fort-dates

The 1908 sheets classify each work. On the Porto di Lido sheet, F. S. Niccolò is an armoured work (*Panzerwerk*), F. Quattro Fontane and Batt.a Casabianca are masonry works with open ramparts, Batt.a S. M. Elisabetta is a gun emplacement, Batt.a Terreperse is named, and F. di Malamocco is named. On the Venezia–Padova sheet, the Alberoni has the star-shaped F. Alberoni, the masonry Batt.a Rocchetta and the unmaintained Ottagono. Between Malamocco and the Alberoni the only work named is Batt.a S. Leonardo, whose symbol is not legible at the scan's resolution.

So Quattro Fontane was still listed as a work in 1908, five years before Baedeker called it dismantled. Baedeker's “large new fort” between Malamocco and the Alberoni is either San Leonardo or a work built after the 1908 corrections.

- **Grade.** The class of each work in 1908: B. The identity of Baedeker's fort: C at best.

### islands-lido-jetty-dates

[Muraca (1982)](https://icce-ojs-tamu.tdl.org/icce/index.php/icce/article/download/3682/3365/), in the Coastal Engineering Proceedings, dates the Lido jetties to 1882–1910, the north jetty 3,635 m long and the south 3,155 m. A [local history newsletter](https://www.restovenezia.it/395Mail.pdf), citing Pecorari's *Lido di Venezia, oggi e nella storia*, p. 40, has the north jetty begun in 1882 and the south jetty, at San Nicolò, begun in 1888 after it and finished in 1895. If that holds, the San Nicolò jetty had not been started at c. 1886. The 1908 Porto di Lido sheet draws both arms.

- **Grade.** South jetty begun in 1888: C at best, from a secondary source quoted second-hand. Both arms present by 1908: B.
- **Map.** None until Pecorari's source is read. If it confirms 1888, c. 1886 draws no San Nicolò jetty (C), as it does now.

### sant-erasmo-reg-gallo-1552

The 1552 drawing is Domenico Gallo's earliest signed map. Lanaro's entry on [Gallo in the *Dizionario Biografico degli Italiani*](https://www.treccani.it/enciclopedia/domenico-gallo_(Dizionario-Biografico)/) (vol. 51, 1998) singles out “il disegno dell'isola di Sant'Erasmo, datato 1552” for its colour, ornament, detail, landscape and perspective. Its sources list Gallo's drawings in the ASVe: Savi ed esecutori alle acque, Serie Laguna, n. 19, and Miscellanea mappe nn. 109, 258, 261, 335, 347, 659, 669, 677, 741, 925, 957 and 1207, among others. It does not say which of them is the Sant'Erasmo drawing. The regional record of Ca' Bianca La Vela cites the drawing from its bibliography code 10000173, “laguna Venezia, 1995”, pp. 154–155: the collective *La laguna di Venezia* (Verona), which Lanaro also cites. On that drawing the record describes Punta Vela fenced and divided into a vineyard and a triangular pond, with the main building and its outside cavana on today's site.

- **Grade.** The drawing's date, 1552: C, a signed date reported by two secondary sources. What it shows: C until the drawing is seen.

### sant-erasmo-reg-igm-sheets

The IGM editions were not found, but the 1908 Porto di Lido sheet is a public-domain Austrian derivative, and its Venezia–Padova neighbour states that it was drawn from the Italian 1:25,000 map of 1894–1896. On Sant'Erasmo it names F. S. Erasmo, Batt.a S. Erasmo, the Ridotto S. Erasmo nuovo and vecchio, and, on the Vignole, Batt. Garzina, the Ridotto Filippini and a munitions store, with F. S. Andrea. At this scale it gives presence and rough position, not outlines.

### sant-erasmo-reg-sant-andrea-later-buildings

The 1908 Porto di Lido sheet still marks F. S. Andrea as a military work, a gun emplacement, so the army had not left by 1908. It shows no buildings at this scale. Nothing found dates the 17 buildings.

### minor-islands-reg-sacca-sessola-phases

The regional heritage record of the sanatorium director's house, [CRV-A_0001417](https://beniculturali.regione.veneto.it/xway-front/application/crv/engine/crv.jsp?query=%28%5Bser_gen%5D%3D%22CRV-A_0001417%22%29&verbo=queryplain&view=%40completa) (1996), gives the phases with their sources. The fill was begun on 16 September 1860 by the firm of Gerolamo Scarpa and finished about 1866, giving 130,560 m² with a perimeter of 1,450 m (Peloso 1928, p. 5). By 1874 the Comune had built ten masonry sheds for the general petroleum depot around the partly filled central cavana (Farinati and Sanfilippo 1983–84, p. 76). In 1909 the conversion of the sheds into a hospital was finished, and by 1913 the director's house, the covered cavana and the church had been built in a Romanesque style (p. 78). The San Marco hospital for tuberculosis opened on 20 June 1914 (Peloso 1928, p. 5). It was closed during the First World War and reopened in 1920.

The two accounts the entry set against each other both fit this sequence. At c. 1886 the island held the depot's sheds; in 1913 the converted sheds, the director's house, the cavana and the church stood.

- **Grade.** Each phase: date C, a catalogue citing secondary works. Footprints: still held.
- **Status.** Changed from `contested` to `source`.
- **Map.** In `research/data/islands/minor-islands.json`, Sacca Sessola carries ten sheds round a central cavana at c. 1886 and the converted hospital with the director's house, cavana and church in 1913, at C, once a dated plan places them.

### minor-islands-reg-la-grazia-1849

Castelli, *Gli ospedali d'Italia* (1941), pp. 451–452, [as transcribed online](https://www.ospedaliditalialalorostoriadalmedioevoadoggi.it/venezia--ospedale-santa-maria-delle-grazie.html), dates the hospital. Under a convention, the Comune, which owned the island, ceded it to the Ospedale Civile, and in May 1924 all the infectious-disease wards moved there. Before that, the Comune kept an isolation station on the island. Castelli lists a central pavilion of four wards, two pavilions for diphtheria and measles in the south-west, four prefabricated Docker pavilions, a disinfection station with its own landing, and staff housing.

- **Grade.** Hospital in use from May 1924: date C. Before 1924, an isolation station of unknown form.
- **Map.** The 1913 edition does not draw the 1920s hospital; it keeps what stood after 1849, still held.

### lido-build-hotel-heights

The Comune's survey of the Lido's architecture, [record 262](https://web.archive.org/web/20260120160045/http://www2.comune.venezia.it/lidoliberty/descrizione/262.htm) (updated 2009), describes the Excelsior in two ways that disagree. Its summary gives 4 storeys and 12 m. Its room count gives a ground floor of 48 rooms, floors 1–3 with 18 apartments and 60 rooms, floors 4–6 with 120 rooms and a seventh floor of 54 staff rooms. It names no source and does not say which range either figure describes. The Sala Stucchi of June 1914 was built over the first-floor terrace.

- **Grade.** No change: neither figure is dated before 1913.

### islands-burano-torcello-torcello-campanile-height and islands-burano-torcello-campanile-lean

[Codello and Lionello](http://www.artericerca.com/Testi/S.O.S.%20Venezia/La%20vulnerabilit%C3%A0%20del%20campanile%20di%20Torcello%20-%20Renata%20Codello%20-%20Alberto%20Lionello.htm) summarise the Soprintendenza's study of 85 bell towers. Torcello's tower had wall replacements and iron ties put in during the late 19th and early 20th centuries, after the fall of San Marco's tower. San Martino at Burano is among the towers needing attention for their lean. They give no heights or lean values, so both entries record what was searched and stay open.

### Visentini's island plates (for several entries)

Four sections below use Antonio Visentini's *Isolario Veneto* plates, the etched copper plates of 1735–1738 at the ETH Graphische Sammlung, published under the Public Domain Mark. The islands registers already use nine of the twenty; five more bear on the open entries here: [IV, San Cristoforo](https://doi.org/10.16903/ethz-grs-2014.0373.8), [VI, San Francesco del Deserto](https://doi.org/10.16903/ethz-grs-2014.0373.10), [X, San Giacomo di Paludo](https://doi.org/10.16903/ethz-grs-2014.0373.14), [XIV, San Michele](https://doi.org/10.16903/ethz-grs-2014.0373.18) and [XV, San Mattia](https://doi.org/10.16903/ethz-grs-2014.0373.19). The photographs show the plates, so each view is mirror-reversed; it was read reversed back. Each is a view from the water, about 8 × 18 cm, with no plan control. As in the minor-islands register, a plate grades presence, height, roof and appearance at B for 1735–1738, and C by persistence for c. 1729.

### san-cristoforo-pre-cemetery-outlines

Plate IV shows San Cristoforo from the water: the large church with a pinnacled gabled front on the right, a low bell tower, conventual ranges with a chimney to the left, walls along the bank and a landing with steps. Zanetti (1866), [p. 14](https://doi.org/10.48644/khi_escidoc_64855), gives the phases: a windmill in 1332, a hospice from 1353, Bridgettines from 1424 to 1436, then the Augustinian hermits from 1454, who rebuilt church and convent. The government occupied the island for fortification works in 1807, and church and convent disappeared in 1810.

- **Grade.** Church, bell tower and ranges at 1735–1738: B for presence, height and appearance; C for c. 1729. Footprint: still held.

### islands-burano-torcello-c1729-survey

Two dated views of 1735–1738 cover islands of this register: Visentini's plates VI and X. San Francesco del Deserto shows a church with a spired bell tower, conventual ranges, cypresses and a long walled bank; San Giacomo di Paludo a church with a small domed bell tower, side buildings and a waterside house. Visentini has no plate of Burano, Mazzorbo or Torcello.

For Tironi's drawings for Sandi's *Ventiquattro prospettive delle isole della laguna di Venezia* (Teodoro Viero, 1779), holders' copies are now located. The Metropolitan Museum holds [“View of Mazzorbo”](https://www.metmuseum.org/art/collection/search/459944) (1975.1.541) and [“View of the Island of San Giacomo in Paludo”](https://www.metmuseum.org/art/collection/search/459945) (1975.1.294), both in the public domain. The [Albertina](https://sammlungenonline.albertina.at/objects/24423/die-insel-s-francesco-del-deserto-in-der-lagune-von-venedig) holds six (inv. 1850–1855): Santo Spirito, San Clemente, La Grazia, two views of Murano and San Francesco del Deserto; its record says others are at the Morgan Library. None of these is Torcello or Burano. Byam Shaw and Knox's catalogue of the Lehman drawings (1986, no. 178, note 8) lists the drawings' owners.

- **Grade.** San Francesco del Deserto and San Giacomo in Paludo at 1735–1738: B for what the plates show; C for c. 1729.
- **Map.** None for Burano, Mazzorbo and Torcello. The two small islands can carry Visentini's forms at c. 1729.

### islands-burano-torcello-build-mazzorbo-row

The holder's original of the Tironi–Sandi view is the Met's drawing 1975.1.541, pen and ink with grey wash, 28 × 41.4 cm, with a 4,000-pixel public-domain image. It shows the row of low houses on the far bank of the canal, running from the spired bell tower on the left to the walled convent with the domed bell tower on the right, with chimneys and a waterside path. It is sharper than the engraving on Commons, but still unfitted, so the row's ends are not resolved.

### islands-murano-santo-stefano-demolition

Zanetti's *Guida di Murano* (1866) is now readable in full, in the [Florence scan](https://doi.org/10.48644/khi_escidoc_64855). His pp. 67–70 resolve the conflict. The church closed in 1813, when the parish moved to San Pietro Martire, “perchè molto più vasta”. “Essa poi si demoliva nel 1835; la facciata prospettica dell'atrio molto più tardi (1860).” So 1813 is the closure and 1835 the demolition.

He also says what stands on the site. The church stood with an atrium in front where the garden of the canonica now is, a public campo until a few years before. The atrium's marble front, with statues, had been rebuilt in 1722. Two buildings ran along the church's flank on the campo, an oratory and the sacristy, and the old parish cemetery lay on the opposite side. The oratory of Santo Stefano is one of the old church's chapels, in Sansovino's style. A small atrium was added to give it an entrance on the street, and the parish priest Giovanni Nichetti reopened it for worship on 26 December 1848. The well in the campo bears the date 1428, under the podestà Jacopo Donà.

- **Grade.** Demolition in 1835 and loss of the atrium front in 1860: date C, a secondary source written 31 years later by the director of Murano's museum. Closure in 1813: C, the same source, agreeing with the transfer of the parish already recorded. The site as the canonica garden: position C.
- **Status.** Changed from `contested` to `source`: the two dates describe two events. A primary record is still wanted for grade A.
- **Map.** Santo Stefano is drawn until 1835, and its atrium front until 1860. The oratory is the surviving chapel, open from 1848.

### islands-murano-sacche-dates

Zanetti (1866), p. 377, lists the Comune's public works of 1855–1866. Among them: “Interramento ed allargamento delle *Sacche* di San Giovanni Battista, di S. Mattia e in faccia al campo di S. Bernardo … 1859 e seguenti.” On p. 168 he writes that San Mattia was an island “fino a pochi anni fa”, now joined to Murano “per un interramento avvenuto, parte naturalmente e parte per mano dell'uomo”.

So a first fill at the Sacca San Mattia began in 1859, long before the large fill seen in the 1955 and 1994 frames. Zanetti gives no extent. Nothing here dates Sacca Serenella.

- **Grade.** Start of the first fill, 1859: date C, a secondary but contemporary list of municipal works. Extent: held.
- **Map.** No change until the extent is known. The c. 1863 and later editions should not draw open water between San Mattia and Murano: Zanetti has the two joined by 1866.

### islands-murano-san-mattia-islet

Zanetti (1866), pp. 168–171, gives a direction but no outline. The walker leaves the bridge after the San Giuseppe monastery and walks along that monastery's wall to the site of San Mattia. San Mattia was an island until a few years before and is now joined to Murano. Only one wing of the monastery and one chapel of the church still stood. The church had been rebuilt, “molto più ampia ed in altro sito”, in 1552, and the rest was cleared after the suppression of 1810. In 1243 the islet had only a small church and a thatched house, granted to two Camaldolese monks by the Comune of Murano. On p. 171 he places the lost chapel of the Santissima Trinità at the corner of the walls of San Giuseppe.

- **Grade.** Joined to Murano by 1866: C. Position relative to San Giuseppe: C, a walking direction.
- **Map.** The label point on today's Fondamenta San Mattia stays a label. A fit of the Napoleonic sheet can now use San Giuseppe's walls as a check point.

Visentini's plate XV (see the plates section above) shows San Mattia walled from the water: a gabled church with a small spired bell-cote, a tall square bell tower, a low range to the left, a three-storey block to the right with a chimney, an arched water gate and a landing with steps. With it, the c. 1729 edition can draw San Mattia's church, bell tower and two ranges at C, but the islet's outline still needs a fitted plan.

### islands-murano-zanetti-guide-1866

The guide has a full scan: the copy of the [Kunsthistorisches Institut in Florenz](https://doi.org/10.48644/khi_escidoc_64855), under the Public Domain Mark, which the Deutsche Digitale Bibliothek also lists. Its page images load, and its table of contents gives the walking order of the itinerary, pp. 17–179. In order: the Colonna landing; the Rio dei Vetrai with the Bigaglia conterie works, and the Ognaro, Moratto, Zanetti–Dorigo, Marietti (with the Casino Mocenigo), Bassano and Ongaro works; Palazzo Soranzo; Campo Santo Stefano; San Pietro Martire; Fondamenta da Mula, now Barbini; the Ponte Lungo; Santa Maria degli Angeli; the Riva Lunga with the Graziati works; San Bernardo; the bishop's palace, then the town hall and museum; Santi Maria e Donato; Palazzo Trevisan; Palazzo Pesaro with the Pavanello works; Fondamenta San Jacopo with a lime kiln; Fondamenta San Matteo with the cemetery; the Fondamenta delle Terese; San Giuseppe; San Mattia; and Fondamenta San Salvatore. This round read pp. 11–16, 67–70, 167–171 and 377. The rest is not yet read, so the entry stays open.

### san-michele-cemetery-extent-before-1913

Zanetti (1866), pp. 14–15, dates the fill of the channel between San Cristoforo and San Michele to 1837. Selva's design of porticoes on three sides and a round chapel was too costly, so the island got plain walls and an octagonal chapel with two entrances on the side facing the city. It was consecrated on 28 June 1813, and burials began on 1 July. In 1866, he writes, “questo terreno va raddoppiandosi artificialmente dalla parte che guarda il mare”, for Annibale Forcellini's approved design. So the island was being doubled by fill on its seaward side in 1866.

No plan of the island between 1839 and 1886 was found. [Baedeker's plan of 1873](https://archive.org/details/31899009.5314.emory.edu/page/n338/mode/1up) and [Münster's plan of 1870](https://commons.wikimedia.org/wiki/File:Nuova_pianta_di_Venezia_%3D_Neuer_plan_von_Venedig_(28004024885).jpg) both stop at the Fondamente Nove, like the plans read before. Baedeker shows San Michele only in a small inset.

- **Grade.** Fill of 1837: C. Enlargement under way in 1866: C, a secondary but contemporary statement. Perimeter: held.
- **Map.** None yet. The 1846 and c. 1863 editions keep the joined island of 1837; an outline of the fill of the 1860s still needs a plan.

### san-michele-first-cloister-ranges

Zanetti (1866), pp. 11–12, says the monastery was rebuilt with the church around 1469. In 1819 a storm between San Michele and Murano brought down the part where the old library stood, and it was not rebuilt. From 1829 the Riformati friars held the buildings to keep the cemetery, and the convent had some repairs and additions. This dates one loss, but gives no plan and no phases.

- **Grade.** Loss of the library wing in 1819: date C. Its position: unknown.
- **Map.** None.

Visentini's plate XIV (see the plates section above) shows from the water the Emiliana chapel, the church with its dome and domed bell tower, and to one side a tall three-storey range and lower ranges behind a walled bank. It gives the ranges' heights in 1735–1738 (B), not their plan or dates.

### islands-murano-build-paved-ground

Zanetti (1866), p. 377, lists the Comune's street works. The street along the Rio dei Vetrai was widened as far as the Santa Chiara bridge in 1864. From 1862 all streets, “sì interne che esterne”, were re-laid (*riatto*), except those of San Matteo and San Jacopo, and some were raised against high water. He does not name the surface, so this dates street works, not a paving material.

## Map changes for a builder

- `research/data/islands/lido-events.json`, `bathing-establishment-1857`: `latest` 1866; note: tents of the Bagni Fisola with a café-restaurant on the beach at Santa Maria Elisabetta in June 1860, baths open in June 1862, and “lo Stabilimento balneario di Giovanni Fisola” behind Santa Elisabetta on 23 May 1865. Each notice dates its own year at A, but the presence they imply at c. 1863 is C. Sources: the three *Gazzetta* pages above.
- `research/data/islands/lido.json`, the c. 1863 edition text: replace “Fisola's establishment was closed from 1859 to 1867” with “Fisola's establishment reopened in 1860 and stood in 1865; its geometry is held”.
- The 1997 Murano source note: AIMA 128090w, August 1996, date A; images under the Geoportale's public-access terms with the source cited; date polygons CC BY 4.0.
- Santo Stefano di Murano, in the Murano events: church present until 1835 (C, Zanetti 1866, p. 69), atrium front until 1860 (C), oratory of Santo Stefano from 26 December 1848 (C, p. 68).
- The Murano events, Sacca San Mattia: a first fill from 1859 (C, Zanetti 1866, p. 377); San Mattia joined to Murano by 1866 (C, p. 168).
- `research/data/islands/minor-islands-events.json`, Sant'Angelo della Polvere: the lightning and explosion on 29 August 1689, not 1589 (C, Cicogna V, p. 452, quoting Coronelli); powder works from 13 September 1569 (C). c. 1600: walled island with four corner towers and a lowered bell tower (C). c. 1729: ruins, a keeper's hut and a cistern (C).
- `research/data/islands/minor-islands.json`, the six battery islands (Poveglia, Fisolo, Campalto, Tessera, Carbonera, Tresse): present in 1913, matched to today's islands by their names on the 1908 sheets (presence B, position C); present at c. 1886 from the inventory's 1873–1877 files (C).
- `research/data/islands/sant-erasmo.json`, the Certosa: church, small cloister, great cloister and cells at c. 1600 and c. 1729 from ASVe Miscellanea mappe 1262 as georeferenced by Gargioni (2025), footprint B, position C; the church about 1490–1510 (C).
- `research/data/islands/minor-islands.json`, Sacca Sessola: depot sheds round the central cavana at c. 1886; hospital (converted 1909), director's house, covered cavana and church in 1913; all C, footprints held.
