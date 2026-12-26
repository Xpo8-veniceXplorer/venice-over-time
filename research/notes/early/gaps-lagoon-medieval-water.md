# Lagoon water levels and vertical references

Source check of 11 December 2026, brought into line with the current water levels and inlet drawings on 26 December 2026, against [the lagoon synthesis](early-lagoon.md#sea-level-by-date), its [index-point ledger](../../data/early-lagoon/sea-level-index-points.json) and the [northern field evidence](north.md). ZMPS is the Venice reference plane centred on 1897. A sea-level index point needs a surveyed altitude, an age and a defensible former position within the tidal frame. The named gap IDs carry the proposed bilingual wording and the remaining evidence requirements.

## early-lagoon-benchmark-ties

**Sample datum settled for rows 595–606 on 26 December 2026. The reason for the compilation’s +0.23 m is still open. / Riferimento dei campioni risolto per le righe 595–606 il 26 dicembre 2026. Resta aperto il motivo dei +0,23 m della compilazione.**

**Survey datum.** McClennen and Housley, p. 934, measured core penetration from the lagoon water level at the time of coring. They corrected it, “at the centimeter level”, to the “standard reference mean sea level datum of 1897”, using the permanent tide gauges. Table 2, p. 938, heads its depths “Depth to 1897 Mean Sea Level (m)”, and table 1, p. 936, repeats them. They are depths below that datum, not sediment thicknesses. The paper does not use the name ZMPS. The same authors’ 2004 paper, p. 144, refers all their elevations to the 1897 reference point of the Punta della Salute gauge, which is ZMPS. [McClennen and Housley 2006, repository copy](https://repository.royalholloway.ac.uk/file/4e284bf9-b52b-588e-eae1-4ee87bc4435e/6/ChannelMeander_JCR.pdf) · [Housley et al. 2004, p. 144](https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf)

**Workbook.** In *Feuil1*, every row from 595 to 606 gives N = 0.23 − O, where N is the sample altitude and O the column headed “Overburden (m)”. O carries the table 2 depth, rounded or nearly so. The altitude on the 1897 datum is therefore −O = N − 0.23 m. The rows pair with table 2 by radiocarbon age, error and δ13C. [Vacchi workbook, rows 595–606](https://ars.els-cdn.com/content/image/1-s2.0-S0012825216300241-mmc1.xlsx)

| Row | Workbook lab code | Table 2 sample | N (m) | O (m) | Table 2 depth (m) | O against table 2 |
| --- | --- | --- | --- | --- | --- | --- |
| 595 | OxA-10716 | E29-1, OxA-10716 | −2.26 | 2.49 | 2.47–2.49 | within |
| 596 | OxA-10717 | E29-2, OxA-10717 | −2.59 | 2.82 | 2.815–2.82 | within |
| 597 | OxA-10722 | E32-1, OxA-10721 | −1.74 | 1.97 | 1.97–1.995 | within |
| 598 | OxA-1076 | E32-4, OxA-10722 | −1.97 | 2.20 | 2.175–2.185 | 0.015 m deeper |
| 599 | OxA-10767 | E25-5, OxA-10767 | −2.17 | 2.40 | 2.39–2.41 | within |
| 600 | OxA-10881 | E25-4, OxA-10881 | −2.97 | 3.20 | 3.265 | 0.065 m shallower |
| 601 | OxA-10748 | E33-1, OxA-10748 | −3.07 | 3.30 | 3.31 | 0.01 m shallower |
| 602 | OZF-486 | E31-2, OZF-486 | −3.37 | 3.60 | 3.66–3.67 | 0.06 m shallower |
| 603 | OZF-484 | E24-3, OZF-484 | −2.95 | 3.18 | 3.18 | within |
| 604 | OxA-10765 | E22-1, OxA-10765 | −2.66 | 2.89 | 2.89–2.95 | within |
| 605 | OxA-10766 | E22-2, OxA-10766 | −3.11 | 3.34 | 3.34–3.36 | within |
| 606 | OZF-487 | E35-1, OZF-487 | −2.39 | 2.62 | 2.65 | 0.03 m shallower |

**Conversion.** Apply −0.23 m to N in these twelve rows only. The current fit does so for the nine that fall in its 3,000-year window. Rows 598, 602 and 603 are older and stay outside it. Seven values of O fall within the table 2 interval. The other five miss it by 0.01 to 0.065 m. Rows 600 and 602 miss by 0.065 and 0.06 m, and row 606 by 0.03 m, more than rounding to the centimetre explains. Keep these differences as added uncertainty of up to 0.07 m, or use the table 2 depth directly. They are small beside the ±1.2 m in column W. The conversion changes the datum only. The former water depth over each channel-bank sample is still unknown.

**Lab codes.** Row 597 is OxA-10721, not OxA-10722. Row 598, printed “OxA-1076”, is OxA-10722. The paper, p. 937, leaves five samples with δ13C of about −11 to −16‰ out of its discussion because their ages may be unreliable. Row 601 (OxA-10748, −15.3‰) falls in that range.

**Origin of +0.23 m.** Neither the workbook nor the paper explains it. It is close to the 0.2356 m between the 1897 and IGM 1942 zeros. The IGM zero is the higher of the two, so converting to it would lower the altitudes, not raise them.

**The 1.2 m of trench S10 is a separate matter, and no shift is taken.** Rows 589–594 give N = 1.2 − O. They come from trench S10 at San Francesco del Deserto, whose depths Zoppi et al. list in table 1. Their p. 490 puts the ground around the trenches at 1.2 m above mean sea level, so the compilation evidently read the depths as measured from the ground. Zoppi et al. do not state that starting point, or which mean sea level they mean. Lowering these rows by 1.2 m would require depths already referred to sea level, which nothing read here shows. The compiled altitudes of rows 589–594 stay unchanged, and the −0.23 m does not apply to them. The fit uses rows 589–591 and gives them the +0.165 m it assumes for every point without a named benchmark, the middle of a 0 to 0.33 m range. [Zoppi et al. 2001, pp. 490–491 and table 1](https://doi.org/10.1017/S0033822200038388)

**Finding (EN).** The twelve McClennen and Housley rows (595–606) are tied to the 1897 datum by subtracting 0.23 m from the compiled altitude, with up to 0.07 m of copying or rounding difference. The reason for the +0.23 m is not stated. The 1.2 m in the S10 rows gives no ground for a further shift.

**Esito (IT).** Le dodici righe di McClennen e Housley (595–606) si riportano al riferimento del 1897 sottraendo 0,23 m alla quota della compilazione, con uno scarto di trascrizione o arrotondamento fino a 0,07 m. Il motivo dei +0,23 m non è dichiarato. Il valore di 1,2 m nelle righe della trincea S10 non giustifica un ulteriore spostamento.

**Next (EN).** Ask the compilers why 0.23 m was added and how the O values of rows 600, 602 and 606 were obtained. For trench S10, obtain the excavation levelling with the zero of its depths and the benchmark behind the 1.2 m ground height. The [water levels](../../data/early-lagoon/sea-levels.json) already use the converted rows.

**Seguito (IT).** Chiedere agli autori della compilazione perché siano stati aggiunti 0,23 m e come siano stati ricavati i valori O delle righe 600, 602 e 606. Per la trincea S10, reperire la livellazione di scavo con lo zero delle profondità e il caposaldo della quota di 1,2 m del terreno. I [livelli dell’acqua](../../data/early-lagoon/sea-levels.json) usano già le righe convertite.

## early-lagoon-spatial-difference

**Open.** Workbook rows 585 (45.49° N, OZ-G317) and 617 (45.35° N, OZG-333) have a common calibrated interval of 208–361 CE, using the workbook's 1950 BP origin. They are from one study and share the “open lagoon” indicative range, MSL to −2 m. North minus south is +0.43 m, with a nominal quadrature error of 1.49 m if total errors are treated as independent and comparable. Their shared source and method make that calculation illustrative. Contrasting this pair with the current fit, which puts the 17 northern points 0.32 ± 0.35 m below the other seven, demonstrates how the choice of pairs and periods changes even the sign of the nominal estimate. Ammerman et al. (2017), pp. 1623–1626 and fig. 4, describe peach stones in fill of a central-city channel, whose depth below water is uncalibrated. [Vacchi workbook, rows 585 and 617](https://ars.els-cdn.com/content/image/1-s2.0-S0012825216300241-mmc1.xlsx) · [Ammerman et al. 2017](https://doi.org/10.15184/aqy.2017.164)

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

**Open, with the gauge conversion recovered.** PSMSL station 168's annual series prints the year 2000 as **7148 mm RLR**, annual flag 000. Its datum page says RLR is 6893 mm below the 1897 local datum and gives this offset for 1940 onwards. The annual mean is consequently **+0.255 m ZMPS**, consistent with the ISPRA indicator's use of the 1897 datum. Adding it to Camuffo’s eqs. 7a and 7b for 1350 converts the two values to approximately **−0.932 and −0.976 m ZMPS**, respectively. They fall about five and ten centimetres below the c. 1346 low level of −0.88 m, and 0.34 and 0.39 m below its working level of −0.59 m. Both lie inside the ±2σ band of the fit, −1.17 to −0.01 m.

**How far to trust the comparison.** The third decimal is arithmetic, not precision. The preprint fits two curves to the same series with the same R² of 0.96 and treats the gap between them as the uncertainty of the choice of curve. That gap is 0.045 m at 1350, the early end of the series, and leaves out the errors of the stairs themselves. Both curves are set to zero at 2000, so the conversion also assumes that the annual mean of that year matches their zero. The four years between 1346 and 1350 change either curve by less than 0.005 m. The atlas level has its own 1σ of 0.29 m, and its low value is a scenario limit, not a measured minimum. Falling five or ten centimetres outside it is therefore no conflict and no reason to lower the c. 1346 band. The stairs do favour the lower half of it.

The [open supplement](https://static-content.springer.com/esm/art%3A10.1007%2Fs10584-017-1991-3/MediaObjects/10584_2017_1991_MOESM1_ESM.pdf) of the 2017 study names two 14th-century stairs, Ca’ Businello and the San Gregorio abbey, and plots their depths without tabulating them. The 1995 surge table is still closed. The Norwegian repository redirect did not expose its manuscript file in the retrieved landing page. [PSMSL station 168](https://psmsl.org/data/obtaining/stations/168.php) · [Annual series, 2000 row](https://psmsl.org/data/obtaining/rlr.annual.data/168.rlrdata) · [PSMSL datum information](https://psmsl.org/data/obtaining/rlr.diagrams/168.php) · [Camuffo, eqs. 7a–b](https://doi.org/10.21203/rs.3.rs-1073418/v1) · [Stair study](https://doi.org/10.1007/s10584-017-1991-3) · [Surge study](https://doi.org/10.1007/BF00596222)

**Finding (EN).** Station 168 gives +0.255 m ZMPS for 2000. This puts the two fitted 1350 levels at about −0.932 and −0.976 m ZMPS, about five and ten centimetres below the c. 1346 low level of −0.88 m. Both lie inside the fit’s ±2σ band. The stair depths and the surge list remain to be read.

**Esito (IT).** La stazione 168 dà +0,255 m ZMPS per il 2000. I due livelli interpolati del 1350 risultano circa −0,932 e −0,976 m ZMPS, circa cinque e dieci centimetri sotto il livello basso del 1346 circa, −0,88 m. Entrambi rientrano nella fascia di ±2σ della stima dell’atlante. Restano da consultare le profondità delle scale d’acqua e l’elenco delle acque alte.

**Next (EN).** Obtain the step depths of the two 14th-century stairs and the 1995 event table. Distinguish each medieval documentary surge from the mean-level proxies.

**Seguito (IT).** Reperire le profondità dei gradini delle due rive del XIV secolo e la tabella degli eventi del 1995. Distinguere gli eventi medievali documentati dagli indicatori del livello medio.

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

## early-lagoon-inlets: the port of Malamocco

**Move before 20 March 1284 confirmed; its date, distance and line are open. / Spostamento anteriore al 20 marzo 1284 confermato; restano aperti data, distanza e tracciato.** Checked 26 December 2026. This section covers only the Malamocco part of the gap. Sant’Erasmo is treated with the [landforms](gaps-lagoon-medieval-landforms.md#early-lagoon-inlets).

**The record.** Sentence 4 of the Piovego judges was given at Rialto on 20 March 1284, indiction XII (“die lune, duodecimo exeunte marcio”). The archpriest of Santa Maria of Malamocco claimed all the water from the port of Malamocco to the water of San Nicolò. The judges found the port “non in uno et eodem statu permanere, quia dicitur et est verum, quod alias sive alio tempore transacto ipse portus fuit magis prope Metamaucum quam modo sit”. They add that a *cona*, an indentation of the shore, now lay by the port, “a parvo tempore facta que non consueverat esse”, and kept it public. [Lanfranchi Strina 1985, sentence 4, pp. 39–42](https://books.google.com/books?id=5nJoAAAAMAAJ) · [Spada 1954, pp. 17–22](https://books.google.com/books?id=1HgSAAAAIAAJ) · [Gradenigo 1808, p. XLIV](https://archive.org/details/bub_gb_RVUSw7HcUzIC/page/n47/mode/1up)

**How it was read.** Gradenigo’s page was read in the scan’s text. The two modern editions and Temanza were read only as overlapping search extracts, which agree on the wording quoted here. The whole sentence, Spada’s maps and the manuscript were not seen.

**Which way it moved.** The boundary marks run in two series from the stone quay of Malamocco, one towards San Nicolò and one “versus portum”. The second has eight marks. The seventh is at the monastery of San Leonardo and the eighth just short of the new *cona*, beyond which lay the port. The port was therefore at the far end of the Lido from San Nicolò, beyond San Leonardo, and had moved away from the village. The southward direction is an inference from this order. The distances given, 33 to 65 paces, run from the land out to the marks. None gives the distance from the village to the port.

| Date | What the evidence supports | What it does not |
| --- | --- | --- |
| December 1159 | A port of Malamocco exists ([testimony](https://archive.org/details/bub_gb_jVY1AK4B_sgC/page/n77/mode/1up)) | Its position, or whether it had already moved |
| Before 20 March 1284 | The same port was once nearer Malamocco. “Alio tempore” gives no earliest date | A year, a storm, a distance, or a move after 1159 |
| Shortly before 20 March 1284 | A new *cona* beside the port | Its age in years. It is an indentation, not a second inlet |
| About 1395 to 18 December 1410 | The Senate says that some 15 years earlier the Fusina mouths were closed and Volpadego left open, to deepen San Nicolò and reduce Malamocco. The opposite followed: Malamocco became “profundior et latior” | A move of the mouth, or dredging there |
| 31 March 1411 | Palisades ordered to narrow the port of Malamocco | That they were built, or their line |
| By March 1493 | In use by large ships. Its admiral reports the *fusa*, the approach channel, reduced from 15 to 13 feet in five months | The depth across the mouth, or the tide level behind the figures |
| 1530 | On Nicolò dal Cortivo’s map, as Spada describes it, the Lido had grown quickly towards the port and left two recent *cone* | The bank in 1500. The map was not seen |
| 1535 to 10 March 1536 | The port is sounded from the Malamocco side “andando verso S. Piero della Volta”. The decree of 1536 orders works on both sides, the one towards Malamocco and the one towards San Pietro in Volta | A surveyed bank, or the position in 1346 |

The rows for 1395–1493 and 1535–1536 come from [Zendrini, I, pp. 76, 79–80, 131–134 and 193–195](https://www.digitale-sammlungen.de/en/view/bsb10052634), read in the library’s machine transcription. He prints the decree of 1410, the admiral’s deposition and the soundings of 1535, and summarises the decree of 1536.

**Natural change and works.** The sentence gives no cause for the move. Spada attributes it to the lengthening of the Lido, which fits the new *cona* and the growth he describes in 1530. Filiasi’s storm is offered with “forse”. No source read records a cut, a dredged channel or a replacement inlet at Malamocco before 1500. The deepening reported in 1410 followed a diversion of fresh water: an unintended effect of works elsewhere. Zendrini credits the added river water. Sabbadino, whom he quotes, credits the closing of Portosecco, and Zendrini doubts that order of events.

**Older and newer openings.** The text says “ipse portus”: one port that shifted, not an old and a new inlet open together. Pastene, at Portosecco, is a separate opening.

**“Portus de Albaronibus”.** Not found. The form is absent from the extracts of the sentence, from Temanza, Gradenigo and Filiasi as searched, and from the indexed text of Zendrini I. Searches for Albaronibus, Alberonibus, Albaronum and Albaroni gave no Venetian record. These searches cover scans with uneven text and the modern editions only in extracts, so they do not prove that the name was never used. Do not cite it, or a port at the Alberoni by that name, for 1284 without a folio or page.

**Corrections to the literature.**

- [Filiasi, VII, p. 290](https://archive.org/details/bub_gb_MrxqMUd_VY0C/page/n292/mode/1up), reports the move under 1284 and cites Temanza’s work on the old plan of Venice. The passage is in [Temanza’s dissertation on Sant’Ilario](https://books.google.com/books?id=_xc-gH5Eis4C), 1761, around p. XVII. Temanza’s “ed anche più verso Venezia” is his own gloss inside the quotation.
- [Gradenigo, p. XXXII](https://archive.org/details/bub_gb_RVUSw7HcUzIC/page/n35/mode/1up), ties the move to the loss of old Malamocco around 1106. The sentence does not. His note on p. XLIV prints 1184, against 1284 in his own text and in the modern editions.
- [Piovanelli 2020, p. 31](https://unitesi.unive.it/retrieve/e0487421-7a68-47bf-ae44-0e9b592d1aaa/866183-1224118.pdf), says the sentence cites the Geriola opening. The extracts name Ponta Blancha as the San Nicolò end of the church’s shore, at the *cona* of San Leone, and do not name Geriola. The full text must decide.

**Geometry by date.** The `malamocco-inlet` zone is drawn in two stages. Up to c. 1200 the opening lies south of the [best candidate for San Leonardo](../registers/lido-mainland-edge.md#santerasmo-later-san-leonardo-by-malamocco), at about 45.345–45.349° N. From c. 1346 it lies south of Alberoni, between about 45.3385° N and the edge of the map at 45.33° N. Its northern bank moves a little over 1 km.

| Editions | What is drawn | Basis | Position | Extent |
| --- | --- | --- | --- | --- |
| 421 to c. 1100 | The northern opening | Conjecture. The memory recorded in 1284 has no earliest date, so it cannot be tied to any of these editions | D | D |
| c. 1120 to c. 1200 | The same opening | A port is attested in 1159. A place nearer the village agrees with the sentence of 1284, but the move may already have happened | D | D |
| c. 1346 | The southern opening | The sentence of 1284 puts the port beyond San Leonardo and the new *cona*. The place south of Alberoni is borrowed from the records of 1535–1536, some 190 years later | D | D |
| 1500 | The same opening | A working port in 1493, and a mouth between Malamocco and San Pietro in Volta in 1535–1536, 35 years after the map | C | D |

- **The step is not an event.** It falls between c. 1200 and c. 1346 because the 1284 record does. It gives neither the year of the move nor its distance, and the port may have shifted gradually or more than once.
- **What C covers in 1500.** Only the broad place, on the shore between the two villages. The banks, width and line stay D. The map ends before San Pietro in Volta, so the southern bank is outside it.
- **Depth.** The bed is drawn 1.25 m below working water, at −1.84 m ZMPS in c. 1346 and −1.90 m in 1500. This is a class marker, not a sounding. At about 0.348 m to the Venetian foot, the 13–15 feet of the approach channel in 1493 are 4.5–5.2 m, at an unstated water level. The soundings of 1535 across the port run from 9 to 19 feet, about 3.1–6.6 m, the first of them taken at low water. Neither set should be applied to the whole mouth in 1500.

In no edition should the opening be copied from the present jettied inlet, drawn as two inlets at Malamocco, or shown as a dredged cut.

**Possible objections.**

- “Metamaucum” might mean the lost town. The marks start from the quay of the living village and the claimant is its church, so the village is the better reading. Temanza took it as the old city.
- “Dicitur” is hearsay. The judges add “et est verum”, and rest the finding on their inspection and witnesses. It remains a memory of undated change, given in a dispute over water rights.
- The move might be small. Nothing read excludes a few hundred metres.

**Finding (EN).** The sentence of 20 March 1284 proves that the port of Malamocco had once been nearer the village, and that a new indentation had recently formed beside it. It gives no year, distance or cause. The name “portus de Albaronibus” was not found. The model draws the opening farther south from c. 1346. Its position is D in c. 1346, and C in 1500 on the records of 1535–1536. Its extent is D throughout.

**Esito (IT).** La sentenza del 20 marzo 1284 prova che il porto di Malamocco era stato un tempo più vicino all’abitato e che accanto si era formata da poco una nuova insenatura. Non indica anno, distanza né causa. Il nome «portus de Albaronibus» non è stato trovato. Dal 1346 circa il modello disegna la bocca più a sud. La posizione è di grado D nel 1346 circa e C nel 1500, in base ai documenti del 1535–1536. L’estensione resta D in tutte le edizioni.

**Next (EN).** Read sentence 4 in full (Lanfranchi Strina, pp. 34–42) and Spada’s article with its reproduction of the 1530 map. Confirm the site of San Leonardo on a dated map and measure from the village quay. Check Lanfranchi and Zille 1958 and Zabeo 2007, which Piovanelli cites for the position of the inlet. Ask whoever supplied “portus de Albaronibus” for its source.

**Seguito (IT).** Leggere per intero la sentenza 4 (Lanfranchi Strina, pp. 34–42) e l’articolo di Spada con la riproduzione della mappa del 1530. Confermare il sito di San Leonardo su una carta datata e misurare dalla riva dell’abitato. Verificare Lanfranchi e Zille 1958 e Zabeo 2007, citati da Piovanelli per la posizione della bocca. Chiedere a chi ha fornito «portus de Albaronibus» la fonte.
