# Answers of 14 December 2026: the islands

Risposte del 14 dicembre 2026: le isole.

This note answers open questions in the gap files of the islands group: `islands-minor`, `islands-lido`, `islands-murano`, `islands-sant-erasmo`, `islands-burano-torcello`, their `-build` files, `islands-cadastre-clearance` and `san-michele`. It covers the entries with status `source` or `contested`. Each section is headed by the entry id. It gives the answer, the sources read with their pages, the grade under the plan's [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard) and the change it implies for the map. The changes are collected for a builder at the end. This note changes no data.

## Settled

### islands-lido-c1863-bathing

Fisola's establishment stood on the Lido in the early 1860s. Two dated records in the *Gazzetta Uffiziale di Venezia* show it, and a third shows bathing at the Lido in between.

- **16 June 1860.** A paid notice, [June 1860, p. 544](https://archive.org/details/GUV1860-06/page/n62/mode/1up): “Per la corrente stagione estiva, sono approntate le tende dei BAGNI FISOLA, per ambo i sessi, con lezioni del nuoto, sulla spiaggia del mare a S. M. Elisabetta del Lido, con caffè Restaurant, barche omnibus, e carreggiabili.” For the summer the establishment was a set of bathing tents on the beach, with a café-restaurant.
- **June 1862.** A paid notice, [June 1862, p. 514](https://archive.org/details/GUV1862-06/page/n25/mode/1up): “Sono aperti i bagni al Lido fino a tutto settembre.” It names no owner.
- **23 May 1865.** The police notice on the forts of the lidi, printed in the [issue of 31 May 1865, no. 123, p. 1](https://archive.org/details/GUV1865-05/page/n100/mode/1up). Article 6 forbids walking on the beach near the forts, “fatta eccezione di quella parte del lido, che sia dietro a S. Elisabetta, ai due lati dello Stabilimento balneario di Giovanni Fisola fino al limite segnato sulla spiaggia con due iscrizioni”. One inscription stood to the north, level with the land of the Duke of Brunswick, and one to the south, level with Fisola's own land.

The summer issues of 1859 have no notice of the Fisola baths. That fits Nicoletto's closure in 1859, for the war, but not a closure until 1867: the baths reopened in 1860 and stood in 1865. The 1867 rebuilding to 108 cabins was an enlargement of a working establishment.

- **Grade.** Presence in 1865: date A, a primary official notice. Presence in 1860: date A, a dated notice. Presence at c. 1863: A, bracketed by the two. Position: C, on the beach behind Santa Maria Elisabetta, between the Brunswick land and Fisola's land; no plan places it. Form: B for 1860 only, bathing tents with a café-restaurant; the form of 1865 is not described. Footprint: held.
- **Map.** In `research/data/islands/lido-events.json`, `bathing-establishment-1857` runs to 1866, and its note gives the three records. In `research/data/islands/lido.json`, the c. 1863 text no longer says the establishment was closed from 1859 to 1867. The locator at the sea end of the Gran Viale stays approximate, since the 1865 text puts it behind Santa Maria Elisabetta.

### islands-murano-1997-orthophoto-date

The flight date was already recorded: on 11 December 2026 the national date layer OI.DATEVOLO.1994 returned AIMA record 128090w, August 1996, at Murano, Serenella and San Mattia. A repeat query on 14 December returned a database error from the service, so the 11 December reading stands. The open part was the reuse terms, which the national metadata now give.

- The images: the metadata record of the [1994–1996 black-and-white orthophotos, zone UTM32](http://www.pcn.minambiente.it/geoportal/csw?SERVICE=CSW&VERSION=2.0.2&REQUEST=GetRecordById&outputSchema=http%3A%2F%2Fwww.isotc211.org%2F2005%2Fgmd&elementSetName=full&ID=m_amte:299FN3:4dca3621-4baa-49ee-90b5-33ca42a4bb4e), which covers the Veneto, sets no access limit and one condition of use: “Questo servizio è ad accesso pubblico. Citare sempre la fonte del servizio.” The service's own capabilities say “Nessuna condizione applicata” and “Nessuno”. The [Geoportale FAQ](https://gn.mase.gov.it/portale/faq) puts every dataset except the orthophotos under CC BY 4.0. So the images may be viewed and traced from with the source cited, but they are not under an open licence and are not republished.
- The dates: the metadata record of the [flight-date polygons](http://www.pcn.minambiente.it/geoportal/csw?SERVICE=CSW&VERSION=2.0.2&REQUEST=GetRecordById&outputSchema=http%3A%2F%2Fwww.isotc211.org%2F2005%2Fgmd&elementSetName=full&ID=m_amte:299FN3:bd78d3e0-4f64-4c80-bd33-4ea6e17b8a29) puts them under CC BY 4.0.

- **Grade.** Date of the Murano imagery: A, August 1996, from the flight-date record. Rights: the images `holder` (public viewing, cite the source); the date polygons `cleared` (CC BY 4.0).
- **Map.** The 1997 Murano source note cites AIMA 128090w, August 1996, with the credit “Ministero dell'Ambiente e della Sicurezza Energetica, Geoportale Nazionale”. No image is republished. The full outline comparison stays with `islands-murano-build-1997-frames`.

## Advanced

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

### islands-murano-build-paved-ground

Zanetti (1866), p. 377, lists the Comune's street works. The street along the Rio dei Vetrai was widened as far as the Santa Chiara bridge in 1864. From 1862 all streets, “sì interne che esterne”, were re-laid (*riatto*), except those of San Matteo and San Jacopo, and some were raised against high water. He does not name the surface, so this dates street works, not a paving material.

## Map changes for a builder

- `research/data/islands/lido-events.json`, `bathing-establishment-1857`: `latest` 1866; note: tents of the Bagni Fisola with a café-restaurant on the beach at Santa Maria Elisabetta in June 1860, baths open in June 1862, and “lo Stabilimento balneario di Giovanni Fisola” behind Santa Elisabetta on 23 May 1865; date A. Sources: the three *Gazzetta* pages above.
- `research/data/islands/lido.json`, the c. 1863 edition text: replace “Fisola's establishment was closed from 1859 to 1867” with “Fisola's establishment reopened in 1860 and stood in 1865; its geometry is held”.
- The 1997 Murano source note: AIMA 128090w, August 1996, date A; images under the Geoportale's public-access terms with the source cited; date polygons CC BY 4.0.
- Santo Stefano di Murano, in the Murano events: church present until 1835 (C, Zanetti 1866, p. 69), atrium front until 1860 (C), oratory of Santo Stefano from 26 December 1848 (C, p. 68).
- The Murano events, Sacca San Mattia: a first fill from 1859 (C, Zanetti 1866, p. 377); San Mattia joined to Murano by 1866 (C, p. 168).
