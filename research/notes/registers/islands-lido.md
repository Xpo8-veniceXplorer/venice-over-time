# Lido source register, 1500 to Today

This register collects the evidence for drawing the Lido, from San Nicolò to the Alberoni with Malamocco, in the editions 1500, c. 1729, 1846, c. 1863, c. 1886, 1913, 17 September 1997 and Today (November 2026). It covers the `lido` area of the [islands plan](../../../docs/islands-3d-plan.md#production-areas). Before 1500 the Lido belongs to `lido-mainland-edge`, whose register is [lido-mainland-edge.md](lido-mainland-edge.md). This register changes no data and no scene. Its dated events and the best source for each edition are in [lido-events.json](../../data/islands/lido-events.json).

This note records what the Austrian cadastre's key sheet for Malamocco says. The archive's clearance ([human-only action 1](../../../docs/human-actions.md#actions)) has not been filed, so the note is not public.

It registers 28 new sources and cites 13 that the directory already holds.

| Kind | New | Already held |
| --- | ---: | --- |
| Dated maps and plans: the Denaix lagoon atlas and five of its Lido sheets (1809–1811), and Baedeker's 1913 plan of the Lido | 7 | — |
| Archive and catalogue records: Austrian cadastre group 10 at ASVe, and the IUAV catalogue of historic cadastres | 2 | ASVe Austrian series, the group's key sheet and 1841 correction folder, the SAN record of the Censo stabile attivato |
| Dated guidebook text: Murray 1863, Baedeker 1889 (two pages), Baedeker 1913 (three pages) | 6 | — |
| Statistical datasets: ISTAT's 2011 census variables by section and the section boundaries | 2 | — |
| Heritage and building records: the Catalogo generale record of the Palazzo del Cinema, and the Comune di Venezia's *L'architettura del Lido* (list and two building records) | 4 | — |
| Scholarship: Nicoletto's thesis on the grand hotels (2024), Vanzan Marchini on the Ospedale al Mare (2018) | 2 | D'Alpaos (2010), the 2025 scan-to-BIM study of San Nicolò |
| Web and reference: Italian Wikipedia (two entries), two fortificazioni.net pages, the airport's history page | 5 | Treccani on Malamocco |
| Measured modern sources | — | CTRN buildings, the regional LiDAR DTM, the regional aerial archive, the 1994 and 2000 national orthophotos, the 17 September 1997 Landsat scene |

By edition the new sources fall as follows. Some serve more than one.

| Edition | New sources that establish built form |
| --- | --- |
| Today and 1997 | ISTAT 2011 (2), the Palazzo del Cinema record, the airport history, Nicoletto |
| 1913 | Baedeker 1913 (3), *L'architettura del Lido* (3), ISTAT 2011 (2), Nicoletto, fortificazioni.net (2) |
| c. 1886 | Baedeker 1889 (2), Nicoletto, Vanzan Marchini |
| c. 1863 | Murray 1863, Nicoletto |
| 1846 | ASVe group 10, the IUAV catalogue, the Denaix sheets (6) |
| c. 1729 | The Denaix sheets (6), the Murazzi entry |
| 1500 | None. See [1500](#1500). |

## Method

- Maps were read on the holders' own scans. The Denaix sheets were downloaded at full resolution (7,524 × 10,447 pixels) from Phaidra, the University of Padua's repository, on 11 December 2026. Baedeker's plans and text were read on the Internet Archive's page images and text layer.
- The Austrian group was listed through the ASVe catalogue's public interface on 11 December 2026. Only the key sheet was opened, at 1,600 pixels wide, to read its title and dates. Nothing was traced from it.
- The building records of *L'architettura del Lido* were read in the Internet Archive's copies, because the Comune's site returned a gateway error. Of 254 records listed, 60 copies could be retrieved. The figures below come from those 60.
- The ISTAT building ages were summed from the 2011 census table by section. Each section was placed by the centre of its bounding box on the 2011 boundary file, and the Lido strip was cut into four bands by latitude. The bands are this register's own grouping.
- Positions in the event list come from the OpenStreetMap snapshot in `public/modern/14`. A position marked approximate is reasoned from a dated plan and has no OpenStreetMap feature.
- The Catalogo generale's photograph records (series CRV-F, Archivio storico IRE, photographs by Tomaso Filippi) refused automated access behind a proof-of-work check. Their titles and dates are known only from search summaries, so they are not registered. See [Not verified](#not-verified).
- “Survey” is the date of the field work. “Published” is the date of the print or record.

## Today and 1997

**Measured sources already held.** The CTRN building layer ([metadata](https://idt2.regione.veneto.it/geoportal/catalog/search/resource/details.page?uuid=r_veneto:edifici_veneto)), the regional LiDAR DTM ([page](https://idt2.regione.veneto.it/nuovo-dtm-derivato-da-dati-lidar/)) and OpenStreetMap give Today's footprints and heights at A, once their extracts are widened past the city box, as the plan requires. The LiDAR coverage of the Lido was not checked. For 1997 the national black-and-white orthophoto of 1994 ([WMS](https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0)) and the colour orthophoto of the 2000 series, flown in 1998 ([WMS](http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map)), bracket 17 September 1997. A building in both is A for 1997. One in the 1998 flight only is C until a flight nearer the date is found in the regional archive ([aerial archive](https://idt2.regione.veneto.it/portfolio/aereofototeca/)). The [Landsat scene](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LT05_L2SP_191029_19970917_02_T1) of the day shows the shore and the jetties at 30 m, not buildings.

**ISTAT, 2011 census, variables by census section.** [Table, ZIP](https://www.istat.it/storage/cartografia/variabili-censuarie/dati-cpa_2011.zip). Holder: ISTAT. Census date: 9 October 2011. Published 2015. For each section it counts residential buildings by period of construction (before 1919, 1919–1945, 1946–1960, 1961–1970, 1971–1980, 1981–1990, 1991–2000, 2001–2005, after 2005) and by storeys (1, 2, 3, 4 or more). The periods are what owners declared, so they grade a building's date C. Rights: CC BY 4.0. With the boundaries below, it can be mapped by section.

**ISTAT, 2011 census section boundaries, Veneto.** [Shapefile, ZIP](https://www.istat.it/storage/cartografia/basi_territoriali/WGS_84_UTM/2011/R05_11_WGS84.zip). Holder: ISTAT. WGS84 UTM 32N. The Lido's sections carry locality code 2704210015 (Lido, 15,719 residents, which reaches Malamocco) and 2704220021 (Alberoni). Rights: CC BY 4.0.

Residential buildings standing in 2011, by period of construction:

| Band (latitude) | Sections | Residents | Buildings | Before 1919 | 1919–45 | 1946–60 | 1961–70 | 1971–80 | 1981–90 | 1991–2000 | After 2000 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| North, from San Nicolò to the Gran Viale (above 45.405° N) | 99 | 7,654 | 1,007 | 238 | 300 | 254 | 110 | 71 | 17 | 13 | 4 |
| Centre, from Quattro Fontane to Ca' Bianca (45.385°–45.405°) | 67 | 5,593 | 536 | 29 | 88 | 140 | 190 | 55 | 31 | 1 | 2 |
| Malamocco (45.364°–45.385°) | 27 | 2,482 | 331 | 120 | 8 | 47 | 28 | 43 | 77 | 1 | 7 |
| Alberoni (below 45.364°) | 14 | 765 | 129 | 2 | 25 | 47 | 23 | 10 | 6 | 2 | 14 |
| **Lido** | **207** | **16,494** | **2,003** | **389** | **421** | **488** | **351** | **179** | **131** | **17** | **27** |

Of the residential buildings standing in 2011, at most 44 were built after 1990 and 27 after 2000. Today's residential stock and 1997's are therefore nearly the same. The difference lies in non-residential buildings and in demolitions, which the census does not count. The north band and Malamocco hold almost all the buildings older than 1919. The centre was built mostly from 1946 to 1970, and the Alberoni from 1919 to 1970. Storeys: 75 residential buildings have one storey, 566 two, 595 three and 767 four or more. The storey counts grade height C where LiDAR is missing.

**Changes between 1997 and Today, from the sources read.**

- The Grand Hotel des Bains closed. OpenStreetMap tags it a ruin with a start date of 1900. The closing year was not found.
- The Ospedale al Mare: its last patients left on 2 October 2003, according to a search summary of the Ateneo Veneto's page, which was not opened. Italian Wikipedia gives 2006 for the closure (note 18, *Il Sole 24 Ore*, 2018). It was open in 1997.
- The Palazzo del Casinò served as the summer casino until the late 1990s (Italian Wikipedia, no note). OpenStreetMap names it “Ex Palazzo del Casinò”.
- The MOSE works at both inlets are absent in 1997 and present Today. No source for them was registered here. See `islands-lido-mose-works`.

**Catalogo generale dei Beni Culturali, Palazzo del Cinema, record 0500266691.** [Record](https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500266691). Read in the Internet Archive's copy of 4 September 2026, because the catalogue refused automated access. Record compiled 1997, updated 2017 by the Soprintendenza. It gives the date 1937, the design to Luigi Quagliata (1899–1991) and the address on the Lungomare Guglielmo Marconi. It gives no storeys or plan. It grades the building's date C (a catalogue summary). Metadata CC BY 4.0. Reuse: unverified.

**Aeroporto Nicelli, history page.** [Storia](https://www.veniceairportlido.com/storia). Holder: the airport's operator. Read 11 December 2026. It gives the field's origins in 1915 as a military airfield, the first scheduled civil flight in 1926, terminal works from 1926, the terminal by Mario Emmer, its inauguration on 4 February 1935 “(although some sources say March 1935)”, the move of most traffic to Marco Polo in 1961 and the restoration of 2006–2008. It does not say the field lay on the fort's parade ground. Reuse: unverified.

## 1913

**Baedeker, *Northern Italy*, 14th edition (1913), p. 411, with the plan “Lido, 1:20,000”.** [Page](https://archive.org/details/northernitalyi00karl/page/411/mode/1up). Holder: Internet Archive. Drawn by Wagner & Debes, Leipzig. Published 1913. The plan prints buildings in orange and keys the hotels: a, the Excelsior; b, the Grand Hotel des Bains; c to i, the other hotels and pensions of p. 341. It names Santa Maria Elisabetta and the steamer landings, the Viale Vittorio Emanuele III, the Teatro, the Aquarium, the Stabilimento dei Bagni with its post office, the Gran Viale a Mare, the “Capanne del Comune”, the Colonia Bagni Marini, the Giardini Pubblici, the Parco, the Tiro al Piccione, the Stabilimento Bagni Excelsior, the Ciclodromo e Maneggio and the Lido Express landing. The plan reaches from the Riviera San Nicolò south to the Excelsior. It grades the presence and rough footprint of named buildings B, and of villas only as generalised blocks. It can be georeferenced on the street grid and the shore. The text above it says the Stabilimento dei Bagni was “enlarged in 1908”. Rights: public domain.

**Baedeker 1913, p. 412.** [Page](https://archive.org/details/northernitalyi00karl/page/412/mode/1up). Bathing boxes of the Società dei Bagni and of the municipality; the Gran Viale a Mare running south-west past the Colonia Bagni Marini, “the dismantled Forte Quattro Fontane” and the Excelsior Palace to Malamocco, with a road on the lagoon side. Malamocco has 3,000 inhabitants, “a dilapidated palace of the Podestà” and extensive market gardens. South of it the road passes “a large new fort” on the way to the Alberoni. Rights: public domain.

**Baedeker 1913, p. 341.** [Page](https://archive.org/details/northernitalyi00karl/page/341/mode/1up). The Lido's hotels in 1913: the Excelsior Palace, “erected in 1907–8 in the Moorish-Venetian style by Giov. Sardi”, with a view-tower and 500 beds; the Grand Hotel des Bains, with park, 500 beds; the Villa Regina, 80; the Splendide, 150; the Hungaria Palace, 170; the Central Moderne, 150, “new”. At the landing are the Grand Hotel Lido, 210 beds, the Pensione Laguna and the Corno d'Oro. Rights: public domain.

**Baedeker 1913, p. 416.** [Page](https://archive.org/details/northernitalyi00karl/page/416/mode/1up). The Porto di Lido is “protected since 1894 by a mole nearly 2 M. in length”. D'Alpaos gives 1892 (below). Rights: public domain.

***L'architettura del Lido*, Comune di Venezia, Municipalità di Lido–Pellestrina.** [List of buildings](https://web.archive.org/web/20251118080134/http://www2.comune.venezia.it/lidoliberty/elenco.htm) · [Grand Hotel des Bains, record 087](https://web.archive.org/web/20251215150511/http://www2.comune.venezia.it/lidoliberty/scheda/087.htm) · [via Sebastiano Caboto 13, record 019](https://web.archive.org/web/20251210075015/http://www2.comune.venezia.it/lidoliberty/scheda/019.htm). Site 2004–2011, last updated 6 February 2009. It holds 254 building records, each with an extract of the map, the ICCD record, a description, drawings, photographs, archive and printed sources, and a year of construction. Where the year is unknown it gives the cadastral edition in which the building first appears: the Austro-Italian cadastre (1846–1925) or the Italian (1926–1945). Record 087 gives the Hotel des Bains to Francesco Marsich in 1900. Record 019 is dated only “documented in the Austro-Italian cadastre (1846–1925)”. Of the 60 records read, 27 give a year:

| Years | Records | Examples |
| --- | ---: | --- |
| 1900–1913 | 11 | The Hotel des Bains (1900), via Dardanelli 22 (1905–06), via Dandolo 20 (1906), the Padri Armeni's villa (1907), the Villa Margherita, now Hotel Atlanta (1908–09), the Villa Quarti (1909), via Sandro Gallo 25 (1911), the Villa Lisa by Sardi (1912), the Villa Isabella and the Villa Dalla Baratta (1913) |
| 1919–1931 | 16 | The Villa Margherita on via Caboto (1919), the Villa Anita and the Villa Viola (1923), several villas of 1924–1926, the Villa Jolanda (1931) |

Another 22 cite only the Austro-Italian cadastre, 6 only the Italian, and 3 say “before 1921”. The records are the best date source for the villa quarter: a year in a record is C (a secondary summary). Its archive sources, listed record by record, would raise it to A. Reuse: © Municipalità di Lido–Pellestrina, unverified.

**S. Nicoletto, *L'albergo tra Ottocento e Novecento: l'architettura per l'ospitalità a Venezia*.** [Thesis, PDF](https://unitesi.unive.it/retrieve/090ec1b7-2df9-47e9-9670-9026fbc697ed/tesi%20di%20laurea%20Sofia%20Nicoletto%20874388.pdf). Master's thesis, Università Ca' Foscari, 2023–2024, supervised by J. Gudelj. Chapters 3.III–3.VI (pp. 46–76), read in full text. Each date below is reported from a dated newspaper, poster or record that the thesis cites:

- Bathing establishments. Busetto, known as Fisola, built the first wooden establishment on piles from a design of 1852. The *Gazzetta di Venezia* described it on 18 July 1857. It closed in 1859 for the war and was rebuilt and enlarged from 1867 to 108 cabins, which a poster of 25 June 1868 describes. A popular bath opened in 1869, the Società Civile Bagni Lido took over in 1872, and by 1883 there were 600 cabins.
- The Grand Hotel des Bains was built in 1899–1900 by Emilio Pellesina and the brothers Francesco and Raffaello Marsich, and opened on 5 July 1900. A detached villa was joined to it in 1905–1906. In 1916 the central roof collapsed and the south wing was destroyed. Giovanni Sicher rebuilt it in 1924–1926, the clock was added in 1926 and the tunnel to the beach also dates from 1926. The thesis describes a central block of six storeys and two wings of five, without giving their date.
- The Ausonia & Hungaria was designed in 1905 by Nicolò Piamonte and opened in 1907. The *Gazzettino* of 19 March 1906 describes “130 rooms on five floors”, and the Comune opposed it for its height of about 20 m. Luigi Fabris's majolica front dates from 1914–1916.
- The Excelsior was planned from the winter of 1905 and opened on 21 July 1908, as the *Gazzetta di Venezia* of that day records.
- The electric tram reached the Des Bains after 1910. Before 1908 it ran to the Ospizio Marino.

Reuse: unverified.

## c. 1886

**Baedeker, *Italy*, part 1, *Northern Italy*, 8th edition (1889), p. 233.** [Page](https://archive.org/details/p1italyhandbookf00karl/page/233/mode/1up). Holder: Internet Archive (University of Toronto copy). Published 1889. The “excellent Lido Sea-baths”, May to November. A steamer runs hourly from the Riva degli Schiavoni in 12 minutes. From the landing place, which has a café, the baths are a 10-minute walk, or a tram ride. Chalets for lodging, a café-restaurant and an open-air theatre are attached to the baths. It grades the presence of the landing, the café, the tram, the baths, the chalets, the restaurant and the theatre B for the late 1880s, without positions. Rights: public domain.

**Baedeker 1889, p. 281.** [Page](https://archive.org/details/p1italyhandbookf00karl/page/281/mode/1up). Sea-baths and a restaurant; a tram from the quay to the baths. “The N. end of the Lido is defended by the Forte S. Niccolò”, with the Forte S. Andrea across the channel. Rights: public domain.

**N.-E. Vanzan Marchini, “Mare e salute al Lido di Venezia”.** [*TIMER*, 27 April 2018](https://timermagazine.press/2018/04/27/mare-e-salute-al-lido-di-venezia-fortuna-e-tramonto-delle-terapie-naturali/). The author leads the Centro italiano di storia sanitaria e ospedaliera. The physicians Namias and Levi set up the Ospizio Marino Veneto at Quattro Fontane in 1868. It moved in 1921 to a large plot by the sea at the Favorita, became the Ospedale al Mare in 1933 and is now “33 buildings, the theatre and the Liberty chapel”. Nicoletto gives 1869 for the opening. No sources are cited. Reuse: unverified.

## c. 1863

**Murray, *Handbook for travellers in Northern Italy*, 1863, p. 397.** [Page](https://archive.org/details/handbookfortrav24firgoog/page/397/mode/1up). Holder: Internet Archive (Google scan). Published 1863. The Lido shore is desolate. “Ancient Jewish sepultures, moss-grown, and half covered with drifted sand” lie there among a few old, stunted trees. Yet the Lido “is much frequented during the bathing season, Aug. and Sept.”, and a steamer runs several times a day from the Piazzetta. It ascribes Sanmicheli's pentagonal fort to San Nicolò, which is the fort of Sant'Andrea across the channel. It grades the near-absence of buildings on the seaward shore B. It conflicts with Nicoletto, for whom Fisola's establishment was closed from 1859 to 1867. See `islands-lido-c1863-bathing`. Rights: public domain.

## 1846

**ASVe, Austrian cadastre, group “10: Malamocco”.** [Catalogue record](https://asve.arianna4.cloud/patrimonio/88d09d05-eae1-47ef-aba6-147406d2fe79). In the [Austrian series](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache). The group has 19 entries: the key sheet, [F.U.](https://asve.arianna4.cloud/patrimonio/2599856a-0276-4d3a-9c4b-4b1390e71b10); sheets 1 to 17; and the [Rettifica 1841](https://asve.arianna4.cloud/patrimonio/5ea9a0fa-18ad-4719-8a81-78209ca1c77f) folder of six sheets. All have IIIF images. The sheet register [austrian-cadastre-sheets.csv](../city/austrian-cadastre-sheets.csv) lists them. Rights: restricted.

Read on the key sheet (restricted): “Comune censuario di Malamocco con Alberoni, Lido e Poveglia, Distretto I di Venezia”. The map is “desunta dal vero originale di campagna dell'anno 1808” and was revised against it in Milan on 4 April 1830. It was corrected for land and buildings with the changes found in the census campaign of 1830, signed 28 February 1831, and revised on 28 March 1832 and 5 February 1834. It was corrected again in 1841 and approved by decree of 15 January 1846. Its scale is 1:2,000. The union diagram places the 17 sheets along the island from San Nicolò (sheet I) to the Alberoni (sheets XV–XVII), with Poveglia on its own sheet. So one group covers the whole area at 1:2,000, from an 1808 survey brought up to 1830–1841. It grades footprints A after a local fit, with held-out checks, and also bears on c. 1729 (see below). Heights stay C.

**IUAV, Laboratorio di geomatica CIRCE, catalogue of the historic cadastres of the Città metropolitana di Venezia.** [Page](https://www.iuav.it/it/laboratorio-geomatica-circe-cataloghi-on-line/catasti-storici%20-di-Venezia). Made with the ASVe. It catalogues the Napoleonic, Austrian and Austro-Italian maps of each comune censuario of the province, searchable by comune, comune censuario and scale. Images are reduced to 72 dpi, and downloads need an IUAV login. The catalogue application itself did not load, so whether it holds Malamocco's Austro-Italian sheets is unknown. It is the lead for c. 1863 to 1913. Reuse: unverified.

**The Censo stabile attivato (the “catasto austro-italiano”).** [SAN record](http://dati.san.beniculturali.it/SAN/complarc_SIAS_san.cat.complArch.70436), already held. The open series of the Venice province maps, kept up to date from 1846 until the catasto terreni of 1926–1930. *L'architettura del Lido* dates buildings from it. No Malamocco sheet of this series was found online. See `islands-lido-austro-italian-sheets`.

## c. 1729

No survey of the Lido from around 1729 was found. Ughi's plan stops at the city. The nearest large-scale survey is Denaix's, 80 years later. It shows the Lido before the Austrian forts and the bathing resort, and it is the base for carrying c. 1729 back.

**A. Denaix, *Carta topografica idrografica militare della Laguna di Venezia*, surveyed 1809–1811.** [Atlas record](https://phaidra.unipd.it/detail/o:329362). Holder: Università di Padova, Biblioteca di Geografia (Phaidra). A photographic reproduction of the 36 sheets made in the early 1930s for the R. Magistrato alle Acque. Each sheet is a 7,524 × 10,447-pixel JPEG with a printed scale bar of 0–1,000 m, by which a pixel is about 0.4 m. Sheets 25 to 36 form the “Pianta particolare della città di Venezia e di tutti i canali che dal Regio Arsenale conducono ai Porti di Lido e Malamocco”. They draw buildings as solid blocks, fields and vineyards hatched, embankments, groynes and soundings. Rights: CC BY-NC-SA 4.0, as Phaidra states. The five Lido sheets:

- [Sheet 29](https://phaidra.unipd.it/detail/o:329331): Sant'Erasmo, Vignole, Certosa and San Nicolò. The “F.te di S. Nicolò del Lido” is a large enclosure laid out with avenues of trees. Inside it are the monastery with “Campanile”, a “Caserma”, a “Polveriera” and cisterns, a “Casa di Finanza”, a timber store, two guard posts and a circular mound named for a flagstaff. Its stone jetty ends in a breakwater on the sea. The “Cimitero degli Ebrei” lies south of it among enclosed fields, and Forte Sant'Andrea, with a telegraph, across the channel.
- [Sheet 30](https://phaidra.unipd.it/detail/o:329332): “S.ta Maria Elisabetta” and the fields of the northern Lido, the seaward shore, and Pellestrina across the Malamocco inlet.
- [Sheet 33](https://phaidra.unipd.it/detail/o:329335): Malamocco, with its village, the “Fortino di Malamocco” on the shore to the north and the “Madonna di Marina”, Poveglia, and the groynes along the sea.
- [Sheet 34](https://phaidra.unipd.it/detail/o:329336): the seaward Lido from Malamocco to the Alberoni, with fields, the sea embankment, stone groynes and a walled enclosure with a cross.
- [Sheet 32](https://phaidra.unipd.it/detail/o:329334): the Alberoni, with the “F.te Alberoni” and its batteries, and Forte San Pietro across the inlet.

For 1811 they grade the presence and approximate footprint of each building B, at a scale near that of the cadastre. They can be georeferenced on churches, the fort and canal mouths, with held-out checks. For c. 1729 they are C: carry back what they show, minus the changes dated after 1729, the Murazzi first of all.

**The Murazzi.** [Italian Wikipedia](https://it.wikipedia.org/wiki/Murazzi_(Venezia)). Proposed by Coronelli in 1716 and built under Zendrini from 1744 to 1782, in Istrian stone. The Lido section runs about 5 km from Ca' Bianca to near the Alberoni. The page's only note cites a parish weekly for the 1716 and 1744–1782 dates. D'Alpaos ([PDF](https://www.comune.venezia.it/sites/default/files/publicCPSM2/pubblicazioni/D_Alpaos_ICPSM_L_evoluzione_morfologica_della_laguna_di_Venezia_2010.pdf), already held) places a trial *murazzo* at the Capitello near the Malamocco inlet in 1738. He gives completion as 1785, and his ASVe drawings show the works. The Lido section is therefore absent in c. 1729 and present from 1846, with its start and end on the Lido undated. Reuse: CC BY-SA 4.0.

## 1500

No dated depiction of the Lido from around 1500 was read. The woodcut proof in the repo ends east at Sant'Elena, and the [woodcut label register](../../data/woodcut-labels.json) has no Lido label. Sabbadino's lagoon maps of 1556–1557 at the ASVe are [human-only action 2](../../../docs/human-actions.md#actions). What 1500 can show rests on documents and on carrying back:

- **San Nicolò.** The Romanesque church of 1053–1063 stood until the new church of 1627–1628 ([San Nicolò note](../early/san-nicolo.md); [Lazzaretto et al.](https://doi.org/10.3280/oa-1430-c910)). The monastery's form in 1500 is undrawn. Denaix's precinct of 1809–1811 is its later state. Italian Wikipedia ([entry](https://it.wikipedia.org/wiki/Lido_di_Venezia)) places a fort at San Nicolò in the twelfth century and a permanent fort in 1591, citing Scroccaro's *I forti di Venezia* (note 3).
- **Malamocco.** The village on the Lido replaced the old Metamauco, which Baedeker 1913 (p. 412) says the sea swallowed early in the twelfth century. The Enciclopedia Italiana ([Treccani](https://www.treccani.it/enciclopedia/malamocco_%28Enciclopedia-Italiana%29/), already held) locates it broadly. Italian Wikipedia dates its church of Santa Maria Assunta to the fifteenth century, without a note. OpenStreetMap tags it twelfth century.
- **The Jewish cemetery.** Italian Wikipedia has its ground assigned in 1389, without a note. The commonly cited grant of 1386 was not checked against a document.
- **Ground.** Fields, vineyards and market gardens, which Denaix still shows in 1809–1811, and Baedeker in 1913 for Malamocco.

So 1500 is C for the presence of San Nicolò, Malamocco and its church, and the cemetery ground. Their footprints are C, carried back from Denaix minus later changes, and their heights D.

## Dated events

The full list, with positions, sources and grades, is in [lido-events.json](../../data/islands/lido-events.json). The main dated changes:

| Date | Change | Grade | Main source |
| --- | --- | --- | --- |
| 1053–1063; 1627–1628 | San Nicolò: Romanesque church, then the new church | C | San Nicolò note |
| 1386 or 1389 | The Jewish cemetery's ground assigned | C | Italian Wikipedia |
| 1646–1726 | Forte Alberoni (search summary only; 1700 in Italian Wikipedia) | C | Italian Wikipedia |
| 1744–1782 | The Murazzi, Ca' Bianca to the Alberoni (1785 in D'Alpaos) | C | Murazzi entry, D'Alpaos |
| 1806–1811 | Forte di San Nicolò as Denaix draws it; OpenStreetMap gives 1806 | B | Denaix sheet 29 |
| before 1838 | Forte Quattro Fontane | C | fortificazioni.net |
| 1839–1845 | North jetty of the Malamocco inlet, at the Alberoni (south jetty finished 1872) | C | D'Alpaos |
| 1847 | Forte Malamocco (demolished 1924, Italian Wikipedia) | C | Italian Wikipedia |
| 1849–1850 | Batteria Rocchetta, Alberoni | C | fortificazioni.net |
| 1857 | Fisola's wooden bathing establishment, closed 1859, rebuilt 1867–1868 | C | Nicoletto |
| 1868 | Ospizio Marino Veneto at Quattro Fontane (1869 in Nicoletto) | C | Vanzan Marchini |
| 1872–1894 | The Lido inlet's jetties (finished 1892 in D'Alpaos, 1894 in Baedeker) | C | D'Alpaos, Baedeker 1913 |
| 1899–1900 | Grand Hotel des Bains; enlarged 1905–1906; damaged 1916; rebuilt 1924–1926 | C | Nicoletto, *L'architettura del Lido* |
| 1905–1907 | Ausonia & Hungaria, five floors | C | Nicoletto |
| 1907–1908 | Excelsior Palace | C | Baedeker 1913, Nicoletto |
| 1900–1913 | The first villa quarter along the Gran Viale and the streets north of it | C | *L'architettura del Lido*, ISTAT |
| 1915; 1926; 1935 | Airfield at San Nicolò; first civil flight; terminal | C | Airport history |
| 1919–1945 | Second villa quarter; 421 residential buildings standing in 2011 | C | ISTAT, *L'architettura del Lido* |
| 1921; 1933 | Ospizio Marino moved to the Favorita; renamed Ospedale al Mare | C | Vanzan Marchini |
| 1928 | Golf course on part of the Alberoni fort | C | Italian Wikipedia |
| 1934–1938 | Forte Quattro Fontane demolished, its casemate kept under the new Casinò, finished 1938 | C | fortificazioni.net |
| 1937 | Palazzo del Cinema | C | Catalogo generale |
| 1946–1970 | The centre, from Quattro Fontane to Ca' Bianca, and the Alberoni built up; 839 residential buildings | C | ISTAT |

## What the evidence supports

**Today.** Every building from OpenStreetMap outlines with CTRN eaves and LiDAR heights, at A, once the extracts reach the Lido. Check LiDAR coverage first. Where it is missing, the ISTAT storey classes give C heights by section.

**1997.** Today's residential stock less at most 44 buildings dated after 1990, which the 1994 and 1998 orthophotos place. Each building present in both flights is A. The MOSE works at both inlets must be removed and the jetties shown as they were. The Ospedale al Mare, the Casinò and the Des Bains stood and were in use. Grade A for buildings seen in both flights, C for those seen only in 1998.

**1913.** Start from the 1846 cadastre carried forward. Add the resort from Baedeker's plan, which shows the hotels, the Stabilimento, the Colonia Bagni Marini, the streets and the built plots north of the Excelsior, at B for presence and C for footprint. Date each villa from *L'architettura del Lido*: keep a villa only with a year of 1913 or earlier, or a “before 1921” bracket confirmed by the plan. Use the ISTAT pre-1919 count (389 standing in 2011) as a check: the north band should carry most of them, and Malamocco about 120. Give the Excelsior, the Des Bains and the Hungaria their dated forms. Show both inlet jetties finished and the Forte Quattro Fontane disarmed but standing. Baedeker's “large new fort” between Malamocco and the Alberoni is not identified. Heights are C until the CRV-F photographs are read, among them the Hungaria's five floors, which a newspaper of 1906 reports.

**c. 1886.** The 1846 stock with the Austrian forts and batteries, the Malamocco jetties, and the resort's first core: the landing with its café at Santa Maria Elisabetta, the tram, the bathing establishment with chalets, restaurant and theatre, and the Ospizio Marino at Quattro Fontane. All of these are B for presence from Baedeker 1889 and C for footprint. The Lido inlet's jetties were under construction, and their 1886 extent is unknown.

**c. 1863.** The 1846 stock plus the Forte Malamocco (1847), the Batteria Rocchetta (1849–1850) and the Alberoni north jetty (1845). No resort town. The bathing establishment's presence is uncertain (Murray against Nicoletto). Footprints A where the 1846 sheet stands unchanged, C for the new forts.

**1846.** The Austrian sheets of group 10 at A after a local fit, from San Nicolò to the Alberoni, checked against Denaix. Heights C. The Murazzi, the Forte Quattro Fontane and the Alberoni north jetty (finished 1845) stand.

**c. 1729.** Denaix's 1809–1811 buildings and the 1846 sheets carried back as block groups at C, without the Murazzi, the Napoleonic works at San Nicolò, Quattro Fontane, and anything else Denaix or the cadastre date after 1729. The San Nicolò precinct, Malamocco, the Alberoni fort and the scattered farmhouses remain.

**1500.** San Nicolò's precinct, Malamocco village and church, and the cemetery ground at C, with heights D, among fields. Nothing at B.

## Questions this register opens

Recorded in [the gap file](../../directory/gaps/islands-lido.json).

- `islands-lido-austro-italian-sheets`: Malamocco's sheets of the Censo stabile attivato (1846–1925), with their updates, are not located online. They would grade c. 1863 to 1913 footprints A.
- `islands-lido-crv-photographs`: the Catalogo generale's photographs of the Lido from c. 1894–1915 (IRE archive, Filippi) refused automated access. They would grade 1913 heights and fronts B.
- `islands-lido-c1863-bathing`: whether a bathing establishment stood in c. 1863.
- `islands-lido-jetty-dates`: when work on the Lido inlet's jetties began, and whether they were finished in 1892 or 1894.
- `islands-lido-mose-works`: the dates and outlines of the MOSE works at both inlets.
- `islands-lido-1997-flight`: an aerial flight closer to 17 September 1997 than 1994 and 1998.
- `islands-lido-fort-dates`: the build and demolition dates of the forts, which conflict between sources.
- `islands-lido-architecture-records`: the 194 building records of *L'architettura del Lido* not yet read.
- `islands-lido-1500-depiction`: a dated depiction of the Lido around 1500, and the 1808 field survey of Malamocco behind the Austrian sheets.

## Not verified

- The Catalogo generale photograph records known from search summaries only: CRV-F_0013047 and CRV-F_0013048 (the Des Bains, c. 1902), CRV-F_0013055 (Piazzale Santa Maria Elisabetta from the lagoon, 1894–1897), CRV-F_0013024 (Grand Hotel Lido, 1894–1897), CRV-F_0020738 (the Excelsior, 1894–1915), CRV-F_0019848 (the beach with the Stabilimento, c. 1902), CRV-F_0019046 (the plan of the former Armenian land, before 1925) and CRV-F_0015091 (the Errera tomb in the Jewish cemetery, 1902).
- Search summaries gave Forte Alberoni as designed in 1646, finished in 1726 and rebuilt by the Austrians in 1856, and the Ospizio's first timber building as 200 beds with a floor added in 1873. Neither page was opened.
- Search summaries gave the Palazzo del Cinema's opening as 10 August 1937, and the demolition of parts of the San Nicolò fort for the runway as 1936. Neither was read in a source.
- The Habsburg military surveys (von Zach, 1798–1805; the second survey of Lombardy–Venetia, 1818–1829) and the Atlante della Laguna's georeferenced lagoon maps (Denaix 1811, De Bernardi 1843, Genio Civile 1901, the 1932 hydrographic chart) refused automated access.
- No digital copy of Talenti's *Come si crea una città. Il Lido di Venezia* (Padua, 1921), the main early history of the resort, was found.
- Coronelli's *Isolario* (1696) is said in an auction listing to include a plate of the forts of San Pietro and Malamocco. It was not found online.
