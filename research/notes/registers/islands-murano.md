# Murano source register, 1500 to Today

This register collects the evidence for drawing Murano in 3D: San Pietro, San Donato, Santo Stefano, Navagero, Sacca Serenella, Sacca San Mattia and the other parts of the island group. San Michele and San Cristoforo are left to the San Michele work. It covers the `murano` area–editions 1500, c. 1729, 1846, c. 1863, c. 1886, 1913, 1997 and Today, and adds what is new for `northern-lagoon/c1200` and `northern-lagoon/c1346`. It changes no data and no scene. The dated events are in [the event list](../../data/islands/murano-events.json). [Islands plan](../../../docs/islands-3d-plan.md) · [Northern lagoon register](northern-lagoon.md)

It registers 33 new sources and cites eight that the directory already holds: Fra Paolino's plan, the Napoleonic sheets, Naya's photograph of the San Donato apse, a 1994 aerial frame, the 1997 Landsat scene, the regional building metadata, OpenStreetMap's copyright page and, in the event list, Monticolo's glassmakers' statute.

| Kind | Count |
| --- | ---: |
| Archive record: the Murano group of the Austrian cadastre | 1 |
| Dated plans and views: Bordone's Murano woodcut (1528, read in the 1534 printing), a photograph of the Murano section of the de' Barbari woodcut, and four plans and views on Wikimedia Commons | 6 |
| Printed histories and guides: Corner (1758), Moschini (1819), Bussolin (1847), Zanetti (1861, 1863, 1866, 1881), Baedeker (1886) and Rahtgens (1903) | 9 |
| Aerial photographs and orthophotos: four IUAV frame records (1944, 1955, 1994, 1999) and one orthophoto request over Murano | 5 |
| Regional survey layers: building outlines, the CTR 1:5000 sheet index and the LiDAR tile index over Murano | 3 |
| Articles and institutional pages: Insula on Sacca Serenella (2004), the Museo del Vetro dossier, the Regione Veneto lighthouse record and Monumente on the San Cipriano mosaic | 4 |
| Reference entries: five Italian Wikipedia | 5 |

## Method

- Printed books were read in the Internet Archive scans. Passages were found in each scan's text and checked on the page image where a page link is given. Where the scan has no usable page index, the item is linked and the printed page is named.
- The ASVe catalogue was read through its public API on 11 December 2026. The Murano group's record and its folders were listed. No sheet image was opened, so nothing below is read from a sheet and this note stays public.
- Aerial frames were found by querying the IUAV frame index for frames that cover central Murano (12.3535 E, 45.4575 N). The regional layers were queried by WFS over the box 12.343–12.365 E, 45.4505–45.4635 N.
- Commons files were read as files: their description, licence and the image. Four of them are photographs by one uploader of prints or plans whose holder is not named. They are graded as leads until the holder's copy is found.
- “Survey” is the date the source records. “Published” is the date of the print, catalogue or page.
- Positions in the event list come from today's OpenStreetMap outlines for standing buildings, and from surviving street names for lost ones. A street name places a lost church at grade C at best.

## Sources by edition

### c. 1200 and c. 1346

**Fra Paolino's plan of Venice (already registered).** [Marciana Lat. Z. 399, fol. 7r](https://www.internetculturale.it/jmms/cacheman/normal/marciana/Biblioteca_nazionale_Marciana_-_Venezia/oai.193.206.197.121.18.VE0049.CSTOR.243.14917/19.jpg). Survey c. 1323–1346. The plan draws Murano at its edge, labelled “Murian”: an island cut by one canal, with a row of houses along each bank and the lagoon front, and one church. San Michele is drawn beside it. This is the earliest picture of Murano as a canal settlement. It is schematic: it gives presence and the main canal at B, no footprint or height. It cannot be georeferenced. Bears on the c. 1346 settlement group the plan asks for.

**Corner, *Notizie storiche delle chiese e monasteri di Venezia, e di Torcello* (1758), “Chiese e monasteri di Murano”.** [p. 612](https://archive.org/details/notiziestoriched00corn/page/n693/mode/1up). Holder: Internet Archive (Getty copy). The chapters, pp. 612–665, give each church's founding record. Santo Stefano was built about the beginning of the eleventh century. San Martino already stood when Pietro Marcello gave it away in April 1137. San Salvatore had been built by Domenico Moro before his great-grandson's gift of October 1143. San Cipriano's monks moved from Malamocco to land with a vineyard and a boat shelter on Murano, after gifts of 1105 and 1108. In November 1220 empty land “posta in Murano” was given for a church and hospital of San Mattia. In June 1187 Ginevra Gradenigo gave “un vasto tratto di elevata palude” at the corner of Murano facing Venice for Santa Maria degli Angeli. San Pietro Martire rests on Marco Michiel's will of 1348 and was finished early in the next century. Santa Chiara was first San Nicolò “della Torre”, named after a tall tower in the middle of the monastery. Corner is secondary: his dates rest on documents he printed in *Ecclesiae Torcellanae*. Use them as presence and date at C. Reuse: unverified.

The 1291 furnace ruling, the Podestà di Murano fonds and the Santa Maria degli Angeli fonds are in the [northern lagoon register](northern-lagoon.md).

### 1500

**The de' Barbari woodcut, Murano section.** [Commons photograph of the Correr impression](https://commons.wikimedia.org/wiki/File:Jacopo_de%27_barbari,_veduta_di_venezia_a_volo_d%27uccello,_1497-1500,_xilografia_(museo_correr)_05_murano.jpg). Photograph by Sailko, 2019, 5,472 × 3,648 px, CC BY-SA 4.0. Survey 1497–1500. The woodcut labels the island “MVRAN”. It shows the Canal Grande with its bend, dense building along every bank, several churches with bell towers, and San Mattia as a separate walled islet to the north, labelled “S. mattia”. It is the 1500 edition's main source: block groups, church positions and the shoreline at B. Fitting needs its own held-out points, because no woodcut control lies north of 45.4427° N. The [label register](../../data/woodcut-labels.json) already places San Matteo, San Pietro Martire and Santo Stefano with their bell towers. Reuse: CC BY-SA 4.0 for the photograph.

**Bordone, *Isolario* (1528), the Murano woodcut.** [1534 printing, p. XXX verso](https://archive.org/details/ARes28207/page/n82/mode/1up). Holder: Internet Archive (Universidad de Sevilla copy), Public Domain Mark 1.0. The woodcut is the 1528 block. It draws Murano with the Canal Grande dividing it, “anzoli” (Santa Maria degli Angeli) at the west end and “iacomo” (San Giacomo) at the east, and rows of houses on both banks. The text says Murano is “di casamenti & di canali, a Vinegia molto simile”, that nearly every house has a garden, that it has fourteen churches and twenty-three glass workshops, and that it is about three miles round. The plan is pictorial: B for the two named convents at the ends, the canal and the building rows, C for everything else. It cannot be georeferenced beyond the canal's shape. Reuse: cleared.

**Paolo Forlani's plan of Venice, Murano detail.** [Commons file](https://commons.wikimedia.org/wiki/File:Paolo_Forlani_Murano.jpg). Photograph uploaded 2024, CC0. The crop shows Murano with numbered churches (125–130), “MVRAN PODESTARIA”, and San Michele and San Cristoforo. Forlani worked in Venice in the 1560s. The plan's title, date and holder are not given and were not established. It looks derived from de' Barbari. Use it only as a check on the 1500 church positions. Reuse: cleared for the photograph, original unverified.

### c. 1729

No survey of Murano near 1729 was found. The editions rest on the 1846 sheets carried back, with three checks.

**Coronelli's view of Murano, detail.** [Commons file](https://commons.wikimedia.org/wiki/File:Vincenzo_Coronelli_Murano.jpg). Photograph uploaded 2023, CC BY-SA 4.0. A crop of a bird's-eye view titled “Città di Murano”, attributed by the uploader to Vincenzo Coronelli. Coronelli's *Isolario* was printed in 1696–1697; the plate in it was not found. The crop shows San Bernardo with a tall bell tower, San Cipriano on the western arm, the bank along the lagoon and the islets of San Michele and San Cristoforo. It grades bell towers and church positions at B for c. 1700 if the attribution holds. Reuse: CC BY-SA 4.0 for the photograph.

**“Murano aux Venitiens”.** [Commons file](https://commons.wikimedia.org/wiki/File:Hendrick_Dankers_Murano.jpg). Photograph uploaded 2024, CC0, titled after Hendrick Danckerts. The engraving has a French title and follows the same view as the Coronelli detail: San Bernardo, San Cipriano, the Canal Grande and, offshore, the San Mattia islet with its bell tower (labelled “S. Maria”). A second Commons file, “Murano 1600”, is the same plate, dated about 1600 there without a source. The plate is a copy of the Coronelli view or its source, so it is not independent evidence. Reuse: cleared for the photograph.

**The Napoleonic sheets (already registered).** [ASVe, Mappe napoleoniche](https://asve.arianna4.cloud/patrimonio/095a14f8-911d-4806-8d73-34601659f8cb). Survey 1807–1816, 1:2000. Murano was its own commune under Napoleon, so its sheets should form their own group; this was not checked. The archive shows them only on reading-room terminals. They would give the last state before the suppressions of 1806–1810 and are the best source for carrying 1846 back to c. 1729.

### 1846

**ASVe, Austrian cadastre, group 11 “Murano”.** [Catalogue record](https://asve.arianna4.cloud/patrimonio/d16c015f-8f32-4439-975b-47de7aa27873). Holder: ASVe, Catasti, Censo stabile, serie 006 (Mappe austriache). Series dated 1838–1846, with a Murano correction of 1841. The group holds five entries: the key sheet (F.U.), sheets 1 and 2, an “Altro” folder of five items and a “Rettifica 1841” folder of four. The catalogue gives sheet 1 as 540 × 690 mm, with a IIIF manifest. This is the only measured survey of Murano before the twentieth century: footprints at A after a local fit, heights at C. Rights: restricted until [human-only action 1](../../../docs/human-actions.md#actions) is filed. Another agent indexes every sheet of the series; this register cites the group only.

**Moschini, *Itinéraire de la ville de Venise et des îles circonvoisines* (1819), “Murano”.** [Internet Archive](https://archive.org/details/itinrairedelavi00moscgoog). Holder: Internet Archive (University of Michigan copy). The Murano chapter, around pp. 568–575 (page numbers read from the scan's text). About 4,000 inhabitants. The confraternity building of San Giovanni Battista “est encore sur pied”. San Pietro Martire was reopened a few years before as the parish church, and received paintings from San Matteo, from Santa Maria degli Angeli and from the old parish of Santo Stefano. The patriarchal seminary had left San Cipriano for Venice two years before, so in 1817. It records which churches still stood after the suppressions. Dates at B or C. Reuse: unverified. Moschini's own *Guida per l'isola di Murano* (1808) was not found online.

**Bussolin, *Les célèbres verreries de Venise et de Murano* (1847).** [Internet Archive](https://archive.org/details/bub_gb_yTyE2uDehikC). Holder: Internet Archive (Biblioteca Nazionale Centrale di Firenze copy), Public Domain Mark 1.0. Around pp. 39–41 (page numbers read from the scan's text). It sends the visitor to three works making hollow glass on Murano: those of Bonifacio Santi, Bernardo Andreotta (formerly Motta) and Zanetti, listed in the order a visitor met them on arriving. At the end of the Republic (the scan reads “17?7”) there had been four mirror-glass works; none was working in 1847. A plate-glass works opened by Zecchin and partners in 1840 had already closed. The author ran his own enamel works on Murano. It places no works, but it bounds the industrial stock around 1846. Reuse: cleared.

### c. 1863

**Zanetti, *Dell'instituzione di un archivio comunale nell'isola di Murano* (1861).** [Internet Archive](https://archive.org/details/bub_gb_MsVtVrP9WmYC). Public Domain Mark 1.0. A visitor who remembered Murano fifty years before now sees “ortaglie e campi desolati” where its oldest districts stood. Of the district of San Giovanni Battista dei Battuti nothing is left but a lawn and the new bead works of Giacomo Ballarin. Its church and parish house, the seminary founded by Bishop Giustinian, the convent of San Bernardo, the monastery of San Mattia opposite it and the palaces Corner and Vendramin have been pulled down, the district of San Salvatore is gone, and houses and palaces have been lost along the bank of Santa Maria degli Angeli. Of the San Cipriano abbey, later the seminary, “nulla più resta, non una lapide”. Santo Stefano is “or già demolita”. This is the key source for the large voids of 1846–1863: dates at B (a dated eyewitness), no positions. Reuse: cleared.

**Zanetti, *Del monastero e della chiesa di Santa Maria degli Angeli di Murano* (1863).** [Internet Archive](https://archive.org/details/delmonasteroedel00zane). Holder: Internet Archive (Getty copy). The monastery was sold to Finzi and pulled down; a report of October 1832 deals with the demolition, and the rubble was cleared only in August 1834 (pp. 437–438). The church's restoration ran from spring 1861 to 1863, and it was reopened on 12 July 1863. The bell tower was built after the monastery and leant on its wall. A note on p. 56 lists the palaces pulled down in the nineteenth century (Corner, Giustinian, Vendramin, Bernardi, Benzon) and those left derelict (Grimani, Trevisan, Pesaro, Cappello). Dates at B. Reuse: unverified.

**Zanetti, *Guida di Murano e delle celebri sue fornaci vetrarie* (1866).** [Google Books](https://books.google.com/books?id=wHKzGvfqTusC). Holder: Google Books (Sapienza University of Rome copy, digitised 19 December 2013), 416 pp. The record lists full view, a contents list of 19 sections and an index. The text could not be read: Google refused automated access. Dealers describe a lithograph of Murano and views of Palazzo da Mula and the Canal Grande by Marco Moro; these were not seen. It is the fullest guide of the decade and should be read for the c. 1863 glassworks and churches. Reuse: unverified.

### c. 1886

**Plan of Murano at 1:5000.** [Commons file](https://commons.wikimedia.org/wiki/File:Pianta_di_Murano_sec._XIX.jpg). Photograph uploaded 2024, CC0. Titled “Pianta di Murano”, “rap. 1 a 5000”, with a key to five churches (San Pietro, Santa Maria degli Angeli, Santi Maria e Donato, San Giuseppe delle Teresiane, San Mattia), three oratories (San Maffio, Santo Stefano, Briati), five public buildings (the Municipio and Museum, Palazzo Da Mula, Palazzo Trevisan, the toll office, the infant school) and nine works lettered on the plan: the glass and mosaic works of Franchetti, Salviati, Tommasi e Gelsomini and the Compagnia Venezia Murano, the bead works of Bigaglia, the Zecchin brothers, Barbon and Dal Mistro, and a sulphur mill. It colours built land and draws gardens and vineyards over much of the north and east of the island. The named firms date it to about 1870–1890; the holder and print date are not given. It is the best picture of built against open land between 1846 and 1913, at B, and can be fitted to the canals if a full-resolution copy is found. Reuse: cleared for the photograph.

**Zanetti, *Il Museo civico-vetrario di Murano* (1881).** [Internet Archive](https://archive.org/details/ilmuseocivicovet00zane). Holder: Internet Archive (Getty copy). It reprints the 1861 pamphlet above (pp. 147 ff.) and lists the museum's drawings of buildings “nella massima parte demoliti”: the palaces Pretorio, Giustinian, Cappello, of Caterina Cornaro, Grimani and Pisani, and the churches of Santo Stefano, San Giovanni Battista dei Battuti, San Mattia, San Cipriano, San Martino and Santa Chiara (“ora ad uso di vetraria”). Still standing: the Municipio, Da Mula, Santi Maria e Donato and San Michele. Reuse: unverified.

**Baedeker, *Italy*, part I: *Northern Italy*, 7th edition (1886), Murano.** [p. 283](https://archive.org/details/italy01karl/page/n394/mode/1up). The same volume as the city's registered plan. Murano has 3,900 inhabitants. It names Santi Maria e Donato, San Pietro Martire (“a simple and spacious basilica of 1509”), Santa Maria degli Angeli, the Museo Civico “in the Municipio” and the glassworks. A dated description for c. 1886, no positions. Reuse: unverified.

The [Naya photograph of the Santi Maria e Donato apse](https://commons.wikimedia.org/wiki/File:Naya,_Carlo_(1816-1882)_-_n._216_-_Murano_-_Abside_S._Donato_-_1880s.jpg), already registered, shows the apse after the restoration.

### 1913

**Rahtgens, *S. Donato zu Murano und ähnliche venezianische Bauten* (1903).** [Internet Archive](https://archive.org/details/sdonatozumurano00rahtgoog). Holder: Internet Archive (Harvard copy). Berlin: Wasmuth. A measured study of Santi Maria e Donato with a site plan at 1:1000 (fig. 1), a plan at 1:250 (fig. 3) and copies of the 1862 survey of the church before restoration (figs. 3a–8a), made from the restoration files in the Ufficio del Genio Civile. The bell tower stands a few metres from the church's south-west corner, set askew to its axis, and is about 45 m high (p. 92). Its first record is a repair of 1536; a clock was fitted in 1673, the stairs were renewed in 1719, and in 1837 it was repaired and given a new roof. The restoration of 1858–1873 left it untouched. The old baptistery west of the church was pulled down in 1719 for building stone. The Cappella Filomena was added in 1838. The church was surveyed by Forcellini in 1862, the works were let on 17 February 1866 and the east front was taken in hand in 1868 (pp. 12–13). This is the measured source for the detailed site from 1846 to Today: plan and principal dimensions at A, the bell tower's height at B. Reuse: unverified.

**Monumente, “Italiensehnsucht in Stein” (2015).** [Article](https://www.monumente-online.de/de/ausgaben/2015/2/italiensehnsucht-in-stein.php). Julia Ricker, *Monumente*, April 2015. Friedrich Wilhelm of Prussia bought the apse mosaic of San Cipriano “bei Venedig” in 1834, from a church “zum Abbruch bestimmt”, and set it in the Friedenskirche at Potsdam. With Moschini (seminary gone in 1817) and Zanetti (church gone by 1861) it brackets San Cipriano's demolition at 1834–1861. Reuse: unverified.

The c. 1886 plan and Baedeker (1886) are the nearest sources to 1913 found. No dated plan or photograph of Murano in 1913 was found. The IGM 1:25,000 sheet that covers Murano was not identified.

### Between 1913 and 1997

**IUAV aerial frame, RAF, 4 September 1944.** [Frame record](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/4850?f=pjson). Frame 1943raf_029_4247-157768, paper print. No preview is online. It is the earliest vertical photograph found that covers central Murano, and the frame to order to date the Sacche. Reuse: unverified.

**IUAV aerial frame, GAI, 14 October 1955.** [Frame record](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/11823?f=pjson). Frame 1954gai_08_11374. In the preview, an embanked enclosure north of Murano is partly filled, and the large Sacca San Mattia of the 1990s does not yet exist. Built ground appears west of the Canale di Serenella, but the preview is too small to draw Sacca Serenella's outline. B for San Mattia's extent in 1955; the full frame is needed for Serenella. Reuse: unverified.

**Insula, “Infrastrutturazione di Sacca Serenella” (2004).** [PDF](https://www.insula.it/images/pdf/resource/_imgpdf/1214.pdf). Bruno Cassetti, Luigi Zeno and Matteo Negro, *Insula Quaderni*, pp. 37–40. Sacca Serenella is recent made ground, begun between the two World Wars as a dump, and later used for glass and boat workshops built “senza controlli edilizio-urbanistici”. It covers about 10 ha. The productive-settlements plan was approved in January 1996. A footbridge of one 30 m span, 4.6 m wide, from Calle Ramo San Cipriano to the Sacca was already finished when the article was written; the projects for the rest were approved in 2002 and 2003. Dates at C (secondary, no survey). Reuse: unverified.

### 1997

**IUAV aerial frame, 29 April 1994.** [Frame record](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/72419?f=pjson). Frame 1994venezia_07_246, Comune di Venezia flight, print. The preview already shows Sacca San Mattia as a large fill north of the island, so the fill's extension is dated by April 1994. With the already registered [frame 72525](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/72525?f=pjson) of the same day, it covers Murano three years before the edition. Reuse: unverified.

**IUAV aerial frame, 31 August 1999.** [Frame record](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/86728?f=pjson). Frame 1999venetocent_42_1210, Regione Veneto flight, print and digital. The preview shows the whole group: Murano, Sacca Serenella, and Sacca San Mattia as a large open fill to the north. With the 1994 frames it brackets 17 September 1997. B for which buildings stood; A once a frame is orthorectified. Reuse: unverified.

**National orthophoto, black and white (layer “1994”), over Murano.** [WMS request](http://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&version=1.1.1&srs=EPSG%3A4326&bbox=12.343000%2C45.450500%2C12.365000%2C45.463500&width=1200&height=1000&format=image%2Fpng&styles=&request=GetMap&layers=OI.ORTOIMMAGINI.1994.32). An orthorectified image of the whole group, usable at once. It shows Sacca Serenella built over, and Sacca San Mattia open, crossed by tracks, with a sports ground on its south side. The directory records this layer as flown in August 1996 over the city; the flight-date query over Murano failed with a server error, so the date here is not confirmed. If it holds, this is the best single source for 1997: which buildings stood, at A. Reuse: unverified.

**CTR 1:5000 sheet index over Murano.** [WFS request](https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=rv:c0101011_ctr5000&bbox=45.4505,12.3430,45.4635,12.3650,urn:ogc:def:crs:EPSG::4326&outputFormat=application/json&count=2000). Murano lies on one element, 128093 “Murano”, updated in 1994. That sheet is the measured survey nearest 1997: footprints at A. The sheet itself was not downloaded. Reuse: cleared (IODL 2.0, as the regional layers).

The [Landsat scene of 17 September 1997](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LT05_L2SP_191029_19970917_02_T1), already registered, gives the shoreline of the Sacche at 30 m on the edition's date.

### Today

**Edifici del Veneto over Murano.** [WFS request](https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=rv:edifici_veneto_feb2022&bbox=45.4505,12.3430,45.4635,12.3650,urn:ogc:def:crs:EPSG::4326&outputFormat=application/json&count=2000). 1,520 building outlines in the box, all with `anno_agg` 2010-01-01 and `scril` 5k, with type and use codes and no height field. Footprints at A for Today, checked against OpenStreetMap. Licence and credit as in the [layer's metadata](https://idt2.regione.veneto.it/geoportal/catalog/search/resource/details.page?uuid=r_veneto:edifici_veneto). Reuse: cleared.

**LiDAR DTM tile index over Murano.** [WFS request](https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=rv:c0101071_lidar5m&bbox=45.4505,12.3430,45.4635,12.3650,urn:ogc:def:crs:EPSG::4326&outputFormat=application/json&count=2000). Four 5 m DTM tiles cover the box (12_2K_3216, 3217, 3293 and 3294). They give ground relief, not building heights. Whether a surface model with buildings covers Murano is still the question in [human-only action 28](../../../docs/human-actions.md#actions). Reuse: cleared.

OpenStreetMap ways for the standing landmarks are listed by id in the event list. [OpenStreetMap copyright](https://www.openstreetmap.org/copyright)

### Landmarks, all editions

**Museo del Vetro, *Dossier* (2021).** [PDF](https://www.visitmuve.it/wp-content/uploads/2025/10/DOWNLOADS-Dossier-Museo-del-Vetro-ITA-luglio-2021.pdf). Fondazione Musei Civici di Venezia. Palazzo Giustinian began as a Gothic house. In 1689 Bishop Marco Giustinian of Torcello moved his seat there, bought it for the diocese and had it rebuilt to Antonio Gaspari's design. It passed to the Patriarchate when the diocese was suppressed in 1805, was sold to the Comune di Murano in 1840 as its town hall, and took the first museum room in 1861. Dates at C (institutional, secondary). Reuse: unverified.

**Regione Veneto, “Venezia, Isola di Murano, Faro”.** [BUR gallery record](https://bur.regione.veneto.it/BurvServices/pubblica/burvGalleryDettaglio.aspx?id=1057). Photograph by Mario Fletzer, *BUR* no. 8 of 21 January 2020. The Republic's lighthouse was of timber; an iron one was built in 1912; the present Istrian-stone tower dates from 1936. Its site changed with its material. Reuse: unverified.

**Italian Wikipedia.** Read 11 December 2026. Each is cited for its claims, with the conflicts noted in the event list. Reuse: CC BY-SA 4.0.

- [Faro di Murano](https://it.wikipedia.org/wiki/Faro_di_Murano): the iron tower of 1912 on piles, replaced by Mario Moro's stone tower, already working in 1934. The regional record says 1936.
- [Chiesa di San Pietro Martire](https://it.wikipedia.org/wiki/Chiesa_di_San_Pietro_Martire_(Venezia)): founded 1348, consecrated 1417, burnt 1474, rebuilt 1511, bell tower 1498–1502, closed 1806 and reopened as the parish church on 13 September 1813 after Santo Stefano was demolished. Elsewhere on the same page Santo Stefano is demolished in 1835. Baedeker gives the rebuilding as 1509.
- [Chiesa di Santa Maria degli Angeli (Murano)](https://it.wikipedia.org/wiki/Chiesa_di_Santa_Maria_degli_Angeli_(Murano)): a lead foundation plate dated 1495, reconsecration in 1529, a bell tower of the mid-sixteenth century, the monastery pulled down in 1832, the church closed in 1848 and reopened in 1863.
- [Palazzo da Mula](https://it.wikipedia.org/wiki/Palazzo_da_Mula): a twelfth-century house, given its Gothic loggia in the fourteenth century, bought by the Da Mula from the Diedo in 1621.
- [Murano](https://it.wikipedia.org/wiki/Murano): Sacca Serenella and Sacca San Mattia are made ground, and San Mattia is still being reclaimed; eighteen parishes, monasteries and convents before Napoleon, three working churches today; Santa Chiara sold in 1826 to the Fratelli Marietti for a bottle and sheet-glass works; the San Cipriano abbey and seminary destroyed in 1817.

## Dated events

[The event list](../../data/islands/murano-events.json) holds 37 events with their date ranges, positions, OpenStreetMap ids for standing buildings, sources and grades, and an `editions` table of the best built-extent source for each edition. In summary:

- **Medieval foundations.** Santo Stefano (early eleventh century), San Martino (by 1137), San Salvatore (by 1143), San Cipriano (1105–1109), Santa Maria degli Angeli (1187), San Mattia on its own islet (1220), San Pietro Martire (1348 to 1417) and San Nicolò della Torre, later Santa Chiara. All from Corner, at C.
- **c. 1500 rebuilding.** San Pietro Martire burnt in 1474 and was rebuilt by 1509–1511, its bell tower in 1498–1502. Santa Maria degli Angeli was rebuilt from 1495 and reconsecrated in 1529. Bordone counts 14 churches and 23 glass workshops.
- **Eighteenth century.** Palazzo Giustinian rebuilt for the bishops of Torcello after 1689. The San Donato baptistery pulled down in 1719.
- **Suppression and demolition, 1806–1861.** San Pietro Martire closed in 1806 and reopened as the parish in 1813. The seminary left San Cipriano in 1817; its mosaic was sold in 1834 and the church was gone by 1861. Santa Chiara became a glassworks in 1826. Santa Maria degli Angeli's monastery was pulled down in 1832–1834. San Giovanni dei Battuti stood in 1819 and was gone by 1861. San Bernardo, San Mattia, the San Salvatore district and the palaces Corner and Vendramin were gone by 1861. Santo Stefano's date is contested: 1813 or 1835.
- **Revival, 1840–1886.** Palazzo Giustinian became the town hall in 1840 and the museum in 1861. Santa Maria degli Angeli was restored in 1861–1863. The restoration of Santi Maria e Donato ran from 1858 to 1873. Bussolin names three hollow-glass works in 1847. A plan of about 1870–1890 letters four glass and mosaic works and four bead works.
- **Twentieth century.** The iron lighthouse of 1912 and the stone one of 1934–1936. Sacca Serenella made between the wars. Sacca San Mattia started as an enclosure before 1955 and was extended by April 1994. The bridge to Sacca Serenella between 1996 and 2004.

## What the evidence supports, by edition

- **c. 1200 and c. 1346.** Fra Paolino gives a canal settlement with houses along the banks and one church, at B for presence. Corner dates Santo Stefano, San Martino, San Salvatore, San Cipriano, Santa Maria degli Angeli, San Mattia and, in c. 1346, the start of San Pietro Martire, all at C. Settlement groups carried back from 1500, held to these churches and the canal.
- **1500.** Block groups fitted to the de' Barbari woodcut with held-out points, at B. Bordone confirms the Canal Grande, the two convents at its ends and the building rows. San Mattia is a separate islet. Neither Sacca exists. Glass workshops are counted (23) but not placed.
- **c. 1729.** The 1846 sheets carried back, adding the buildings demolished between 1806 and 1846 where their sites are known (San Cipriano, Santa Chiara as a convent, San Bernardo, San Mattia, San Giovanni dei Battuti, Santo Stefano, the Santa Maria degli Angeli monastery), at C. The Coronelli view, if its attribution holds, gives the bell towers of San Bernardo and San Cipriano at B. The Napoleonic sheets of 1807–1816 would lift this to A.
- **1846.** The Austrian sheets of group 11, with the 1841 corrections, fitted locally: footprints at A, heights at C. Some sites were already empty: the Santa Maria degli Angeli monastery went in 1832–1834, and San Cipriano's church was marked for demolition in 1834. Whether San Cipriano, San Bernardo, San Mattia, San Giovanni dei Battuti and Santo Stefano still stood in 1846 is for the sheets to show. Bussolin names three hollow-glass works and no working mirror works.
- **c. 1863.** 1846 minus what Zanetti lists as gone by 1861, plus the Ballarin bead works at San Giovanni dei Battuti, at B for presence and C for form. Santa Maria degli Angeli and Santi Maria e Donato are both under restoration.
- **c. 1886.** The 1:5000 plan gives built land, gardens and named works at B once its holder's copy is found. Baedeker confirms the churches and the museum. The San Donato restoration is complete.
- **1913.** c. 1886 carried forward with the iron lighthouse of 1912. Rahtgens gives the San Donato site plan and bell tower at A and B. No other dated source for 1913 was found, so ordinary building stays at C.
- **1997.** The orthophoto (layer “1994”, recorded as flown in 1996) and the 1994 CTR sheet 128093 give footprints at A. The 1994 and 1999 frames bracket the edition. Sacca Serenella is built over and Sacca San Mattia is a large open fill. The bridge to Sacca Serenella is probably not yet built (C).
- **Today.** Regional outlines and OpenStreetMap at A. Heights wait on a surface model.

## New open questions

Recorded in [the gap file](../../directory/gaps/islands-murano.json).

- `islands-murano-napoleonic-sheets`. The Napoleonic sheets of the Murano commune, the best source for c. 1729, can be seen only in the ASVe reading room.
- `islands-murano-santo-stefano-demolition`. Santo Stefano is demolished in 1813 or in 1835 depending on the source, and was gone by 1861. Its site, and what stands on it, need a dated record.
- `islands-murano-sacche-dates`. Neither Sacca has a dated fill record. Sacca Serenella is dated only to “between the wars”, and San Mattia only by the frames of 1955 and April 1994.
- `islands-murano-commons-plans-holders`. Four of the plans and views used here are known only from Commons photographs with no holder: the 1:5000 plan, the Coronelli and “aux Venitiens” views and the Forlani detail.
- `islands-murano-zanetti-guide-1866`. Zanetti's 1866 guide is the fullest description of c. 1863 and could not be read.
- `islands-murano-1913-source`. No dated plan or photograph of Murano for 1913 was found, and the IGM sheet is unidentified.
- `islands-murano-catalogo-records`. The heritage catalogue's Murano records could not be read.

## Not verified

- The Catalogo generale dei Beni Culturali holds Regione Veneto records for Murano buildings dated “ante 1809” and “ante 1841”, which suggests they were dated from the cadastres. A search listed four: CRV-A_0001471, 0001472, 0001540 and 0001610-2. The catalogue's anti-bot page and the national SPARQL endpoint refused automated access, so none was read and none is registered.
- Arcanum's MAPIRE lists a map “Murano (1830–1841)” beside the Second Military Survey of Lombardy–Venetia (1818–1829). Both pages refused automated access (HTTP 403). It may be a georeferenced copy of the Austrian sheets.
- A search summary dates Sacca San Mattia to 1930–1950 from an art project's text, and another dates the Sacca Serenella bridge works to June 1998 – May 1999 from a regional document. Neither was opened.
- A search summary says the Compagnia Venezia Murano was founded in 1866 and Salviati's works stood on the Rio dei Vetrai. Not traced to a dated record here.
- Moschini's *Guida per l'isola di Murano* (1808) is said to be digitised by the Staatsbibliothek zu Berlin; it was not found.
- The IUAV preview of the 1944 RAF frame is not online.
