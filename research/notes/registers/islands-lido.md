# Lido source register, 1500 to Today

This register collects the evidence for drawing the Lido, from San Nicolò to the Alberoni with Malamocco, in the editions 1500, c. 1729, 1846, c. 1863, c. 1886, 1913, 17 September 1997 and Today (November 2026). It covers the `lido` area of the [islands plan](../../../docs/islands-3d-plan.md#production-areas). Before 1500 the Lido belongs to `lido-mainland-edge`, whose register is [lido-mainland-edge.md](lido-mainland-edge.md). This register changes no data and no scene. Its dated events and the best source for each edition are in [lido-events.json](../../data/islands/lido-events.json).

**The island sheets are held.** The Austrian cadastre's group for Malamocco is the strongest source for 1846. Until the archive confirms that the clearance covers the island groups ([human-only action 30](../../../docs/human-actions.md#actions), gap `islands-austrian-sheet-clearance`), nothing read on those sheets enters the bake, the tiles or any published file. What was read on them is in a separate, non-public note, [islands-lido-cadastre.md](islands-lido-cadastre.md). This register and its event list give builders an open baseline instead. Its geometry comes from OpenStreetMap and Baedeker's 1913 plan. Its dates come from the texts and records below. Denaix's survey serves only as a presence check until its reuse is settled. A feature with no open support is held, not drawn.

It registers 36 new sources and cites 17 that the directory already holds, two of them only in the restricted note.

| Kind | New | Already held |
| --- | ---: | --- |
| Dated maps and plans: the Denaix lagoon atlas and five of its Lido sheets (1809–1811), Baedeker's 1913 plan of the Lido, and two dated maps of the Lido inlet on the MOSE site (1878; 1897–1901) | 9 | — |
| Archive and catalogue records: Austrian cadastre group 10 at ASVe, and the IUAV catalogue of historic cadastres | 2 | The ASVe Austrian series, the SAN record of the Censo stabile attivato and the IUAV index of dated aerial frames; the group's key sheet and 1841 folder, in the restricted note |
| Dated guidebook text: Murray 1863, Baedeker 1886 (two pages), 1889 (one) and 1913 (three) | 7 | — |
| Statistical datasets: ISTAT's 2011 census variables by section and the section boundaries | 2 | — |
| Heritage and building records: the Catalogo generale record of the Palazzo del Cinema, and the Comune di Venezia's *L'architettura del Lido* (list and two building records) | 4 | — |
| Scholarship: Nicoletto's thesis on the grand hotels (2024), Vanzan Marchini on the Ospedale al Mare (2018) | 2 | D'Alpaos (2010), Bernardello and Merlo on San Nicolò (2021), the 2025 scan-to-BIM study of San Nicolò |
| Web and reference: Italian Wikipedia (two entries), four fortificazioni.net pages, the airport's history, three MOSE pages | 10 | Treccani on Malamocco |
| Measured modern sources | — | The CTRN building layer (two records), the PST coastal LiDAR surface and terrain models (2008), the regional aerial archive, the 1994 and 2000 national orthophotos, the 17 September 1997 Landsat scene |

By edition the new sources fall as follows. Some serve more than one.

| Edition | New sources that establish built form |
| --- | --- |
| Today and 1997 | ISTAT 2011 (2), the MOSE pages (3), the Palazzo del Cinema record, the airport history, Nicoletto |
| 1913 | Baedeker 1913 (3), *L'architettura del Lido* (3), Nicoletto, the 1897–1901 inlet map, fortificazioni.net (2) |
| c. 1886 | Baedeker 1886 (2) and 1889, Nicoletto, Vanzan Marchini, fortificazioni.net (4) |
| c. 1863 | Murray 1863, Nicoletto, fortificazioni.net (2) |
| 1846 | The Denaix sheets (6), as a presence check; ASVe group 10, held; the IUAV catalogue |
| c. 1729 | The Denaix sheets (6), as a presence check; the Alberoni fort page; the Murazzi entry |
| 1500 | None new. The register uses Bernardello and Merlo and the San Nicolò studies, already held. |

## Method

- Maps were read on the holders' own scans. The Denaix sheets were downloaded at full resolution from Phaidra, the University of Padua's repository, on 11 December 2026. Baedeker's plans and text were read on the Internet Archive's page images and text layer. The two inlet maps were read on the MOSE site's history slider.
- The Austrian group was listed through the ASVe catalogue's public interface. Its key sheet was read only for the restricted note.
- The building records of *L'architettura del Lido* were read in the Internet Archive's copies, because the Comune's site returned a gateway error. Of 254 records listed, 60 copies could be retrieved. The figures below come from those 60.
- The ISTAT building ages were summed from the 2011 census table by section. Each section was placed by the centre of its bounding box on the 2011 boundary file, and the Lido strip was cut into four bands by latitude. The bands are this register's own grouping.
- Positions in the event list come from the OpenStreetMap snapshot in `public/modern/14`. Each one was tested against that snapshot's water polygons, and none lies in water. A position marked approximate is a locator reasoned from a dated plan or text. It is not the feature's geometry.
- The Catalogo generale's photograph records (series CRV-F, Archivio storico IRE, photographs by Tomaso Filippi) refused automated access behind a proof-of-work check. Their titles and dates are known only from search summaries, so they are not registered. See [Not verified](#not-verified).
- “Survey” is the date of the field work. “Published” is the date of the print or record.

## Today and 1997

**Measured sources already held.** The CTRN building layer ([ARPAV layer](https://gaia.arpa.veneto.it/layers/geonode:v_edifici); [regional metadata](https://idt2.regione.veneto.it/geoportal/catalog/search/resource/details.page?uuid=r_veneto:edifici_veneto)) gives outlines and eaves heights. The city grades its heights C, because the survey dates of its records and its vertical datum are unconfirmed ([city survey evidence](../city/city-survey-evidence.md)). The only dated surface model is the PST coastal LiDAR of 9–12 February 2008 ([DSM](https://data.europa.eu/data/datasets/m_amte-299fn3-5483b4fa-b57f-4004-9738-2c2ccbb3935c?locale=en), [DTM](https://data.europa.eu/data/datasets/m_amte-299fn3-61d956e7-18a2-4eff-fc53-d88b6afdb04f?locale=en)). A building's height is the surface model minus the terrain model, and it grades the 2008 state A. Only one tile of that survey has been downloaded, and its coverage of the Lido was not checked ([LiDAR check](../city/veneto-lidar-verification.md)). For 1997, the national black-and-white orthophoto series ([WMS](https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0)) was flown over several years. AIMA date queries at San Nicolò, Santa Maria Elisabetta, Malamocco and Alberoni gave August 1996. [Method and sample points](gaps-cartography-city-surveys.md#reproducing-the-imagery-and-footprint-queries) The 2000-series colour orthophoto was flown in 1998 ([WMS](http://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map)). The sampled dates give corroboration for the bracketing flights. The regional archive may hold originals nearer the date ([aerial archive](https://idt2.regione.veneto.it/portfolio/aereofototeca/)). The [Landsat scene](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LT05_L2SP_191029_19970917_02_T1) of the day shows the shore and the jetties at 30 m, not buildings.

**IUAV, index of aerial frames (already held).** [Layer “foto”](https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1). Holder: Università Iuav di Venezia, Laboratorio di geomatica CIRCE, on ArcGIS Online. It lists each frame with its flight, code, support and photo date. Queried over the Lido on 11 December 2026, it gives frames of the 1994 Venice flight dated 29 April and 3 May 1994, and of the 1999 central Veneto flight dated 10 May, 31 August and 6 September 1999. They cover the Lido from San Nicolò to the Alberoni, for example 1994venezia_19_511 (3 May 1994) and 1999venetocent_48_1362 (31 August 1999) over Santa Maria Elisabetta and the Excelsior. They are the verified local capture dates either side of 17 September 1997. The 1994 frames are prints, so each needs a local fit. Reuse: unverified.

**ISTAT, 2011 census, variables by census section.** [Table, ZIP](https://www.istat.it/storage/cartografia/variabili-censuarie/dati-cpa_2011.zip). Holder: ISTAT. Census date: 9 October 2011. Published 2015. For each section it counts residential buildings by period of construction (before 1919, 1919–1945, 1946–1960, 1961–1970, 1971–1980, 1981–1990, 1991–2000, 2001–2005, after 2005) and by storeys (1, 2, 3, 4 or more). The periods are what owners declared. The counts are a check on a section's stock, not a date for any one building. Rights: CC BY 4.0.

**ISTAT, 2011 census section boundaries, Veneto.** [Shapefile, ZIP](https://www.istat.it/storage/cartografia/basi_territoriali/WGS_84_UTM/2011/R05_11_WGS84.zip). Holder: ISTAT. WGS84 UTM 32N. The Lido's sections carry locality code 2704210015 (Lido, 15,719 residents, which reaches Malamocco) and 2704220021 (Alberoni). Rights: CC BY 4.0.

Residential buildings standing in 2011, by period of construction:

| Band (latitude) | Sections | Residents | Buildings | Before 1919 | 1919–45 | 1946–60 | 1961–70 | 1971–80 | 1981–90 | 1991–2000 | After 2000 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| North, from San Nicolò to the Gran Viale (above 45.405° N) | 99 | 7,654 | 1,007 | 238 | 300 | 254 | 110 | 71 | 17 | 13 | 4 |
| Centre, from Quattro Fontane to Ca' Bianca (45.385°–45.405°) | 67 | 5,593 | 536 | 29 | 88 | 140 | 190 | 55 | 31 | 1 | 2 |
| Malamocco (45.364°–45.385°) | 27 | 2,482 | 331 | 120 | 8 | 47 | 28 | 43 | 77 | 1 | 7 |
| Alberoni (below 45.364°) | 14 | 765 | 129 | 2 | 25 | 47 | 23 | 10 | 6 | 2 | 14 |
| **Lido** | **207** | **16,494** | **2,003** | **389** | **421** | **488** | **351** | **179** | **131** | **17** | **27** |

The north band and Malamocco hold almost all the residential buildings older than 1919. The centre was built mostly from 1946 to 1970, and the Alberoni from 1919 to 1970. Only 44 residential buildings standing in 2011 declare a date after 1990. That count leaves out non-residential buildings, buildings demolished before 2011 and buildings put up after 2011, so it is a check on the 1997 stock, not a way to build it. Storeys: 75 residential buildings have one, 566 two, 595 three and 767 four or more.

**The MOSE works.** [Lido inlet](https://mosevenezia.eu/bocca-di-lido/) · [Malamocco inlet](https://mosevenezia.eu/bocca-di-malamocco/) · [Chronology](https://mosevenezia.eu/cronologia/). The project's own pages, read 11 December 2026. The works began officially on 14 May 2003. At the Lido inlet, “lungo il lato sud della bocca è stato ampliato il molo esistente”, so the San Nicolò jetty was widened, not replaced. A new island of 9 ha was built in the middle of the inlet, with the plant for both barriers, a refuge harbour of two basins and a curved breakwater of about 1 km outside. At the Malamocco inlet the additions are a navigation lock on the Pellestrina side, a curved breakwater of 1,280 m outside the inlet, and a temporary construction peninsula on the south bank. The pages give no completion dates. So the 1997 jetties are the jetties of the dated 1994 and 1999 frames. Today keeps them, adds the permanent MOSE structures and widens the San Nicolò jetty. The construction peninsula was temporary, so its Today geometry is held until dated imagery shows its current extent. Reuse: unverified.

**Other changes between 1997 and Today, from the sources read.**

- The Grand Hotel des Bains closed. OpenStreetMap tags it a ruin with a start date of 1900. The closing year was not found.
- The Ospedale al Mare: its last patients left on 2 October 2003, according to a search summary of the Ateneo Veneto's page, which was not opened. Italian Wikipedia gives 2006 for the closure (note 18, *Il Sole 24 Ore*, 2018). It was open in 1997.
- The Palazzo del Casinò served as the summer casino until the late 1990s (Italian Wikipedia, no note).

**Catalogo generale dei Beni Culturali, Palazzo del Cinema, record 0500266691.** [Record](https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500266691). Read in the Internet Archive's copy of 4 September 2026, because the catalogue refused automated access. Record compiled 1997, updated 2017 by the Soprintendenza. It gives the date 1937, the design to Luigi Quagliata (1899–1991) and the address on the Lungomare Guglielmo Marconi. It gives no storeys or plan. It grades the building's date C (a catalogue summary). Metadata CC BY 4.0. Reuse: unverified.

**Aeroporto Nicelli, history page.** [Storia](https://www.veniceairportlido.com/storia). Holder: the airport's operator. Read 11 December 2026. It gives the field's origins in 1915 as a military airfield, the first scheduled civil flight in 1926, terminal works from 1926, the terminal by Mario Emmer, its inauguration on 4 February 1935 “(although some sources say March 1935)”, the move of most traffic to Marco Polo in 1961 and the restoration of 2006–2008. It does not say the field lay on the fort's parade ground. Reuse: unverified.

## 1913

**Baedeker, *Northern Italy*, 14th edition (1913), p. 411, with the plan “Lido, 1:20,000”.** [Page](https://archive.org/details/northernitalyi00karl/page/411/mode/1up). Holder: Internet Archive. Drawn by Wagner & Debes, Leipzig. Published 1913. The plan prints buildings in orange and keys the hotels: a, the Excelsior; b, the Grand Hotel des Bains; c to i, the other hotels and pensions of p. 341. It names Santa Maria Elisabetta and the steamer landings, the Viale Vittorio Emanuele III, the Teatro, the Aquarium, the Stabilimento dei Bagni with its post office, the Gran Viale a Mare, the “Capanne del Comune”, the Colonia Bagni Marini, the Giardini Pubblici, the Parco, the Tiro al Piccione, the Excelsior's own bathing establishment (“Stabil. Bagni Excelsior”), the Ciclodromo e Maneggio and the Lido Express landing. The Stabilimento dei Bagni at the sea end of the Gran Viale and the Excelsior's baths are separate establishments. The plan reaches from the Riviera San Nicolò south to the Excelsior. It grades the presence of named buildings B for 1913, and their footprints B where the plan's block matches a modern outline. Villas it draws only as generalised blocks. It can be georeferenced on the street grid and the shore. The text above it says the Stabilimento dei Bagni was “enlarged in 1908”. Rights: public domain.

**Baedeker 1913, p. 412.** [Page](https://archive.org/details/northernitalyi00karl/page/412/mode/1up). Bathing boxes of the Società dei Bagni and of the municipality; the Gran Viale a Mare running south-west past the Colonia Bagni Marini, “the dismantled Forte Quattro Fontane” and the Excelsior Palace to Malamocco, with a road on the lagoon side. Malamocco has 3,000 inhabitants, “a dilapidated palace of the Podestà” and extensive market gardens. South of it the road passes “a large new fort” on the way to the Alberoni. Rights: public domain.

**Baedeker 1913, p. 341.** [Page](https://archive.org/details/northernitalyi00karl/page/341/mode/1up). The Lido's hotels in 1913: the Excelsior Palace, “erected in 1907–8 in the Moorish-Venetian style by Giov. Sardi”, with a view-tower and 500 beds; the Grand Hotel des Bains, with park, 500 beds; the Villa Regina, 80; the Splendide, 150; the Hungaria Palace, 170; the Central Moderne, 150, “new”. At the landing are the Grand Hotel Lido, 210 beds, the Pensione Laguna and the Corno d'Oro. Rights: public domain.

**Baedeker 1913, p. 416.** [Page](https://archive.org/details/northernitalyi00karl/page/416/mode/1up). The Porto di Lido is “protected since 1894 by a mole nearly 2 M. in length”. This dates one mole, not both. See the inlet maps under [c. 1886](#c-1886). Rights: public domain.

***L'architettura del Lido*, Comune di Venezia, Municipalità di Lido–Pellestrina.** [List of buildings](https://web.archive.org/web/20251118080134/http://www2.comune.venezia.it/lidoliberty/elenco.htm) · [Grand Hotel des Bains, record 087](https://web.archive.org/web/20251215150511/http://www2.comune.venezia.it/lidoliberty/scheda/087.htm) · [via Sebastiano Caboto 13, record 019](https://web.archive.org/web/20251210075015/http://www2.comune.venezia.it/lidoliberty/scheda/019.htm). Site 2004–2011, last updated 6 February 2009. It holds 254 building records, each with an extract of the map, the ICCD record, a description, drawings, photographs, archive and printed sources, and a year of construction. Where the year is unknown it gives the cadastral edition in which the building first appears: the Austro-Italian cadastre (1846–1925) or the Italian (1926–1945). Record 087 gives the Hotel des Bains to Francesco Marsich in 1900. Record 019 is dated only “documented in the Austro-Italian cadastre (1846–1925)”. Of the 60 records read, 27 give a year:

| Years | Records | Examples |
| --- | ---: | --- |
| 1900–1913 | 11 | The Hotel des Bains (1900), via Dardanelli 22 (1905–06), via Dandolo 20 (1906), the Padri Armeni's villa (1907), the Villa Margherita, now Hotel Atlanta (1908–09), the Villa Quarti (1909), via Sandro Gallo 25 (1911), the Villa Lisa by Sardi (1912), the Villa Isabella and the Villa Dalla Baratta (1913) |
| 1919–1931 | 16 | The Villa Margherita on via Caboto (1919), the Villa Anita and the Villa Viola (1923), several villas of 1924–1926, the Villa Jolanda (1931) |

Another 22 cite only the Austro-Italian cadastre, 6 only the Italian, and 3 say “before 1921”. A year in a record grades the building's date C (a secondary summary). The archive sources the records list, building by building, would raise it to A. Reuse: © Municipalità di Lido–Pellestrina, unverified.

**S. Nicoletto, *L'albergo tra Ottocento e Novecento: l'architettura per l'ospitalità a Venezia*.** [Thesis, PDF](https://unitesi.unive.it/retrieve/090ec1b7-2df9-47e9-9670-9026fbc697ed/tesi%20di%20laurea%20Sofia%20Nicoletto%20874388.pdf). Master's thesis, Università Ca' Foscari, 2023–2024, supervised by J. Gudelj. Chapters 3.III–3.VI (pp. 46–76), read in full text. Each date below is reported from a dated newspaper, poster or record that the thesis cites:

- Bathing establishments. Busetto, known as Fisola, built the first wooden establishment on piles from a design of 1852. The *Gazzetta di Venezia* described it on 18 July 1857. It closed in 1859 for the war and was rebuilt and enlarged from 1867 to 108 cabins, which a poster of 25 June 1868 describes. A popular bath opened in 1869, the Società Civile Bagni Lido took over in 1872, and by 1883 there were 600 cabins. The thesis does not locate the first establishment on a plan.
- The Grand Hotel des Bains was built in 1899–1900 by Emilio Pellesina and the brothers Francesco and Raffaello Marsich, and opened on 5 July 1900. A detached villa was joined to it in 1905–1906. In 1916 the central roof collapsed and the south wing was destroyed. Giovanni Sicher rebuilt it in 1924–1926, the clock was added in 1926 and the tunnel to the beach also dates from 1926. The thesis describes a central block of six storeys and two wings of five, without giving their date.
- The Ausonia & Hungaria was designed in 1905 by Nicolò Piamonte and opened in 1907. The *Gazzettino* of 19 March 1906 describes “130 rooms on five floors”, and the Comune opposed it for its height of about 20 m. Luigi Fabris's majolica front dates from 1914–1916.
- The Excelsior was planned from the winter of 1905 and opened on 21 July 1908, as the *Gazzetta di Venezia* of that day records.
- The electric tram reached the Des Bains after 1910. Before 1908 it ran to the Ospizio Marino.

Reuse: unverified.

## c. 1886

**Baedeker, *Italy*, part 1, *Northern Italy*, 7th edition (1886), p. 234.** [Page](https://archive.org/details/italyhandbookfo35firgoog/page/234/mode/1up). Holder: Internet Archive (Harvard copy, scanned by Google). Published 1886. “The baths on the Lido … are much pleasanter”, from May to November. A steamer runs hourly from the Riva degli Schiavoni in 12 minutes, and the ticket includes the bath and the tram. From the landing place, which has a café (“poor”), the baths are a 10-minute walk or a tram ride. A café-restaurant with a band in the evenings is attached to the baths, and there is an open-air theatre. It dates the presence of the landing café, the tram, the baths, the café-restaurant and the theatre to the mid-1880s, without positions. Rights: public domain.

**Baedeker 1886, p. 283.** [Page](https://archive.org/details/italyhandbookfo35firgoog/page/283/mode/1up). Sea-baths and a restaurant; a tram from the quay to the baths. “The N. end of the Lido is defended by the Forte S. Niccolò”, with the Forte S. Andrea across the channel. Rights: public domain.

**Baedeker, *Italy*, part 1, *Northern Italy*, 8th edition (1889), p. 233.** [Page](https://archive.org/details/p1italyhandbookf00karl/page/233/mode/1up). The same account as 1886, adding chalets for lodging visitors at the baths. Among the guides consulted, this is the first that names the chalets. Rights: public domain.

**The Lido inlet in 1878 and 1897–1901.** [Map labelled “1878 – Marcon”](https://mosevenezia.eu/wp-content/uploads/2024/11/MOSE_bocca-lido-storia-1878.jpg) · [Map labelled “1897–1901 – Magistrato”](https://mosevenezia.eu/wp-content/uploads/2024/11/MOSE_bocca-lido-storia-1897.jpg). Two images in the history slider of the MOSE site's Lido page, 1,200 × 800 pixels, each with today's outlines in red dashes. The site gives no holder, author or caption beyond these labels. On the 1878 map the inlet has no jetties: only the red dashes mark where they now run. On the 1897–1901 map both jetties stand, the San Nicolò jetty running out from the north end of the Lido. So the San Nicolò jetty was built after the 1878 map and stood by 1897–1901. D'Alpaos ([PDF](https://www.comune.venezia.it/sites/default/files/publicCPSM2/pubblicazioni/D_Alpaos_ICPSM_L_evoluzione_morfologica_della_laguna_di_Venezia_2010.pdf), already held) gives the jetties as finished in 1892, and Baedeker 1913 dates one mole to 1894. The start of each arm and its extent in c. 1886 are unknown, so c. 1886 holds both. Reuse: unverified.

**N.-E. Vanzan Marchini, “Mare e salute al Lido di Venezia”.** [*TIMER*, 27 April 2018](https://timermagazine.press/2018/04/27/mare-e-salute-al-lido-di-venezia-fortuna-e-tramonto-delle-terapie-naturali/). The author leads the Centro italiano di storia sanitaria e ospedaliera. The physicians Namias and Levi set up the Ospizio Marino Veneto at Quattro Fontane in 1868. It moved in 1921 to a large plot by the sea at the Favorita, became the Ospedale al Mare in 1933 and is now “33 buildings, the theatre and the Liberty chapel”. Nicoletto gives 1869 for the opening. No sources are cited. Neither Baedeker of 1886 nor of 1889 mentions the Ospizio. Its presence in c. 1886 is C from these founding histories. Its c. 1886 footprint is held, and the Colonia Bagni Marini on the 1913 plan gives only an approximate locator. Reuse: unverified.

**The Austrian forts.** [Forte Malamocco](https://www.fortificazioni.net/forti/Malamocco.htm) · [Batteria Rocchetta](https://www.fortificazioni.net/batterie/Rocchetta.htm) · [Quattro Fontane](https://www.fortificazioni.net/forti/QuattroFontane.htm). Three pages of fortificazioni.net, read 11 December 2026, each with an Austrian plan of the work and no bibliography.

- Forte Malamocco was “built by the Austrians before 1847”, surrounded by a water moat, with a loopholed wall facing the sea. Its adaptation for a sanatorium began around 1924. The page describes a conversion, and the entrance survives. Italian Wikipedia says the fort was demolished in 1924. OpenStreetMap keeps a feature for it.
- The Batteria Rocchetta at the Alberoni was studied in 1845–1847 and built by the Austrians in 1849–1850, south of the old Forte Alberoni. It is an open battery with a straight face and a moat 10–14 m wide.
- The Quattro Fontane beach battery was “built before 1838”: a casemate of several storeys with a water moat. It was demolished between 1934 and 1936 for the Palazzo del Cinema and the Casinò. Eugenio Miozzi's Casinò, finished in 1938, keeps the casemate as the foundation of its seaward wing.

Reuse: unverified.

## c. 1863

**Murray, *Handbook for travellers in Northern Italy*, 1863, p. 397.** [Page](https://archive.org/details/handbookfortrav24firgoog/page/397/mode/1up). Holder: Internet Archive (Google scan). Published 1863. The Lido shore is desolate. “Ancient Jewish sepultures, moss-grown, and half covered with drifted sand” lie there among a few old, stunted trees. Yet the Lido “is much frequented during the bathing season, Aug. and Sept.”, and a steamer runs several times a day from the Piazzetta. It ascribes Sanmicheli's pentagonal fort to San Nicolò, which is the fort of Sant'Andrea across the channel. It establishes bathing on the Lido in 1863, not Fisola's structure, which Nicoletto has closed from 1859 to 1867. The establishment's geometry is held. Rights: public domain.

## 1846

**ASVe, Austrian cadastre, group “10: Malamocco”.** [Catalogue record](https://asve.arianna4.cloud/patrimonio/88d09d05-eae1-47ef-aba6-147406d2fe79), in the [Austrian series](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache). The catalogue lists 19 entries: the key sheet, sheets 1 to 17 and a folder of six 1841 corrections, all with IIIF images. Rights: restricted. The group is held until the island clearance is confirmed. Its readings are in the [restricted note](islands-lido-cadastre.md).

**IUAV, Laboratorio di geomatica CIRCE, catalogue of the historic cadastres of the Città metropolitana di Venezia.** [Page](https://www.iuav.it/it/laboratorio-geomatica-circe-cataloghi-on-line/catasti-storici%20-di-Venezia). Made with the ASVe. It catalogues the Napoleonic, Austrian and Austro-Italian maps of each comune censuario of the province, searchable by comune, comune censuario and scale. Images are reduced to 72 dpi, and downloads need an IUAV login. The catalogue application itself did not load, so whether it holds Malamocco's Austro-Italian sheets is unknown. It is the lead for c. 1863 to 1913. Reuse: unverified.

**The Censo stabile attivato (the “catasto austro-italiano”).** [SAN record](http://dati.san.beniculturali.it/SAN/complarc_SIAS_san.cat.complArch.70436), already held. The open series of the Venice province maps, kept up to date from 1846 until the catasto terreni of 1926–1930. *L'architettura del Lido* dates buildings from it. No Malamocco sheet of this series was found online. See `islands-lido-austro-italian-sheets`.

**Until the clearance.** 1846 rests on the open baseline: modern outlines in the old cores of San Nicolò, Malamocco, Santa Maria Elisabetta and the Alberoni, whose presence Denaix shows in 1809–1811, plus the dated landmarks. Footprints are C, as persistence from the modern survey. Everything else is held.

## c. 1729

No survey of the Lido from around 1729 was found. Ughi's plan stops at the city.

**A. Denaix, *Carta topografica idrografica militare della Laguna di Venezia*, surveyed 1809–1811.** [Atlas record](https://phaidra.unipd.it/detail/o:329362). Holder: Università di Padova, Biblioteca di Geografia (Phaidra). A photographic reproduction of the 36 sheets, made in the early 1930s for the R. Magistrato alle Acque. The collection record states no licence. Each sheet record states CC BY-NC-SA 4.0, and whether the atlas may use that licence is for the owner to check (`islands-lido-denaix-reuse`). Until then the sheets are a presence check, and nothing is traced from them. Three scales must be kept apart. The original survey's scale is printed on sheet 30 as “Scale ad 1/5000 del terreno”, in metres and Venetian tese. Each reproduction carries its own bar, “Scala della presente riproduzione fotografica”. Each scan is a 7,524 × 10,447-pixel JPEG. Several sheets join separate panels ruled off from one another, so a fit must treat each panel alone. Sheets 25 to 36 form the “Pianta particolare della città di Venezia e di tutti i canali che dal Regio Arsenale conducono ai Porti di Lido e Malamocco”. They draw buildings as solid blocks, fields and vineyards hatched, embankments, groynes and soundings. The five Lido sheets:

- [Sheet 29](https://phaidra.unipd.it/detail/o:329331): Sant'Erasmo, Vignole, Certosa and San Nicolò. The “F.te di S. Nicolò del Lido” is a large enclosure laid out with avenues of trees. Inside it are the monastery with “Campanile”, a “Caserma”, a “Polveriera” and cisterns, a “Casa di Finanza”, a timber store, two guard posts and a circular mound named for a flagstaff. Its stone jetty ends in a breakwater on the sea. The “Cimitero degli Ebrei” lies south of it among enclosed fields, and Forte Sant'Andrea, with a telegraph, across the channel.
- [Sheet 30](https://phaidra.unipd.it/detail/o:329332): two panels. The upper left holds “S.ta Maria Elisabetta”, the fields of the northern Lido and its seaward shore. A ruled-off panel at the lower right holds the north of Pellestrina, marked “Si unisce colla lettera A al Porto di Malamocco”, with the original's scale bar.
- [Sheet 33](https://phaidra.unipd.it/detail/o:329335): Malamocco, with its village, the “Fortino di Malamocco” on the shore to the north and the “Madonna di Marina”, Poveglia, and the groynes along the sea.
- [Sheet 34](https://phaidra.unipd.it/detail/o:329336): the seaward Lido from Malamocco to the Alberoni, with fields, the sea embankment, stone groynes and a walled enclosure with a cross. An inset panel sits at the lower left.
- [Sheet 32](https://phaidra.unipd.it/detail/o:329334): the Alberoni, with the “F.te Alberoni” and its batteries, and Forte San Pietro across the inlet. An inset panel sits at the lower right.

For 1809–1811 they show which buildings stood and their form at B. For c. 1729 and 1846 they confirm presence only.

**Forte Alberoni.** [fortificazioni.net](https://www.fortificazioni.net/forti/Alberoni.htm), read 11 December 2026. A commission of 1646 judged the forts of the Alberoni and San Pietro feasible, probably to designs by Father Martinengo with the engineer Andrea Moretti. In 1726 Marshal Schulenburg proposed keeping only a redoubt and levelling the rest. So the fort stood in 1726, and it stands in c. 1729 at C. The page describes a quadrangular work of 210–230 m a side with a moat, three bastioned fronts and two masonry towers. Before 1814 the French built a defensive barracks. The Austrians built furnaces for heating shot in 1856. CIGA held it in concession from 1928, and part of it has been a golf club since 1951. Italian Wikipedia gives 1928 for the golf course. No sources are cited. Reuse: unverified.

**The Murazzi.** [Italian Wikipedia](https://it.wikipedia.org/wiki/Murazzi_(Venezia)). Proposed by Coronelli in 1716 and built under Zendrini from 1744 to 1782, in Istrian stone. The Lido section runs about 5 km from Ca' Bianca to near the Alberoni. The page's only note cites a parish weekly for the 1716 and 1744–1782 dates. D'Alpaos places a trial wall at the Capitello near the Malamocco inlet in 1738 and gives completion as 1785. The Lido section is therefore absent in c. 1729 and present from 1846. Denaix's sea embankment on sheets 33–34 is the dated depiction of its course. Until that is traced, the event list carries a provisional alignment along the landward edge of today's shore from Ca' Bianca to the Alberoni. Reuse: CC BY-SA 4.0.

**San Nicolò's later precinct.** Bernardello and Merlo ([*Ateneo Veneto* CCVIII, 2021](https://ateneoveneto.org/wp-content/uploads/2023/06/Ateneo_Veneto_3_CCVIII_20_2_Bernardello-Merlo.pdf), already held, pp. 68–75) date the main cloister to 1530, the barracks for some 2,000 soldiers (“quartier Grande”) to 1591–1596, a contract for raising the dormitory to 1584, and the new church to the seventeenth century. All of these stand in c. 1729 at C. Their geometry is held until an open dated plan is found.

## 1500

No dated depiction of the Lido from around 1500 was read. The woodcut proof in the repo ends east at Sant'Elena, and the [woodcut label register](../../data/woodcut-labels.json) has no Lido label. Sabbadino's lagoon maps of 1556–1557 at the ASVe are [human-only action 2](../../../docs/human-actions.md#actions). Domenico Gallo's drawing of 1559 (ASVe, S.E.A., Lidi 5), which Bernardello and Merlo use, was not read.

**San Nicolò is a detailed site.** The plan names the port of San Nicolò among the five island detailed sites, so no attribute there may be D. Bernardello and Merlo, pp. 72–75, say the medieval layout lasted from the eleventh century to the first half of the fifteenth. It had the Romanesque church set back from the lagoon. Beside it stood an eastern block, probably the kitchens and refectory, whose fabric survives in the east wing. A western block of stables and cellars served the boat channel (*cavana*). A northern block linked them, which they deduce from Gallo's drawing. A medieval cloister of unknown form stood at the centre. Changes before 1500:

- **The church.** It is unchanged in plan until the church of 1627–1628. Carry forward the c. 1346 model ([San Nicolò note](../early/san-nicolo.md); [Lazzaretto et al.](https://doi.org/10.3280/oa-1430-c910)). Its heights come from the 2025 study's beam seats and are C. Its roof covering is D in that model, which a post-900 detailed site does not allow. Raise it to C with recorded reasoning, or hold the covering. The model also has a ground patch joining the basilica to the monastery ground, graded D for footprint, height and appearance (`src/early-san-nicolo.js`). It is not carried forward: the 1500 ground needs its own evidence, and until then it is held.
- **The western block.** It was extended as the dormitory, with its first two-light windows on the south front, after the monastery joined the Congregation of Santa Giustina in 1451 and before 1496. It stands in 1500 at C for presence and date. Its footprint is C from the surviving west wing.
- **The refectory.** A contract of 19 August 1496 began a refectory extending the eastern block south, and new kitchens. Its state in 1500 is unknown, so it is held.
- **The cloister** dates from 1530, so it is absent.
- **The Council of Ten's house** at the north-west corner (the “cha rossa”, in an act of 1539), the walls with a crenellated entrance tower and the campanile are first shown in 1559. They are held for 1500.

**The port's castle.** Bernardello and Merlo, p. 68, date the first true fortification of the Lido, the Castel Vecchio, to after the War of Chioggia (1379). It was a square crenellated body with a central keep and crenellated corner towers. The Castel Novo was built “in front of it” in 1404–1410. The Castel Vecchio's presence in 1500 is C. Its position is not established, so its geometry is held.

**Malamocco.** The village on the Lido replaced the old Metamauco, which Baedeker 1913 (p. 412) says the sea swallowed early in the twelfth century. The Enciclopedia Italiana ([Treccani](https://www.treccani.it/enciclopedia/malamocco_%28Enciclopedia-Italiana%29/), already held) locates it broadly. Italian Wikipedia ([entry](https://it.wikipedia.org/wiki/Lido_di_Venezia)) dates its church of Santa Maria Assunta to the fifteenth century, without a note. OpenStreetMap tags it twelfth century. The church and the village are C for presence. The village's footprint is C from modern outlines in its core. Its ordinary houses take D heights, which the standard allows where nothing more is known. The church is not a detailed site, and its height is C by type.

**The Jewish cemetery.** Italian Wikipedia has its ground assigned in 1389, without a note. Bernardello and Merlo (p. 69) read Gallo's 1559 drawing as showing the “Luoco degli Ebrei”, a rectangular plot with a large house and tombstones. The ground is C for 1500. The house is held.

## Dated events

The full list, with positions, sources and grades, is in [lido-events.json](../../data/islands/lido-events.json). The main dated changes:

| Date | Change | Grade | Main source |
| --- | --- | --- | --- |
| 1053–1063; 1627–1628 | San Nicolò: Romanesque church, then the new church | C | San Nicolò studies |
| 1379–1404 | Castel Vecchio at the port of San Nicolò | C | Bernardello and Merlo |
| 1386 or 1389 | The Jewish cemetery's ground assigned | C | Italian Wikipedia |
| 1451–1496; 1496; 1530 | San Nicolò: western dormitory, refectory begun, cloister | C | Bernardello and Merlo |
| 1591–1596 | San Nicolò: the quartier Grande barracks | C | Bernardello and Merlo |
| 1646–1726 | Forte Alberoni: feasibility commission; standing when Schulenburg proposed razing it | C | fortificazioni.net |
| 1744–1782 | The Murazzi, Ca' Bianca to the Alberoni (1785 in D'Alpaos) | C | Murazzi entry, D'Alpaos |
| by 1811 | Forte di San Nicolò in the form Denaix draws. Its construction date is not established | B | Denaix sheet 29 |
| before 1838 | Forte Quattro Fontane | C | fortificazioni.net |
| 1839–1845 | North jetty of the Malamocco inlet, at the Alberoni (south jetty finished 1872) | C | D'Alpaos |
| before 1847 | Forte Malamocco; adapted for a sanatorium around 1924 | C | fortificazioni.net |
| 1849–1850 | Batteria Rocchetta, Alberoni | C | fortificazioni.net |
| 1857 | Fisola's wooden bathing establishment, closed 1859, rebuilt 1867–1868 | C | Nicoletto |
| 1868 | Ospizio Marino Veneto at Quattro Fontane (1869 in Nicoletto) | C | Vanzan Marchini |
| 1872–1886 | Landing with café at Santa Maria Elisabetta, tram to the baths | C | Baedeker 1886 |
| 1878–1901 | San Nicolò jetty of the Lido inlet (1892 in D'Alpaos; one mole 1894 in Baedeker) | C | Inlet maps of 1878 and 1897–1901 |
| 1899–1900 | Grand Hotel des Bains; enlarged 1905–1906; damaged 1916; rebuilt 1924–1926 | C | Nicoletto, *L'architettura del Lido* |
| 1905–1907 | Ausonia & Hungaria, five floors | C | Nicoletto |
| 1907–1908 | Excelsior Palace | C | Baedeker 1913, Nicoletto |
| 1900–1913 | The first villa quarter along the Gran Viale and the streets north of it | C | *L'architettura del Lido*, Baedeker 1913 |
| 1915; 1926–1935 | Airfield at San Nicolò; terminal | C | Airport history |
| 1919–1945 | Second villa quarter | C | *L'architettura del Lido*, ISTAT |
| 1921; 1933 | Ospizio Marino moved to the Favorita; renamed Ospedale al Mare | C | Vanzan Marchini |
| 1928–1951 | Golf course on part of the Alberoni fort | C | Italian Wikipedia, fortificazioni.net |
| 1934–1938 | Forte Quattro Fontane demolished, its casemate kept under the new Casinò | C | fortificazioni.net |
| 1937 | Palazzo del Cinema | C | Catalogo generale |
| 1946–1970 | The centre, from Quattro Fontane to Ca' Bianca, and the Alberoni built up | C | ISTAT |
| from 14 May 2003 | MOSE works: the San Nicolò jetty widened, the new island and the outer breakwaters | C | MOSE pages |

## What the evidence supports

Each edition below gives its baseline and the grade of each attribute. A feature with no open support is held. Grade D appears only for heights of ordinary houses where nothing more is known, never at San Nicolò.

**Today.** Every building from the CTRN and OpenStreetMap outlines, once the extracts reach the Lido. A footprint is A only where an orthophoto with a recorded capture date no earlier than November 2024 shows the matching outline: reciprocal overlap of at least 80%, and no edge displaced more than 3 m after a local fit, the accuracy standard's footprint target. An outline matched only on an older image is C, as persistence. Heights are C from the CTRN eaves, as in the city. Where the 2008 PST surface model covers a building, it grades that building's 2008 height A, and the height carries to Today at C while the footprint is unchanged. The jetties include the MOSE widening of the San Nicolò jetty. The temporary construction peninsula at Malamocco is held until dated imagery shows its current extent. The ISTAT storeys check heights by section.

**1997.** Build from the dated IUAV frames, not from Today minus a count. A building in both a 1994 frame and a 1999 frame stays. Its footprint is A only where both frames show the same outline, by the Today test (80% reciprocal overlap, no edge off by more than 3 m after a local fit), and C where the outline differs. One in neither is removed. One in only one of the two is held until a flight nearer the date settles it. A building in the frames but gone Today, residential or not, is restored from the frames by the same test. A height is carried back from a later measurement, at C, only to a building whose 1997 footprint matches the measured one by the same test. A rebuilt or demolished building needs its own dated or reasoned height evidence, or its height is held. The jetties are those of the frames, without the MOSE island, breakwaters or the widening. The ISTAT counts are a check. The Ospedale al Mare, the Casinò and the Des Bains stood and were in use.

**1913.** Modern outlines are kept where dated evidence places the building by 1913: Baedeker's plan (presence B; footprint B where the plan's block matches the outline, C otherwise) or a year in *L'architettura del Lido* (date C). A building the plan draws that matches no modern outline, such as the Stabilimento dei Bagni or the Colonia Bagni Marini, is traced from the plan at B for presence and C for footprint. So are the landings. The Stabilimento and the Excelsior's own baths are two buildings. Use the forms dated in Nicoletto for the Des Bains (as enlarged in 1905–1906), the Hungaria (five floors) and the Excelsior. Draw both inlet jetties, which stood by 1897–1901. Baedeker describes Forte Quattro Fontane as dismantled and still uses it as a landmark. A dated plan or photograph is needed to identify surviving fabric. Baedeker's “large new fort” between Malamocco and the Alberoni is not identified, so it is held. Heights are C. The ISTAT pre-1919 count (389 residential buildings standing in 2011, 238 in the north band and 120 at Malamocco) is a check.

**c. 1886.** The old cores at C, plus the dated works: San Nicolò's fort and church, the Austrian forts (Quattro Fontane, Malamocco, Rocchetta, Alberoni), the Alberoni north jetty and the Murazzi. Add the resort's first core, whose presence Baedeker 1886 dates (C): the landing café, the tram, the baths with their café-restaurant and the open-air theatre. These are presence and approximate locators only. Their footprints are held, because the 1913 plan postdates the Stabilimento's enlargement of 1908. The chalets are first named in 1889, among the guides consulted. The Ospizio Marino is C for presence, with its footprint held. Hold the Lido inlet's jetties. Heights are C.

**c. 1863.** The old cores and the dated works as for c. 1886, without the resort, the Ospizio and the Lido jetties. Bathing is attested, but the establishment's geometry is held. Footprints and heights are C.

**1846.** The old cores at C, as persistence from the modern survey, where Denaix shows presence in 1809–1811. The dated works standing by 1846 are the Murazzi, San Nicolò's fort and church, the Forte Alberoni, the Forte Quattro Fontane and the Alberoni north jetty (finished 1845). Everything else is held until the island clearance. Once the clearance is confirmed, the Austrian sheets replace this baseline at A.

**c. 1729.** Denaix establishes presence only in 1809–1811, so it does not carry the 1846 stock back. Draw C block groups only where dated evidence supports persistence to c. 1729, each with its reason. These are San Nicolò's church of 1627–1628 and the monastery wings dated before 1729 (the dormitory, the cloister of 1530), the core of Malamocco village with its church, Santa Maria Elisabetta, and the Jewish cemetery's ground. Hold the rest. That includes the scattered farmhouses, the barracks of 1591–1596 and the Forte Alberoni, which stood by 1726 but whose form is undrawn before Denaix. Heights are C, and D for ordinary houses where nothing more is known.

**1500.** San Nicolò as a detailed site: the Romanesque church from the c. 1346 model, without that model's ground patch, and the eastern and western blocks at C. The 1500 ground is held until its own evidence is found. The refectory, the cloister, the Council of Ten's house, the walls and the campanile are held. The Castel Vecchio is C for presence and held for geometry. Add Malamocco village and church at C, and the Jewish cemetery's ground at C, among fields. Nothing is at B.

## Questions this register opens

Recorded in [the gap file](../../directory/gaps/islands-lido.json). The island clearance itself is `islands-austrian-sheet-clearance`.

- `islands-lido-denaix-reuse`: whether the atlas may trace from Denaix's sheets under CC BY-NC-SA 4.0.
- `islands-lido-austro-italian-sheets`: CIRCE locates 20 Censo stabile attivato entries for Malamocco. Their date and correction fields require verification on the sheets before grading footprints from c. 1863 to 1913.
- `islands-lido-crv-photographs`: the Catalogo generale's photographs of the Lido from c. 1894–1915 (IRE archive, Filippi) refused automated access. They would grade 1913 heights and fronts B.
- `islands-lido-c1863-bathing`: whether a bathing establishment stood in c. 1863.
- `islands-lido-jetty-dates`: when each arm of the Lido inlet's jetties was begun and finished.
- `islands-lido-mose-works`: the dated outlines of each MOSE addition.
- `islands-lido-1997-flight`: AIMA dates the four Lido sample points to August 1996. The requested regional or IUAV original for 1996–1997 remains to be located.
- `islands-lido-fort-dates`: the forts' dates and forms that still conflict between sources.
- `islands-lido-architecture-records`: the 194 building records of *L'architettura del Lido* not yet read.
- `islands-lido-1500-depiction`: a dated depiction of the Lido around 1500 and c. 1729.

## Not verified

- The Catalogo generale photograph records known from search summaries only: CRV-F_0013047 and CRV-F_0013048 (the Des Bains, c. 1902), CRV-F_0013055 (Piazzale Santa Maria Elisabetta from the lagoon, 1894–1897), CRV-F_0013024 (Grand Hotel Lido, 1894–1897), CRV-F_0020738 (the Excelsior, 1894–1915), CRV-F_0019848 (the beach with the Stabilimento, c. 1902), CRV-F_0019046 (the plan of the former Armenian land, before 1925) and CRV-F_0015091 (the Errera tomb in the Jewish cemetery, 1902).
- A search summary gave the Ospizio's first timber building as 200 beds, with a floor added in 1873. The page was not opened.
- Search summaries gave the Palazzo del Cinema's opening as 10 August 1937, and the demolition of parts of the San Nicolò fort for the runway as 1936. Neither was read in a source.
- The Habsburg military surveys (von Zach, 1798–1805; the second survey of Lombardy–Venetia, 1818–1829) and the Atlante della Laguna's georeferenced lagoon maps (Denaix 1811, De Bernardi 1843, Genio Civile 1901, the 1932 hydrographic chart) refused automated access.
- No digital copy of Talenti's *Come si crea una città. Il Lido di Venezia* (Padua, 1921), the main early history of the resort, was found.
- Coronelli's *Isolario* (1696) is said in an auction listing to include a plate of the forts of San Pietro and Malamocco. It was not found online.
