# Burano–Torcello source register, 1500 to Today

This register collects the evidence for drawing Burano, Mazzorbo, Mazzorbetto, Torcello, San Francesco del Deserto and the small islands around them in 3D: Madonna del Monte, San Giacomo in Paludo, Crevan, Sant'Ariano, La Cura and Santa Cristina. It covers the `burano-torcello` area–editions 1500, c. 1729, 1846, c. 1863, c. 1886, 1913, 1997 and Today, and adds what is new for `northern-lagoon/c1200` and `northern-lagoon/c1346`. It changes no data and no scene. The dated events are in [the event list](../../data/islands/burano-torcello-events.json). [Islands plan](../../../docs/islands-3d-plan.md) · [Northern-lagoon register](northern-lagoon.md)

It registers 35 new sources in 44 entries, and 13 OpenStreetMap features. It adds new page entries to three works the directory already holds: *Venezia e le sue lagune* (1847), Ruskin's *Stones of Venice* and the national orthophoto of 1994–1998. It cites twenty entries already registered, among them the de' Barbari woodcut labels, Corner's page on San Francesco del Deserto, the heritage records of the Torcello cathedral group and the regional and national survey layers.

| Kind | Count |
| --- | ---: |
| Archive records: the Burano group of the Austrian cadastre and the Censo stabile fonds | 2 |
| Printed books: Paoletti (1837), Battaglini (1871), Verhaegen (1902), Molmenti and Mantovani (1904, with one of its photographs on Commons) | 4 |
| Dated plan: Torcello, 12 March 1688 (ASVe, on Commons) | 1 |
| Dated views: three Tironi–Sandi engravings of about 1779 on Wikimedia Commons | 3 |
| Aerial frame records: 1954, 1961, 1987, two of 29 April 1994 and 31 August 1999 | 6 |
| Regional survey layers: building outlines and the CTR 1:5000 element index over the area | 2 |
| Reports, papers, records and institutional pages: the 2023 Patriarchate report on the San Martino tower, Marra's 1970 paper and its record, the census record of De Carlo's housing, the Museo di Torcello's history | 5 |
| Reference entries: twelve Italian Wikipedia | 12 |
| OpenStreetMap features of standing landmarks | 13 |

## Method

- Printed books were read in the Internet Archive scans. Passages were found with the scan's full-text search and checked on the page image; page links use the scan's leaf index.
- The ASVe catalogue was read through its public API on 11 December 2026. The Burano group's record and folders were listed. Some sheet images were opened; what was read on them is in a [separate restricted note](islands-burano-torcello-cadastre.md) with `"public": false`, under [human-only action 30](../../../docs/human-actions.md#actions). Nothing in this note, the event list or the directory entries is read from a sheet.
- Aerial frames were found by querying the IUAV frame index at Burano (12.4173 E, 45.4853 N) and Torcello (12.4190 E, 45.4980 N). The regional layers were queried by WFS over 12.376–12.465 E, 45.469–45.515 N.
- Commons files were read as files: description, licence and image.
- The heritage catalogue (catalogo.beniculturali.it) and the regional CTRN viewer refused automated access. Records known only from search summaries are listed under Not verified and are not relied on.
- Positions in the event list come from today's OpenStreetMap features for standing buildings. Every other point is marked `label-only`: an approximate or modern locator on which no geometry may be placed before a historical fit.
- “Survey” is the date the source records. “Published” is the date of the print, catalogue or page.

## Sources by edition

### c. 1200 and c. 1346

New here beyond the northern-lagoon register:

**Paoletti, *Il fiore di Venezia*, vol. I (1837), pp. 127–128 and 132–133.** [Mazzorbo and Burano](https://archive.org/details/ilfioredivenezia01paol/page/n152/mode/2up) · [The small islands](https://archive.org/details/ilfioredivenezia01paol/page/n157/mode/2up). San Matteo at Mazzorbo was founded in 1298 by nuns from Costanziaco. San Nicolò della Cavana (later Madonna del Monte) was founded in 1303 for four Benedictines and joined to Santa Caterina after they died. San Giacomo in Paludo began as a hospice granted in 1046 and had Cistercian nuns until about 1440. Secondary, written in 1837: dates C, places as labels. Reuse: cleared.

**Wikipedia, Santa Caterina, Santa Cristina, Madonna del Monte, San Giacomo in Paludo.** [Santi Pietro e Caterina](https://it.wikipedia.org/wiki/Chiesa_dei_Santi_Pietro_e_Caterina_(Venezia)) · [Santa Cristina](https://it.wikipedia.org/wiki/Santa_Cristina_(isola)) · [Madonna del Monte](https://it.wikipedia.org/wiki/Madonna_del_Monte) · [San Giacomo in Paludo](https://it.wikipedia.org/wiki/San_Giacomo_in_Paludo). Read 11 December 2026. Santa Caterina was rebuilt in 1283–1291 with a ship's-keel ceiling; a bell signed by Magister Lucas and dated 1318 hangs in its tower ([Mazzorbo](https://it.wikipedia.org/wiki/Mazzorbo), already registered). The San Marco nunnery on Santa Cristina, an Ammiana remnant, received Santa Cristina's relics in 1325 and needed repairs in 1332. Their sources are local histories. Reuse: CC BY-SA 4.0.

### 1500

**The de' Barbari woodcut (already registered).** [Label placements](https://raw.githubusercontent.com/veniceprojectcenter/VPC_Cartography/319cba7b883454ee3f07c32db59cd1264f27d479/data/placements.csv). The [woodcut label register](../../data/woodcut-labels.json) places two labels here, the bell towers of San Martino di Burano (VPC 1231) and Santa Caterina di Mazzorbo (VPC 1228), at the horizon. Its list of dropped labels adds a third: the woodcut draws a tower beside the TORCELLO inscription, VPC 1229 “Belltower 7”; the register discards VPC 1225, which names the cathedral but traces another tower. All three give presence and silhouette at B; the Torcello tower's identity as the cathedral campanile, and every position, are C. Burano's tower in 1500 is the predecessor of the present one.

**San Martino, Burano.** [Wikipedia, San Martino](https://it.wikipedia.org/wiki/Chiesa_di_San_Martino_(Venezia,_Burano)) · [Wikipedia, Burano](https://it.wikipedia.org/wiki/Burano) (already registered). The church was rebuilt in the 16th century and reconsecrated in 1645; Sanudo called it the cathedral in 1512, and the 2023 report calls the standing church late 16th-century. The church of 1500 is undescribed: its presence is a label, and the standing footprint is not carried back to it. Reuse: CC BY-SA 4.0.

No plan of the northern islands of about 1500 was found. Sabbadino's surveys of 1546–1557 remain [human-only action 2](../../../docs/human-actions.md#actions).

### c. 1729

**Antonio Sandi after Francesco Tironi, views of the lagoon islands.** [Mazzorbo](https://commons.wikimedia.org/wiki/File:Antonio_Sandi,_Mazzorbo,_incisione_tratta_da_disegno_di_Francesco_Tironi.jpg) · [Madonna del Monte, 1779](https://commons.wikimedia.org/wiki/File:Antonio_Sandi,_Isola_di_Santa_Maria_del_Rosario_o_del_Monte,_incisione_tratta_da_disegno_di_Francesco_Tironi_01.jpg) · [Torcello](https://commons.wikimedia.org/wiki/File:Sandi_Tironi_Torcello.jpg). Engravings of about 1779; the first two are scanned from Comastri (1983), the third is an uploader's photograph of a print whose holder is not named. Mazzorbo shows two bell towers, one with a tall spire and one with a domed belfry, walled convent buildings and a row of houses on the water. Madonna del Monte shows the church of 1712 with a pedimented front and a bell tower, two-storey houses with tall chimneys and a walled garden with cypresses. Torcello shows the campanile and a pedimented church front, and to the left a row of further churches and buildings, one domed, that no longer stand. B for silhouettes in about 1779, C for c. 1729. Reuse: public domain, CC0 for the Torcello photograph.

**Paoletti (1837) for what stood before the suppressions.** [pp. 127–128](https://archive.org/details/ilfioredivenezia01paol/page/n152/mode/2up). Santa Maria di Mazzorbo of the Capuchin hermit nuns was founded in 1630 and given a convent in 1689; San Michele was kept up by a confraternity from 1747; Santa Caterina housed forty nuns in 1696 and was restored in 1712 (Wikipedia). All stood in c. 1729.

**Plan of Torcello, 12 March 1688.** [Commons file](https://commons.wikimedia.org/wiki/File:Torcello_mappa.jpg). Manuscript plan placed by Commons in the ASVe fonds of the Savi ed Esecutori alle Acque; author not named. It names the Canal di Torzelo and Canal di Borgognoni, the Piazza di Torzelo, the Rio della Piazza, Rio di Borgognoni, Rio di San Zuane and Rio Cavato da Dietro il Domo, and draws the monastery of San Zuane (San Giovanni Evangelista) east of the Rio di San Zuane and the Borgognoni with its garden by the Canal di Borgognoni. B for 1688; once fitted to the canals with held-out points it positions both lost houses. Reuse: public domain.

No survey of the islands of this date was found. The Napoleonic map of comune censuario 8 is the nearest survey after it (see New open questions).

### 1846

**ASVe, Austrian cadastre, group 8 “Burano”.** [Catalogue record](https://asve.arianna4.cloud/patrimonio/3f0deb47-8037-44d3-bef9-e0e594785c43) · [Series](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache) (already registered). 132 catalogue entries: a key sheet, numbered sheets 1–137 with gaps, an attachments folder holding sheet 138 and a folder of nine sheets labelled “Rettifica 1841”. The catalogue gives 535 × 690 mm for the sheets sampled and 630 × 1030 mm for the first 1841 sheet. All have IIIF images; every sheet record is in the [sheet register](../city/austrian-cadastre-sheets.csv). Once cleared and fitted, the sheets give outlines measured at the dates they record; carrying them to 1846 is C unless a dated parcel record fixes the 1846 state. Until [human-only action 30](../../../docs/human-actions.md#actions) confirms the clearance covers the island groups, nothing read on the sheets enters the bake. Reuse: restricted.

**ASVe, Censo stabile, the fonds.** [Catalogue record](https://asve.arianna4.cloud/patrimonio/fd728cdc-2d7d-40bc-8075-6e9f96e54da9). Fondo 3810, 1807–1852: the Napoleonic maps and summaries of 1807–1813, the Austrian revision and estimate papers, and for the province of Venice the cadastral registers from activation in 1846 to the close of operations about 1926–1930. Those registers are where dated changes from 1846 to 1913 would be found. Reuse: unverified.

**Paoletti (1837).** [pp. 127–128](https://archive.org/details/ilfioredivenezia01paol/page/n152/mode/2up) · [pp. 132–133](https://archive.org/details/ilfioredivenezia01paol/page/n157/mode/2up). Holder: Internet Archive (University of Illinois copy). Mazzorbo: San Michele recently demolished and Santa Caterina made the parish; San Matteo merged into the Celestia in 1806; Sant'Eufemia closed in 1810 and turned to military use, with a fortification planned; only the bare walls of Santa Maria della Valverde left; the hermit nuns' convent destroyed after 1810; “everything in Mazzorbo has perished”; a wooden bridge to Burano recently built. Burano is very populous and crowded with buildings. Madonna del Monte: “now all is destroyed”. San Giacomo in Paludo: suppressed and demolished soon after 1810. San Francesco del Deserto: an island full of cypresses and pines. Reuse: cleared.

***Venezia e le sue lagune* (1847), vol. II, part 2, pp. 507–509.** [Page entry](https://archive.org/details/veneziaelesuelag22corr/page/n538/mode/2up), a new page of a registered work. Burano and Mazzorbo joined by a wooden bridge; Mazzorbo mostly orchards; Burano crowded with buildings, one parish church; the commune with Mazzorbo, Torcello, Treporti and Cavallino has 5,878 inhabitants. Torcello: a few damaged buildings where the square was, two churches, part of the public palace, a turret and a loggia reached by steps. Reuse: cleared.

**Ruskin, *The Stones of Venice*, vol. II (1853), ch. 2, p. 18.** [Lancaster edition](https://www.lancaster.ac.uk/fass/ruskin/eSoV/texts/vol10/vol10p18.html), a new page of a registered work. Written in Venice in 1851–1852. From the campanile: two stone buildings little larger than cottages, one with a belfry (the two palaces); Santa Fosca's flat red roof with rayed tiling; the cathedral's long central ridge and lateral slopes. A written description: C for the roofs of the cathedral group in 1846 and c. 1863, with the heritage records of the [cathedral](https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500267157) and [Santa Fosca](https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500267161) already registered. Reuse: unverified.

Open baseline for 1846 to 1913, while the sheets are restricted: settlement extent at C from the 1837 and 1847 accounts (Burano dense and crowded with buildings; Mazzorbo mostly orchards with scattered houses; Torcello a few damaged buildings, two churches and the palaces on the square); individual outlines only for landmarks with dated evidence; the lost churches and convents as labels. Ordinary buildings are held: none is drawn as an individual outline without open dated evidence.

### c. 1863

**San Francesco del Deserto.** [Wikipedia (it)](https://it.wikipedia.org/wiki/San_Francesco_del_Deserto) · [Wikipedia (en)](https://en.wikipedia.org/wiki/San_Francesco_del_Deserto) (both already registered). Occupied by Napoleonic soldiers in 1806 and a powder store under the Austrians until 1858, when it was given to the Patriarchate and the friars returned.

No survey or dated photograph of the islands of this date was found.

### c. 1886

**Battaglini, *Torcello antica e moderna* (1871).** [pp. 58–59](https://archive.org/details/torcelloanticaem00batt/page/n67/mode/2up) · [pp. 74–75](https://archive.org/details/torcelloanticaem00batt/page/n83/mode/2up). Holder: Internet Archive (University of Illinois copy). Of San Tommaso dei Borgognoni only foundations, of San Giovanni Evangelista only a grassed site “destroyed in recent years”, of Sant'Antonio only the name. The Palazzo del Consiglio is inhabited upstairs and an ox stable below; the Palazzo dell'Archivio has lost its stair and turret and is cracked; the Palazzo Pretorio between them has gone but for one arch. On [p. 86](https://archive.org/details/torcelloanticaem00batt/page/n97/mode/1up) a carved slab replacing the cathedral's lost bishop's throne was “taken in 1825 from the ruins of the church of San Tommaso dei Borgognoni”, so the Borgognoni was in ruins by 1825; only its foundations remained in 1871. Reuse: cleared.

**Museo di Torcello, building and history.** [Page](https://torcello.visitmuve.it/en/building-and-history/). Holder: Fondazione Musei Civici di Venezia. The Palazzo del Consiglio was bought and restored in 1870 and given to the Province in 1872; Cesare Augusto Levi bought and restored the Palazzo dell'Archivio in 1887, the Palazzo del Podestà between them having been destroyed; the museum opened on 14 May 1889. With [Wikipedia, Museo provinciale di Torcello](https://it.wikipedia.org/wiki/Museo_provinciale_di_Torcello): the Consiglio is a two-storey 14th-century building with a small tower on its south side holding the clock bell of 1414, an external stair and Gothic two-light windows; restorations in 1972–1974, 1990 and 2005–2006. Reuse: unverified; CC BY-SA 4.0 for Wikipedia.

**Verhaegen, *La restauration de la dentelle à Venise et l'école de Burano* (1902), pp. 4–6.** [Internet Archive](https://archive.org/details/larestaurationde00verh/page/n5/mode/2up). After the hard winter of 1872, Paolo Fambri and Countess Andriana Marcello founded the lace school and bought the first floor of an old palace for it. [Wikipedia, Museo del merletto](https://it.wikipedia.org/wiki/Museo_del_merletto_(Burano)) places the school in the Podestà's small palace in Piazza Galuppi from 1872 to 1970; the museum opened there in 1981. A change of use, not a new footprint. Reuse: cleared.

**The San Martino spire.** The [2023 Patriarchate report](https://www.patriarcatovenezia.it/ufficio-amministrativo/wp-content/uploads/sites/8/2023/08/scheda-di-proposta-progettuale-249.pdf) records that the bronze angel on the spire was destroyed by the storm of 25 September 1867 and replaced by an iron cross.

### 1913

**Molmenti and Mantovani, *Le isole della laguna veneta* (1904).** [Mazzorbo – Burano](https://archive.org/details/leisoledellalagu08molmuoft/page/n113/mode/2up) · [Torcello](https://archive.org/details/leisoledellalagu08molmuoft/page/n132/mode/2up) · [San Francesco del Deserto](https://archive.org/details/leisoledellalagu08molmuoft/page/n145/mode/2up). Holder: Internet Archive (University of Toronto copy). Italia artistica 8. Mazzorbo keeps only Santa Caterina of its five parishes, poor scattered houses and an old bell tower struck by lightning; a long, narrow wooden bridge leads to Burano, whose commune has 8,074 inhabitants. At Torcello the Archivio, the Consiglio, the cathedral and Santa Fosca face the one square. San Francesco del Deserto has a low first cloister and a second with a columned loggia. Photographs by T. Filippi, F. Trombini, Naya and Alinari. Reuse: cleared.

**Burano – Rio di Mezzo, photograph of 1904.** [Commons file](https://commons.wikimedia.org/wiki/File:Le_isole_della_laguna_veneta_(1904)_(14595969277).jpg). From the same book. Two- and three-storey houses under tiled pitched roofs with tall chimneys, a paved fondamenta, and San Martino's tower visibly leaning. B for the fronts, roofs and lean it shows, at 1904; carried to 1913 they are C. Form only, never colour. Reuse: no known copyright restrictions.

No survey of 1913 was found. Bratti's *Vecchie isole veneziane* (1913) was not found online.

### Between 1913 and 1997

**Dated aerial frames (IUAV frame index).** [8 June 1954, GAI](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/15818?f=pjson) · [7 July 1961, IGM](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/21539?f=pjson) · [27 July 1987, historic centres flight over Burano](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/134342?f=pjson). Holder: IUAV, Centro CIRCE. Frame records only; no preview is online. The index lists 93 frames over Burano and 86 over Torcello, from 1954 to 2010, including flights of 1974, 1975, 1978, 1982 and 1983. The 1954 and 1961 frames are the ones to order to date how Burano's built area changed before 1994. Reuse: unverified.

**Dated changes.** Santa Barbara's oratory (1811) burned in 1925 and was rebuilt as a chapel ([Burano](https://it.wikipedia.org/wiki/Burano)); a canal dug in 1927 split Santa Caterina island on Mazzorbo ([Mazzorbo](https://it.wikipedia.org/wiki/Mazzorbo)); Santa Caterina was restored in the 1920s; five two-family houses were built on Mazzorbo in the 1930s and later demolished, and the “casermette” grew around them ([De Carlo housing](https://it.wikipedia.org/wiki/Complesso_residenziale_Giancarlo_De_Carlo_a_Mazzorbo)); San Martino's tower was consolidated from 26 October 1964 to spring 1965 and accepted in October 1970 ([Marra 1970](https://associazionegeotecnica.it/wp-content/uploads/2011/04/rig_1971_4_255.pdf); [record](https://associazionegeotecnica.it/articoli_rig/il-rafforzamento-statico-del-campanile-di-burano/)), 1964–1966 in the [2023 report](https://www.patriarcatovenezia.it/ufficio-amministrativo/wp-content/uploads/sites/8/2023/08/scheda-di-proposta-progettuale-249.pdf); Santa Cristina was abandoned from 1930 to 1970 and restored from 1972.

### 1997

**Dated aerial frames.** [29 April 1994, Burano](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/72417?f=pjson) · [29 April 1994, Torcello](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/72285?f=pjson) · [31 August 1999](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/86430?f=pjson). Comune di Venezia and regional flights, prints, without online images. They bracket 17 September 1997 but grade nothing until scanned. The 1999 frame cited covers Burano and Torcello, not Sant'Ariano, La Cura or Santa Cristina, which other frames of both flights cover in the index. Reuse: unverified.

**National orthophoto, 1994–1998.** [GetMap over Burano and part of Mazzorbo](http://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&version=1.1.1&srs=EPSG%3A4326&bbox=12.4080%2C45.4820%2C12.4230%2C45.4900&width=1000&height=750&format=image%2Fpng&styles=&request=GetMap&layers=OI.ORTOIMMAGINI.1994.32), a new request to a registered [service](https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0); the [2000 colour orthophoto](https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map&service=WMS&request=GetCapabilities&version=1.3.0) brackets it. Fetched 11 December 2026. The service's title gives an acquisition window of 1994–1998 for the series, and the flight-date layer returned a database error, so the image cannot say which side of 17 September 1997 it shows. Burano is built over almost entirely, and two flight strips meet across it; De Carlo's housing stands on the part of Mazzorbo the crop shows. The image was not checked over Torcello or the small islands. It corroborates presence within 1994–1998 (C); it fixes no 1994 or 1997 state. Reuse: as registered for the service.

**CTR 1:5000 elements.** [WFS index over the area](https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=rv:c0101011_ctr5000&bbox=45.4690,12.3760,45.5150,12.4650,urn:ogc:def:crs:EPSG::4326&outputFormat=application/json&count=5000). Elements 128104 “Burano” and 128091 “Mazzorbo” were updated in 1994; 128062 “Canale San Felice”, 128063 “La Cura” and 128092 “Sant'Erasmo” in 1987. The 1994 elements are the measured survey nearest the edition, but this index carries no geometry and the sheets were not downloaded, so nothing is graded from it yet. Reuse: unverified.

**De Carlo's housing on Mazzorbo.** [Census record](https://censimentoarchitetturecontemporanee.cultura.gov.it/scheda-opera?id=1259). Holder: Ministero della cultura. Design 1979–1986, execution 1986–1995; a first lot of 36 IACP dwellings, then 15 more; two and three storeys, brick, coloured render, pitched roofs in coppi. Wikipedia has the first houses finished in summer 1985 and none above 10 m. Reuse: unverified.

The [1997 Landsat scene](https://registry.opendata.aws/usgs-landsat/) (already registered) gives the shorelines at 30 m.

### Today

**Edifici del Veneto.** [WFS request over the area](https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=rv:edifici_veneto_feb2022&bbox=45.4690,12.3760,45.5150,12.4650,urn:ogc:def:crs:EPSG::4326&outputFormat=application/json&count=5000). 1,195 building outlines in the box, 1,033 updated in 2010 and 162 in 2006, at 1:5000, with type and use codes and no height. The [layer's metadata](https://idt2.regione.veneto.it/geoportal/catalog/search/resource/details.page?uuid=r_veneto:edifici_veneto) calls it an extract of February 2022 of buildings derived from the CTR and the topographic geodatabases; 2010 and 2006 are update years, not survey dates. Outlines are C, and A only where an outline's survey date is confirmed. The OpenStreetMap snapshot in the repo is sparse on the islands (see the plan), and OpenStreetMap outlines are likewise C until checked. Reuse: unverified.

**Heights and roofs.** The registered [CTRN layer](https://gaia.arpa.veneto.it/layers/geonode:v_edifici) and [LiDAR service](https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/servizi-LiDAR/LIDAR_VENETO.map&service=wms&request=getCapabilities&version=1.3.0). Heights are A only where a first-return surface and a terrain model both cover the feature, never from the terrain model alone; coverage of the northern islands is unverified ([human-only action 28](../../../docs/human-actions.md#actions)), so heights are held there until it is checked. The CTRN service did not answer a query at San Martino on 11 December 2026.

**OpenStreetMap landmarks.** [San Martino](https://www.openstreetmap.org/way/176657474) · [its tower](https://www.openstreetmap.org/way/176657615) · [Santa Barbara](https://www.openstreetmap.org/way/176657686) · [Santa Maria delle Grazie](https://www.openstreetmap.org/way/176657496) · [Museo del Merletto](https://www.openstreetmap.org/node/2173397106) · [Ponte Longo](https://www.openstreetmap.org/way/586453951) · [Santa Caterina](https://www.openstreetmap.org/way/176654997) · [its tower](https://www.openstreetmap.org/way/176655086) · [San Michele's tower](https://www.openstreetmap.org/way/176655155) · [Mazzorbetto fort](https://www.openstreetmap.org/way/176655262) · [Palazzo del Consiglio](https://www.openstreetmap.org/way/176657628) · [Palazzo dell'Archivio](https://www.openstreetmap.org/way/132932927) · [San Nicolò della Cavana ruins](https://www.openstreetmap.org/way/119029379). Already registered: the [cathedral](https://www.openstreetmap.org/way/132937433), [Santa Fosca](https://www.openstreetmap.org/way/175718783), the [Torcello campanile](https://www.openstreetmap.org/way/176657543) and the [San Francesco del Deserto church](https://www.openstreetmap.org/way/75935317). [OpenStreetMap copyright](https://www.openstreetmap.org/copyright). Reuse: ODbL 1.0.

### Landmarks, all editions

**San Martino's bell tower.** [2023 Patriarchate report](https://www.patriarcatovenezia.it/ufficio-amministrativo/wp-content/uploads/sites/8/2023/08/scheda-di-proposta-progettuale-249.pdf). Technical report by A. Lionello and F. Romaro, with the survey card from Lionello's study of the Venetian campanili (2011). Brick tower of the 18th century, 53 m on a base of about 6.20 m: rusticated base about 3 m high, shaft with pilasters, belfry with two round-arched openings on each side under Istrian stone pediments, brick spire. The survey card (p. 12) gives an out-of-plumb of 1.699 m to the south over 26.44 m (tangent 0.0643) and 0.027 m to the west over 26.22 m; the measurement is undated, and the text rounds it to about 170 cm over 27 m. The tower rests on church annexes on its east side, a contact, not the direction of the lean. Commissions studied it from 1904; the card lists a 1954 survey of the shift of the tower's centres and a June 2004 monitoring survey. Consolidated 1964–1966 with root piles and grouted bars, with a 10 cm concrete lining inside from +2.80 to +10.40 m. Its coordinates match the OpenStreetMap tower. Reuse: unverified.

**Marra, “Il rafforzamento statico del Campanile di Burano”.** [Paper](https://associazionegeotecnica.it/wp-content/uploads/2011/04/rig_1971_4_255.pdf) · [record](https://associazionegeotecnica.it/articoli_rig/il-rafforzamento-statico-del-campanile-di-burano/). *Rivista Italiana di Geotecnica*, 1970, no. 4, pp. 255–262, a scanned PDF read by OCR. It calls the tower 16th-century, about 53 m high, on stone footing walls over a double timber platform measuring 7.50 × 7.50 m. Settlement began during construction and the axis is kinked from attempts to straighten it; the lean, towards the south, worsened from the early 20th century. Works began on 26 October 1964 and ended in spring 1965; plumb lines monitored the tower to April 1966; the acceptance test was in October 1970. [Wikipedia](https://it.wikipedia.org/wiki/Chiesa_di_San_Martino_(Venezia,_Burano)) dates the tower 1703–1714 and attributes it to Andrea Tirali. The measured components serve 1997 and Today at C, since the card is undated; earlier magnitudes are C; height 53 m is C until checked against the LiDAR surface. Reuse: unverified.

**Mazzorbetto, Crevan, Sant'Ariano.** [Mazzorbetto](https://it.wikipedia.org/wiki/Mazzorbetto) · [Crevan](https://it.wikipedia.org/wiki/Crevan) · [Sant'Ariano](https://it.wikipedia.org/wiki/Sant'Ariano). Mazzorbetto's fort was begun by the French in 1807, abandoned until 1981 and is now a scout base. Crevan, absent from early maps, has a Napoleonic redoubt enlarged by the Austrians with a blockhouse, now a house. Sant'Ariano became an ossuary in 1565 (1665 in Molmenti and Mantovani), walled, with a chapel on Scalfarotto's drawing of 1779; remains were brought until 1933. Reuse: CC BY-SA 4.0.

**Torcello.** [Wikipedia](https://it.wikipedia.org/wiki/Torcello). The bishop moved to Murano; the diocese was suppressed in 1818; eighty inhabitants in 1822 and 120 in 1829 at the pastoral visits; the parish was suppressed in 1986. Reuse: CC BY-SA 4.0.

## Dated events

The [event list](../../data/islands/burano-torcello-events.json) holds 43 events. Its `grade` is the grade of the date; every date there is C, because each rests on secondary or contemporary writing rather than a primary record, except the woodcut's towers, whose presence in 1500 is depicted (B). The file is under ODbL 1.0, because its standing locations come from OpenStreetMap.

| Period | Events |
| --- | --- |
| Before 1500 | Santa Caterina rebuilt 1283–1291; bell of 1318; San Nicolò della Cavana 1303–1432; Santa Cristina abandoned 1432; San Francesco del Deserto restored by the Observants 1453 |
| 1500 to 1806 | Burano's earlier tower and the tower at Torcello on the woodcut (1500); San Martino rebuilt, reconsecrated 1645; the Cappuccine 1533; Sant'Ariano an ossuary 1565; San Martino's tower 1703–1714; Madonna del Rosario 1712; Santa Caterina's tower restored 1762 |
| 1806 to 1846 | Suppressions of 1806–1810: Santa Caterina's convent, San Matteo, Valverde, the hermit nuns, Sant'Eufemia turned fort (1807), San Mauro, San Giacomo in Paludo; San Michele demolished before 1837; Madonna del Monte gone by 1837; Crevan redoubt; San Francesco del Deserto a powder store; Santa Barbara's oratory 1811; the Borgognoni in ruins by 1825; the wooden bridge to Burano before 1837 |
| 1846 to 1913 | San Francesco del Deserto returned to the friars 1858; the spire's angel lost 1867; Palazzo del Consiglio restored 1870–1872; lace school 1872; San Giovanni Evangelista, Sant'Antonio and the Pretorio gone, and only the Borgognoni's foundations left, by 1871; Palazzo dell'Archivio restored 1887–1889 |
| 1913 to Today | Santa Barbara's oratory burned 1925 and a chapel rebuilt; Santa Caterina restored in the 1920s; Mazzorbo canal 1927; houses of the 1930s; tower consolidated 1964–1965 and accepted 1970; De Carlo's housing 1984–1995 |

## What the evidence supports, by edition

| Edition | Built extent | What can be drawn |
| --- | --- | --- |
| c. 1200, c. 1346 | C | The northern-lagoon landmarks, plus Santa Caterina from 1291 at its standing outline. San Matteo, San Nicolò della Cavana, San Giacomo in Paludo and the Santa Cristina nunnery are labels until a historical fit. No survey exists. |
| 1500 | C | The three towers on the woodcut: presence and silhouette B, identity, position and form C. Landmarks with dated evidence: Santa Caterina and the Torcello group; San Martino's church of 1500 as a label with no footprint; lost churches as labels. Ordinary buildings held. Nothing later than 1500, such as the Cappuccine. |
| c. 1729 | C | 1500's landmarks plus the rebuilt San Martino, the Cappuccine, San Martino's new tower and Madonna del Monte's church. The Tironi–Sandi views give silhouettes at B for 1779, C here; the 1688 plan positions the Borgognoni and San Giovanni once fitted. The convents suppressed in 1806–1810 still stand, as labels where unplaced. Ordinary buildings held. |
| 1846 | C | The open baseline: settlement extent from the 1837 and 1847 accounts; landmarks with dated evidence; Ruskin for Torcello's roofs; ordinary buildings held. Once human-only action 30 clears them, the Austrian sheets give outlines measured at the dates they record, carried to 1846 at C unless a dated parcel record fixes the 1846 state. |
| c. 1863 | C | The 1846 baseline carried forward; San Francesco del Deserto's friars back from 1858; San Martino's spire with its angel. Ordinary buildings held. |
| c. 1886 | C | The 1846 baseline carried forward; the spire with its cross; the Palazzo del Consiglio restored; at Torcello only the cathedral group, the two palaces and Attila's seat on the square. Ordinary buildings held. |
| 1913 | C | The 1846 baseline carried forward. The 1904 photographs grade Burano's canal fronts, roofs and the tower's lean at B for 1904; carried to 1913 they are C. Ordinary buildings held. |
| 1997 | C | The national orthophoto of 1994–1998 corroborates presence within its acquisition window (C), on Burano and part of Mazzorbo. The frames of April 1994 and August 1999 and the 1994 CTR elements grade nothing until obtained. Footprints without dated evidence are held; heights carried back from LiDAR at C. |
| Today | C | Regional outlines updated in 2006 or 2010 from the CTR, C until an outline's survey date is confirmed; OpenStreetMap likewise C until checked. Heights A only where surface and terrain models both cover the feature, held on the islands until coverage is checked; roof colour A only at the date of a colour orthophoto. |

San Martino and the Torcello cathedral group are detailed sites. Every attribute of theirs after 900 is A, B or C with its reason; none is D.

## New open questions

Recorded in [the gap file](../../directory/gaps/islands-burano-torcello.json).

- `islands-burano-torcello-cadastre-dating`. Which dates the house outlines on the group 8 sheets record. The restricted note gives the sheets' own revision notes.
- `islands-burano-torcello-napoleonic-map`. The Napoleonic map of comune censuario 8 was not found in the online catalogue.
- `islands-burano-torcello-burano-infill`. When Burano's built area reached the extent shown on the 1994–1998 orthophoto.
- `islands-burano-torcello-campanile-date`. 1703–1714 against the 16th century for San Martino's tower.
- `islands-burano-torcello-campanile-lean`. Direction settled (south); the dated measurement series is unread.
- `islands-burano-torcello-torcello-losses`. Fitting the 1688 plan, and the demolition dates of Torcello's lost churches and the Palazzo Pretorio.
- `islands-burano-torcello-mazzorbo-losses`. Positions of the lost churches and convents of Mazzorbo, Mazzorbetto and Burano.
- `islands-burano-torcello-c1729-survey`. No survey or plan of c. 1729.
- `islands-burano-torcello-catalogue-records`. Heritage records seen only in search summaries.
- `islands-burano-torcello-1997-frames`. The 1997 frames have no online images, the cited 1999 frame misses the outer islands, and the orthophoto's flight date is unconfirmed.
- `islands-burano-torcello-mazzorbo-bridge`. When the first wooden bridge between Mazzorbo and Burano was built.

## Not verified

- Nine heritage catalogue records were seen only in search summaries, because the catalogue refused automated access: 0500242651 (San Martino's tower, 1703–1714), 0500267121, 0500267122 and 0500267123 (Santa Caterina's complex, church from 1291 and tower dated 1762), 0500242300 (San Francesco del Deserto's church, 1228–1233), 0500242304 and 0500242305 (novitiates of 1858 and 1931), 0500242306 (the cavana, 1639) and 0500267154 (Palazzo del Consiglio, 1870). None is relied on.
- A Venipedia page that reportedly shows the Napoleonic map of Burano dated 1812 refused access.
- The von Zach *Kriegskarte* (1798–1805, Kriegsarchiv Vienna; facsimile 2005) was not consulted; its publisher's page refused access.
- No Coronelli plate of Burano or Torcello and no IGM 1:25,000 sheet of the islands was found online.
- Scalfarotto's 1779 drawing of Sant'Ariano and Comastri's book on Mazzorbo (1983) were not seen.
- Bratti's *Vecchie isole veneziane* (1913) was not found online.
- The national orthophoto's flight-date layer and the regional CTRN viewer both failed on 11 December 2026.
