# Answers of 14 December 2026: Dorsoduro and Giudecca

The second research round worked the open questions in four gap files: `city-west-dorsoduro`, `city-west-giudecca`, `register-dorsoduro-giudecca` and `bridges-1729-1997-san-polo-santa-croce-dorsoduro`. It settled one entry and advanced nine. The searches that found nothing are listed at the end. Each gap file records the new state of its entries.

The most useful new source is the plan by Bernardo and Gaetano Combatti, *Nuova planimetria della R. città di Venezia*, “rilevata sul luogo e disegnata nel 1846”. The Bibliothèque nationale de France copy (btv1b53075148q) is on Wikimedia Commons in six sheets of about 8,000 pixels each: [sheet 1](https://commons.wikimedia.org/wiki/Special:Redirect/page/121225956), [sheet 2](https://commons.wikimedia.org/wiki/Special:Redirect/page/121225963) and [sheet 3](https://commons.wikimedia.org/?curid=121225966). At that size it draws parade grounds, shoals and ordinary bridges that the 1846 plate in the survey register does not resolve.

## Map changes for a builder

1. **Campo di Marte in 1846.** In `src/evidence-revisions.js`, the revision `campo-di-marte-earlier-water` draws water in Dorsoduro in slots 0–1 (c. 1729 and 1846). Its polygon spans about 12.3101–12.3152 E and 45.4324–45.4381 N. Combatti’s sheet 2 draws this ground as the Campo di Marte, dry land, in 1846. End the revision at slot 0 and draw the parade ground as land in 1846. Keep the Rio dell’Arzere open along its south side and the Rio de Santa Maria Maggiore along its east side, as Combatti draws them, so trace the 1846 land on sheet 2 instead of flipping the whole polygon. Then re-bake the Dorsoduro surfaces for 1846. Source: Combatti, sheet 2. Grade B for presence, C for the 1828 date.
2. **Santa Chiara in 1846.** For the `santa-chiara` revision and the Santa Croce shore bake, keep water between the Isola di S. Chiara and the quay in 1846, and draw the crossing in 1846 on the footway that Combatti’s sheet 1 draws from the island’s south corner to the quay. This is the evidence that `bridges-1729-1997-spd-santa-chiara-ground` asks for. The same revision for c. 1729 and c. 1863 rests on Ughi’s plan and the 1808 register. Source: Combatti, sheet 1. Grade B.
3. **The future Sacca Fisola in 1846.** West of the Canale dei Ostregheri (now the Canal dei Lavraneri), Combatti’s sheets 2 and 3 draw a large rounded shoal with no land signs. If the Giudecca 1846 surface draws dry ground there, change it to shoal or water. If it draws open water, the shoal’s edge can be drawn as uncertain shoreline. Source: Combatti, sheets 2 and 3. Grade B for the outline, C for what the sign means.
4. **Santa Marta shore in 1846.** Combatti’s sheet 2 draws the “Arzere di Santa Marta” strip out to the “Punta di S. Marta”. Check the 1846 Dorsoduro shore against it. Source: Combatti, sheet 2. Grade B.

No other finding changes a drawn edition. The Accademia iron bridge dates fall between the 1846 and c. 1863 editions.

## city-west-dorsoduro-campo-di-marte

**Settled. Removed from the gap file.**

**Answer.** The Campo di Marte was reclaimed ground by 1846. It opened in 1828.

- Combatti, surveyed in 1846, [sheet 2](https://commons.wikimedia.org/wiki/Special:Redirect/page/121225963): a large triangle labelled “Campo di Marte”, edged with rows of trees, with a round feature at its south-west corner. The Canale della Scomenzera runs along its west side, the Rio de Santa Maria Maggiore along its east side and the Rio dell’Arzere along its south side. The “Arzere di Santa Marta” and the “Punta di S. Marta” lie south of that rio.
- Tassini, *Curiosità veneziane*, entry “Marte (Campo di) a S. Maria Maggiore” ([1887 edition, transcription](https://www.padrisomaschi.com/Data/Progetto_Fonti_Testi/Tassini%201887/mmm.html)): the ground was built up from rubble, refuse and silt dredged from the canals to the level of the nearby streets. It was fitted out for military exercises and opened to the public on 31 August 1828 as the Campo di Marte.
- [Conoscere Venezia, Ponte del Campo di Marte](https://www.conoscerevenezia.it/?p=32282) quotes Combatti’s own 1846 text: the ground was reclaimed from a marsh in the first years of the nineteenth century with spoil from the canals, and solemnly blessed on 31 August 1828. I did not read Combatti’s printed text myself.
- This agrees with the plan of Santa Marta in 1821 reproduced by De Battisti Besi (fig. 38), which marks “INTERRIMENTO” there, and with the 1882 council report of an existing parade ground. The year 1928 printed on De Battisti Besi’s p. 121 is contradicted by Combatti’s 1846 survey. It is probably a misprint for 1828 (unverified).

**Grade.** The ground’s presence in 1846 is grade B: a survey of that year draws it, and its position still has to be traced. The opening date, 31 August 1828, is grade C: Tassini is a secondary source, and Combatti’s text may share his source.

**Map change.** Change 1 above.

**Esito.** Il Campo di Marte era terreno bonificato nel 1846 e fu aperto nel 1828. Il foglio 2 della pianta di Combatti, rilevata nel 1846, disegna un ampio triangolo alberato detto «Campo di Marte» tra il canale della Scomenzera, il rio de Santa Maria Maggiore e il rio dell’Arzere. Tassini scrive che il terreno, formato con macerie e fanghi dei canali, fu aperto al pubblico il 31 agosto 1828. Conoscere Venezia riporta lo stesso giorno dal testo di Combatti. La presenza nel 1846 ha grado B, la data del 1828 grado C. Il 1928 stampato a p. 121 di De Battisti Besi è probabilmente un refuso per 1828 (non verificato). Nel 1846 il Campo di Marte va disegnato come terra.

## city-west-dorsoduro-santa-marta-beach

**Advanced.** Combatti’s [sheet 2](https://commons.wikimedia.org/wiki/Special:Redirect/page/121225963) draws a strip labelled “Arzere di Santa Marta” running west along the Giudecca canal to the “Punta di S. Marta”, with the Rio dell’Arzere and the Campo di Marte to its north. This is the shore outline for the 1846 edition. It does not date the enlargement that [Randolfi](https://www.insula.it/images/pdf/resource/quadernipdf/Q04-05.pdf) places around 1800, and it does not show how far the fill went. Grade B for the 1846 outline. The c. 1800 date stays C until a second source is found.

**Map change.** Change 4 above.

**Esito.** Il foglio 2 di Combatti disegna la striscia «Arzere di Santa Marta» fino alla «Punta di S. Marta». È il contorno della riva per l’edizione del 1846 (grado B). Non data l’ampliamento che Randolfi pone verso il 1800.

## city-west-dorsoduro-dogana-start

**Advanced.** A [summary of Andrew Hopkins’s study](https://venedig.jc-r.net/dogana.html) gives the sequence. Longhena’s first scheme reused marble from the Beccarie in 1675–76. His second scheme of 1676 was rejected. Benoni, Sardi and Cominelli then competed, and their designs were presented in January 1677. Benoni won by a narrow majority. The tip with the tower and terraces was built first, then the six eastern bays. The [Web Gallery of Art](https://www.wga.hu/html/b/benoni/dogana1.html) also dates the start to 1677. With designs presented in January 1677, after the [invitation of 29 August 1676](https://www.treccani.it/enciclopedia/giuseppe-benoni_(Dizionario-Biografico)/), Benoni’s works can hardly have begun in 1676. Hopkins’s article (*Quaderni dell’Istituto di Storia dell’Architettura* 34–39, 1999–2002, pp. 405–416) has a [catalogue record](https://hdl.handle.net/11697/41724) but no open text. I did not read its archival references. Grade C: secondary summaries only.

**Esito.** Secondo un riassunto dello studio di Hopkins, i disegni della gara tra Benoni, Sardi e Cominelli furono presentati nel gennaio 1677, e si costruirono prima la punta con la torre, poi le sei campate orientali. Anche la Web Gallery of Art data l’avvio al 1677. Un inizio nel 1676 è quindi improbabile. Resta da leggere l’articolo di Hopkins e il suo riferimento d’archivio.

## city-west-dorsoduro-accademia-iron-bridge-start

**Advanced.** Three items in the *Gazzetta uffiziale di Venezia* narrow the start.

- Early March 1853, [scan leaf n34](https://archive.org/details/GUV1853-03/page/n34/mode/1up): a theatre column says the critics have not yet reached the Zattere “ma ci arriverà col ponte di ferro”. The bridge is still in the future.
- Early January 1854, [scan leaf n13](https://archive.org/details/GUV1854-01/page/n13/mode/1up) (latest dispatch from Vienna, 3 January): an advertisement offers a large house “in vicinanza al nuovo gran Ponte di ferro, che sta costruendosi sul Canal Grande”, in the parish of S. Maria del Rosario, Fondamenta Bragadin.
- 2 August 1854, [scan leaf n9](https://archive.org/details/GUV1854-08/page/n9/mode/1up): “ieri” at 3 p.m. half of a cast-iron column fell at the “Ponte di ferro sul Canal grande” while it was being readied for lifting. The paper says the opening will not be delayed.

I searched the OCR of every issue from June 1852 to November 1854 for the bridge, Neville, the Carità and San Vitale. I found no record of the site handover or first pile. The bridge was under construction by early January 1854 (grade A: a contemporary notice), and its columns went up in August 1854. The start lies between the [resolution of 10 May 1852](https://archive.org/details/GUV1852-05/page/n47/mode/1up) and the end of 1853. The opening on 20 November 1854 is already recorded ([notice](https://archive.org/details/GUV1854-11/page/n98/mode/1up)).

**Esito.** Una cronaca teatrale dei primi di marzo 1853 parla ancora del ponte al futuro. Un avviso dei primi di gennaio 1854 offre una casa «in vicinanza al nuovo gran Ponte di ferro, che sta costruendosi sul Canal Grande». Il 2 agosto 1854 il giornale riferisce la caduta di una mezza colonna di ghisa il giorno prima. Il ponte era quindi in costruzione ai primi del 1854 (grado A). L’avvio cade tra il 10 maggio 1852 e la fine del 1853.

## city-west-dorsoduro-accademia-rebuild-start

**Advanced.** The Comune’s [visitor page](https://tour.venezia.it/it/venezia/cosa-vedere/dettagli/ponte-dell-accademia) says the steel structure was remade between 1984 and 1986. [Conoscere Venezia](https://www.conoscerevenezia.it/?p=119193) says the bridge was rebuilt in 1984 by Ballio, Creazza, Jogna and Turrini, citing Ballio’s 1989 account. [Insula](https://sezione-storica.insula.it/interventi/ponte-dellaccademia/) dates the end of that restoration to 1986. The Politecnico di Milano catalogue lists Ballio, Creazza, Jogna and Turrini, “Restauro del Ponte all’Accademia a Venezia” ([1987](https://hdl.handle.net/11311/560482)), but the record sits behind a bot check. With the [1985 bracing](https://artbonus.gov.it/ponte-dellaccademia.html), the works span 1984–86 at grade C. No source gives the day site work began.

**Esito.** Il Comune data il rifacimento della struttura d’acciaio al 1984–86, Conoscere Venezia al 1984 e Insula ne pone la fine nel 1986 (grado C). L’articolo del 1987 di Ballio e colleghi è catalogato ma non leggibile in rete.

## city-west-dorsoduro-umilta-demolished

**Advanced.** In his [1842 description of the Seminary](https://archive.org/details/lachiesaeilsemin00mosc), Moschini says on p. 4 that courts and a large garden now spread over demolished public buildings levelled to the ground. On p. 108 the garden is planted to Alberto Parolini’s design and runs to the Giudecca canal. Among the Seminary’s inscriptions he lists the 1589 consecration stone “dell’atterrata chiesa detta dell’Umiltà”. This confirms, independently of Tassini, that the church went to make the Seminary’s courts and garden, and that it was gone by 1842. It adds to [Cicogna’s note](https://archive.org/details/delleinscrizioni01cico/page/271/mode/1up) that the church was demolished. Moschini gives no year. [Italian Wikipedia](https://it.wikipedia.org/wiki/Chiesa_di_Santa_Maria_dell%27Umilt%C3%A0_(Venezia)) gives 1821 in its opening and “1824 (o 1821)” in its text, citing Romanelli (1988, p. 189) and Zorzi (1984, p. 245). The year stays open between 1821 and 1824. The [Seminary plan of 9 March 1823](https://asve.arianna4.cloud/patrimonio/4a17a779-0799-4aea-94c1-ff7b45a26613) may fix it.

**Esito.** Moschini (1842, pp. 4 e 108) conferma che cortili e giardino del Seminario sorsero sopra gli edifici atterrati e chiama «atterrata» la chiesa dell’Umiltà. Non dà l’anno, che resta tra il 1821 e il 1824.

## city-west-giudecca-sacca-fisola-early-deposits

**Advanced.** On Combatti’s [sheet 2](https://commons.wikimedia.org/wiki/Special:Redirect/page/121225963) and [sheet 3](https://commons.wikimedia.org/?curid=121225966), west of the “Canale dei Ostregheri”, a large rounded body is edged by a single line and filled with lines that follow its edge. It carries no gardens, buildings or other land signs, and the canal curves round it to the south. In 1846 the future Sacca Fisola is a shoal or bank, not dry ground. I did not find the sign in the plan’s legend. This adds a dated survey to the [local account](https://www.conoscerevenezia.it/?p=42565) of deposits in a barena, and to [Ettling’s plan](https://ark.digitalcommonwealth.org/ark:/50959/k643h212m) of c. 1863. The 1839 and 1840 plans that Vianello cites remain unidentified. Grade B for the 1846 outline, C for what the sign means.

**Map change.** Change 3 above.

**Esito.** Nei fogli 2 e 3 di Combatti (1846), a ovest del «Canale dei Ostregheri», un ampio corpo arrotondato chiuso da una linea non porta segni di terra: nel 1846 la futura Sacca Fisola è un bassofondo, non terra asciutta. Le piante del 1839 e 1840 restano da identificare.

## city-west-giudecca-junghans-first-plant

**Advanced.** [Conoscere Venezia](https://www.conoscerevenezia.it/?p=5304), citing *Venezia, città industriale* (1980), says the Herion brothers, Junghans’s agents for Italy, founded a clock factory in 1878 near the Battisti bead works, between Corte Grandi and the Rio del Ponte Longo. The bead works had used the former Sant’Angelo convent since 1867. The convent was demolished only in 1943 to enlarge the factory, and the new building is semicircular. So the first plant lay beside the Sant’Angelo site, not on it. Before 1943 the convent buildings belong to the bead works or the church, not to the clock factory. The account gives no plan and no date for any range. Grade C. The [ministry atlas](https://atlantearchitetturacontemporanea.cultura.gov.it/en/edilizia-residenziale-ex-junghans-venezia/) covers only the conversion.

**Esito.** La fabbrica fu fondata nel 1878 tra Corte Grandi e il rio del Ponte Longo, accanto alla conteria Battisti nell’ex convento di Sant’Angelo. Il convento fu demolito solo nel 1943 per l’ampliamento semicircolare. Manca una pianta datata.

## bridges-1729-1997-spd-later-plans

**Advanced.** Combatti’s 1846 plan draws ordinary crossings. On [sheet 2](https://commons.wikimedia.org/wiki/Special:Redirect/page/121225963) the Ponte San Polo appears as a street band across the Rio di San Polo by the Salizzada della Chiesa. The crossings on the Rio di Sant’Andrea and the crossing of the Rio de Santa Maria Maggiore at the Campo di Marte are drawn too. On [sheet 1](https://commons.wikimedia.org/wiki/Special:Redirect/page/121225956) a footway runs from the Isola di S. Chiara to the quay. So the 1846 edition can be read crossing by crossing on Combatti. I read samples only. The c. 1886 and 1913 plans still lack a source that draws ordinary bridges.

**Esito.** La pianta di Combatti del 1846 disegna i ponti comuni (campioni: ponte San Polo, rio di Sant’Andrea, rio de Santa Maria Maggiore, passaggio di S. Chiara). Si può leggere passaggio per passaggio per il 1846.

## bridges-1729-1997-spd-santa-chiara-ground

**Advanced.** Combatti’s [sheet 1](https://commons.wikimedia.org/wiki/Special:Redirect/page/121225956) draws the Isola di S. Chiara with the “Ospitale Militare” standing in water. A narrow footway runs from the island’s south corner across the water to the quay. In 1846, as on Ughi’s plan and in the 1808 register, open water separates the island from the quay and a crossing joins them. The entry stays contested until the shore layer is revised.

**Map change.** Change 2 above.

**Esito.** Il foglio 1 di Combatti mostra nel 1846 l’isola di S. Chiara circondata dall’acqua e unita alla riva da uno stretto passaggio. La superficie dell’atlante va corretta di conseguenza.

## Searches that found nothing

- `city-west-dorsoduro-cubo-court`: the [CDP and Fabrica SGR release of 3 October 2018](https://www.fabricasgr.com/wp-content/uploads/2019/10/2018-5.pdf), the [AERtetto release](https://aertetto.it/pdf/referenze/studentatosantamarta.pdf), [Arketipo](https://www.arketipomagazine.it/una-nuova-copertura-per-lo-studentato-santa-marta-di-venezia/) and [CMB](https://www.cmbcarpi.com/progetti/studentato-di-santa-marta) say nothing of the Cubo’s court or roof cut.
- `city-west-giudecca-zitelle-start`: [Sansovino 1581](https://archive.org/details/venetiacittanobi00sans), book VI, fol. 91, describes the Zitelle as a recently founded house and mentions no church or works. The [Palladio Museum record](https://mediateca.palladiomuseum.org/palladio/opera.php?id=10) stays the only source for 1581.
- `bridges-1729-1997-spd-forms`: [Conoscere Venezia’s list of cast-iron bridges](https://www.conoscerevenezia.it/?p=118890) gives 1881 for the iron link to the Marittima, no date for the Ponte Giovanelli and nothing on the Ponte del Monastero.
- Newspaper OCR on Internet Archive: the *Gazzetta di Venezia* for January 1883–June 1885 (Rio dei Secchi fill, Cotonificio start), 1896 (Stucky) and 1909 (Pastorino, Sacca San Biagio), and the *Gazzetta uffiziale* for October 1864–June 1865 (San Vio) and June 1852–November 1854 (Accademia paint). None reports the works asked for. The series lacks July–December 1882, 1895, July–December 1885 and July–September 1907.
- The Iuav records for the Redentore surveys still return HTTP 403. Wikimedia Commons has no dated view of the Carmini tower from around 1846.
