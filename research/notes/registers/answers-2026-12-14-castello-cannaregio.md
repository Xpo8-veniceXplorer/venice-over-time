# Answers of 14 December 2026: Castello and Cannaregio open questions

Research round 2 for the gap files `city-east-castello`, `city-east-cannaregio`, `register-cannaregio`, `bridges-1729-1997-castello-giudecca` and `bridges-1729-1997-san-marco-cannaregio`. Each section below is headed by a gap id. It gives what was found, the source with its page, the grade under the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard) and what it would change on the map. Four entries are settled and removed from their gap files; a fifth, the Junghans canal, was returned to its gap file after review. The others are advanced and stay open with a new `work` record. Every source was read directly. Nothing here rests on a search snippet.

*Secondo turno di ricerca sui file di lacune di Castello e Cannaregio. Ogni sezione riporta la risposta, la fonte con la pagina, il grado secondo lo standard di accuratezza e la modifica che comporterebbe sulla mappa. Quattro voci sono risolte e tolte dai file, e una quinta, il canale Junghans, è tornata aperta dopo la revisione; le altre restano aperte con un nuovo resoconto.*

## Settled

### `city-east-british-pavilion-cafe`

**Answer.** The British pavilion's history page on the British Council's Venice Biennale site says the building was "constructed as a café-restaurant in 1887 by Enrico Trevisanato, the chief engineer of the local municipality". Fradeletto offered it to the British committee in 1909. It was bought for £3,000 and leased to the committee for ten shillings a year. E. A. Rickards converted it with "modest alterations", and the pavilion opened on 22 April 1909. ([British Council, 1900s](https://venicebiennale.britishcouncil.org/history/1900s), section "1909".) The British Council's August 2024 user guide for the pavilion repeats that Rickards worked "from the existing Café Restaurant". It records restorations in 1922, 1934 and 1994 that kept the 1909 layout, and it reproduces a measured survey of June–July 2010 at 1:50 by D'Ambrosi e Romanelli Architetti. ([British Pavilion User Guide](https://venicebiennale.britishcouncil.org/sites/default/files/appendix_c_british_pavilion_user_guide-merged.pdf), Part 1 and appendices 2–3.) A separate guide by In Venice Now places Trevisanato's café on the summit of the small hill, where a modest building by Selva had stood, and says Raffaele Mainella built a new refreshment building in 1907, which freed the old one. ([In Venice Now, British Pavilion](https://app.invenicenow.com/historic-pavilion-biennale/i/88290198/gran-bretagna).)

**Grade.** Date C: two secondary histories that agree, the British Council's own and an independent guide, with no primary record read. The 2010 survey is a measured drawing (A) for today. For 1913 it is C, because the British Council says the 1909 layout was kept.

**What it changes.** The c. 1886 edition is dated 1886 (`src/evidence-editions.js`), so the café of 1887 never appears as a café. The 1913 edition shows the pavilion. The survey gives the central gallery N01 as 9.56 × 11.33 m and about 8 m high. Galleries 2–6 are about 5 m high, and the rear gallery N04 is 9.90 × 4.40 m. The central roof rests on two timber trusses spanning 9.65 m. See [Map changes for a builder](#map-changes-for-a-builder).

*Il British Council data il caffè-ristorante al 1887 (Enrico Trevisanato, ingegnere capo del Comune) e l’apertura del padiglione al 22 aprile 1909; il rilievo del 2010 in scala 1:50 dà le misure delle sale. Il caffè, posteriore al 1886, non compare in nessuna edizione.*

### `city-east-ghetto-novissimo`

**Answer.** Donatella Calabi's chapter "Gli Ebrei e la città", in the *Storia di Venezia* (1997), cites the Senate's deliberation of **3 March 1633**: ASV, Senato Terra, reg. 109, cc. 6v–7r-v (notes 30 and 32). By it the V Savi alla Mercanzia were told to inspect the sites and make a survey drawing. They were to treat with the owner of the area behind Ca' Zanoli and have a bridge built. They were also to settle the form of 20 new houses, kept "serate et incorporate" in the Ghetto, for 20 newly arrived families. The works are followed in the Procuratori di San Marco de ultra, 22 September, 6 October and 10 November 1633, b. 57 (note 31). Calabi also summarises the passage through Marco Bruolo's houses. It was a gallery 10 feet above the campo pavement, 4½ braccia wide at the Ghetto Nuovo end and 6 on the outside, and it cost two shops. ([Treccani, Calabi 1997](https://www.treccani.it/enciclopedia/gli-ebrei-e-la-citta_(altro)/).) Benjamin Ravid, working independently from the Senate's legislation, says the Jewish merchants asked in 1630 for more space. He says the Senate then had an area across the canal from the Ghetto Nuovo enclosed and joined to it by a footbridge. ([Ravid, Tablet, 26 March 2019](https://www.tabletmag.com/sections/arts-letters/articles/the-ghetto).) Gianmario Guidarelli gives 1633, following Calabi. ([Engramma 136, 2016](https://www.engramma.it/eOS/index.php?id_articolo=2901).)

**Grade.** Date B: the primary record is identified by shelfmark and summarised by the scholar who read it, and Ravid gives the 1630 request and the enclosure, but no year. It becomes A once reg. 109 is read directly.

**What it changes.** `research/data/period-city/events.json`, event `ghetto-novissimo`: set `primaryRecord` to the Senato Terra deliberation of 3 March 1633, add Calabi as a source and raise `dateGrade` from C to B. The c. 1600 edition stays without the Novissimo; c. 1729 keeps it.

*La delibera del Senato del 3 marzo 1633 (ASV, Senato Terra, reg. 109, cc. 6v–7r-v), citata da Calabi, istituisce il Ghetto Novissimo con 20 case e un ponte; Ravid conferma la richiesta del 1630. Grado B per la data.*

### `city-east-arsenale-isolotto-report`

**Answer.** The 1881 volume *La Società veneta per imprese e costruzioni pubbliche, 1872–1881* (Bassano, Roberti) is in full view on HathiTrust ([record](https://catalog.hathitrust.org/Record/012305776)). Pages 58–65, 68–69, 72–74 and 76 were read; pages 56–57, 66–67, 70–71, 75 and 77–78 were not. Page 73, chapter "III. Nuova Darsena", says the company joined the Arsenal Novo and Novissima basins "mediante la demolizione del riparto Isolotto e di buona parte di quello Alberi". It says dredging to 8.50 m below mean high water was then being finished. The result was a basin of 355 × 200 m, walled on every side but the north, with new quays founded at about 6.00 m and open strips at least 15 m wide behind them. The excavated areas were 15,000 m² at the Isolotto and 2,800 m² at the Alberi. The work went in stages: demolition above water, then a dry pit to 4.50 m in the west of the Isolotto, then a second pit to 2.93 m, then the dredger. ([HathiTrust, p. 73](https://babel.hathitrust.org/cgi/pt?id=nyp.33433090911912&seq=115).) Page 74 (seq 116) adds that the old quay walls on the north and west of the Alberi section were taken down in the dry. The Novissima and Arsenal Nuovo were dredged as well, from a former mean depth of 6.00 m. The text describes the whole Isolotto as demolished; it does not speak of two separate rows.

**Grade.** Date A: the contractor's own account, published in 1881 while the dredging was finishing. Footprint B: the plates XXIX–XXX (plans before and after the works) are cited on p. 59 but were not inspected.

**What it changes.** `research/data/period-city/events.json`, event `arsenale-isolotto-removed`: mark the primary record as inspected, give its URL and pp. 73–74, and raise `dateGrade` to A. The basin of c. 1886 should read 355 × 200 m.

*Il volume del 1881 (pp. 73–74) descrive la demolizione completa dell’Isolotto e di buona parte del riparto Alberi e lo scavo della Nuova Darsena di 355 × 200 m a 8,50 m, in via di completamento nel 1881. Grado A per la data.*

### `city-east-ca-d-oro-1500`

**Answer.** Elisabetta Concina's thesis names two plans of the palace published before Franchetti's restoration. One is in Verdier and Cattois, *Architecture civile et domestique au moyen âge et à la renaissance* (1857); the other is in Mothes, *Geschichte der Baukunst und Bildhauerei Venedigs* (1859). ([Concina 2016](https://iris.unive.it/retrieve/c478ecf2-d9cc-45f6-bcdd-2909999b84d6/804998-1178806.pdf), section on the critical reception.) The Verdier and Cattois plan is in vol. 2, p. 217, on the Internet Archive ([leaf 427](https://archive.org/details/architecturecivi02verduoft/page/n427/mode/1up)). It is a ground-floor plan with a key. C is the water stair where gondolas tie up, and a large vestibule open to the water follows. Corridor D leads to dark rooms, M is the kitchen and the rooms LL face the canal. K is the land gate on the lane B. It opens into a small court E, with "un escalier droit montant au premier" and the well F. The plan has no scale bar. Concina adds that Lake Price's lithograph of 1843 shows the water stair as it was before Meduna's work of 1845–50, and that Franchetti later restored it from that view.

**Grade.** Plan layout B: a dated depiction, without measurement. Applied to 1500 it stays C, because it records the mid-nineteenth-century state.

**What it changes.** The Ca' d'Oro's 1500 detailed site can take its court, its straight open stair, its well and its land gate from this plan. It need not derive them from the present fabric. Mothes 1859 (Internet Archive item `10059476bsb`) was not checked for its plan.

*Verdier e Cattois (vol. 2, p. 217) pubblicano una pianta del piano terra della Ca’ d’Oro anteriore al restauro Franchetti, con corte, scala diritta, pozzo e porta di terra. Grado B per l’impianto; C se riferito al 1500.*

## Advanced

### `bridges-giudecca-junghans-crossings`

**Returned to advanced after review, 14 December 2026.** Neither source names the Rio dei Scorzeri or gives the year the new canal was cut, and the test also asks for a `post-1997.json` entry. / **Riportata ad approfondita dopo la revisione, 14 dicembre 2026.** Nessuna delle due fonti nomina il rio dei Scorzeri né dà l’anno dello scavo del nuovo canale, e la verifica chiede anche una voce in `post-1997.json`.

**Answer.** The Ministry of Culture's atlas of contemporary architecture dates the ex-Junghans scheme 1995–2003. It says the plan "modifies [the micro-fabric] substantially through different volumes, a new canal and a new dock" ([Atlante architettura contemporanea](https://atlantearchitetturacontemporanea.cultura.gov.it/en/edilizia-residenziale-ex-junghans-venezia/)). Cino Zucchi's own project page dates the closed competition and master plan to 1996–1997. It says the plan opens "a new canal which crosses the south residential block" ([CZA, Ex Junghans](https://www.zucchiarchitetti.com/projects/urban-design/pu002/)). Neither source names the Rio dei Scorzeri or gives the year the new canal was cut.

**Grade.** Not graded: the sources place a new canal in the ex-Junghans works of 1995–2003 but do not name this one or date it.

**What it changes.** Nothing yet. The 1997 data already hold the Ponte dei Scorzeri and the Ponte dei Bolzeri back and draw the Junghans ground as land. A dated record of the cut would add the canal and its bridges to `research/data/period-city/post-1997.json`.

*Le due fonti collocano un nuovo canale nel piano ex Junghans (1995–2003) ma non nominano il rio dei Scorzeri né danno l’anno dello scavo. I dati del 1997 tengono già fuori i ponti dei Scorzeri e dei Bolzeri e disegnano a terra l’area Junghans.*

### `city-east-santa-lucia-new-station`

The Fondazione FS archive holds, in the Paolo Perilli fund, unit 03_01_0024, "Venezia Santa Lucia. Fabbricato viaggiatori". It contains 65 drawings "relativi al completamento della stazione", dated 1952–1955, by Perilli and Francesco Ruggieri, and five photographs from the 1970s ([Fondazione FS, Perilli 0024](https://www.archiviofondazionefs.it/en/unita?bookletStartingPage=25&codeunita=31cd0b88df72f155f5baa70baa67348e7a703270&page=2&sort=nomefile-asc&viewMode=List)). Grandi Stazioni dates the Mazzoni–Vallot front body to 1936–43 and says Perilli finished the station after the war, with no year ([Grandi Stazioni](https://www.grandistazioni.it/it/le-nostre-stazioni/venezia-s--lucia.html)). La Ragione (29 August 2024) places Perilli's commission "nella prima metà degli anni Cinquanta" ([La Ragione](https://laragione.eu/life/cultura/paolo-perilli/)). Since the completion drawings run to 1955, "1952" looks like the start of Perilli's completion, not its end. The map does not change either way: the 1913 edition has the old station and the 1997 edition the new one.

*Il fondo Perilli della Fondazione FS conserva 65 disegni di completamento datati 1952–1955: il 1952 sembra l’inizio del completamento, non la fine. Nessuna modifica alla mappa.*

### `cannaregio-reg-citta-degli-ebrei` and `city-east-ghetto-frontage-1729`

Calabi's 1997 chapter, by the author of the 1991 book's chapter "Il ghetto e la città 1541–1866", gives the shelfmarks that the 1991 book would lead to. They are the Senato Terra deliberation of 3 March 1633 above, and the X Savi alle Decime *catastici* for the Ghetto: 1661, b. 425 (Ghetto Vecchio bb. 425–426), **1712, b. 433** and **1749, b. 440**. The redecima of 1661 is b. 221. There are also Giacomo Carletto's *Il ghetto veneziano nel '700 attraverso i catastici* (1981, pp. 48–56) and Fortis 1967 (table, p. 80) ([Treccani, Calabi 1997](https://www.treccani.it/enciclopedia/gli-ebrei-e-la-citta_(altro)/), notes 48–51 and 67). The *catastico* of 1712, b. 433, is the property register nearest to c. 1729. Calabi counts the Novissimo's houses at 20 in 1633, 27 thirty years later and about twice that in 1740. In 1661, 19 of them had a well and 3 an altana. Ravid gives the 1541 enlargement as 20 dwellings in the Ghetto Vecchio, granted six weeks after the Levantines' complaint. It had two gates, one on the Cannaregio fondamenta and one at the timber footbridge to the Ghetto Nuovo ([Tablet](https://www.tabletmag.com/sections/arts-letters/articles/the-ghetto)). The 1541 act's shelfmark is not in these texts.

*Calabi (1997) fornisce le segnature dei catastici del Ghetto (1661 b. 425, 1712 b. 433, 1749 b. 440) e della delibera del 1633; il catastico del 1712 è il registro più vicino al 1729.*

### `city-east-rio-de-la-crea-reopening`

Insula's *Quaderno* Q02-03 prints the paper by Paolo Gardin, Insula's president. On p. 12 it says that once the 1994 *Piano programma* became operative in 1995, the Comune's public works office began urgent or experimental works. Among the experimental ones it lists "la riapertura di un rio terà (Rio Terà della Crea a Cannaregio)". The text names this before the systematic *insulae* (Santa Maria Zobenigo from 1995; Ghetto, Frari and Santa Maria Formosa in spring 1997) and before Insula was founded in July 1997 ([Insula Q02-03](https://insula.it/images/pdf/resource/quadernipdf/Q02-03.pdf)). Insula's record of the 2003 ramp at the Ponte de la Crea says the rio "alla metà degli anni novanta è stato riaperto" ([Insula, ponte della Crea](https://sezione-storica.insula.it/interventi/ponte-della-crea/)). Both put the reopening in the mid-1990s, against Conoscere Venezia's "decided in 1998". The PCN orthophoto service works again over plain http. Its August 1996 frame over the filled reach (bounding box 12.3160–12.3225 E, 45.4420–45.4458 N, layer OI.ORTOIMMAGINI.1994.32) was compared with the 2012 colour layer. At about 1 m a pixel the 2.2 m rio cannot be told from wall shadows, so the frame does not decide whether the rio was open in August 1996.

*Insula (Q02-03, p. 12) colloca la riapertura del rio terà della Crea tra i lavori sperimentali del Comune avviati dopo il 1995, prima della nascita di Insula nel luglio 1997. L’ortofoto del 1996 non basta a deciderlo.*

### `bridges-castello-giudecca-secondary-dates`

- **Ponte de Quintavalle.** On the bridge's Conoscere Venezia page, its editor replied on 11 July 2026, citing Zucchetta's *Venezia ponte per ponte*. The bridge was first built in 1910, accepted in 1912, rebuilt in 1929 and again in 1964. A Genio plan of 1884 shows an iron bridge there "non si sa a quale titolo" ([Conoscere Venezia, Ponte de Quintavale](https://www.conoscerevenezia.it/?p=36695)). The compilation's "iron bridge of 1829" is evidently the 1929 rebuilding misread. The page describes the present bridge as timber on a timber-and-iron structure. Grade C.
- **Ponte Marco Polo.** A transcription of Tassini's *Curiosità veneziane* of 1887 says the bridge "venne per la prima volta eretto in legno nel 1834, e poscia rifatto in ferro nel 1860". The site adds that it was rebuilt in stone in 1912 ([gpmeneghin, Ponte Marco Polo](https://www.gpmeneghin.com/ponti/castello/polo.php)). The 1872 edition of Tassini on the Internet Archive does not contain the sentence. So the iron date is 1860, and a timber crossing stood from 1834, in time for the 1846 edition. The stone date conflicts: 1912 here, 1914 in the compilation. Grade C.
- **Ponte Longo** stays at 1893 or 1895. Insula's restoration record (October 2004 – February 2006) calls it a nineteenth-century steel bridge, with no year ([Insula, ponte Longo](https://sezione-storica.insula.it/interventi/ponte-longo/)), and Conoscere Venezia gives only its 1340 founding and the storm of 1534 ([Conoscere Venezia, Ponte Longo](https://www.conoscerevenezia.it/?p=37947)).
- The iron swing bridge before the Ponte de l'Arsenal of 1936 is still undated.

*Quintavalle: costruito nel 1910, collaudato nel 1912, rifatto nel 1929 e nel 1964 (Zucchetta); il “1829” è un errore per 1929. Marco Polo: in legno dal 1834, in ferro dal 1860 (Tassini 1887). Ponte Longo e ponte girevole dell’Arsenale restano aperti.*

### `city-east-macello-san-giobbe`

Ca' Foscari's historical sheet for its San Giobbe campus says "fra il 1841 ed il 1848 fu così realizzato il Macello Comunale", to the design of Giuseppe Salvadori and G. B. Meduna. It notes that the slaughterhouse closed in 1972, the campus was lent to the university in 1991 and the restoration ended in 2008 ([Ca' Foscari, San Giobbe](https://www.unive.it/pag/fileadmin/user_upload/ateneo/spazi/schede-storiche/scheda_cenni_storici_sangiobbe_ita.pdf)). The Istituto Superiore di Sanità's 2012 conference page gives the first project as 1832 and says the works ended in 1842 ([ISS Epicentro](https://www.epicentro.iss.it/guadagnare-salute/convegni/venezia2012Storia)). Both agree on a start in 1841 at the latest, but they differ on the end (1842 or 1848). The Internet Archive's Gazzetta privilegiata series has no issues between 1839 and January 1846. The next lead is Caniato and Dalla Venezia (eds), *Il Macello di San Giobbe. Un'industria, un territorio* (Ca' Foscari, 2011). The slaughterhouse stands in the 1846 edition either way.

*Ca’ Foscari data il macello al 1841–1848, l’ISS chiude i lavori nel 1842: inizio entro il 1841 confermato da una seconda fonte, fine incerta.*

### `city-east-australian-pavilion`

Artribune, 7 June 2014, says Cox's 1988 pavilion had been "completamente demolita" and the foundations of the new one were already in place ([Artribune](https://www.artribune.com/tribnews/2014/06/venezia-updates-perche-non-si-e-parlato-affatto-del-padiglione-australia-semplice-perche-non-ce-e-stato-demolito-ed-e-in-costruzione-il-nuovo-edificio-by-denton-corker-marshall-pronto-nel-2015/)). The Sydney Morning Herald, 18 October 2014, explains that the Cox building was a metal kit of parts. It was dismantled and stored on the Lido for re-erection at Coldstream, Victoria ([SMH](https://www.smh.com.au/entertainment/art-and-design/australias-first-venice-biennale-pavilion-finds-second-life-as-new-building-progresses-20141017-117imr.html)). If it was rebuilt there, the building itself could give the 1988 outline. No dated plan was found.

*Il padiglione Cox del 1988 fu smontato (non demolito in senso stretto) e conservato al Lido per essere rimontato a Coldstream; nessuna pianta datata trovata.*

### `city-east-palasport-1997`

The Italian Wikipedia article on the Palazzetto Giobatta Gianquinto gives works from 1974 and an opening in 1977 by mayor Mario Rigo. It names the designers as Enrico Capuzzo and Giandomenico Cocco, says the hall was built over the Navy's former bakeries and gives a court of 36 × 18 m ([Wikipedia](https://it.wikipedia.org/wiki/Palazzetto_dello_sport_Giobatta_Gianquinto)). The CUS Venezia venue sheet gives "altezza media: 12 m" and 2,500 seats ([CUS Venezia Volley](https://cusveneziavolley.it/palestre/palestre-arsenale/)). No survey or opening notice was found.

*Wikipedia dà lavori dal 1974 e inaugurazione nel 1977 (sindaco Rigo); la scheda del CUS dà un’altezza media interna di 12 m. Nessun rilievo trovato.*

### `city-east-railway-bridge-four-tracks`

The three reported dates are three milestones. *Le Rail* of January 1973, as quoted in a rail-press archive, reports extra funding to double the viaduct beside the old one, due to be finished in 1974 ([Rixke Rail's Archives](https://rixke.tassignon.be/spip.php?article6215=)). The Italian Wikipedia article on the Ponte della Libertà, note 12, cites Del Zotto in *I Treni* 38 (April 1984), pp. 28–31. It says the two new tracks opened on 20 November 1978, that the old pair was then closed for repair, and that four-track working began in 1984 ([Wikipedia](https://it.wikipedia.org/wiki/Ponte_della_Libert%C3%A0)). The editions are unaffected: two tracks in 1913, four in 1997. The status changes from contested to source, because the dates no longer conflict; only the primary record is missing.

*1973–74 lavori, 20 novembre 1978 apertura dei due nuovi binari, 1984 esercizio su quattro binari: tre tappe diverse, non date in conflitto.*

### `city-east-santa-sofia-tower`

Fontana's *Illustrazione storico-critica della chiesa di S. Sofia* (Venice, 1836) is in full view on HathiTrust ([record](https://catalog.hathitrust.org/Record/009734586)). On p. 8 he says the tower attached to the church "resta tuttora in piedi", built of *altinelle* bricks. On p. 9 he says that in the restoration for the church's reopening "non si lavorarono che il coperto, il castello e le gradinate", and that the walls show later patches in Paduan stone ([HathiTrust, p. 8](https://babel.hathitrust.org/cgi/pt?id=hvd.fl3ngp&seq=24)). In 1836 the tower still had its roof, its bell frame and its stairs. The reduction that Levi describes in 1890 therefore came after 1836.

*Fontana (1836, pp. 8–9): nel restauro per la riapertura si lavorarono solo il tetto, il castello delle campane e le scale; la riduzione è quindi posteriore al 1836.*

### `cannaregio-reg-muttoni-plates` and `city-east-santa-lucia-church-1846`

The Santa Lucia text in Muttoni's vol. 4 ([Internet Archive](https://archive.org/details/gri_33125008638633/page/n384/mode/1up)) describes the plates. Tav. XXII gives the exterior prospect, "non è ancora terminato", and the interior profile; Tav. XXIII "l'intiera Pianta"; Tav. XXIV the right-hand elevation; Tavv. XXV–XXVI follow. The text names no unit. In the same volume, the key to San Giorgio Maggiore gives the monks' refectory as "largo Piedi 28, lungo Piedi 90". That shows Muttoni states Venetian buildings in feet in this volume, while elsewhere he converts Palladio's Vicentine feet into modules. At 0.3477 m the refectory would be 9.74 × 31.29 m. Checking that against a modern survey of the refectory would confirm the foot before plate XXIII's bar is used.

*Il testo di Muttoni non indica l’unità per Santa Lucia, ma nello stesso tomo il refettorio di San Giorgio è dato in piedi (28 × 90): il confronto con un rilievo moderno confermerebbe il piede veneziano.*

### `city-east-arsenale-maggiore-c1886`

The 1881 volume (above) gives the history of the dock and its design levels. In August 1870 the Ministry chose the site at the palude (isola) degli Ebrei and the underwater method (p. 65). That design was 130 m long at the coping, 32 m wide at most, and 8.70 m deep at the sill (p. 64). Page 69 describes the finished profile drawn on Tav. XXXVI. The floor is 12.24 m wide, and the steps rise to (7.04), where the width is 20.00 m. Six large steps, each 1.44 m high with 0.80 m treads, follow, reaching 28.00 m wide at the top. Plates XXXII–XXXVI are the works drawings. The 1887 extension is outside the volume.

*Il volume del 1881 dà il profilo del bacino (platea 12,24 m, larghezza in sommità 28,00 m) e cita le tavole XXXII–XXXVI; l’allungamento del 1887 resta da trovare.*

### `city-east-arsenale-sixteenth-century-works`, `city-east-arsenale-galeazze-roof` and `city-east-castello-undated-fills`

The 1881 volume's chronology on p. 59 condenses the Arsenale's own album for the 1873 Vienna exhibition ([HathiTrust record](https://catalog.hathitrust.org/Record/012305776), seq 99). In 1539 a powder building was decreed at the end of the Arsenale. In 1564 "vennero scavati un canale e poscia un bacino, che presero nome dai legni chiamati Galeazze". After the explosion of 1569 the powder works were removed and the space was taken by large covered slips. Page 72 says that "per formare il piazzale degli Scali si demolirono tre ampli cantieri e, quasi per metà, la grande Tettoia delle seghe, interrando in gran parte il canale delle Galeazze". That happened in the works of 1873–81. The two new slips are each 100 m long plus a 45 m launching way, at slopes of 1/16 and 1/12, and were left uncovered. Page 73 adds that the kept part of the Tettoia delle Seghe became a tracing hall of 84.48 × 24.19 m. Page 76 says the Vergini *piazzale* was taken into the Arsenale and its old buildings and walls demolished. The new brick enclosure wall is 1.00 m thick and 7.40 m high below the merlons. These are secondary for the sixteenth century but primary for 1873–81, and they date the Galeazze canal fill to 1873–81, not 1810.

*Il volume del 1881 data al 1564 lo scavo del canale e della vasca delle Galeazze, e al 1873–81 l’interramento di gran parte del canale per il piazzale degli scali, con la demolizione di tre cantieri e di metà della tettoia delle seghe.*

### `city-east-stadio-penzo`

La Nuova Venezia (9 September 2013) gives the field's history. Football was played there from 1910, and at the end of 1911 the Giunta granted the area to Venezia FC's president, Davide Fano. On 24 August 1913 the *Gazzetta di Venezia* announced "ampie e signorili tribune". The ground opened on 7 September 1913 with 500 seats ([La Nuova Venezia](https://www.nuovavenezia.it/sport/lo-stadio-sullacqua-una-storia-lunga-un-secolo-jhlvj2d2)). VeneziaToday (15 August 2026) independently gives the first match on 7 September 1913, with a covered stand of 500 seats, and the first league match on 16 November 1913 ([VeneziaToday](https://www.veneziatoday.it/attualita/stadio-penzo-storia-1913.html)). The OCR of the *Gazzetta*'s August and September 1913 volumes on the Internet Archive is too garbled to find the 24 August notice by text search. A covered stand of 1913 belongs in the 1913 edition only if the edition's cut-off date falls after 7 September 1913.

*Inaugurazione il 7 settembre 1913 con una tribuna coperta di 500 posti, secondo due fonti giornalistiche; l’avviso della Gazzetta del 24 agosto 1913 non è stato ritrovato nell’OCR.*

### `bridges-san-marco-cannaregio-1996-orthophoto`

The PCN map service that failed on 11 December answers again, but only over plain http: the https address redirects. The five held bridges in the former ENEL works are OpenStreetMap ways 1232707308–1232707313 (the map's feature ids divided by ten). They lie between 12.3184 and 12.3207 E and 45.4429 and 45.4451 N. A 1996 frame of that area was compared with the 2012 layer. At about 1 m a pixel the decks cannot be told apart from calli and shadows, so no crossing is settled by it.

*Il servizio PCN risponde di nuovo via http; l’ortofoto del 1996 non distingue con sicurezza i cinque ponti dell’area ex ENEL.*

### `city-east-strada-nova-santa-sofia` and `city-east-santa-maria-nova-demolition`

René Seindal's chronology of the Strada Nova lists the demolition of two blocks at Santa Fosca in 1867. It also says the street at Santa Sofia opened in 1872 after about a dozen blocks were demolished ([History Walks in Venice](https://historywalksvenice.com/article/strada-nova-from-the-station-to-rialto/strada-nova-the-end/)). That is a secondary lead for the Santa Fosca reach, not a works record. Michele Pellizzari's account of Santa Maria Nova gives the bell tower's demolition as 1839 and the church's as 1852, with no source ([Pellizzari](https://pellizzarimichele.it/blog/la-chiesa-scomparsa-di-santa-maria-nova)). If the 1839 date holds, the 1846 edition should show the church without its tower.

*Seindal data al 1867 le demolizioni a Santa Fosca; Pellizzari data al 1839 la demolizione del campanile di Santa Maria Nova e al 1852 quella della chiesa, senza fonte.*

## Nothing found

- `city-east-arsenale-lamierini`: the only dated records found are about the shed's reuse. These are a pilot project proposed in 1992 and carried out between January 1996 and March 1997, and the Thetis offices of 2003–04 ([Morganti and Zordan 2004](https://iris.unicas.it/handle/11580/12156)). None dates its construction.
- `city-east-arsenale-piemonte-1913`: searched for Marzolla's 1924 account and the 1903–17 works records; none was found online.
- `city-east-santa-ternita-tower`, `city-east-san-severo`, `city-east-biennale-1913-footprints` and `city-east-santa-lucia-station-plans`: searched the open web and the Fondazione FS catalogue. No dated view of the tower before its reduction, no plan of San Severo before 1829 and no scaled 1912–13 pavilion drawings were found. For the station, the FS funds found are of 1934–55, and fond 7, "Disegni di stazioni" (1866–1985), is the lead. Two items found on the Internet Archive, the 1912 exhibition catalogue and Ojetti's *La decima Esposizione d'arte a Venezia* (1912), are not yet checked for a plan.

## Map changes for a builder

1. `research/data/period-city/events.json`, `giardini-first-pavilions`: replace "could not be opened" in `dateNote` with the British Council's 1887 café (Trevisanato) and the pavilion's opening on 22 April 1909. No geometry changes.
2. British pavilion in 1913 and later: central gallery 9.56 × 11.33 m, about 8 m high; side galleries about 5 m; rear gallery 9.90 × 4.40 m (2010 survey). Grade A for today, C carried back to 1913.
3. `research/data/period-city/events.json`, `ghetto-novissimo`: `primaryRecord` = ASV, Senato Terra, 3 March 1633, reg. 109, cc. 6v–7r-v (via Calabi 1997, n. 30). Add Calabi to `secondarySources`. `dateGrade` C → B.
4. `research/data/period-city/events.json`, `arsenale-isolotto-removed`: `primaryRecord.inspected` → true, URL to the HathiTrust record, pp. 73–74. `latest` stays 1881. `dateGrade` B → A. New basin 355 × 200 m, 8.50 m deep.
5. Arsenale in c. 1886: two uncovered slips (100 m plus 45 m launching way) on the largely filled Galeazze canal. Three covered slips and about half of the Tettoia delle Seghe gone. The rest of the Tettoia is a tracing hall of 84.48 × 24.19 m. Vergini enclosure wall 7.40 m high and 1.00 m thick. North-east tip of San Pietro di Castello cut back. Source: 1881 volume, pp. 72–76.
6. `research/data/period-city/bridges-1729-1997/castello.json`, `castello-ponte-de-quintavale`: first built 1910, accepted 1912, so it stands in 1913 (grade C, Zucchetta via Conoscere Venezia). The present form is timber on a timber-and-iron structure, not stone. Keep c. 1886 held because of the unexplained iron bridge on the 1884 Genio plan.
7. Same file, `castello-ponte-marco-polo`: add a timber form from 1834 to 1860, so the crossing stands in 1846 (grade C, Tassini 1887). Note the stone date conflict, 1912 against 1914.
8. `research/data/period-city/bell-towers.json`, Santa Sofia (`osm-20658830-2f13b6c0f723ed73`), 1846 note: the bell chamber was still in use in 1836 (Fontana, pp. 8–9). Keep the belfry in 1846 at grade C unless a later record dates the reduction before 1846.
9. Ca' d'Oro, 1500 detailed site: take the ground-floor layout (water stair, vestibule, court E with straight stair, well F, land gate K) from Verdier and Cattois, vol. 2, p. 217. Grade B for the layout, C for 1500.
