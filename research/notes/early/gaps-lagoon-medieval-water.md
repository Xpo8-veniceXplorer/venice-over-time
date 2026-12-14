# Lagoon water levels and vertical references

Source check of 11 December 2026, against [the lagoon synthesis](early-lagoon.md#sea-level-by-date), its [index-point ledger](../../data/early-lagoon/sea-level-index-points.json) and the [northern field evidence](north.md). ZMPS is the Venice reference plane centred on 1897. A sea-level index point needs a surveyed altitude, an age and a defensible former position within the tidal frame. The named gap IDs carry the proposed bilingual wording and the remaining evidence requirements.

## early-lagoon-benchmark-ties

**Open.** I inspected the Vacchi workbook, sheet *Feuil1*, columns N (sample altitude), O (overburden), P (tidal station) and T (levelling). For each of rows 595–600, N + O is exactly +0.23 m to the displayed precision. A fixed value across rows points to an elevation assigned to the core top in the compilation. It does not reproduce sample-specific tide corrections. Row 597 reports −1.74 m and labels the 1570 ± 40 BP date OxA-10722. The earlier direct check of McClennen and Housley table 2 in the ledger gives OxA-10721, E32-1, −1.995 to −1.970 m ZMPS. The discrepancy is +0.230 to +0.255 m for that row. The original journal endpoint returned its access page on this pass. [Vacchi workbook, rows 595–600](https://ars.els-cdn.com/content/image/1-s2.0-S0012825216300241-mmc1.xlsx) · [McClennen and Housley, table 2](https://doi.org/10.2112/03-0113.1)

**Finding (EN).** Nine compiled points need survey ties. The six San Francesco rows checked (595–600) imply a common +0.23 m core top. Row 597 gives OxA-10722 at −1.74 m on unspecified MSL. The ledger records E32-1/OxA-10721 at −1.995 to −1.970 m ZMPS. The comparison is provisional pending the original survey and conversion.

**Esito (IT).** Nove punti della compilazione richiedono il collegamento ai capisaldi. Le sei righe controllate a San Francesco (595–600) implicano una quota comune di +0,23 m alla testa della carota. La riga 597 dà OxA-10722 a −1,74 m su un livello medio marino non specificato. Il registro riporta E32-1/OxA-10721 fra −1,995 e −1,970 m ZMPS. Il confronto resta provvisorio in attesa del rilievo e della conversione originali.

**Next (EN).** Obtain the survey field sheets keyed to core, profile and laboratory number and the compilation’s altitude conversion sheet. Recompute the three water levels and compare areas by class if the recovered ties change the fit.

**Seguito (IT).** Reperire le schede di campagna con carota, profilo e sigla di laboratorio e il prospetto di conversione delle quote della compilazione. Ricalcolare i tre livelli e confrontare le superfici per classe se i riferimenti recuperati cambiano l’adattamento.

## early-lagoon-spatial-difference

**Open.** Workbook rows 585 (45.49° N, OZ-G317) and 617 (45.35° N, OZG-333) have a common calibrated interval of 208–361 CE, using the workbook's 1950 BP origin. They are from one study and share the “open lagoon” indicative range, MSL to −2 m. North minus south is +0.43 m, with a nominal quadrature error of 1.49 m if total errors are treated as independent and comparable. Their shared source and method make that calculation illustrative. Contrasting this pair with the earlier north-versus-rest fit (−0.25 ± 0.35 m) demonstrates how the choice of pairs and periods changes even the sign of the nominal estimate. Ammerman et al. (2017), pp. 1623–1626 and fig. 4, describe peach stones in fill of a central-city channel, whose depth below water is uncalibrated. [Vacchi workbook, rows 585 and 617](https://ars.els-cdn.com/content/image/1-s2.0-S0012825216300241-mmc1.xlsx) · [Ammerman et al. 2017](https://doi.org/10.15184/aqy.2017.164)

**Finding (EN).** The Roman northern and southern comparison gives a nominal +0.43 m difference within metre-scale errors. The central basilica material is dated canal fill with unknown indicative depth.

**Esito (IT).** Il confronto di età romana fra nord e sud dà una differenza nominale di +0,43 m entro errori dell’ordine del metro. I reperti sotto la basilica provengono da un riempimento datato di canale, di profondità indicativa ignota.

**Next (EN).** Compare independently surveyed north, centre and south observations in the same age interval and tidal facies, with benchmark and shared-error information.

**Seguito (IT).** Confrontare osservazioni rilevate indipendentemente a nord, al centro e a sud, nello stesso intervallo cronologico e nella stessa facies tidale, con indicazione dei capisaldi e degli errori comuni.

## early-lagoon-datum-offset

**Settled 14 December 2026 / Risolto il 14 dicembre 2026:** [answers-2026-12-14-early-lagoon.md](../registers/answers-2026-12-14-early-lagoon.md). The text below is the earlier record. / Il testo seguente è la registrazione precedente.

**Open, with the bathymetry tie resolved.** I read Sarretta et al., author manuscript §3.2, pp. 7–9, and opened the 2002 GeoTIFF `lagoonVe_2002_GBe.tif`. Its GeoKeys specify EPSG:3004, horizontal metres and 10 m pixels, with no vertical CRS. The survey paper supplies the missing context. The 1970 and 2002 Magistrato alle Acque surveys use Genoa 1942 (IGM42); the 1968 check using the Punta della Salute benchmark found IGM42 zero 23.56 cm above NANZ, the 1897 reference. Add +0.2356 m to the signed bed elevation to express it on the 1897 Venice plane. The average water level over the decade used for the 2002 survey is a separate quantity, close to the IGM42 zero in fig. 2. The regional LiDAR DTM publication supplies the 5 m cell size and Fuso 12 indexing and directs users to the `c0101071_Lidar5m` tile index. It gives no vertical reference or geoid. [Sarretta et al., author manuscript, §3.2 and fig. 2](https://doi.org/10.6084/m9.figshare.810481) · [2002 GeoTIFF](https://doi.org/10.6084/m9.figshare.1293558) · [Regione del Veneto, harmonised DTM](https://idt2.regione.veneto.it/nuovo-dtm-derivato-da-dati-lidar/)

**Finding (EN).** Sarretta et al. §3.2 explicitly anchors the 2002 bathymetry to IGM42 at +0.2356 m on Venice’s 1897 reference. The regional DTM’s vertical reference is still unverified.

**Esito (IT).** Sarretta et al., §3.2, riferiscono esplicitamente la batimetria del 2002 all’IGM42, a +0,2356 m sul riferimento veneziano del 1897. Il riferimento verticale del DTM regionale resta da verificare.

**Next (EN).** Obtain the elevation reference, geoid and levelling documentation for the regional 5 m tiles covering Venice and Murano, then compare a shared levelling benchmark with ZMPS.

**Seguito (IT).** Reperire riferimento altimetrico, geoide e documentazione di livellazione delle tessere regionali a 5 m di Venezia e Murano, poi confrontare un caposaldo comune con lo ZMPS.

## early-lagoon-ammerman-curve

**Open.** The Cambridge abstract page for the 1999 article gives the study scope and the PDF endpoint did not supply the indexed figures. The open 2017 reappraisal, p. 1625, reads approximately −2 m in the second century and −1.6 to −1.4 m in the eighth century from the earlier central-city curve. It explicitly says its paper's depths use the 1897 local sea-level datum and relates the curve to the formation of the channel deposits under San Marco. These rounded curve readings have no individual indicative ranges or sample identifiers and cannot be treated as new independent index points. [Ammerman et al. 1999, pp. 303–312](https://doi.org/10.1017/S0003598X00088268) · [Ammerman et al. 2017, pp. 1624–1626](https://doi.org/10.15184/aqy.2017.164)

**Finding (EN).** The 2017 reappraisal supplies two readings from the earlier curve against the 1897 reference. The original plots and contributing observations remain to be checked.

**Esito (IT).** Il riesame del 2017 riporta due letture della curva precedente sul riferimento del 1897. Restano da controllare i grafici originali e le osservazioni su cui si basano.

**Next (EN).** Read figs. 2–3 of the 1999 article and fig. 13.2 of Ammerman 2005 alongside the original levelling and context of each plotted point before entering any point in the ledger.

**Seguito (IT).** Leggere le figg. 2–3 dell’articolo del 1999 e la fig. 13.2 di Ammerman 2005 insieme alla livellazione e al contesto originali di ogni punto prima di inserirlo nel registro.

## early-lagoon-vacchi-beltrame

**Open.** The Vacchi workbook explicitly labels column J “1σ error” for the conventional radiocarbon age, with separate min/max calibrated ages in L–M and an independently headed “Error (± m)” in W. A confidence convention for J cannot be transferred to W. Rows 616–618 reproduce the point estimates by adding +1 m for the midpoint of an MSL to −2 m indicative range. The listed four additional terms combined with the half-range give about 1.10 m in quadrature, while W shows 1.00 m. The Elsevier DOI resolved to a landing stub, while the Pisa and HAL records led to publication metadata. Wiley returned 403 for Beltrame and both Padua and Ca’ Foscari article records returned access challenges. The large Beltrame estimate quoted in the lagoon notes is a northern-lagoon interpretation for early first-century AD with an unspecified “MSL” tie. The Vacchi trench points keyed to Serandrei Barbero and Zoppi are separate samples from the offshore McClennen–Housley points. [Vacchi paper](https://doi.org/10.1016/j.earscirev.2016.02.002) · [Vacchi workbook, headers and rows 589–600, 616–618](https://ars.els-cdn.com/content/image/1-s2.0-S0012825216300241-mmc1.xlsx) · [Beltrame et al. 2025](https://doi.org/10.1002/arp.70004)

**Finding (EN).** The workbook gives 1σ for radiocarbon errors. It labels the relative sea-level uncertainty only as “Error (± m),” and rows 616–618 retain an unexplained difference between the reported and reconstructed vertical uncertainty.

**Esito (IT).** La cartella indica 1σ per gli errori radiocarbonici. Indica l’incertezza del livello relativo del mare solo come «Error (± m)» e nelle righe 616–618 rimane uno scarto inspiegato fra l’incertezza verticale riportata e quella ricostruita.

**Next (EN).** Check the article’s vertical error protocol against cells U/W of those three rows. Read Beltrame §2.1, §3.1 and endnote 3 alongside the survey’s dated table to identify the provenance and datum of each comparison figure.

**Seguito (IT).** Verificare il protocollo dell’errore verticale nell’articolo rispetto alle celle U/W delle tre righe. Leggere Beltrame §§2.1 e 3.1 e nota finale 3 insieme alla tabella datata del rilievo per identificare provenienza e riferimento di ogni valore.

## early-lagoon-ammerman-1995

**Open.** Cambridge identifies the article as *Antiquity* 69 (1995), pp. 501–510. Its public abstract confirms that it reports new Piazza San Marco evidence. The searchable text is the abstract and bibliography. The later 2017 paper's fig. 2 and pp. 1622–1624 describe the separate 1998 basilica project, including BS4 and the two dated peach stones. That paper offers a location and dating check on the later core evidence, while the late-Roman elevation in the 1995 paper still needs its original passage. [Ammerman et al. 1995](https://doi.org/10.1017/S0003598X00081898) · [Ammerman et al. 2017](https://doi.org/10.15184/aqy.2017.164)

**Finding (EN).** The 1995 article and pagination are identified. The available text gives no elevation and the 2017 site section belongs to a subsequent campaign.

**Esito (IT).** L’articolo del 1995 e la sua paginazione sono identificati. Il testo disponibile non riporta la quota e la sezione del 2017 riguarda una campagna successiva.

**Next (EN).** Obtain pp. 501–510 and identify the elevation, measured object, field datum and dating context in the original paper.

**Seguito (IT).** Reperire le pp. 501–510 e identificare nell’articolo originale quota, oggetto misurato, riferimento di rilievo e contesto cronologico.

## early-lagoon-serandrei-1997

**Open.** The Palaeogeography DOI resolves to an Elsevier landing stub. I checked the related Vacchi trench data. Rows 592–593 place two shells at −2.10 m with the same reconstructed RSL of −2.17 ± 0.67 m, but their calibrated intervals (3374–3748 BP and 3447–3823 BP) are Bronze Age, with a 306 ± 80 yr reservoir adjustment. These cannot be the approximately −2.15 m late-Roman estimate. For Torcello, Favero and Serandrei Barbero (1983), p. 95, discuss the possible walking surface at 0.8–0.9 m below their contemporary sea-level reference, with a tentative seventh-century correlation. That page does not supply a station, observation time or levelling adjustment. [Serandrei Barbero et al. 1997](https://doi.org/10.1016/S0031-0182(97)00090-4) · [Vacchi workbook, rows 592–593](https://ars.els-cdn.com/content/image/1-s2.0-S0012825216300241-mmc1.xlsx) · [Favero and Serandrei Barbero 1983, p. 95](https://caiscuola.cai.it/wp-content/uploads/2022/08/favero.pdf)

**Finding (EN).** The workbook’s −2.17 m trench points are Bronze Age and cannot verify the late-Roman −2.15 m comparison. The Torcello walking surface in the 1983 paper has no published benchmark tie on p. 95.

**Esito (IT).** I punti di trincea a −2,17 m nella cartella sono dell’età del bronzo e non verificano il confronto tardo-romano a −2,15 m. Il piano di calpestio di Torcello nell’articolo del 1983 non ha un collegamento pubblicato al caposaldo a p. 95.

**Next (EN).** Read the 1997 San Francesco section and its samples through the proposed late-Roman contact. For Torcello obtain the 1981 core collar elevations and tide-gauge observation used for the excavation correlation.

**Seguito (IT).** Leggere la sezione del 1997 di San Francesco e i campioni lungo il presunto contatto tardo-romano. Per Torcello reperire le quote di testa delle carote del 1981 e l’osservazione mareografica usata nella correlazione con lo scavo.

## early-lagoon-camuffo-surges

**Open, with the gauge conversion recovered.** PSMSL station 168's annual series prints the year 2000 as **7148 mm RLR**, annual flag 000. Its datum page says RLR is 6893 mm below the 1897 local datum and gives this offset for 1940 onwards. The annual mean is consequently **+0.255 m ZMPS**, consistent with the ISPRA indicator's use of the 1897 datum. Adding it to Camuffo’s eqs. 7a and 7b for 1350 converts the two values to approximately **−0.932 and −0.976 m ZMPS**, respectively. These are fitted proxy comparisons at 1350, subject to uncertainties in the proxy and fit. They fall below the c. 1346 terrain’s low level of −0.85 m by about 0.08 and 0.13 m. The Springer pages supplied abstracts for the 2017 stair study and 1995 surge series, without the full inventories. The Norwegian repository redirect did not expose its manuscript file in the retrieved landing page. [PSMSL station 168](https://psmsl.org/data/obtaining/stations/168.php) · [Annual series, 2000 row](https://psmsl.org/data/obtaining/rlr.annual.data/168.rlrdata) · [PSMSL datum information](https://psmsl.org/data/obtaining/rlr.diagrams/168.php) · [Camuffo, eqs. 7a–b](https://doi.org/10.21203/rs.3.rs-1073418/v1) · [Stair study](https://doi.org/10.1007/s10584-017-1991-3) · [Surge study](https://doi.org/10.1007/BF00596222)

**Finding (EN).** Station 168 gives +0.255 m ZMPS for 2000. This puts the two fitted 1350 levels at about −0.932 and −0.976 m ZMPS. The original stair and surge lists remain open.

**Esito (IT).** La stazione 168 dà +0,255 m ZMPS per il 2000. I due livelli interpolati del 1350 risultano circa −0,932 e −0,976 m ZMPS. Restano da consultare gli elenchi originali delle scale d’acqua e delle acque alte.

**Next (EN).** Obtain the 2017 inventory and the 1995 event table. Identify which dated stairs constrain 1350 and distinguish each medieval documentary surge from the mean-level proxies.

**Seguito (IT).** Reperire l’inventario del 2017 e la tabella degli eventi del 1995. Individuare quali scale datate vincolano il 1350 e distinguere gli eventi medievali documentati dagli indicatori del livello medio.

## early-lagoon-sea-level-path

**Contested.** Favero and Serandrei Barbero (1983), pp. 95 and 100, use the tentative Torcello walking surface and a sequence of freshwater and brackish facies. The CARG *Note illustrative*, pp. 76–78 and 102–103, describe post-Roman sediment over former occupation surfaces and link medieval freshwater development between Campalto and Ca’ Zane to delta growth and freshwater supply from multiple Sile branches. A shift of facies can occur with relative sea-level rise, increased freshwater flow, deposition or combinations of those processes. Fontana et al. (2017), §4.3, table 2, use the separate Cittanova salt-marsh unit US-1064 to derive an early medieval estimate of −1.30 ± 0.68 m in a different subsidence setting. Its uncertainty and location cannot resolve a seventh-century excursion at Venice. [Favero and Serandrei Barbero 1983](https://caiscuola.cai.it/wp-content/uploads/2022/08/favero.pdf) · [CARG 128 notes](https://www.isprambiente.gov.it/Media/carg/note_illustrative/128_Venezia.pdf) · [Fontana et al. 2017](https://doi.org/10.1016/j.quaint.2016.12.038)

**Finding (EN).** The CARG observations document a mechanism for local freshening and emergence through Sile delta growth. The Cittanova index point cannot distinguish that process from a seventh-century lagoon-wide sea-level fall.

**Esito (IT).** Le osservazioni CARG documentano un meccanismo di addolcimento ed emersione locale legato alla crescita del delta del Sile. Il punto indice di Cittanova non distingue questo processo da un abbassamento del mare esteso alla laguna nel VII secolo.

**Next (EN).** Have a specialist compare coeval, dated and levelled tidal indicators from separate basins, recording river supply, erosion, compaction and reworking at each contact.

**Seguito (IT).** Far confrontare da uno specialista indicatori tidali coevi, datati e livellati in bacini distinti, registrando apporti fluviali, erosione, compattazione e rimaneggiamento presso ogni contatto.

## early-lagoon-tidal-range

**Contested.** Zanchettin et al. §2.1 identifies the historic *comune marino* with the top of the algae belt and mean high water. That is one boundary of the tidal regime at the marked wall. CARG 128 pp. 98–100 and fig. 56 reconstruct a shift of the inlet and spit after the Middle Ages, with implications for the hydraulic geometry to which modern amplitudes apply. The Camuffo equations estimate relative mean level over centuries. They supply no high-to-low range. Cassiodorus, *Variae* XII.24, describes the alternating flooding and exposure of tidal ground without giving elevations or a referenced tidal cycle. [Zanchettin et al. 2021, §2.1](https://doi.org/10.5194/nhess-21-2643-2021) · [CARG 128 notes](https://www.isprambiente.gov.it/Media/carg/note_illustrative/128_Venezia.pdf) · [Cassiodorus, Hodgkin translation](https://www.gutenberg.org/files/18590/18590-h/18590-h.htm)

**Finding (EN).** The historical algae boundary is a mean-high-water marker. Its elevation alone cannot supply a medieval tidal range or verify a +0.30 m offset from the medieval mean.

**Esito (IT).** Il limite storico delle alghe indica l’alta marea media. La sua sola quota non dà l’escursione di marea medievale né verifica uno scarto di +0,30 m rispetto alla media medievale.

**Next (EN).** Compare independent high- and low-tide indicators of the same date and locality, or test a dated inlet and friction reconstruction with their elevation intervals.

**Seguito (IT).** Confrontare indicatori indipendenti di alta e bassa marea della stessa data e località, oppure verificare con i loro intervalli di quota una ricostruzione datata delle bocche e dell’attrito.
