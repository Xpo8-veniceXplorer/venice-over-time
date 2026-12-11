# Source audit of the dated city events

This audit works on gap 3 of the [release status](../../../docs/release-status.md): every dated change must rest on one primary record or on two independent sources that do not derive from each other ([accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard)). It covers the 97 events in [`research/data/period-city/events.json`](../../data/period-city/events.json) that have no primary record, as of `f2c174c4`. The file is unchanged on `origin/main` at `40fc6389`, and every proposed change was checked against that version:

- **33 events** with one secondary source. For each one, a primary record or an independent second source was sought.
- **64 events** with two or more secondary sources. Each was checked for whether its sources are independent or copies of one another.

The audit does not edit the event list. The bake agent for this wave owns that file, so every proposed change went to the coordinator as a list of field changes with exact old and new values. When those changes are applied, [the event method](period-city-events.md) needs its grade counts updating.

## Result

| | Count |
| --- | ---: |
| Single-source events resolved by a primary record or an independent second source | 9 of 33 |
| Single-source events still resting on one source (14 of them partly corroborated) | 24 of 33 |
| Date grades changed, all 97 events | 25 (9 raised, 16 lowered) |
| Events with field changes proposed | 49 (126 field changes) |
| Of the 64, independent sources support both ends of the range (grade B) | 5 |
| Of the 64, independent sources support one end only, a bracket, or a conflicting date (grade C) | 28 |
| Of the 64, sources not independent, or independence not shown | 31 |

If the changes are applied, the date grades across all 171 events go from A 10, B 49, C 112 to A 12, B 38, C 121. The existing `test/period-city-events.test.js` still passes with them (4 tests, `# fail 0`).

## Method

**What counts as independent.** Two sources are independent when neither cites or copies the other and each had its own access to the facts.

- A source written centuries earlier cannot derive from a modern one, but a modern one may derive from it, so the modern source's references were read.
- Two articles from the same encyclopaedia, or two language editions of one article, count as one source. So does a source that cites the other, or repeats its wording.
- An owning institution's own history counts unless it is shown to copy the other source: the basilica, the abbey, the theatre, the museum, the owner. So does a named compilation, such as Rosada and Travaini's catalogue of the Grand Canal or Conoscere Venezia.
- The unsourced Venice Tourism guide pages are never counted.

Where independence could not be shown, the pair is treated as one source. That is how the event list already treats Tassini and the Italian Wikipedia.

**What counts as a primary record.** A record made at the time by someone with direct knowledge: a decree, works record, dated survey, plan or photograph, or a contemporary report. Three dated wire reports in the Library of Congress are used as primary records for the San Marco campanile, as the event list already uses the *Gazzetta di Venezia*. Later histories, even when built from archives (Corner 1758, *Venezia e le sue lagune* 1847, Levi 1890), are treated as secondary. Corner is near-contemporary for San Simeon Piccolo (1738), but is still graded as secondary.

**Grades.** The coordinator's ruling on this audit's pull request sets the rule. A date graded B needs two independent sources, or one primary record, supporting each end of its recorded range, including the start of works. A means primary records read online fix both ends. Anything less is C, whatever supports the other end. `earliest` is the first visible works, not a land cession, a design or a vow. A range was moved only where the sources date the works differently. Every pre-existing B was checked against this rule by reopening its sources; none was lowered on its record's notes alone.

**What was read.** Every source added in this audit was opened. Where a quoted year came from an OCR text layer, the page image was checked as well, unless the row says “OCR text”. Corner's and the 1847 volume's OCR misreads several years, such as “1850” for 1836 and “i6^j” for 1687. The years quoted here are from the page images. The Library of Congress newspaper pages may return 403 to scripts, but the same OCR text comes back from the [collection search API](https://www.loc.gov/collections/chronicling-america/?q=campanile&dates=1903-04-26/1903-04-26&fo=json), queried by date. For the 64, every cited Wikipedia article's references were read in its wikitext. Every existing source of a row that keeps or loses B was reopened. Two could not be: the Touring Club page and the Accademia designer's project list. The other existing sources of grade-C rows were judged from each record's own notes.

**New sources used.**

- Flaminio Corner, [*Notizie storiche delle chiese e monasteri di Venezia, e di Torcello*](https://archive.org/details/notiziestoriched00corn) (Padova, 1758): pp. 386, 409, 455–456 and 553
- [*Venezia e le sue lagune*, vol. 2, part 2](https://archive.org/details/veneziaelesuelag22corr) (Venezia, 1847): pp. 395–400, on the theatres and the Dogana
- Francesco Sansovino, [*Venetia città nobilissima et singolare*](https://archive.org/details/bub_gb_sq5Jp3rZIJYC) (Venezia, 1581): cc. 81v–82r
- Cesare Augusto Levi, [*I campanili di Venezia*](https://archive.org/details/icampanilidivene00levi) (1890): §124, p. 81
- Giannantonio Moschini, *Guida per la città di Venezia* (1815), volumes [1](https://archive.org/details/guidaperlacittdi01mosc) and [2](https://archive.org/details/guidaperlacittdi02mosc), read in the OCR text only
- [Library of Congress, Chronicling America](https://www.loc.gov/collections/chronicling-america/): wire reports of 15 July 1902, 26 April 1903 and 25 April 1912
- The *Dizionario Biografico degli Italiani* entries for Benoni, Massari, Scamozzi and Palladio
- Ruben Baiocco, [*Venezia-entroterra nel ventennio*](https://air.iuav.it/retrieve/de164c2a-82eb-60ee-e053-3a05fe0a7787/Venezia-entroterra(7).pdf) (Iuav, 2017)
- Institutional and project pages: Insula's works archive, Teatro La Fenice, the Salute basilica, the San Giorgio abbey, Ca' Pesaro, Generali, Art Bonus, the architecture census and Cino Zucchi Architetti
- Rosaria Revellini, [Ponte dell'Accademia](https://air.iuav.it/handle/11578/275735) (2018), pp. 284–285, reopened for the iron bridge
- Press: Il Post (2018) and Il Giornale dell'Architettura (2022)

**Sources that could not be opened.** These are not cited as evidence:

- the British Council's history of its pavilion
- the Soprintendenza's page on Palazzo Soranzo Cappello, which now redirects to the office's home page
- the Washington Post and AP archive pages for the 1996 Fenice fire, and Italian newspaper archives
- the IVESER booklet on the Stucky mill (the server returned a web page, not the PDF)
- the archive record for Miozzi's garage, which redirects to a general search page
- the DBI entry for Longhena, which loaded without its text
- the Touring Club page on the Macello (403) and the Accademia designer's project list on Slideshare

## Findings that need a decision

- **Santa Maria Nova, church.** Levi (1890, p. 81) has the church demolished with its bell tower in January 1839. Tassini and the Wikipedia article give 1852–53, and the article cites Tassini. The event keeps 1852–53, but the conflict decides the 1846 state. At the time of this audit the Austrian Cannaregio sheet was the next lead. The [9 December 2026 check](santa-maria-nova-1846.md) identified the main shell in the Combatti survey of 1846. The demolition year remains unresolved.
- **Ex-Fregnan, second lot.** Insula's works sheet dates the works from November 1995 to January 1998, so 17 September 1997 falls inside them. Conoscere Venezia cites the same sheet, so the grade stays C. The proposed change moves `earliest` to 1995 and adds the `effectNote` the test then requires. The default still leaves the building out of 1997. The August 1996 and 9 July 1998 frames would show how far it had risen.
- **Arsenale Piemonte dock.** An unsourced local history dates the dock to 1910–1915, ready only in early 1915. That supports the event's `before` default for 1913. Whether the headland that the bake shows in 1913 was already made up is not stated.
- **Marittima western mole.** A study citing the law of 14 July 1907 shows the enlargement still in progress in 1914. That supports the 1913 default.
- **The Fenice in 1996.** The theatre's chronology and the Italian Wikipedia share their wording for the fire and the reconstruction, so both events drop to C. The 1997 state, a gutted shell, is not in doubt, but a dated press report is needed to restore B or A.
- **British pavilion.** Search snippets say the British pavilion of 1909 remodelled an 1887 café-restaurant. If so, a building stood on its site from 1887. The page could not be opened, so nothing was changed.

Still open after this audit: the 24 single-source events below, the 59 of the 64 whose dates are not yet supported by two independent sources at both ends, and a test for the dated-change rule (gap 3 asks for one). The rule cannot be enforced while those events remain.

## The 33 single-source events

| Event | Sources found in this audit | Independence | Grade | Status |
| --- | --- | --- | --- | --- |
| `procuratie-nuove-built` | Guidarelli, [DBI Scamozzi](https://www.treccani.it/enciclopedia/vincenzo-scamozzi_(Dizionario-Biografico)/) (2018): decision 1580, design approved 10 April 1582, works halted 1589, three-storey model 1597 | Independent, start only. The two sources differ on the approval day (5 or 10 April). | B → C | Still single-source for the completion (c. 1660) |
| `zitelle-built` | Corner (1758), [p. 553](https://archive.org/details/notiziestoriched00corn/page/n634/mode/1up): conservatory occupied 1561, church consecrated 8 May 1588; [Palladio Museum](https://mediateca.palladiomuseum.org/palladio/opera.php?id=10): site acquired 1561, first stone 1581, consecrated 1588 | Independent for the 1588 consecration. The 1581 first stone rests on the museum, and the 1561 conservatory on Corner. | C | Still single-source for the start |
| `san-giorgio-maggiore-church` | Sansovino (1581), [cc. 81v–82r](https://archive.org/details/bub_gb_sq5Jp3rZIJYC/page/n185/mode/1up): the church “fu ridotta in pochi anni al suo fine”, the old one demolished; Beltramini, [DBI Palladio](https://www.treccani.it/enciclopedia/andrea-palladio_(Dizionario-Biografico)/) (2014): model November 1565, works from March 1566, façade 1597–1610 | Sansovino supports the works but neither bound. The DBI's author directs the Palladio Museum's research centre, so the DBI and the museum catalogue count as one source. | B → C | Still single-source for both bounds (partly corroborated) |
| `salute-built` | Corner (1758), [pp. 455–456](https://archive.org/details/notiziestoriched00corn/page/n528/mode/1up), and the [basilica's history](https://basilicasalutevenezia.it/la-basilica/): first stone 1 April 1631, consecration 9 November 1687 | Independent; neither cites the other | B | Resolved |
| `dogana-da-mar-built` | Semenzato, [DBI Benoni](https://www.treccani.it/enciclopedia/giuseppe-benoni_(Dizionario-Biografico)/) (1966): invited 29 August 1676, works began at once, finished 1682; *Venezia e le sue lagune*, [pp. 399–400](https://archive.org/details/veneziaelesuelag22corr/page/n422/mode/1up): Senate decision 1675, Longhena's design 2 October 1675 | The completion is independent of the Pinault Collection. For the start, both draw on Lazzari, so they count as one chain. | C, `earliest` 1682 → 1676 | Still single-source for the start |
| `palazzo-grassi-built` | Mander, [DBI Massari](https://www.treccani.it/enciclopedia/giorgio-massari_(Dizionario-Biografico)/) (2008): begun 1748, works continued after 1766 | Independent, start only | C | Still single-source for the completion (1772) |
| `riva-degli-schiavoni-widened` | [Canal Grande di Venezia](https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-destro/208-riva-degli-schiavoni): decided 1780, finished 1782 | Two independent sources, one saying “the 1780s” (Galeazzo, citing Bassi) and one saying 1780–82, both support each end of the recorded range 1780–1789 (coordinator ruling) | C → B | Resolved |
| `santa-marta-beach-enlarged` | None found | — | C | Still single-source |
| `fenice-fire-1836` | *Venezia e le sue lagune*, [p. 397](https://archive.org/details/veneziaelesuelag22corr/page/n420/mode/1up): night of 12 December 1836; [Teatro La Fenice](https://www.teatrolafenice.it/en/la-fenice-foundation/la-fenice-malibran-history/): 13 December 1836 | The 1847 account is independent of the encyclopaedia and the theatre | C → B | Resolved |
| `fenice-rebuilt-1837` | *Venezia e le sue lagune*, [p. 398](https://archive.org/details/veneziaelesuelag22corr/page/n421/mode/1up): finished “nel breve giro di poche lune”; Teatro La Fenice: rebuilt “in tempi brevi”, reopened 26 December, under 1837 | Independent for the completion; no source dates the start of works | C | Still single-source for the start |
| `scalzi-iron-bridge` | None independent. Other pages repeat the existing catalogue. Tassini (1872) was searched and gives nothing. | — | C | Still single-source |
| `stazione-marittima-west-mole` | Baiocco (2017): a law of 14 July 1907 funded the enlargement, still in progress in 1914 | Independent, start only | C | Still single-source for the quays and the 1915 completion |
| `molino-stucky-1890-1896` | The 30 October 1896 *Gazzetta* correction “Per l’esattezza” attributes the reported death to the Hérion works. The paper gives no verified date for a fire at Stucky. The 1905 signed Wullekopf drawing is a silo proposal. [Research findings](../registers/gaps-west-giudecca-industry-housing.md#stucky-expansion-and-fire-reports) | — | C | Construction dates and limits remain open |
| `molino-stucky-1907` | None found | — | C | Still single-source |
| `molino-stucky-1920-1925` | None found | — | C | Still single-source |
| `biennale-first-pavilions` | None opened (see above) | — | B → C | Still single-source |
| `campanile-collapse` | Primary: *The Washington Times*, [15 July 1902, p. 3](https://www.loc.gov/resource/sn87062245/1902-07-15/ed-1/?sp=3), datelined Venice, July 14 | Primary record | B → A | Resolved |
| `campanile-rebuilt` | Primary: *The San Francisco Call*, [26 April 1903, p. 17](https://www.loc.gov/resource/sn85066387/1903-04-26/ed-1/?sp=17), foundation stone laid 25 April 1903; *The Richmond Palladium*, [25 April 1912, p. 8](https://www.loc.gov/resource/sn86058226/1912-04-25/ed-1/?sp=8), the finished tower blessed that day | Primary records for both bounds | B → A, `earliest` 1902 → 1903 | Resolved |
| `arsenale-piemonte-dock` | [Venezia Museo](https://www.veneziamuseo.it/arsenal/schede_arsenal/bacini_carenaggio.htm): decided 1908, begun 1910, ready early 1915; no sources cited | Dates the dock only, inside the cycle | C | Still single-source (partly corroborated) |
| `autorimessa-comunale` | The archive record titled “1931-1934” is the citation the Wikipedia article already uses, and its page could not be opened | One chain | C | Still single-source |
| `teatro-verde` | [Art Bonus](https://artbonus.gov.it/176-teatro-verde.html) and the [architecture census](https://censimentoarchitetturecontemporanee.cultura.gov.it/scheda-opera?id=4627): inaugurated 11 July 1954; the census alone has works from September 1952 | Independent for the completion only | C, `earliest` 1954 → 1952 | Still single-source for the start |
| `tronchetto-reclaimed` | [Intercostruzioni list of works](https://web.archive.org/web/20140509012700/http://www.intercostruzioni.eu/cms/realizzazioni/grandi-opere/53-1960-1962-isola-artificiale-del-tronchetto-un-grande-parcheggio-alle-porte-di-venezia.html) (archived 2014): building from 1960, 181,360 m² | It is the Wikipedia article's source, so one chain | C | Still single-source |
| `junghans-conversion` | [Cino Zucchi Architetti](https://www.zucchiarchitetti.com/projects/residential/er006/): building D, a new block, 1997–2003; the existing [ministry atlas](https://atlantearchitetturacontemporanea.cultura.gov.it/en/edilizia-residenziale-ex-junghans-venezia/) gives 1995–2003 for the whole project | Independent; both end in 2003, neither dates the start of works | C, `latest` 2002 → 2003 | Still single-source for the start |
| `ex-fregnan-lot-2` | [Insula works sheet](https://sezione-storica.insula.it/interventi/intervento-abitativo-nellarea-ex-fregnan-lotto-2/): November 1995 – January 1998 | Conoscere Venezia cites this sheet, so one chain | C, `earliest` 1998 → 1995, `effectNote` added | Still single-source |
| `ponte-della-costituzione` | [Il Post](https://www.ilpost.it/2018/10/27/ponte-calatrava-venezia-difetti/) (2018) and [Il Giornale dell'Architettura](https://ilgiornaledellarchitettura.com/2022/02/21/il-ponte-di-calatrava-a-venezia-una-storia-infinita/) (2022): construction from 2003, opened 11 September 2008 | Independent at both bounds | C → B, `earliest` 2007 → 2003 | Resolved |
| `santa-maria-nova-campanile-demolished` | Levi (1890), [p. 81](https://archive.org/details/icampanilidivene00levi/page/n82/mode/1up): January 1839 | Independent: the article does not cite Levi | C → B | Resolved |
| `procuratie-vecchie-rebuilt` | [Generali](https://www.generali.com/procuratie/Procuratie-History-Restoration): fire in the early sixteenth century, rebuilding completed 1538 | Independent, completion only | C | Still single-source for the 1514 start |
| `san-simeon-piccolo-rebuilt` | Corner (1758), [p. 386](https://archive.org/details/notiziestoriched00corn/page/n455/mode/1up): demolished 1718, consecrated 27 April 1738 | Independent; the article does not cite Corner | C → B | Resolved |
| `san-nicola-da-tolentino-built` | Corner (1758), [p. 409](https://archive.org/details/notiziestoriched00corn/page/n480/mode/1up): first stone 1591, consecrated 20 October 1602 | Independent; the article gives 12 November | C → B | Resolved |
| `ca-pesaro-built` | [Ca' Pesaro](https://capesaro.visitmuve.it/it/il-museo/la-sede-e-la-storia/il-palazzo/): begun 1659, completed by Gaspari 1710 | Independent for the completion; the start is in conflict (1628, 1652 or 1659) | C | Still single-source for the start |
| `palazzo-soranzo-cappello-built` | [Art Bonus](https://artbonus.gov.it/1215-palazzo-soranzo-cappello-venezia.html): architect unknown, in the manner of Sanmicheli, no date | — | C | Still single-source |
| `zitelle-church-built` | Corner (1758), p. 553, and the Palladio Museum, as for `zitelle-built` | Independent for the 1588 consecration; the museum alone dates the 1581 first stone | C, 1586 → 1581–1588 | Still single-source for the start |
| `san-giorgio-campanile-rebuilt` | [Abbey of San Giorgio](https://www.abbaziasangiorgio.it/visite-guidate/): collapse 1774, rebuilt 1791 by Buratti; Moschini (1815), OCR text: Buratti's tower standing | The abbey agrees with Levi on 1791 and does not cite him. 1774 is the loss of the old tower; no source dates the start of the rebuilding. | B → C | Still single-source for the start |

## The other 64 events

“Not independent” means the sources are shown to share a chain. “Not shown” means nothing shows they are independent. Rows marked † have a change proposed.

| Event | Sources | Independence | Grade |
| --- | --- | --- | --- |
| `rio-de-sant-isepo-fill` | Conoscere Venezia list; Wikipedia, Rio terà | Not independent: both from Zucchetta | C |
| `rio-dei-do-ponti-drio-la-chiesa-fill` | The two lists; Wikipedia, Strada Nova | Not independent: the lists share Zucchetta, and Strada Nova concerns another reach | C |
| `rio-dei-ballini-fill` | The two lists | Not independent (Zucchetta) | C |
| `rio-de-gesu-e-maria-fill` | The two lists; only one has an entry | Not independent; in effect one source | C |
| `libreria-sansoviniana-built` † | Biblioteca Marciana; Venice Tourism; added: Sansovino (1581), OCR text | Both bounds rest on the Marciana. Sansovino independently shows the library in use, but gives neither year. | B → C |
| `ghetto-novissimo` | Wikipedia, Comunità ebraica; ghettovenezia.com | Not shown | C |
| `fenice-first-theatre` † | Wikipedia; Venice Tourism; added: *Venezia e le sue lagune*, pp. 395 and 397, and Teatro La Fenice | The theatre repeats Wikipedia. The 1847 account is independent but names neither year. | C |
| `san-geminiano-demolished` † | Two Wikipedia articles; Correr page; added: Moschini (1815), OCR text | The two articles are one source, and the Correr page gives no date. Moschini has the church gone by 1815, but not the year. | B → C |
| `ala-napoleonica-built` | Correr page: begun 1806–1814, finished under Austria; Wikipedia | Not shown. Only the range is bounded. | C |
| `granai-di-terranova-demolished` | Conoscere Venezia; Venezia Museo | Not shown: neither cites a source | C |
| `giardini-reali-laid-out` | Generali restoration press kit; Conoscere Venezia | Not independent: they repeat the same wording about Santi's work from 1815 | C |
| `santa-croce-church-demolished` | Conoscere Venezia; Wikipedia (en), Giardini Papadopoli | Not shown. Bracketed by the 1810 closure and the 1834 garden. | C |
| `san-basilio-demolished` | Wikipedia (cites Tassini); Conoscere Venezia | Not shown | C |
| `macello-san-giobbe` † | Conoscere Venezia (citing Randolfi); DBI Salvadori (citing Ferro 2006); Touring Club (403) | Reopened. Both give completion in 1843. The 1841 start rests on Randolfi's chain; the DBI dates the land assembly from 1832. | B → C |
| `accademia-iron-bridge` † | Revellini (2018, reopened); Venice Tourism; added: Tassini (1872), opened 20 November 1854, OCR text | Revellini and Tassini independently give the 1854 opening. Revellini has “circa due anni di lavori”, so the works began about 1852, which no second source dates. | B → C, `earliest` 1854 → 1852 |
| `santa-lucia-rail-yard` | Plan revised through 1846; Ettling, c. 1863 | Independent depictions, but Ettling's survey date is unknown | C |
| `stazione-marittima-first-basin` | Randolfi; Fondazione Pellicani (2025) | Not shown | C |
| `cotonificio-veneziano` † | Randolfi; Carraro; Conoscere Venezia; Wagner & Debes plan, c. 1886 | Reopened. Randolfi and Carraro date the 1882 land cession and request, not the start of works. The 1883 account and the plan bound the end. | B → C |
| `sacca-fisola-first-patch` | Conoscere Venezia; Wagner & Debes plan | Independent kinds. The 1839–40 deposits rest on one account. | C |
| `sacca-san-biagio-reclaimed` | Wagner & Debes; Ettling | Independent depictions; Ettling's survey date is unknown | C |
| `sacca-san-biagio-divided` | Baedeker 1913 plan; Conoscere Venezia | Independent, but possibly a difference of depiction | C |
| `biennale-palazzo-esposizione` † | La Biennale; Baedeker 1913 plan; Wikipedia | Reopened. La Biennale and Wikipedia both have it built in 1894 and opened in 1895. | B, `earliest` 1895 → 1894 |
| `junghans-factory` | Wikipedia (no references); Venipedia | Not shown | C |
| `stadio-penzo` | La Nuova Venezia; Wikipedia (en) | Not shown | C |
| `sant-elena-housing` | Artribune; Conoscere Venezia; Carraro; August 1996 aerial | Independent kinds, but no building-level dates | C |
| `piazzale-roma` † | Wikipedia; Iuav archive page on Miozzi's works | Reopened. Both support the 25 April 1933 inauguration, and Iuav's photographs show works in 1932–33. Neither dates a 1931 start. | B → C |
| `scalzi-stone-bridge` | Canal Grande di Venezia; Treccani | Reopened. Independent: works from 4 May 1932 to the opening on 28 October 1934, and Treccani gives 1932–34 | B |
| `riva-dell-impero` | Wikipedia; Canal Grande di Venezia; La Voce di Venezia | Independent but in conflict (1937 or 1941) | C |
| `santa-lucia-new-station` | Grandi Stazioni; Wikipedia; DBI Mazzoni | Independent, but the 1952 completion rests on Wikipedia | C |
| `sacca-fisola-completed` | Conoscere Venezia; Baedeker 1913 plan | Independent kinds; the range only | C |
| `sacca-fisola-housing` | Conoscere Venezia; August 1996 aerial | The aerial bounds only the latest year | C |
| `railway-bridge-four-tracks` | Two Wikipedia articles | Not independent, and they conflict | C |
| `palasport-gianquinto` † | Reyer club history; August 1996 aerial | The aerial bounds only the latest year; 1977 rests on the club | B → C |
| `accademia-bridge-rebuilt` † | The designer's project list; Art Bonus; La Nuova; Wikipedia | Reopened. Art Bonus dates visible works to 1985. The 1984 start rests on Wikipedia, whose design team matches the designer's list, which could not be reopened. | B → C |
| `australian-pavilion-cox` † | Creative Australia; Architectural Record; Wikipedia | Reopened. Architectural Record has the kit assembled in 1988 and Creative Australia the opening in 1988; 1987 was the design year | B, `earliest` 1987 → 1988 |
| `fenice-fire-1996` † | Wikipedia; Venice Tourism; added: Teatro La Fenice | Not independent: the theatre's chronology and Wikipedia share their wording | B → C |
| `fenice-reconstruction` † | Teatro La Fenice; Wikipedia | Not independent, as above; the 2004 delivery is in the chronology alone | B → C |
| `rio-de-la-crea-reopened` | The two lists; OSM history | The lists are not independent. The OSM history independently bounds the reopening by 21 July 2012, a bracket. | C |
| `australian-pavilion-replaced` † | Four dated press reports, 2013–2015 | Reopened. Independent reports bracket the start between August 2013 and 1 August 2014, but none dates it. | B → C |
| `san-vio-demolished` | Tassini; Wikipedia (cites Tassini) | Not independent | C |
| `san-vio-chapel-built` | Tassini; Wikipedia (cites Tassini) | Not independent | C |
| `san-mattio-demolished` | Tassini; Wikipedia (cites Tassini) | Not independent | C |
| `santa-maria-in-broglio-demolished` | Tassini; Wikipedia (cites Tassini) | Not independent | C |
| `umilta-demolished` | Tassini; Wikipedia (cites Corner and Zorzi) | Not shown | C |
| `san-boldo-demolished` | Wikipedia (cites Corner and Zorzi); Tassini, no year | Not shown; the year rests on Wikipedia | C |
| `san-severo-demolished` | Tassini; Wikipedia | The year rests on one account | C |
| `incurabili-church-demolished` | Tassini; Wikipedia (cites Corner and Zorzi) | Not shown | C |
| `sant-angelo-demolished` | Tassini; Wikipedia (cites Tassini) | Not independent | C |
| `santa-ternita-demolished` | Tassini; Wikipedia (cites Tassini) | Not independent | C |
| `san-stin-demolished` | Tassini; Wikipedia (cites Corner and Zorzi) | Not shown; neither gives a year | C |
| `santa-maria-nova-demolished` † | Tassini; Wikipedia (cites Tassini); added: Levi (1890) | Tassini and Wikipedia are not independent; Levi is independent but conflicts (January 1839) | C |
| `anconetta-oratory-demolished` | Tassini; Wikipedia (cites Tassini) | Not independent | C |
| `sant-agostin-demolished` † | Tassini, 1872; Wikipedia (cites Zorzi) | Tassini's dated edition fixes the start; the 1873 completion rests on Wikipedia | B → C |
| `san-geminiano-rebuilt` | Wikipedia (it, en); Balletti and others (2020); 1500 woodcut | Reopened. Independent: the study and the encyclopaedia both give the start in 1505 and completion in 1557 | B |
| `zecca-rebuilt` | Two Wikipedia articles | Not independent | C |
| `teatro-san-benedetto-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, p. 398 | The 1847 account independently gives 1755; the 1756 opening rests on the Italian entry | C |
| `teatro-sant-angelo-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, p. 395 | The 1847 account independently has the theatre on record in 1676; 1677 rests on the entries | C |
| `teatro-san-moise-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, p. 395 | The 1847 account independently has the theatre on record in 1640; 1620 rests on one entry | C |
| `teatro-san-samuele-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, p. 399 | The 1847 account independently gives 1655, and its comedies performed in 1655 conflict with the 1656 opening | C |
| `teatro-san-luca-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, p. 398 | The entries are one source. The 1847 account independently has the theatre in use by 1661, a bracket that dates neither end. | C |
| `teatro-san-giovanni-grisostomo-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, pp. 398–399 | The 1847 account gives 1677 and the 1678 first opera; the entries give only the 1678 opening, so 1677 rests on one source | C |
| `teatro-san-cassiano-rebuilt` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, p. 395 | The 1847 account independently gives the rebuilding in 1763 by Bognolo | C → B |
| `teatro-san-cassiano-demolished` | Wikipedia (it, en) | Not independent: the English entry is translated from the Italian | C |
| `palazzo-mocenigo-san-stae-enlarged` | The Palazzo Mocenigo museum; Wikipedia (citing a page about the museum) | Not independent | C |

**Independent at both ends, grade B (5):** `biennale-palazzo-esposizione`, `scalzi-stone-bridge`, `australian-pavilion-cox`, `san-geminiano-rebuilt` and `teatro-san-cassiano-rebuilt`.

**Independent at one end only, or for a bracket or a conflicting date, grade C (28):** `libreria-sansoviniana-built`, `fenice-first-theatre`, `san-geminiano-demolished`, `palasport-gianquinto`, `sant-agostin-demolished`, `santa-maria-nova-demolished`, `teatro-san-benedetto-built`, `teatro-sant-angelo-built`, `teatro-san-moise-built`, `teatro-san-samuele-built`, `teatro-san-giovanni-grisostomo-built`, `teatro-san-luca-built`, `cotonificio-veneziano`, `piazzale-roma`, `accademia-bridge-rebuilt`, `australian-pavilion-replaced`, `macello-san-giobbe`, `accademia-iron-bridge`, `rio-de-la-crea-reopened`, `santa-lucia-rail-yard`, `sacca-fisola-first-patch`, `sacca-san-biagio-reclaimed`, `sacca-san-biagio-divided`, `sacca-fisola-completed`, `sacca-fisola-housing`, `sant-elena-housing`, `riva-dell-impero` and `santa-lucia-new-station`.

**Not independent, or not shown (31):** the rest.

## Second pass, 10 December 2026

This pass covered the 153 events with no primary record at `fc5aa371`, 59 of them added after the first audit. Three reviewers split them by area, opened every source they cite, and returned field changes with exact old and new values, which the coordinator applied. The method above applies unchanged.

**How the rule is recorded.** A secondary source judged independent of the event's other independent sources carries `"independent": true`. An event with neither a primary record nor two independent sources that support both ends of its range carries `corroborationPending`, which says what is missing and what would settle it, and keeps date grade C. A pending event may still flag independent sources that support one end only. [`test/dated-change-rule.test.js`](../../../test/dated-change-rule.test.js) enforces this, and the research directory's open question `dated-changes-corroboration` counts the pending events.

| | Count |
| --- | ---: |
| Primary record found | 11 |
| Two independent sources supporting both ends | 23 |
| Still pending | 119 |
| Date grades raised | 15 (1 to A, 14 to B) |
| Date grades lowered | 1 |

Across all 230 events, 111 now meet the rule: 88 with a primary record and 23 with two independent sources.

**Primary records.** Contemporary *Gazzetta di Venezia* reports, each read in the page image, for the iron and stone Scalzi bridges, the iron Accademia bridge, the first Stazione Marittima basin, the Cotonificio Veneziano, Piazzale Roma and the municipal garage. A wire report of 30 January 1996 in the Spokesman-Review for the 1996 Fenice fire. A *Playbill* report of 12 November 2004 for the Fenice's rebuilding and reopening. Cicogna's footnote in the *Inscrizioni* (vol. 3, p. 100), which has San Severo being demolished in the first half of 1829. The 1808 register entry for San Mattio, which records the church standing and so fixes the start of its demolition range. The Accademia, Marittima, Cotonificio and garage records bracket the works but none dates their start, so those dates stay C.

**Grade changes.** `fenice-fire-1996` C to A. To B: `sant-agostin-demolished`, `san-boldo-demolished`, `san-zulian-rebuilt`, `san-beneto-rebuilt`, `teatro-san-benedetto-built`, `biennale-first-pavilions`, `san-severo-demolished`, `santa-ternita-demolished`, `sant-antonin-rebuilt`, `san-lio-transformed`, `torre-di-porta-nuova-built`, `santi-apostoli-rebuilt`, `san-marziale-rebuilt` and `santa-sofia-restructured`. `biennale-palazzo-esposizione` B to C: the article's sentence on 1894–95 cites La Biennale's own page, so the first audit's B rested on one source.

**Ranges moved.** `ala-napoleonica-built` latest 1866 to 1847; `teatro-san-benedetto-built` latest 1756 to 1755; `san-beneto-rebuilt` latest 1685 to 1695, the consecration; `san-francesco-di-paola-rebuilt` latest 1588 to 1604 (Stringa); `torre-di-porta-nuova-built` latest 1815 to 1810, since 1815 dates the masting machine's frame, not the tower; `scalzi-iron-bridge` earliest 1858 to 1855, the contract of 21 July 1855; `stazione-marittima-first-basin` earliest 1870 to 1869; `cotonificio-veneziano` latest 1886 to 1883; `autorimessa-comunale` earliest 1931 to 1932; `gesuati-church-built` 1724–1736 to 1725–1743; `san-giovanni-grisostomo-campanile-built` latest 1590 to 1604; `san-marcuola-rebuilt` earliest 1730 to 1728, which brings c. 1729 inside the range; `santa-fosca-rebuilt` earliest 1700 to 1679. `san-rocco-rebuilt`, `san-giacomo-di-rialto-replanned`, `san-samuele-restructured` and `santa-maria-del-giglio-restored` move by one to three years and change no edition.

**Coordinator decisions.**

- A dated contemporary note such as Cicogna's counts as a primary record.
- Santi Apostoli's encyclopaedia article cites Corner only for the founding legend, so the two count as independent for the rebuilding.
- The weakest Bs are San Beneto, whose range now ends at the consecration, and Sant'Antonin, whose 1650 start rests on "about the middle of the century" and "second half of the century". A dated works record would firm up both.
- Santa Fosca: Corner (p. 265) has the old church pulled down in 1679 and the new one consecrated in 1733. The c. 1729 edition still draws the earlier church by default. That default stays open.
- San Vidal: Corner and Moschini put the new church's foundations in 1700, against the event's 1680–1700. Whether c. 1729 shows the new church is unresolved.
- The 29 pending church events whose Corner entry was read now say so in `primaryRecordMissing`. Fifteen were not reread and keep the earlier wording.

**Conflicts that change no edition.** The first Fenice (Albertolli 1791 against the theatre's 1790), San Moisè's façade (Moschini 1688 against 1668), San Maurizio's completion (1818 or 1820), San Bartolomeo's bell tower (1747 or 1755), San Giorgio Maggiore's foundations (Corner 1564), San Pietro di Castello (rebuilt from 1621, consecrated 1642), San Martino (1540, not 1546), San Giuseppe (works barely begun in 1530, altar consecrated 1643), San Giorgio dei Greci (about 1531, not 1539), the Scuola Dalmata (campaigns of 1501 and about 1550), the Ospedaletto (1527–28 and 1674), the Santa Maria Formosa bell tower (1682, not 1688), San Biagio (early eighteenth century), the Pietà (one source gives 1743), the Carmini bell tower (Levi reads Sardi's work as a straightening with a 1688 inscription) and the San Giovanni Grisostomo bell tower (Stringa, 1604, has it just finished).

**Leads.** The archive.org runs of the *Gazzetta di Venezia* (1851–69 and 1870–1940) are the quickest route to more primary records; the 1895 volumes are missing, which left the San Salvador bell tower unchecked. The *Gazzetta* of 16 January 1883 reports the Rio dei Sechi ceded to the Cotonificio company, which may date its partial fill. The Istituto Luce newsreel of 31 March 1937 would likely settle the Riva dell'Impero, but its catalogue page refuses scripts. The Insula works archive and the 1839 *Gazzetta Privilegiata* files could not be reached, and the Groppo (1766) scan lacks pp. 12–13.

**New sources.** The pass cites 59 sources new to the research directory. 57 are listed in [`research/directory/sources/event-corroboration.json`](../../directory/sources/event-corroboration.json). The two *Gazzetta di Venezia* pages of 16 January and 4 November 1883 are in the [Dorsoduro and Giudecca source register](../../directory/sources/register-dorsoduro-giudecca.json).
