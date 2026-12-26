# Answers to the founding questions, 14 December 2026

Second research round on the open questions in six gap files: `early-421-840`, `pre1000-water`, `pre1000-northern-lagoon`, `pre1000-southern-lagoon`, `pre1000-island-geography` and `pre1000-land-and-water-use`. Only entries with status `source` or `contested` were worked. Each section below gives the answer, the sources with page or chapter references, the grade and what it changes on the map. Grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard).

The pre-1000 Venetian deeds were read in the SAAME corpus, edited by Annamaria Pazienza from Cessi's *Documenti relativi alla storia di Venezia anteriori al Mille*. Its 36 documents are the notarial acts relating to the duchy before 1000, including those drawn up outside it; royal placita are filed separately. Ten were read in full, and all 36 were searched for the toponyms, churches and places below. [SAAME corpus and selection rule](https://saame.it/fonte/documenti-veneziani/)

## Settled

### `early-421-canal-25-march` · Canal gives the year only

Canal's whole text, in Limentani's 1972 edition as digitised by RIALFrI (Gambino, Tessarolo), was searched part by part. The founding chapter, I.IV, reads: "cele bele cité que l'en apele Venise fu faite en l'an de l'incarnacion de nostre seignor Jesu Crist .ccccxxj." It gives no month, day, hour or consuls. Across both parts (I.I–CLI and II.I–CXCVI) the word *mars* appears once, in II.CLXXI, for two galleys leaving "a l'entree de mars". The Annunciation appears only inside the feast of the Maries, II.XCII–XCVII, which Canal places on the last day of January and the vigil and day of Our Lady. He does not link that feast to the founding. Treccani's statement that the 25 March date "si incontra tanto negli scritti di Martino da Canal" is therefore not borne out by the text. [Canal, part I](https://www.rialfri.eu/rialfriPHP/public/testo/testo/codice/martindacanal)

- **Grade.** Legend text only. Canal is a dated witness (1267–1275) for the year 421.
- **Map change.** None to geometry. The 421 edition note may keep "Martino da Canal gave the year 421". It must not credit Canal with 25 March.

### `early-churches-before-840` · None of the five has a document before 840

The deeds that survive from before 840 are four: 800 (Senigallia, for Brondolo), 819 (the Sant'Ilario privilege), [825] (Patriarch Fortunatus's list for Grado) and 829 (Giustiniano Particiaco's will). [800](https://saame.it/fonte/documenti-veneziani-venezia-1/) · [819](https://saame.it/fonte/documenti-veneziani-venezia-2/) · [825](https://saame.it/fonte/documenti-veneziani-venezia-3/) · [829](https://saame.it/fonte/documenti-veneziani-venezia-4/) The 829 will names San Zaccaria, Sant'Ilario, the basilica of San Giorgio, the church of Olivolo and the San Marco still to be built. The 819 privilege adds San Servolo. The "monasterium sancti Iuliani in insula" of 825 is San Giuliano in Isola near Grado, not San Zulian. None names San Moisè, San Giuliano, Santa Maria Zobenigo, San Gregorio or San Teodoro. A search of all 36 pre-1000 deeds found none of the five as a church. *Moyse* occurs only as a surname in the tithe list of 979–991, and *Gregorius* and *Theodorus* only as personal names. [979–991](https://saame.it/fonte/documenti-veneziani-venezia-24/) Their first secure deeds therefore fall after 1000. Before 840 they rest only on John the Deacon, writing about 1000, who places San Moisè and San Gregorio in episodes of the 810s–820s. [John the Deacon](https://archive.org/details/cronachevenezian00mont/page/122/mode/1up)

- **Grade.** San Moisè and San Gregorio at c. 840: date C (chronicle about 1000), as now. The other three: absent at c. 840. This rests on the 36 deeds SAAME edits from Cessi being the whole surviving corpus before 1000; a deed outside that edition would reopen it.
- **Map change.** None needed. `research/data/early-rivoalto.json` already shows only `san-moise-early-church` and `san-gregorio-early-church` at c. 840, date C. San Teodoro, San Zulian and Santa Maria Zobenigo start at c. 1000. Add one sentence to the notes of the first two: "No deed before 1000 names the church."

### `early-torcello-639-inscription` · A specialist reading keeps the stone at Torcello

Flavia De Rubeis, a Latin palaeographer, re-examined the stone in *Lezioni Marciane 2017–2018* (Venetia/Venezia 8, 2020), pp. 101–108, using Pertusi's 1962 text and translation. She dates it between 1 September and 5 October 639, from Heraclius's 29th regnal year and the 13th indiction, following Lazzarini. She describes the 1895 find "alla base del muro semicircolare del presbiterio, sotto il livello del piano dell'ambulacro", probably in a crypt wall: a secondary position. The slab was already damaged when reused in a wall of the late 7th- to 9th-century rebuildings. She reads the formulary as close to a document, with *litterae elongatae* like those of the Ravenna papyri, despite the poor cutting. She proposes that it first stood on the façade of the 639 church, now under the basilica, as Justinian's Novel VIII prescribes for donations to churches. She treats it throughout as the record of Torcello's first church. [De Rubeis 2020](https://iris.unive.it/bitstream/10278/3734543/1/VENEZIA%208%20DE%20RUBEIS.pdf)

- **Grade.** Date of the first church: A (a primary inscription dates it), on the default reading. Position: C, under the present basilica. Cessi's Cittanova origin and Gelichi's doubt remain switchable alternatives with their citations. De Rubeis does not discuss either reading: she takes Torcello as the stone’s place.
- **Map change.** `research/data/early-north.json`, feature `torcello-cathedral-first` and source `torcello-inscription-readings`: the default reading is Torcello (De Rubeis 2020). Add her find-spot description to the note.

## Advanced

### `early-c540-variae-date` · Letter 537–538; collection 537–538 or after 540

**Returned to advanced after review, 14 December 2026.** The test asks for a reading of both commentaries, and Giardina’s was not read. / **Riportata ad approfondita dopo la revisione, 14 dicembre 2026.** La verifica chiede la lettura di entrambi i commenti, e quello di Giardina non è stato letto.

The letter, *Variae* XII.24, was written in 537–538, as Mommsen's dating and the context of XII.22 already showed. [Mommsen XII.24](https://www.dmgh.de/mgh_auct_ant_12/index.htm#page/379/mode/1up) The later date proposed for the collection is Bjornlie's. In the introduction to his translation, he writes that "an earlier generation of scholarship assumed that Cassiodorus assembled the Variae between 537 and 540". He argues instead that Cassiodorus "may have produced the Variae later in the 540s", probably in Constantinople after receiving the patriciate (Introduction, pp. 1 and 7–8). [Bjornlie 2019, Introduction](https://content.ucpress.edu/title/9780520297364/9780520297364_intro.pdf) The traditional view is O'Donnell's: Cassiodorus "concluded the publication of the Variae" in 538 (chapter 4, opening paragraph). [O'Donnell, *Cassiodorus*, ch. 4](https://faculty.georgetown.edu/jod/texts/cassbook/chap4.html) Kovalev 2025 argues against Bjornlie for publication in Italy in 537–538 (abstract). [Kovalev 2025](https://doi.org/10.7868/s0131878025010027) Giardina's commentary was not read, and the test asks for it.

- **Grade.** Date of writing: C, from the editor's dating and the letter's context. Date of the collection: contested, text only.
- **Map change.** The c. 540 edition note gives three dates separately: written 537–538; collected 537–538 (O'Donnell) or after 540 (Bjornlie); surviving in 13th-century copies.

### `pre1000-island-geography-toponyms` · Luprio and Gemine first appear in 880

The earliest dated mention of both is the pact of January 880 between Doge Orso I and Patriarch Walpert of Aquileia. Its witnesses are "Armatus tribunus de Luprius et Vigilius tribunus de Geminis" and "Lubiano Aulibado, primato de Lubrius". The deed gives no parish. [880](https://saame.it/fonte/documenti-veneziani-venezia-6/) Mendigola, Canaleclo and Biria appear in none of the 36 deeds before 1000, so their first dated mention lies in the eleventh century or later. Dorsoduro first appears in July 971 ("Ioannis, filii Dominici Pauli, de Dorsoduro").

- **Grade.** Presence of Luprio and Gemine by 880: A (dated deed). Position: unchanged, from later toponymy (C).
- **Map change.** None yet. Labels for Luprio and Gemine may cite the 880 pact as their first record.

### `pre1000-land-and-water-use-early-water-works` · The bounds of De Arcones, 958

In March 958 Doge Pietro III Candiano granted Martino Zancani one pan in the salt-pan field (*fundamentum*) that a company of partners had raised on the ducal marsh called De Arcones. The field runs "ab uno suo capite in palude amurianense et alio in terrena palacii nostri, uno lato comenzaria, que vadit ad Torcellum, et alio in comenzaria Barbarani". So it lay between the Murano marsh and ducal land, beside the channel to Torcello and the Barbarano channel. The doge allowed earth to be taken from ducal land and mud from the palace's marsh to repair the field. He undertook to keep his share of the dikes (*aggeres*). Rent was one modius of salt per pan a year, or three days' yield in a poor year. Pazienza's notes call this the first record of salt pans in early medieval Venice, and say the pans were worked in pairs (after Hocquet 1992, pp. 524–540). [958](https://saame.it/fonte/documenti-veneziani-venezia-17/)

- **Grade.** Presence of a diked salt-pan field near Murano in 958: A for date, C for position (relative bounds only), D for form.
- **Map change for c. 1000.** `northern-lagoon/c1000` (data file to be chosen by the builder): a salt-pan field between the Murano marsh and the channel to Torcello, drawn as diked paired pans at position C. The excavated form is still missing, so the entry stays open.

### `early-pact-unlocated-places` · Fossone at Cavanella d'Adige; a possible Albiola resident

A placitum of May [999] confirms to the doge Loreo, the marsh Cirnas, the Seruna channel, the *tumba* with the shore and woods, "insimul cum Fossones". Pazienza (note 3) identifies Fossone with present Cavanella d'Adige in the commune of Chioggia, later the site of San Giorgio di Fossone, after Strina 1957, pp. VII–VIII. [999](https://saame.it/fonte/documenti-veneziani-venezia-35/) The tithe list of 978–979 names "Vitale de Aybolas", which may be Albiola. SAAME gives no identification. [978–979](https://saame.it/fonte/documenti-veneziani-venezia-23/)

- **Grade.** Fossone: position C (secondary identification, consistent with the 999 bounds).
- **Map change.** `research/data/early-pact.json`, place `fossone`: change status from `unlocated` to located at Cavanella d'Adige, position C. The builder should geocode the hamlet and cite Venezia 35, note 3. Albiola and Fines stay unlocated.

### `early-metamauco` and `pre1000-southern-lagoon-metamauco-site` · Households, not a site

The two tithe lists of 978–979 and 979–991 name about 96 payers. Seventeen are tagged Metamauco ("de Methamauco", "habitator Methamauci"), more than any other place. Ravenna has two; Torcello, Equilo, Costanziaco and Murano have one each. [978–979](https://saame.it/fonte/documenti-veneziani-venezia-23/) · [979–991](https://saame.it/fonte/documenti-veneziani-venezia-24/) This supports a populous Metamauco around 980. It says nothing of its position.

- **Grade.** Presence and relative size around 980: C (documentary count). Position: still a label.
- **Map change.** None to geometry. The Metamauco label at c. 1000 may cite the tithe lists.

### `pre1000-southern-lagoon-minor-communities` · Poveglia in 996

In July [996] three brothers, sons of Marcone Barbalongolo "de Pupilia", leased San Zaccaria's channels and marshes for 29 years for fishing and fowling. The rent was 1,000 mullet, 12 pairs of birds and 100 eels a year. Pazienza identifies Popilia with Poveglia (note 2, after Lanfranchi and Zille 1958, p. 34). [996](https://saame.it/fonte/documenti-veneziani-venezia-30/) Pellestrina and San Servolo are absent from both tithe lists. Albiola may appear once (see above).

### `early-eastern-veneto-calibration` · The published anchor is 699 ± 21 cal AD

Pignatelli's synthesis of Venetian dendrochronology gives the figures. The oak chronology built from the Teatro Malibran and ex-Cinema San Marco timbers (42 series and two Veneto artefacts) is 250 years long. Its last ring is dated "699 ± 21 cal AD" (Martinelli and Kromer 2002). Trees for the Malibran structures were felled in autumn–winter 661/662 cal AD and those at the ex-Cinema in 691/692 cal AD. At Ca' Foscari an oak pile ends in 654 and an elm plank in 672, both without bark. [Pignatelli 2014](https://hal.science/hal-02143854) Malibran Structure E keeps its bark edge at year 212, so year 0 of the floating scale falls at about AD 449–450 ± 21 on the 2002 calibration. That calibration predates IntCal13 and IntCal20.

- **Grade.** Felling dates: A (tree rings and radiocarbon), with ± 21 years.
- **Map change.** `research/data/early-rivoalto.json`, features `malibran-reclamation` and `ex-cinema-reclamation`: replace "roughly in the mid to later 7th century" with the published felling dates, 661/662 and 691/692 cal AD (± 21 years, Martinelli and Kromer 2002 via Pignatelli 2014). Both already fall in c. 700.

### `early-martinelli-2003-samples` · Full citation found

Pignatelli cites the study as Martinelli, "Le datazioni radiometriche col 14C sui resti lignei strutturali. Appendice B", in Cecchi (ed.), *La Basilica di San Marco. La costruzione bizantina del IX secolo*, Marsilio 2003, pp. 157–166. She summarises it: cores through the basilica's piles and *zatteroni* gave dates from the 5th to the 12th century cal AD, the oldest affected by the old-wood effect. [Pignatelli 2014](https://hal.science/hal-02143854) The sample positions are still unread.

### `early-rialto-settlement-start` and `early-settlement-axis` · Olivolo first, activity across the archipelago in the 7th–8th century

Gelichi's introduction to the new Olivolo monograph (2025, pp. 11–13) says the excavations and cores give "maggiore centralità al plesso più orientale dell'arcipelago (con perno l'isola di Olivolo)" than to the central and western groups. He adds that "almeno tra VII e VIII secolo" the archipelago as a whole was frequented and used. At Olivolo he ties well-off housing and the rise in pottery and amphorae to the late 7th and early 8th century. [Olivolo monograph, preview](https://www.insegnadelgiglio.it/wp-content/uploads/2026/05/anteprima-MONOARC-162-LIBRO.pdf) The felling dates above (654–692) date the reclamation works at Ca' Foscari, Malibran and the ex-Cinema. They do not date houses. Neither source supports an 8th-century church axis from San Pietro to Santi Apostoli.

### `early-olivolo-first-phase` and `early-olivolo-period-3` · The monograph is out

Dadà and Negrelli (eds.), *Olivolo, archeologia alle origini di Venezia. Scavi 1986–1992 a San Pietro di Castello*, All'Insegna del Giglio, MONOARC 162, printed December 2025, 276 pp. Chapter 1.2, "La sequenza" (Dadà and Tuzzato), holds the revised phasing. Chapter 7, "Olivolo di fronte a Venezia" (Dadà), holds the synthesis. Only the front matter and Gelichi's introduction are free. Gelichi notes that the three seals are residual in the upper levels. [Preview](https://www.insegnadelgiglio.it/wp-content/uploads/2026/05/anteprima-MONOARC-162-LIBRO.pdf) · [Publisher's page](https://www.insegnadelgiglio.it/prodotto/olivolo-archeologia-alle-origini-di-venezia/)

### `early-lio-piccolo-salt-banks` · The banks are dated, the salt is not

Cottica et al. 2026 report that the "argini" of wood and amphorae around Lio Piccolo "non sembrano presentare orientamenti univoci". Some may have bounded water used for fishing, fish-farming or salt-making, but this is only a hypothesis. Salt is also proposed, without proof, for the villa's heavily piled warehouse (note 20). The villa runs from the 2nd century BC to the 7th century AD. It changes in the full 5th century and is abandoned after spoliation at the end of the 6th or in the 7th. [Cottica et al. 2026](https://iris.unive.it/retrieve/9e895861-8406-42e0-82e8-01c0020e6692/2026%20AAAd%2098%20Cottica%20et%20alii.pdf) Cipolato 2022 dates the wood-and-amphora embankments along the Altino shore to the 1st–5th/6th century AD. He reads them as multi-purpose works, mainly for navigation (abstract). [Cipolato 2022](https://iris.unive.it/handle/10278/5044701) At the Passaora embankment, three timbers date to AD 128–202, 378–424 and 416–540. Built in the 1st–2nd century, it was kept up into the 5th–6th. [Medas et al. 2025, pp. 117–125](https://www.academia.edu/167419063/S_Medas_A_Asta_B_Mikac_P_Mozzi_S_Primon_Indagini_archeologiche_subacquee_nel_Canale_Passaora_Laguna_di_Venezia)

- **Grade.** Banks present in 421 and probably c. 540: date C (radiocarbon on other banks of the same type). Function as salt works: unsupported.
- **Map change.** None yet. Banks may be drawn at Lio Piccolo for 421 and c. 540 as embankments, without salt pans.

### `early-altinum-lagoon-reach` and `early-altinum-monument-survival` · The Valle Rossa harbour

Paiano and Delpozzo 2026 (*Aquileia Nostra* XCV, pp. 19–35) summarise Altinum's waterfront. At Valle Rossa, the access channel to the harbour basin was 12 m wide and about 2 m deep. Its oak piles are radiocarbon-dated to the 1st century AD, and its clay fill holds brackish-water molluscs. The harbour was used to the 3rd–4th century. Finds continue to the 6th–7th, but the structures were probably no longer in use (§ 2.5, after Beltrame, Negrelli and Mozzi 2023). The canal by the gate-landing was filled in the early 2nd century. Padua's new excavations just west of it found bank works datable to the 5th century, a preliminary result now in press (§ 2.3, n. 34). Public structures fail only from the 7th century. [Paiano and Delpozzo 2026](https://iris.unive.it/bitstream/10278/5118007/1/AqN%202024%20Paiano%2C%20Delpozzo.pdf) No monument has its own stripping date, and no level is tied to a datum.

### `pre1000-island-geography-sea-level-low-stand` · Two datum-tied indicators, both rising

At Cittanova, Salvatori dates the deepest drainage channels to the 1st century BC–2nd/3rd century AD, "quando il livello medio mare era di almeno 2 m più basso dell'attuale". A second series, with bases about −1.45 m below present mean sea level and lagoon fills, dates to the 3rd–5th/6th century. He reads this as a marked rise in sea level (p. 304). [Salvatori 1990](https://locusglobus.it/documenti/venezia-origini/Sandro-Salvadori-Civitas-Nova-Eracliana-campagne-1987-1988.pdf) At Passaora, shipworm bores in timbers of the 2nd–6th century lie at −1.79 m on the Punta della Salute 1897 datum. The authors estimate relative sea level at about −1.80 m in the 5th century (Medas et al. 2025, pp. 117–118). Neither site reaches the 9th century, so neither tests Zezza's low stand. Both lie outside the Rialto group.

### `early-cittanova-report` and `pre1000-northern-lagoon-cittanova-strip` · Salvatori 1990

Salvatori's summary of the 1987–88 campaigns (pp. 299–308) refers detail to Salvatori 1989, *Quaderni di Archeologia del Veneto* V, pp. 77–114. Early medieval pottery and stone occur only in the northern zone, "procedendo verso il canale Brian", from the canale Ramo in the west to the Moizzi farm, where the baptistery was dug in the 1950s. The southern zone has none (p. 303). Trench 1000 shows continuous settlement on the Cittanova levee from the 1st century BC into the early Middle Ages. A palisade and fill narrowed the canal, followed by a timber quay on piles, with a bone comb of the 6th–7th century (pp. 304–305). He describes "un piccolo borgo altomedievale con strutture abitative prevalentemente lignee" (pp. 305–306). [Salvatori 1990](https://locusglobus.it/documenti/venezia-origini/Sandro-Salvadori-Civitas-Nova-Eracliana-campagne-1987-1988.pdf) No plot width or house count is given.

### `early-ammiana-c540-ground` and `early-ammiana-burials-end` · Canal's sequence re-read

Modrzewska-Pianetti 2016 (*Études et Travaux* XXIX, pp. 135–156) re-reads Canal's excavation at San Lorenzo. In the 5th–6th century the domus's second phase stayed in use despite flood traces on its floors. The sand fill over the 4th-century floor, which Canal now dates by radiocarbon to the 7th–8th century, raised the ground for a cemetery (p. 143). Canal's plan marks a cemetery of the 8th–11th century and a slab grave of the 8th–9th (fig. 5, p. 142). She dates burials from the start of the 7th century and has the island used for burial from the 8th to the 11th, with 6th-century amphorae reused for 8th–9th-century graves (pp. 145, 151–152). [Modrzewska-Pianetti 2016](https://cejsh.icm.edu.pl/cejsh/element/bwmeta1.element.desklight-0ac9d0f4-0be7-440a-bd0c-8545932ce553/c/11_Modrzewska-Pianetti.pdf) This is a third reading beside the 2007 and 2012 reports.

### `early-torcello-late-antique-pause` · Modrzewska-Pianetti restates continuity

The same paper says gravel from the Euganean Hills was brought to Torcello to raise the ground, and that "les périodes de submersion ne signifient pas l'abandon des îles" (p. 145). Citing Calaon 2013, it notes a mole and port warehouses of the 6th–7th century by the canal north of the cathedral (p. 150). [Modrzewska-Pianetti 2016](https://cejsh.icm.edu.pl/cejsh/element/bwmeta1.element.desklight-0ac9d0f4-0be7-440a-bd0c-8545932ce553/c/11_Modrzewska-Pianetti.pdf) The Period VI quay still has no absolute date.

### Torcello houses: `early-torcello-burial-and-canal`, `early-house-form-c700-c840`, `pre1000-northern-lagoon-torcello-well-court-extent`

A new study covers private housing at Torcello from the mid-8th to the 10th century, with a re-reading of the episcopal area's topography for the 7th–10th: Paiano, Bergamo and Calaon, "Abitare a Torcello", *Archeologia Medievale* 52.1 (2025), pp. 293–313. The publisher sells the PDF, and the IRIS copy is embargoed to 1 January 2029, so it was not read. [IRIS record](https://iris.unive.it/handle/10278/5112190) · [DOI](https://doi.org/10.36153/am52.2025.12) A 2023 popular note by Rampazzo repeats the 8th-century date of the 2018 burial and gives no method in its abstract. [Rampazzo 2023](https://iris.uniroma1.it/handle/11573/1697991)

### `early-c840-edited-texts` · John the Deacon online

CESURA's edition (Delle Donne) gives Berto 1999 as the reference edition. It lists ALIM's full Latin text as the digital resource. [CESURA](https://www.cesura.info/textor/giovanni-diacono-istoria-veneticorum/bibliografia) ALIM's text marks the print pages; book II begins at "Pag 94". [ALIM, p. 94](http://www.alim.dfll.univr.it/alim/letteratura.nsf/(testiID)/4785AF0FF1BE2DCEC12572FF0064D42E!opendocument) That ALIM's text is Berto's was not confirmed.

### `pre1000-northern-lagoon-equilo-extent` · The excavation catalogue exists

The Brill chapter on the Insula Equilus (Cadamuro, Cianciosi and Negrelli, pp. 90–115) has no file in IRIS. [IRIS record](https://iris.unive.it/handle/10278/3695374) The 2018 exhibition catalogue *In limine. Storie di una comunità ai margini della laguna* (Gelichi, Cadamuro and Cianciosi, eds.) has sections "Un cimitero sulle case" (pp. 69–74). Only its introduction is free. That introduction recalls the 1950s dig at San Mauro, a few tens of metres from the cathedral, and gives no extent. [In limine, introduction](https://iris.unive.it/retrieve/e4239ddc-ce27-7180-e053-3705fe0a3322/estratto_in%20limine-gelichi-intro.pdf)

### `pre1000-southern-lagoon-sant-ilario-plan` · The older church

The 2023 campaign found pier foundations of the triapsidal basilica dug in the 19th century. It also found an older, smaller three-aisled church on massive foundations of large stone blocks, one of them a reused Roman funerary stele of a veiled woman. No dimensions or dates are given. [Ca' Foscari, 27 September 2023](https://www.unive.it/pag/14024/?tx_news_pi1=15018)

### `early-c540-variae-setting` · Archaeologists read the letter as the lagoon

Cottica et al. 2026 say Lio Piccolo fits "la situazione della laguna in età gota, quando si registrano nuovi investimenti nelle strutture produttive", echoed by Cassiodorus "quando il sale è ormai il fulcro della produzione dei siti lagunari". Paiano and Delpozzo 2026 list the letter as a description of life in the Venetia (Table 1). Neither answers Dorigo's philological objection.

### `early-421-origo-passage` · Ammerman et al. cite no passage

The sentence in Ammerman et al. 2017 reads: "a legend that made its first appearance in the Chronicon Altinate (AD 1081–1204)". It gives no passage, edition or redaction. The only reference in that paragraph, Brown 1996, pp. 108–110, supports the date carved on the Arsenal portal in 1460. [Ammerman et al. 2017](https://www.cambridge.org/core/journals/antiquity/article/beneath-the-basilica-of-san-marco-new-light-on-the-origins-of-venice/FDA5F093BCB35B9484E577A8539BC358) Brown's book is on Internet Archive only as a loan, so those pages were not read. [Brown 1996](https://archive.org/details/veniceantiquityv0000brow)

## Checked, nothing new

- `early-421-dondi-chronicle`. Lazzarini's article (Atti del Reale Istituto Veneto LXXV, 1915–16) is not digitised. Internet Archive holds tomo LXXVI, which only lists the offprint, and HathiTrust refused automated access. [Atti LXXVI](https://archive.org/details/attidelrealistitutoveneto76)
- `early-herzner-1985`. *Wiener Jahrbuch für Kunstgeschichte* 38 (1985), pp. 1–58, is marked "Kein Zugriff" at the publisher. [Table of contents](https://www.vr-elibrary.de/toc/wjk/38/1)
- `early-ducal-castrum`. The two VeneziaToday reports of January and May 2025 are already cited. The Soprintendenza expects full publication "at least a few years" after May 2025. [Bison, May 2025](https://www.veneziatoday.it/attualita/chiusi-scavi-piazza-san-marco.html)
- `early-san-marco-832-consecration`. None of the 36 pre-1000 deeds mentions the consecration. The 829 will only orders the church built "infra territorio Sancti Zacharie". [829](https://saame.it/fonte/documenti-veneziani-venezia-4/)
- `early-first-san-marco-site`. The 829 will adds stones from Equilo and from the house of Theophilatus of Torcello, but gives no boundary.
- `early-canal-lagoon-gazetteer`. Canal 2013 is not online. Recent papers cite it site by site: San Lorenzo (Modrzewska-Pianetti 2016, pp. 366–396 of Canal), the argini-strada (Medas et al. 2025, pp. 59–60 of Canal) and Lio Piccolo (Cottica et al. 2026).
- `early-north-reports-reread`. Cottica et al. 2026 was read in full from the IRIS copy. Gelichi 2016, the Scavata 2 Area 5000 matrix, Calaon et al. 2019 and the theses were not found in readable copies.
- `early-treporti-structure`, `early-san-lorenzo-first-church`, `early-ca-vendramin-house`, `pre1000-northern-lagoon-murano-conterie`, `pre1000-northern-lagoon-burano-mazzorbo`, `pre1000-northern-lagoon-torcello-peak`, `pre1000-southern-lagoon-sw-margin`, `pre1000-island-geography-ammerman-map`, `pre1000-island-geography-city-cores`, `pre1000-land-and-water-use-canal-widths`, `pre1000-land-and-water-use-ship-finds`, `pre1000-land-and-water-use-inner-lakes`. Searches found catalogue records, paywalled chapters or press notes only. The gap files say what was searched for each.

## Map changes for a builder

| File | Feature | Change | Source |
| --- | --- | --- | --- |
| `research/data/early-rivoalto.json` | `malibran-reclamation` | Felling 661/662 cal AD (± 21) in place of "mid to later 7th century" | Pignatelli 2014 |
| `research/data/early-rivoalto.json` | `ex-cinema-reclamation` | Felling 691/692 cal AD (± 21) for the bark-edge piles | Pignatelli 2014 |
| `research/data/early-rivoalto.json` | `san-moise-early-church`, `san-gregorio-early-church` | Note: no deed before 1000 names the church; date stays C | SAAME Venezia 1–36 |
| `research/data/early-north.json` | `torcello-cathedral-first` | Default reading of the 639 stone: Torcello, after De Rubeis 2020; Cittanova and doubt stay switchable | De Rubeis 2020, pp. 101–108 |
| `research/data/early-pact.json` | place `fossone` | Status located, Cavanella d'Adige (Chioggia), position C | SAAME Venezia 35, n. 3 |
| c. 1000 northern lagoon data | new salt-pan field "De Arcones" | Diked paired pans between the Murano marsh and the channel to Torcello; date A (958), position C, form D | SAAME Venezia 17 |
| c. 840 edition note | Luprio, Gemine | First record 880 | SAAME Venezia 6 |
| c. 540 edition note | *Variae* XII.24 | Written 537–538; collected 537–538 or after 540 | Bjornlie 2019, pp. 7–8; O'Donnell, ch. 4 |
| 421 edition note | Canal | Year 421 only, no 25 March | Canal I.IV |
