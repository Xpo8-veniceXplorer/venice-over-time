# City cadastre, imagery and wall surveys

## Catasto urbano, immagini e rilievi delle murature

Checked 11 December 2026 · Verifica dell’11 dicembre 2026.

Source checks for the city cadastral, imagery and height questions, including the scope of the recorded clearance and the coverage of the public survey services.

Verifiche per le questioni sul catasto, sulle immagini e sulle altezze della città, compresi l’ambito del nulla osta registrato e la copertura dei servizi di rilievo pubblici.

## Reproducing the imagery and footprint queries

The imagery and footprint checks ran on 11 December 2026. On the Veneto regional WMS, `GetMap` used version `1.1.1`, layer `rv:ortofoto_agea_2024`, blank `styles`, `srs=EPSG:4326`, `bbox=12.333,45.435,12.341,45.441`, `width=1024`, `height=768` and `format=image/jpeg`. It returned HTTP 200 and a 265,795-byte JPEG. With the same map parameters, `GetFeatureInfo` used `query_layers=rv:ortofoto_agea_2024`, `info_format=text/plain`, `x=512` and `y=384`. It reported the overview raster and bands 169/143/143/255 at the point. An independent check by the research coordinator on the same date used WMS `1.3.0`, `crs=EPSG:4326`, latitude-first `bbox=45.4340,12.3370,45.4350,12.3385`, a 128 × 128 image and `format=image/png`. It returned HTTP 200, with a valid PNG signature, a 128 × 128 IHDR and 38,316 bytes. Neither response supplied the flight date, reuse terms or a citywide sample. [Veneto capabilities](https://idt2-geoserver.regione.veneto.it/geoserver/rv/wms?service=WMS&request=GetCapabilities)

Le verifiche delle immagini e delle impronte risalgono all’11 dicembre 2026. Il `GetMap` WMS regionale 1.1.1 con strato `rv:ortofoto_agea_2024`, riquadro longitudine-latitudine 12,333/45,435/12,341/45,441 e 1.024 × 768 pixel ha restituito un JPEG di 265.795 byte. Al centro, `GetFeatureInfo` ha dato solo i valori 169/143/143/255 dello strato di sintesi. Una verifica indipendente del coordinatore della ricerca con WMS 1.3.0, ordine latitudine-longitudine e riquadro sopra indicato ha dato HTTP 200, un PNG di 38.316 byte con firma valida e dimensioni IHDR di 128 × 128 pixel. Le risposte non forniscono la data di volo, le condizioni di riuso o un campionamento urbano completo.

The IUAV CIRCE footprint layer `foto_aeree_vista/FeatureServer/1` was rechecked on 11 December 2026. Use `f=json`, `geometryType=esriGeometryEnvelope`, `inSR=4326`, `spatialRel=esriSpatialRelIntersects`, `outFields=OBJECTID,ID_FOTOG,VOLO,DATA_FOTO,DISPONIB,URL` and `returnGeometry=false`. In each envelope both `where=anno_principale IN ('1996','1997')` and `where=DATA_FOTO LIKE '%1996%' OR DATA_FOTO LIKE '%1997%'` gave zero rows. The counts below use `where=VOLO IN ('1994venezia','1999venetocent')`. They count index rows, which can repeat a photograph. The original northern envelope stopped west of Santa Cristina. The expanded envelope and the Santa Cristina overlap query include its anchor at 12.45402 E, 45.50882 N. [IUAV footprint layer](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1)

Lo strato delle impronte IUAV CIRCE è stato verificato di nuovo l’11 dicembre 2026. In ciascun inviluppo l’intersezione spaziale ha dato zero righe sia con il filtro sugli anni principali 1996 o 1997 sia con il filtro testuale sulle date dei fotogrammi. I risultati in tabella contano le righe d’indice per i codici dei voli del 1994 e del 1999. Più righe possono riferirsi alla stessa fotografia. L’inviluppo settentrionale originario terminava a ovest di Santa Cristina. L’inviluppo ampliato e quello locale comprendono il suo punto a 12,45402 E, 45,50882 N.

| Area | `geometry` (W, S, E, N) | CIRCE 1994/1999 rows · Righe |
| --- | --- | ---: |
| City · Città | `12.306,45.420,12.374,45.454` | 48 |
| Lido | `12.318,45.344,12.391,45.434` | 69 |
| Northern, original · Settentrionale, originario | `12.393,45.477,12.447,45.513` | 48 |
| Northern, expanded · Settentrionale, ampliato | `12.393,45.477,12.462,45.513` | 50 |
| Santa Cristina | `12.451,45.507,12.457,45.512` | 6 (4 photographs · fotografie) |
| Murano | `12.329,45.447,12.373,45.468` | 37 |

Earlier MASE date-layer requests returned database errors. The repeat on 11 December 2026 used WMS 1.3.0 `GetFeatureInfo`, `CRS=EPSG:4326`, `LAYERS=OI.DATEVOLO.1994`, `QUERY_LAYERS=OI.DATEVOLO.1994`, `STYLES=`, `FORMAT=image/png`, and `INFO_FORMAT=text/plain`. Each `BBOX` extended 0.0005° from the sample centre in latitude-first order (S,W,N,E), with `WIDTH=101`, `HEIGHT=101`, `I=50` and `J=50`. All 13 point queries returned `fonte=AIMA` and `data=8/1996`. The responses place the sampled exposures before 17 September 1997. The national series spans 1994–1998 and the point records give neither a day of exposure nor image reuse terms. [MASE WMS capabilities](https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0) · [Murano sample request](https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&CRS=EPSG%3A4326&BBOX=45.45550%2C12.35450%2C45.45650%2C12.35550&WIDTH=101&HEIGHT=101&I=50&J=50&STYLES=&FORMAT=image%2Fpng&LAYERS=OI.DATEVOLO.1994&QUERY_LAYERS=OI.DATEVOLO.1994&INFO_FORMAT=text%2Fplain)

Dopo i precedenti errori dello strato MASE, la nuova interrogazione dell’11 dicembre 2026 ha dato `fonte=AIMA` e `data=8/1996` in tutti i 13 punti qui elencati. Le riprese campionate precedono il 17 settembre 1997. La serie nazionale copre gli anni 1994–1998. Le risposte puntuali non danno giorno di ripresa o condizioni di riuso e la copertura completa richiede il quadro di volo o le impronte dei fotogrammi.

| AIMA `nome` (object ID) | Sample centres · Centri dei campioni (longitude, latitude) |
| --- | --- |
| 128090w (5374) | Murano (12.35500, 45.45600), Serenella (12.33900, 45.45300), San Mattia (12.34600, 45.45900), Mazzorbo (12.40579, 45.48397) |
| 128100w (5365) | Burano (12.41600, 45.48600), Torcello (12.41932, 45.49833) |
| 128060w (5296) | Sant’Ariano (12.43673, 45.50298), La Cura (12.44251, 45.50540), Santa Cristina (12.45402, 45.50882) |
| 128130w (5440) | San Nicolò (12.38085, 45.42793), Santa Maria Elisabetta (12.36893, 45.41722) |
| 149010w (5504) | Malamocco (12.33831, 45.37245) |
| 148080w (5580) | Alberoni (12.31950, 45.34400) |

### `city-east-austrian-sheets-clearance`

**Advanced · Approfondita**

In human-only action 1, the owner reports having received permission for publishing city-sheet crops, control points and derived geometry with credit and without further reuse. The issued act, date, exact credit and permitted uses still need filing. Written confirmation for the island sheets remains open under action 30. The archive's published procedure says even fee-exempt open-access use is communicated by application and the archive sends a nulla osta.

Nell’azione umana 1 il proprietario riferisce di avere ricevuto il nulla osta per la pubblicazione di ritagli, punti di controllo e geometrie derivate dai fogli urbani, con credito e senza ulteriore riuso. Restano da depositare l’atto, la data, il credito esatto e gli usi autorizzati. La conferma scritta per i fogli insulari resta aperta nell’azione 30. La procedura pubblicata dall’archivio prevede la domanda anche per l’accesso aperto esente da canone e l’invio del nulla osta da parte dell’archivio.

**Next evidence** · File the issued reference, date, exact credit and any fee or restriction for each permitted city-sheet use under action 1. Confirm the agreement against the Dorsoduro IV and IX entries in rights item 5.

**Prossima prova** · Registrare nell’azione 1 gli estremi, la data, il credito esatto e gli eventuali canoni o vincoli per ogni uso dei fogli urbani. Confrontare l’atto con le voci Dorsoduro IV e IX al punto 5 dei diritti.

[Action 1](../../../docs/human-actions.md#actions) · [Archive terms](https://archiviodistatovenezia.it/servizi-al-pubblico/servizio-di-fotoriproduzione/uso-di-immagini-di-documenti/) · [Rights, item 5](../../../docs/rights.md#for-the-owner-to-check)

### `city-east-austrian-sheet-dates`

**Open · Aperta**

The ASVe catalogue describes series 006 as updated Napoleonic sheets with attachments and corrections. The referenced catalogue date bracket is 1838–1846; a copy, correction or activation date may differ from the date of the underlying survey. Human-only action 1 records a reply on use, with no schedule of individual survey dates.

Il catalogo ASVe descrive la serie 006 come fogli napoleonici aggiornati con allegati e rettifiche. L’intervallo di catalogo è 1838–1846; la data di copia, rettifica o attivazione può differire da quella del rilievo sottostante. L’azione umana 1 registra una risposta sugli usi, senza cronologia dei singoli rilievi.

**Next evidence** · Obtain the archive’s dating by sheet identifier for groups 0–7, distinguishing the underlying survey and every revision. Start with Cannaregio VIII, Dorsoduro IV and IX and the sheets used in the residual register.

**Prossima prova** · Acquisire dall’archivio le date per identificativo di foglio dei gruppi 0–7, distinguendo rilievo e rettifiche. Iniziare da Cannaregio VIII, Dorsoduro IV e IX e dai fogli usati nel registro dei residui.

[ASVe, series 006](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache) · [Sheet register](../city/austrian-cadastre-sheets.csv) · [Action 1](../../../docs/human-actions.md#actions)

### `city-east-servi-cut-rights`

**Advanced · Approfondita**

The geometry references in event `santa-maria-dei-servi-demolished` distinguish the 1808 EPFL outline from the cut positions set on Cannaregio VIII. CC BY 4.0 on the EPFL input covers the 1808 vector. The owner’s account of action 1 includes derived geometry generally; rights item 5 still asks explicitly how the apparently hybrid output is covered.

I riferimenti geometrici dell’evento `santa-maria-dei-servi-demolished` distinguono la sagoma EPFL del 1808 dalle posizioni di taglio stabilite sul foglio VIII di Cannaregio. La CC BY 4.0 dell’EPFL riguarda il vettore del 1808. L’annotazione del proprietario nell’azione 1 comprende genericamente le geometrie derivate; il punto 5 dei diritti chiede ancora espressamente come sia coperto questo risultato misto.

**Next evidence** · File the issued act under action 1 and verify whether its terms cover the Servi cut positions. Record the decision, permitted uses and exact credit in rights item 5.

**Prossima prova** · Depositare l’atto nell’azione 1 e verificare se le sue condizioni comprendono le posizioni di taglio dei Servi. Registrare la decisione, gli usi ammessi e il credito esatto al punto 5 dei diritti.

[Event register](../../data/period-city/events.json) · [Rights, item 5](../../../docs/rights.md#for-the-owner-to-check) · [EPFL release](https://doi.org/10.5281/zenodo.16761169)

### `city-east-1808-footprint-accuracy`

**Open · Aperta**

The EPFL data dictionary identifies water, road and building geometry classes, and geometry has a CRS84 longitude–latitude header. The project’s residual register conditions its house sample on at least 0.8 intersection over union with modern fabric and local agreement. This can omit both changed houses and large alignment errors. The article’s warning on bridges and banks therefore still applies independently of San Polo’s 2.75 m house P90.

Il dizionario dell’EPFL distingue geometrie di acqua, strade ed edifici e il file dichiara coordinate longitudine-latitudine CRS84. Il registro dei residui condiziona il campione abitativo a un’intersezione sull’unione di almeno 0,8 con il tessuto attuale e alla concordanza locale. Può così escludere edifici mutati e grandi errori di allineamento. L’avvertenza dell’articolo su ponti e sponde resta valida indipendentemente dal P90 di 2,75 m per le case di San Polo.

**Next evidence** · Select independent dated crossings and masonry corners on unaltered banks, including the maps’ edges, before measuring offsets. Publish area-stratified residuals with omissions, and request the authors’ fit points so shared controls can be excluded.

**Prossima prova** · Scegliere prima della misura attraversamenti datati e spigoli murari su sponde inalterate, anche ai bordi dei fogli. Pubblicare i residui per zona con le esclusioni e recuperare i punti di adattamento degli autori per escludere controlli in comune.

[Dataset article](https://doi.org/10.5334/johd.371) · [Residuals](../../data/survey-residuals.json) · [Sampling method](../city/cadastre.md#held-out-residuals-by-sheet)

### `city-east-austrian-sheet-registration`

**Open · Aperta**

The residual register gives nine city-sheet results. The seven later ARPAV comparisons held out points inside the convex hull of the outer controls, and the San Marco II pilot used a small patch around Rialto and San Salvador. San Marco IV has only four held-out observations. These are useful local comparisons and leave whole-sheet margins and the other 72 catalogue records untested.

Il registro dei residui contiene nove risultati per i fogli urbani. I sette confronti più recenti con ARPAV hanno escluso dall’adattamento punti interni all’inviluppo convesso dei controlli esterni; il pilota di San Marco II riguarda una piccola zona fra Rialto e San Salvador. San Marco IV ha quattro sole osservazioni indipendenti. Questi confronti locali lasciano non verificati i margini e gli altri 72 record.

**Next evidence** · After action 1 is filed, pick withheld features independently on both sides of each sheet margin and near the centre, including San Marco II and IV. Report coverage and P90 in the edition notes under the sheet IDs.

**Prossima prova** · Dopo l’archiviazione dell’azione 1, scegliere controlli indipendenti su entrambi i lati dei margini e vicino al centro, anche per San Marco II e IV. Riportare copertura e P90 nelle note di edizione sotto gli identificativi dei fogli.

[City sheets and residual method](../city/cadastre.md#held-out-residuals-by-sheet) · [Residuals](../../data/survey-residuals.json)

### `city-east-1808-austrian-reconciliation`

**Open · Aperta**

The local Campo San Stae comparison in the reconciliation note gives near-coincident court centres yet shows one EPFL building spanning a later parcel division. The public EPFL release separates aggregated, textual and geometry files and supplies no parcel-by-parcel crosswalk to the Austrian register. The earlier 70 of 15,246 screened EPFL buildings still delimit the sample.

Il confronto locale a campo San Stae nella nota di riconciliazione mostra centri delle corti quasi coincidenti ma un edificio EPFL che attraversa una divisione particellare successiva. Il rilascio pubblico EPFL distingue file aggregati, testuali e geometrici e non offre una corrispondenza particella per particella con il catasto austriaco. Il campione resta quello di 70 edifici EPFL esaminati su 15.246.

**Next evidence** · Extend the Santa Croce III comparison outward from EPFL parcel 10912 after filing the clearance. Log independently checked local registration error and each changed division, courtyard or loss under the corresponding parcel and sheet. Repeat for all sheets in use.

**Prossima prova** · Estendere il confronto sul foglio Santa Croce III a partire dalla particella EPFL 10912 dopo aver depositato il nulla osta. Registrare l’errore locale verificato su punti indipendenti e ogni divisione, corte o demolizione mutata sotto la particella e il foglio corrispondenti. Ripetere per tutti i fogli in uso.

[EPFL release](https://doi.org/10.5281/zenodo.16761169) · [Local comparison](../city/cadastre.md#santa-croce-iii-and-san-polo-ii-comparisons)

### `city-east-plan-survey-dates`

**Advanced · Approfondita**

The BPL scan commonwealth:ht250964g is revised to 1846 by inscription; its rail approach is absent, while Ettling commonwealth:0g359h94w draws the railway station. The Library of Congress c. 1886 Wagner & Debes plate ct000630 shows the harbour rail spur, and Baedeker’s 1913 folding plan shows additional railway geometry. These observations bound individual features; only the printing or revision of the sheets is dated.

La scansione BPL commonwealth:ht250964g reca l’aggiornamento al 1846; il raccordo ferroviario è assente, mentre Ettling commonwealth:0g359h94w disegna la stazione. La tavola Wagner & Debes ct000630 della Library of Congress, del 1886 circa, mostra il raccordo del porto e la pianta pieghevole Baedeker del 1913 altre linee ferroviarie. Le osservazioni delimitano i singoli elementi; le date dei fogli riguardano stampa o aggiornamento.

**Next evidence** · Find the source surveys or publisher’s revision registers for the four sheets. For the first comparison, check the Santa Lucia lines against the railway’s opening and yard plans separately from the 1846 city revision inscription.

**Prossima prova** · Individuare i rilievi di base o i registri di aggiornamento dell’editore per i quattro fogli. Iniziare dalle linee di Santa Lucia confrontandole con i piani di apertura ferroviaria e di scalo, separatamente dall’iscrizione della revisione urbana del 1846.

[BPL 1846](https://ark.digitalcommonwealth.org/ark:/50959/ht2509636) · [Ettling scan](https://iiif.digitalcommonwealth.org/iiif/2/commonwealth:0g359h94w/full/3200,/0/default.jpg) · [Wagner & Debes scan](https://tile.loc.gov/image-services/iiif/service:gmd:gmd6:g6714:g6714v:ct000630/full/2800,/0/default.jpg) · [Baedeker, 1913](https://commons.wikimedia.org/wiki/File:Venice_center_1913_map.jpg)

### `city-east-catastici-reuse`

**Open · Aperta**

GitHub’s public repository record gives a null licence for the standalone 1740 export. The main-branch contents list the two files named `1740_Catastici_2026-05-12` and README.md, with no separate licence file. The article’s availability statement and the earlier MIT-licensed software repository concern separately identified material. Zenodo’s CC BY 4.0 licence is explicit for the distinct 1808 release.

Il record pubblico del deposito GitHub non indica una licenza per l’esportazione autonoma del 1740. Il ramo principale elenca i due file denominati `1740_Catastici_2026-05-12` e README.md, senza un file di licenza separato. La dichiarazione di disponibilità dell’articolo e il precedente deposito software con licenza MIT riguardano materiali distinti. La licenza CC BY 4.0 di Zenodo è esplicita per il distinto rilascio del 1808.

**Next evidence** · File EPFL’s written terms covering the dated TSV and GeoJSON, parcel links, quotable transcriptions and derived data under action 24.

**Prossima prova** · Registrare nell’azione 24 le condizioni scritte EPFL per TSV e GeoJSON datati, collegamenti particellari, trascrizioni citabili e dati derivati.

[EPFL public repository](https://github.com/epfl-timemachine/venice-1740-landregister) · [Article](https://doi.org/10.1017/chr.2025.10014) · [1808 release](https://doi.org/10.5281/zenodo.16761169)

### `city-east-catastico-aligned-views`

**Open · Aperta**

Canaletto NG127 and the 1808 parcel 763 bracket the garden-side candidate at San Vidal. The gallery’s description names the house removed for the Cavalli garden, and the long cadastral frontage also contains space beyond the portion cut by the painting’s left edge. Present garden boundaries and the painting alone cannot identify an individual fiscal house or establish its roof pitch or rear boundary.

Canaletto NG127 e la particella 763 del 1808 circoscrivono il candidato sul lato del giardino a San Vidal. La scheda della galleria indica la casa eliminata per il giardino Cavalli e il fronte catastale lungo include altri spazi oltre il tratto troncato dal margine sinistro del quadro. I confini attuali del giardino e il solo dipinto non identificano la singola casa fiscale né ne danno pendenza del tetto o limite posteriore.

**Next evidence** · Read the original San Vidal Catastico declaration for abutters, then match it to the Cavalli garden acquisition or demolition plan and to geometry 13115. Confirm the terms before making the crosswalk public.

**Prossima prova** · Leggere la denuncia originale del Catastico di San Vidal per le coerenze, quindi collegarla al piano di acquisizione o demolizione per il giardino Cavalli e alla geometria 13115. Verificare le condizioni prima di rendere pubblico il collegamento.

[NG127 and parcel reading](../city/san-vidal-frontage-c1729.md) · [Catastici source method](../city/cadastre.md#catastici-of-1740)

### `city-east-plaster-finishes`

**Open · Aperta**

The Il Prato notice identifies ISBN 9788863364033. Squassina’s separate IUAV paper supplies material comparisons, including surviving red finish at San Polo 2356–2358; the local file also cites a Morosini Cavagnis jamb with marmorino on cocciopesto. The surviving layers lack an edition-specific sequence for each elevation.

La scheda Il Prato identifica l’ISBN 9788863364033. Il distinto contributo di Squassina presso IUAV offre confronti materiali, compreso il rivestimento rosso superstite a San Polo 2356–2358; il fascicolo locale cita anche uno stipite a marmorino su cocciopesto a Morosini Cavagnis. Manca una sequenza delle stratificazioni per edizione e prospetto.

**Next evidence** · Consult Doglioni, Scappin, Squassina and Trovò’s 2017 building sheets for those two addresses. Record façade, bay, layer, dating basis, documented colour and whether the coat was exposed at each target date.

**Prossima prova** · Consultare le schede edilizie di Doglioni, Scappin, Squassina e Trovò (2017) per i due indirizzi. Registrare prospetto, campata, strato, criterio di datazione, colore documentato ed esposizione a ciascuna data.

[Il Prato notice](https://ilprato.com/libro/conoscenza-e-restauro-intonaci-di-venezia/) · [Appearance evidence, item 3](../city/period-appearance.md#open-questions)

### `city-east-typology-plates`

**Open · Aperta**

SBN identifiers RAV0233192 and VEA0039294 distinguish Trincanato’s Venezia minore (1948) and Gianighian and Pavanini’s Dietro i palazzi (1984). The atlas’s present façade table describes classes such as casa a schiera and palazzetto without citing a measured plate/address pair. Bibliographic identification leaves this pairing open.

Gli identificativi SBN RAV0233192 e VEA0039294 distinguono Venezia minore (1948) di Trincanato e Dietro i palazzi (1984) di Gianighian e Pavanini. La tabella attuale dell’atlante descrive tipi quali casa a schiera e palazzetto senza associare tavole misurate a indirizzi. L’identificazione bibliografica lascia aperta questa corrispondenza.

**Next evidence** · Read the copy of each edition with its plates and indices. Start with any plate naming a sestiere number in the drawn housing samples and match the surveyed section, façade and survey date to that traced footprint.

**Prossima prova** · Consultare un esemplare di ciascuna edizione con tavole e indici. Iniziare da una tavola con numerazione di sestiere presente nei campioni di case disegnati e abbinare sezione, prospetto e data del rilievo alla sagoma.

[Trincanato, SBN](https://opac.sbn.it/bid/RAV0233192) · [Gianighian and Pavanini, SBN](https://opac.sbn.it/bid/VEA0039294) · [Façade types](../city/period-appearance.md#façade-types-for-ordinary-walls)

### `city-east-display-views`

**Open · Aperta**

The Accademia’s image request includes digital publication. Wallace’s policy treats qualifying low-resolution non-commercial use under CC BY-NC-ND 4.0, whose section 2(a)(1)(B) allows producing but bars sharing adapted material. That category still requires eligible image files and does not answer the separate crop request. The NGA’s CC0 Berardi Redentore is a viable different object and provides no permission for the requested works.

La richiesta d’uso delle immagini dell’Accademia comprende la pubblicazione digitale. La Wallace Collection tratta gli usi non commerciali a bassa risoluzione che soddisfano le condizioni sotto CC BY-NC-ND 4.0, la cui sezione 2(a)(1)(B) permette di produrre ma vieta di condividere materiale elaborato. La categoria richiede comunque copie ammesse e lascia distinta la richiesta per i ritagli. Il Redentore di Berardi in CC0 alla NGA è un’opera diversa e non autorizza quelle in esame.

**Next evidence** · Obtain item-specific written terms for an unaltered thumbnail and a crop for Accademia 566/567, RCIN 400519, Philadelphia 1404, NG938, P511 and Bodley 264 fol. 218r, with the permitted file, size and credit. Record each under action 17.

**Prossima prova** · Acquisire condizioni scritte per miniatura integrale e ritaglio di Accademia 566/567, RCIN 400519, Philadelphia 1404, NG938, P511 e Bodley 264 c. 218r, con file ammesso, dimensione e credito. Registrare ogni risposta nell’azione 17.

[Accademia terms](https://www.gallerieaccademia.it/collezioni/richiesta-uso-immagini/) · [Wallace terms](https://www.wallacecollection.org/copyright-and-images/) · [Licence text](https://creativecommons.org/licenses/by-nc-nd/4.0/legalcode.en) · [Object list and alternatives](../city/period-appearance.md#open-questions)

### `city-east-1997-aerial-frames`

**Advanced · Approfondita**

All 17 inconclusive roofs have August 1996 and 9 July 1998 observations and fall within the 1999 frames 45_1284 and 45_1285. Three photographs from 1997 failed to identify the disputed roof parts. The city-envelope queries in the public IUAV layer returned zero rows under both 1996–1997 date filters described above. Its 86991–86993 identify three colour frames from 31 August 1999. The online request for 45_1285 expressly limits email addresses to iuav.it and the 636 × 600 preview can show the townscape but not settle the 17 roofs. The Region’s IODL statement covers its own 1978–2013 JPEGs; the specific holder’s full-resolution files still need confirmation.

Tutti i 17 tetti incerti hanno riscontri dell’agosto 1996 e del 9 luglio 1998 e ricadono nei fotogrammi del 1999 45_1284 e 45_1285. Tre fotografie del 1997 non consentono di identificare le parti controverse. Nell’inviluppo urbano lo strato pubblico IUAV dà zero righe con entrambi i filtri 1996–1997 descritti sopra. I record 86991–86993 identificano tre fotogrammi a colori del 31 agosto 1999. La richiesta online del 45_1285 ammette espressamente solo indirizzi iuav.it e l’anteprima da 636 × 600 mostra l’insieme urbano senza risolvere i 17 tetti. La dichiarazione IODL della Regione riguarda i propri JPEG del 1978–2013; la copertura per i file integrali specifici va confermata.

**Next evidence** · Obtain colour originals 45_1284–1286 under action 15, with the frame-specific reuse terms, and inspect the 17 listed roof locations. Seek elevation photographs for storey checks.

**Prossima prova** · Acquisire gli originali a colori 45_1284–1286 nell’azione 15 con le condizioni specifiche di riuso ed esaminare le 17 posizioni dei tetti. Cercare fotografie dei prospetti per verificare i piani.

[IUAV frame layer](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1) · [Central original request](https://circe.iuav.it/scarica/wm/scaricaimg.php?app=faven&ci=1999venetocent_45_1285.jpg) · [Regional terms](https://idt2.regione.veneto.it/portfolio/aereofototeca/) · [Roof locations](../../data/period-city/1997-aerial-checks.json)

### `city-east-orthophoto-outlines-rights`

**Open · Aperta**

The western AIMA ISO record specifies source credit and the WMS as distribution. The MASE legal notice’s CC BY 4.0 download provision is tied to datasets supplied via its download service. The 2012 comparison uses a different AGEA product. The recorded point dates identify aerial material and supply no written terms for distributing the twelve study outlines.

Il record ISO occidentale AIMA prescrive il credito alla fonte e indica il WMS per la distribuzione. La previsione di scaricamento CC BY 4.0 delle note legali MASE riguarda i dati forniti tramite il servizio di download. Il confronto del 2012 usa un diverso prodotto AGEA. Le date ai punti identificano le riprese ma non danno condizioni scritte per distribuire le dodici sagome di studio.

**Next evidence** · Obtain and file the ministry’s answer under action 16 for traced vector outlines from AIMA frames 127160w/128130w and the May 2012 AGEA layer, including the attribution to place on the data.

**Prossima prova** · Acquisire e registrare nell’azione 16 la risposta ministeriale per contorni vettoriali ricavati dai fotogrammi AIMA 127160w/128130w e dallo strato AGEA del maggio 2012, con l’attribuzione da apporre ai dati.

[MASE legal notice](https://gn.mase.gov.it/portale/note-legali) · [Products and dates](../city/city-survey-evidence.md#1997) · [Action 16](../../../docs/human-actions.md#actions)

### `city-east-today-roof-palette`

**Advanced · Approfondita**

The Veneto WMS now lists ortofoto_agea_2024 with its full and overview layers. A GetMap at 12.333–12.341 E, 45.435–45.441 N returned a 1,024 × 768 JPEG. GetFeatureInfo there returned RGB and alpha on the overview, with no capture date or licence. The tested roof window confirms access and leaves the palette sample and flight-level rights open.

Il WMS del Veneto elenca ora ortofoto_agea_2024 con gli strati integrale e di sintesi. Un GetMap a 12,333–12,341 E, 45,435–45,441 N ha restituito un JPEG di 1.024 × 768. GetFeatureInfo nello stesso punto ha dato RGB e alfa sullo strato di sintesi, senza data di ripresa o licenza. La finestra verifica l’accesso; restano il campionamento dei tetti e i diritti delle riprese.

AGEA’s national record lists Veneto among six regions with 20 cm imagery acquired in 2024. Its image catalogue returned primary tile 128134, object 7319, for the point 12.33775 E, 45.43450 N in the second test window (EPSG:4326, spatial intersection, category 1). The tile record gives a 0.20 m pixel size. Its Esri creation, synchronization and modification timestamps describe catalogue management. An exposure index is still needed to date the imagery at this point and across the city. The link between the regional mosaic and the national tile, and the terms for publishing palette derivatives, also need documentation.

La scheda nazionale AGEA comprende il Veneto fra le sei regioni con immagini a 20 cm acquisite nel 2024. Nel catalogo del mosaico, la query puntuale a 12,33775 E, 45,43450 N nella seconda finestra di prova (EPSG:4326, intersezione spaziale, categoria 1) restituisce la tessera primaria 128134, oggetto 7319. La scheda indica un pixel di 0,20 m. Le date Esri di creazione, sincronizzazione e modifica riguardano la gestione del catalogo. Per datare le riprese al punto e nel resto della città occorre il quadro dei fotogrammi. Restano da documentare la corrispondenza tra mosaico regionale e tessera nazionale e le condizioni per pubblicare le tavolozze derivate. [RNDT / AGEA](https://data.europa.eu/api/hub/search/datasets/agea-oi-ortoimmagini-m006) · [Tile 128134 / Tessera 128134](https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2024/ImageServer/7319?f=pjson) · [Item metadata / Metadati](https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2024/ImageServer/7319/info/metadata)

**Next evidence** · Find the regional AGEA 2024 flight index and data-specific terms, then sample the full-resolution layer against the Today roof masks using period-palettes.py. File its date range, output and provenance in the bake wave.

**Prossima prova** · Individuare l’indice di volo AGEA 2024 e le condizioni specifiche regionali, poi campionare lo strato integrale con le maschere dei tetti attuali tramite period-palettes.py. Registrare intervallo di ripresa, risultati e provenienza nella ricostruzione.

[Veneto WMS capabilities](https://idt2-geoserver.regione.veneto.it/geoserver/rv/wms?service=WMS&request=GetCapabilities) · [Palette script](../../../scripts/period-palettes.py) · [Action 27](../../../docs/human-actions.md#actions)

### `city-east-lidar-cells`

**Open · Aperta**

The PST verification distinguishes the February 2008 2 m coast campaign from the 1 m river campaigns. The atlas’s blank-contract coastal cell C45421232_0202 returned empty TIFFs in the earlier download probe, whereas the neighbouring contract 140 C45421236_0202 produces paired cells beyond the sampled eaves. The PST distribution licence identifies supplied data and says nothing about a missing tile or its datum.

La verifica PST distingue la campagna costiera a 2 m del febbraio 2008 dalle campagne fluviali a 1 m. La cella costiera senza contratto C45421232_0202 del precedente tentativo ha dato TIFF vuoti; la vicina C45421236_0202 del contratto 140 dà celle abbinate fuori dalle gronde campionate. La licenza PST riguarda i dati forniti e non indica quota o esistenza della tessera mancante.

**Next evidence** · Get a survey-coverage determination and the original paired DSM and DTM for C45421232_0202 and the other blank cells, with acquisition and vertical reference metadata under action 28.

**Prossima prova** · Ottenere conferma della copertura e DSM e DTM originali abbinati per C45421232_0202 e le altre celle senza contratto, con metadati di acquisizione e riferimento altimetrico nell’azione 28.

[PST distribution](https://gn.mase.gov.it/portale/distribuzione-dati-pst) · [Probe](../city/veneto-lidar-verification.md) · [Action 28](../../../docs/human-actions.md#actions)

### `city-east-ctrn-dates-datum`

**Advanced · Approfondita**

The pinned ARPAV feature collection has 30,832 records. Of their data_ini values, 30,772 fall in May 2020; the remainder span September 2020 to September 2026. For example, feature 2726822 records piede 0.23, gronda 3.84 and altezza 3.61 but has no acquisition-date or datum field. The GeoNode host reset the HTTP connection; the Regione building footprints are a separate layer.

La raccolta ARPAV fissata contiene 30.832 record. Di questi 30.772 hanno data_ini nel maggio 2020; gli altri vanno dal settembre 2020 al settembre 2026. Ad esempio l’elemento 2726822 riporta piede 0,23, gronda 3,84 e altezza 3,61 senza campi per data di acquisizione o datum. L’host GeoNode ha resettato la connessione HTTP; le sagome edilizie della Regione sono uno strato distinto.

**Next evidence** · Obtain ARPAV’s feature-level flight or ground-survey dates and the vertical reference or transformation specification keyed by idedi, starting at the two bridge pilots and the later data_ini groups.

**Prossima prova** · Ottenere da ARPAV le date di volo o rilievo e il riferimento altimetrico o la trasformazione per idedi, iniziando dai due ponti pilota e dai gruppi con data_ini più recente.

[ARPAV record](https://gaia.arpa.veneto.it/layers/geonode:v_edifici) · [Extraction and survey description](../city/city-survey-evidence.md) · [Snapshot](../../data/ctrn-venice.json.gz)

### `city-east-ctrn-outlines`

**Open · Aperta**

The ARPAV GeoNode layer and its GeoServer WFS GetCapabilities reset the connection. Feature 2726822 in the pinned WMS extraction has only two distinct coordinate pairs; retransmitting that ring cannot recover the original building unit. The Regione Edifici geometries concern whole mapped footprints and lack the matching volume-unit identifiers.

Lo strato GeoNode ARPAV e il GetCapabilities WFS di GeoServer hanno resettato la connessione. L’elemento 2726822 dell’estrazione WMS fissata contiene due sole coppie di coordinate distinte; ritrasmettere l’anello non recupera l’unità volumetrica originale. Le geometrie Edifici della Regione riguardano sagome intere e non hanno gli identificativi corrispondenti.

**Next evidence** · Acquire either an ARPAV WFS export or the source volume polygons by idedi. Validate original rings and join them to the 30,832 eaves records before retesting unmatched or multiply matched walls.

**Prossima prova** · Acquisire un’esportazione WFS ARPAV o i poligoni sorgente delle unità volumetriche per idedi. Verificare gli anelli originali e associarli ai 30.832 record di gronda prima di ricontrollare muri senza abbinamento o con più candidati.

[ARPAV layer](https://gaia.arpa.veneto.it/layers/geonode:v_edifici) · [Reacquisition and alternative layer](../city/city-survey-evidence.md)

### `city-east-sampled-wall-heights`

**Open · Aperta**

The 10 December sample has 233 of 322 matched eaves in 1997 and 585 of 662 Today. The other 89 walls in 1997 and 77 Today publish height at C. Across those 166 cases, 100 lack a usable nearby record, 50 have a nearby unattached record, 10 tall parts keep their tag, two are kept walls, three have records of their own and one 1997 wall follows an inconclusive aerial check. The existing bridge-pilot orthophotos document persistent roof blocks. The wall elevations and the rule for tall parts still need evidence.

Nel campione del 10 dicembre le gronde abbinate sono 233 su 322 nel 1997 e 585 su 662 in Oggi. Gli altri 89 muri nel 1997 e 77 in Oggi pubblicano l’altezza al grado C. Dei 166 casi, 100 non hanno un record vicino utilizzabile, 50 hanno un record vicino non associato, 10 parti alte conservano l’attributo, due sono muri conservati, tre hanno record propri e un muro del 1997 segue una verifica aerea non risolutiva. Le ortofoto già esaminate presso i due ponti pilota documentano blocchi di tetti persistenti. Restano da verificare le quote dei muri e la regola per le parti alte.

**Next evidence** · Pair the 1997 sampled wall anchors with dated elevations to test persistence. Review the non-tower parts tagged at least 20 m with the San Marco review and retest the 50 unattached nearby survey records with full polygons.

**Prossima prova** · Abbinare gli ancoraggi campionati del 1997 a prospetti datati per verificare la permanenza. Esaminare con la revisione di San Marco le parti alte almeno 20 m che non sono torri e ricontrollare i 50 record vicini non attribuiti con poligoni integri.

[Sample and attachment rules](../city/city-survey-evidence.md#sampled-wall-heights) · [Flight dates](../../data/venice-aerial-dates.json) · [Height code](../../../scripts/period_city/modern.py)

### `city-east-carried-back-heights`

**Advanced · Approfondita**

The research note records the I10 bake’s three adjustments for Minotto/Barbarigo, Bembo and the Giudecca stretch west of the Redentore, and the I11 bake’s separate Dolfin Manin adjustment. This supersedes the directory’s older claim that all three corrections await a bake. The 10 December check still has only eleven photographic wall matches dated before the next edition, including one on Giudecca and none in Cannaregio or Santa Croce.

La nota di ricerca registra le tre correzioni recepite nella ricostruzione I10 per Minotto/Barbarigo, Bembo e la Giudecca a ovest del Redentore, e la distinta correzione Dolfin Manin in I11. Ciò supera l’indicazione precedente secondo cui tutte e tre attendevano la ricostruzione. La verifica del 10 dicembre conta ancora soltanto undici muri con fotografia anteriore all’edizione successiva, uno alla Giudecca e nessuno in Cannaregio o Santa Croce.

**Next evidence** · Use dated photographic views of the 102 registered candidates to reach 30 walls across the seven areas, at least two on Giudecca. Compare within one storey, log each match and apply any additional failures in a coordinated bake.

**Prossima prova** · Usare fotografie datate dei 102 candidati registrati per raggiungere 30 muri nelle sette aree, almeno due alla Giudecca. Confrontare entro un piano, documentare ogni corrispondenza e applicare le nuove correzioni in una ricostruzione coordinata.

[Comparison method and corrections](../city/city-survey-evidence.md#carried-back-heights-against-dated-views) · [Candidates and checks](../../data/carried-back-height-checks.json) · [Overrides](../../data/period-city/height-overrides.json)
