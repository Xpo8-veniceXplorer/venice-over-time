# Source audit of the dated city events

This audit works on gap 3 of the [release status](release-status.md): every dated change must rest on one primary record or on two independent sources that do not derive from each other ([accuracy standard](citywide-3d-delivery-plan.md#accuracy-standard)). It covers the 97 events in [`data/period-city/events.json`](../data/period-city/events.json) that have no primary record, as of `f2c174c4`:

- **33 events** with one secondary source. For each one, a primary record or an independent second source was sought.
- **64 events** with two or more secondary sources. Each was checked for whether its sources are independent or copies of one another.

The audit does not edit the event list. The bake agent for this wave owns that file, so every proposed change went to the coordinator as a list of field changes with exact old and new values. When those changes are applied, [the event method](period-city-events.md) needs its grade counts updating.

## Result

| | Count |
| --- | ---: |
| Single-source events resolved by a primary record or an independent second source | 19 of 33 |
| Single-source events still resting on one source (5 of them partly corroborated) | 14 of 33 |
| Date grades changed, all 97 events | 24 (21 raised, 3 lowered) |
| Events with field changes proposed | 35 (100 field changes) |
| Of the 64, independent sources that support grade B or better, counting sources added here | 20 |
| Of the 64, independent sources that still do not settle the date (grade C) | 9 |
| Of the 64, sources not independent, or independence not shown | 35 |

If the changes are applied, the date grades across all 171 events go from A 10, B 49, C 112 to A 12, B 63, C 96. The existing `test/period-city-events.test.js` still passes with them (4 tests, `# fail 0`).

## Method

**What counts as independent.** Two sources are independent when neither cites or copies the other and each had its own access to the facts. A source written centuries earlier cannot derive from a modern one, but a modern one may derive from it, so the modern source's references were read. Two articles from the same encyclopaedia, or two language editions of one article, count as one source. An unsourced guide page counts only where nothing suggests it copies the other source. Where independence could not be shown, the pair is treated as one source. That is how the event list already treats Tassini and the Italian Wikipedia.

**What counts as a primary record.** A record made at the time by someone with direct knowledge: a decree, works record, dated survey, plan or photograph, or a contemporary report. Two dated wire reports, read in the Library of Congress OCR text, are used as primary records for the San Marco campanile, as the event list already uses the *Gazzetta di Venezia*. Later histories, even when built from archives (Corner 1758, *Venezia e le sue lagune* 1847, Levi 1890), are treated as secondary. Corner is near-contemporary for San Simeon Piccolo (1738), but is still graded as secondary.

**Grades.** A means a primary record read online fixes the dates, and B means two independent sources agree. Where a second source confirms only one bound of the range, the grade follows the weaker bound. The partly corroborated events keep or fall to C on that basis.

**What was read.** Every source added in this audit was opened. Where a quoted year came from an OCR text layer, the page image was checked as well, unless the row says “OCR text”. Corner's and the 1847 volume's OCR misreads several years, such as “1850” for 1836 and “i6^j” for 1687. The years quoted here are from the page images. For the 64, every cited Wikipedia article's references were read in its wikitext. The other existing sources were judged from each record's own notes and were not reopened.

**New sources used.**

- Flaminio Corner, [*Notizie storiche delle chiese e monasteri di Venezia, e di Torcello*](https://archive.org/details/notiziestoriched00corn) (Padova, 1758): pp. 386, 409, 455–456 and 553
- [*Venezia e le sue lagune*, vol. 2, part 2](https://archive.org/details/veneziaelesuelag22corr) (Venezia, 1847): pp. 596–600, on the theatres and the Dogana
- Francesco Sansovino, [*Venetia città nobilissima et singolare*](https://archive.org/details/bub_gb_sq5Jp3rZIJYC) (Venezia, 1581): cc. 81v–82r
- Cesare Augusto Levi, [*I campanili di Venezia*](https://archive.org/details/icampanilidivene00levi) (1890): §124, p. 81
- Giannantonio Moschini, *Guida per la città di Venezia* (1815), volumes [1](https://archive.org/details/guidaperlacittdi01mosc) and [2](https://archive.org/details/guidaperlacittdi02mosc), read in the OCR text only
- [Library of Congress, Chronicling America](https://www.loc.gov/collections/chronicling-america/): wire reports of 15 July 1902 and 25 April 1912
- The *Dizionario Biografico degli Italiani* entries for Benoni, Massari, Scamozzi and Palladio
- Ruben Baiocco, [*Venezia-entroterra nel ventennio*](https://air.iuav.it/retrieve/de164c2a-82eb-60ee-e053-3a05fe0a7787/Venezia-entroterra(7).pdf) (Iuav, 2017)
- Institutional and project pages: Insula's works archive, Teatro La Fenice, Ca' Pesaro, Generali, Art Bonus and Cino Zucchi Architetti

**Sources that could not be opened.** The British Council's history of its pavilion, the Soprintendenza's page on Palazzo Soranzo Cappello (it now redirects to the office's home page), the Washington Post and AP archive pages for the 1996 Fenice fire, the IVESER booklet on the Stucky mill (the server returned a web page, not the PDF), and the archive record for Miozzi's garage (it redirects to a general search page). None of these is cited as evidence.

## Findings that need a decision

- **Santa Maria Nova, church.** Levi (1890, p. 81) has the church demolished with its bell tower in January 1839. Tassini and the Wikipedia article give 1852–53, and the article cites Tassini. The event keeps 1852–53, but the conflict decides the 1846 state. The Austrian Cannaregio sheet would settle it. A note has been proposed; the dates are unchanged.
- **Ex-Fregnan, second lot.** Insula's works sheet dates the works from November 1995 to January 1998, so 17 September 1997 falls inside them. The proposed change moves `earliest` to 1995 and adds the `effectNote` the test then requires. The default still leaves the building out of 1997. The August 1996 and 9 July 1998 frames would show how far it had risen.
- **Arsenale Piemonte dock.** An unsourced local history dates the dock to 1910–1915, ready only in early 1915. That supports the event's `before` default for 1913. Whether the headland that the bake shows in 1913 was already made up is not stated.
- **Marittima western mole.** A study citing the law of 14 July 1907 shows the enlargement still in progress in 1914. That supports the 1913 default.
- **Zitelle.** With the proposed ranges, `zitelle-built` and `zitelle-church-built` carry the same dates and sources (1581–1588). One of them may be redundant.
- **British pavilion.** Search snippets say the British pavilion of 1909 remodelled an 1887 café-restaurant. If so, a building stood on its site from 1887. The page could not be opened, so nothing was changed.

Still open after this audit: the 14 single-source events below, the 35 events whose sources are not independent, and a test for the dated-change rule (gap 3 asks for one). The rule cannot be enforced while those events remain.

## The 33 single-source events

| Event | Sources found in this audit | Independence | Grade | Status |
| --- | --- | --- | --- | --- |
| `procuratie-nuove-built` | Guidarelli, [DBI Scamozzi](https://www.treccani.it/enciclopedia/vincenzo-scamozzi_(Dizionario-Biografico)/) (2018): decision 1580, design approved 10 April 1582, works halted 1589, three-storey model 1597 | Independent of the encyclopaedia, but dates only the start. They differ on the approval day (5 or 10 April). | B → C | Still single-source for the completion (c. 1660) |
| `zitelle-built` | Corner (1758), [p. 553](https://archive.org/details/notiziestoriched00corn/page/n634/mode/1up): consecrated 8 May 1588; [Palladio Museum](https://mediateca.palladiomuseum.org/palladio/opera.php?id=10): first stone 1581, consecrated 1588 | Independent | C → B | Resolved |
| `san-giorgio-maggiore-church` | Sansovino (1581), [cc. 81v–82r](https://archive.org/details/bub_gb_sq5Jp3rZIJYC/page/n185/mode/1up): the church “fu ridotta in pochi anni al suo fine”, the old one demolished; Beltramini, [DBI Palladio](https://www.treccani.it/enciclopedia/andrea-palladio_(Dizionario-Biografico)/) (2014): model November 1565, works from March 1566, façade 1597–1610 | Sansovino is contemporary. The DBI and the museum catalogue both come from Palladio specialists and are not counted as two. | B | Resolved |
| `salute-built` | Corner (1758), [pp. 455–456](https://archive.org/details/notiziestoriched00corn/page/n528/mode/1up): first stone 1 April 1631, consecration 9 November 1687 | Independent | B | Resolved |
| `dogana-da-mar-built` | Semenzato, [DBI Benoni](https://www.treccani.it/enciclopedia/giuseppe-benoni_(Dizionario-Biografico)/) (1966): invited 29 August 1676, works began at once, finished 1682; *Venezia e le sue lagune*, [pp. 599–600](https://archive.org/details/veneziaelesuelag22corr/page/n422/mode/1up): Senate decision 1675, Longhena's design 2 October 1675 | Independent | C → B, `earliest` 1682 → 1676 | Resolved |
| `palazzo-grassi-built` | Mander, [DBI Massari](https://www.treccani.it/enciclopedia/giorgio-massari_(Dizionario-Biografico)/) (2008): begun 1748, works continued after 1766 | Independent, start only | C | Still single-source for the completion (1772) |
| `riva-degli-schiavoni-widened` | [Canal Grande di Venezia](https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-destro/208-riva-degli-schiavoni): decided 1780, finished 1782, no bibliography | Independent of Galeazzo and Bassi | C → B | Resolved |
| `santa-marta-beach-enlarged` | None found | — | C | Still single-source |
| `fenice-fire-1836` | *Venezia e le sue lagune*, [p. 597](https://archive.org/details/veneziaelesuelag22corr/page/n420/mode/1up): night of 12 December 1836; [Teatro La Fenice](https://www.teatrolafenice.it/en/la-fenice-foundation/la-fenice-malibran-history/): 13 December 1836 | Independent | C → B | Resolved |
| `fenice-rebuilt-1837` | *Venezia e le sue lagune*, [p. 598](https://archive.org/details/veneziaelesuelag22corr/page/n421/mode/1up): finished “nel breve giro di poche lune”; Teatro La Fenice: reopened 26 December, under 1837 | Independent | C → B | Resolved |
| `scalzi-iron-bridge` | None independent. Other pages repeat the existing catalogue. Tassini (1872) was searched and gives nothing. | — | C | Still single-source |
| `stazione-marittima-west-mole` | Baiocco (2017): a law of 14 July 1907 funded the enlargement, still in progress in 1914 | Independent; dates only the start | C | Still single-source for the quays and the 1915 completion |
| `molino-stucky-1890-1896` | The *Gazzetta di Venezia* for 1896–97 mentions a fire at the Stucky works (October 1896), but the OCR is too poor to date the fire, so it is not cited. | — | C | Still single-source |
| `molino-stucky-1907` | None found | — | C | Still single-source |
| `molino-stucky-1920-1925` | None found | — | C | Still single-source |
| `biennale-first-pavilions` | None opened (see above) | — | B → C | Still single-source |
| `campanile-collapse` | Primary: [*The Washington Times*, 15 July 1902, p. 3](https://www.loc.gov/resource/sn87062245/1902-07-15/ed-1/?sp=3), datelined Venice, July 14 | Primary record | B → A | Resolved |
| `campanile-rebuilt` | Primary: [*The Evening World*, 25 April 1912, p. 16](https://www.loc.gov/resource/sn83030193/1912-04-25/ed-1/?sp=16), datelined Venice, April 25 | Primary record | B → A | Resolved |
| `arsenale-piemonte-dock` | [Venezia Museo](https://www.veneziamuseo.it/arsenal/schede_arsenal/bacini_carenaggio.htm): decided 1908, begun 1910, ready early 1915; no sources cited | Not shown; dates the dock only | C | Still single-source (partly corroborated) |
| `autorimessa-comunale` | The archive record titled “1931-1934” is the citation the Wikipedia article already uses, and its page could not be opened | One chain | C | Still single-source |
| `teatro-verde` | [Art Bonus](https://artbonus.gov.it/176-teatro-verde.html): inaugurated 11 July 1954 | Independent | C → B | Resolved |
| `tronchetto-reclaimed` | [Intercostruzioni list of works](https://web.archive.org/web/20140509012700/http://www.intercostruzioni.eu/cms/realizzazioni/grandi-opere/53-1960-1962-isola-artificiale-del-tronchetto-un-grande-parcheggio-alle-porte-di-venezia.html) (archived 2014): building from 1960, 181,360 m² | It is the Wikipedia article's source, so one chain | C | Still single-source |
| `junghans-conversion` | [Cino Zucchi Architetti](https://www.zucchiarchitetti.com/projects/residential/er006/), building D: 1997–2003 | Independent (the architect's record) | C → B | Resolved |
| `ex-fregnan-lot-2` | [Insula works sheet](https://sezione-storica.insula.it/interventi/intervento-abitativo-nellarea-ex-fregnan-lotto-2/): November 1995 – January 1998 | Independent | C → B, `earliest` 1998 → 1995, `effectNote` added | Resolved |
| `ponte-della-costituzione` | [Il Post](https://www.ilpost.it/2018/10/27/ponte-calatrava-venezia-difetti/) (2018): begun 2003, opened just before midnight on 11 September 2008 | Independent | C → B | Resolved |
| `santa-maria-nova-campanile-demolished` | Levi (1890), [p. 81](https://archive.org/details/icampanilidivene00levi/page/n82/mode/1up): January 1839 | Independent: the article does not cite Levi | C → B | Resolved |
| `procuratie-vecchie-rebuilt` | [Generali](https://www.generali.com/procuratie/Procuratie-History-Restoration): fire in the early sixteenth century, rebuilding completed 1538 | Independent | C → B | Resolved |
| `san-simeon-piccolo-rebuilt` | Corner (1758), [p. 386](https://archive.org/details/notiziestoriched00corn/page/n455/mode/1up): demolished 1718, consecrated 27 April 1738 | Independent; the article does not cite Corner | C → B | Resolved |
| `san-nicola-da-tolentino-built` | Corner (1758), [p. 409](https://archive.org/details/notiziestoriched00corn/page/n480/mode/1up): first stone 1591, consecrated 20 October 1602 | Independent; the article gives 12 November | C → B | Resolved |
| `ca-pesaro-built` | [Ca' Pesaro](https://capesaro.visitmuve.it/it/il-museo/la-sede-e-la-storia/il-palazzo/): begun 1659, completed by Gaspari 1710 | Independent; differs on the start | C → B | Resolved |
| `palazzo-soranzo-cappello-built` | [Art Bonus](https://artbonus.gov.it/1215-palazzo-soranzo-cappello-venezia.html): architect unknown, in the manner of Sanmicheli, no date | — | C | Still single-source |
| `zitelle-church-built` | Corner (1758), p. 553, and the Palladio Museum, as for `zitelle-built` | Independent | C → B, 1586 → 1581–1588 | Resolved |
| `san-giorgio-campanile-rebuilt` | [Abbey of San Giorgio](https://www.abbaziasangiorgio.it/visite-guidate/): collapse 1774, rebuilt 1791 by Buratti, no sources cited; Moschini (1815), OCR text: Buratti's tower standing | Abbey not shown independent of Levi; Moschini confirms the state by 1815, not the years | B → C | Still single-source for the years |

## The other 64 events

“Not independent” means the sources are shown to share a chain. “Not shown” means nothing shows they are independent. Rows marked † have a change proposed.

| Event | Sources | Independence | Grade |
| --- | --- | --- | --- |
| `rio-de-sant-isepo-fill` | Conoscere Venezia list; Wikipedia, Rio terà | Not independent: both from Zucchetta | C |
| `rio-dei-do-ponti-drio-la-chiesa-fill` | The two lists; Wikipedia, Strada Nova | Not independent: the lists share Zucchetta, and Strada Nova concerns another reach | C |
| `rio-dei-ballini-fill` | The two lists | Not independent (Zucchetta) | C |
| `rio-de-gesu-e-maria-fill` | The two lists; only one has an entry | Not independent; in effect one source | C |
| `libreria-sansoviniana-built` † | Biblioteca Marciana; Venice Tourism; added: Sansovino (1581), OCR text | The guide is not shown independent; Sansovino's contemporary description is | B |
| `ghetto-novissimo` | Wikipedia, Comunità ebraica; ghettovenezia.com | Not shown | C |
| `fenice-first-theatre` † | Wikipedia; Venice Tourism; added: *Venezia e le sue lagune*, pp. 596–597, and Teatro La Fenice | Independent with the added sources; the guide is not counted | C → B |
| `san-geminiano-demolished` † | Two Wikipedia articles; Correr page; added: Moschini (1815), OCR text | The two articles are one source. The Correr page gives no demolition date. Moschini independently has the church gone by 1815. | B |
| `ala-napoleonica-built` | Correr page: begun 1806–1814, finished under Austria; Wikipedia | Not shown. Only the range is bounded. | C |
| `granai-di-terranova-demolished` | Conoscere Venezia; Venezia Museo | Not shown: neither cites a source | C |
| `giardini-reali-laid-out` | Generali restoration press kit; Conoscere Venezia | Not shown; they differ on the pavilion | C |
| `santa-croce-church-demolished` | Conoscere Venezia; Wikipedia (en), Giardini Papadopoli | Not shown. Bracketed by the 1810 closure and the 1834 garden. | C |
| `san-basilio-demolished` | Wikipedia (cites Tassini); Conoscere Venezia | Not shown | C |
| `macello-san-giobbe` | Conoscere Venezia; DBI Salvadori (citing Ferro 2006); Touring Club | Independent | B |
| `accademia-iron-bridge` † | Revellini; Venice Tourism; added: Tassini (1872), opened 20 November 1854, OCR text | Revellini and Tassini are independent; the guide is not counted | B |
| `santa-lucia-rail-yard` | Plan revised through 1846; Ettling, c. 1863 | Independent depictions, but Ettling's survey date is unknown | C |
| `stazione-marittima-first-basin` | Randolfi; Fondazione Pellicani (2025) | Not shown | C |
| `cotonificio-veneziano` | Randolfi; Carraro; Conoscere Venezia; Wagner & Debes plan, c. 1886 | Independent; a dated plan | B |
| `sacca-fisola-first-patch` | Conoscere Venezia; Wagner & Debes plan | Independent kinds. The 1839–40 deposits rest on one account. | C |
| `sacca-san-biagio-reclaimed` | Wagner & Debes; Ettling | Independent depictions; Ettling's survey date is unknown | C |
| `sacca-san-biagio-divided` | Baedeker 1913 plan; Conoscere Venezia | Independent, but possibly a difference of depiction | C |
| `biennale-palazzo-esposizione` | La Biennale; Baedeker 1913 plan; Wikipedia | Independent: a dated plan | B |
| `junghans-factory` | Wikipedia (no references); Venipedia | Not shown | C |
| `stadio-penzo` | La Nuova Venezia; Wikipedia (en) | Not shown | C |
| `sant-elena-housing` | Artribune; Conoscere Venezia; Carraro; August 1996 aerial | Independent kinds, but no building-level dates | C |
| `piazzale-roma` | Wikipedia; Iuav archive page on Miozzi's works | Independent | B |
| `scalzi-stone-bridge` | Canal Grande di Venezia; Treccani | Independent | B |
| `riva-dell-impero` | Wikipedia; Canal Grande di Venezia; La Voce di Venezia | Independent but in conflict (1937 or 1941) | C |
| `santa-lucia-new-station` | Grandi Stazioni; Wikipedia; DBI Mazzoni | Independent, but the 1952 completion rests on Wikipedia | C |
| `sacca-fisola-completed` | Conoscere Venezia; Baedeker 1913 plan | Independent kinds; the range only | C |
| `sacca-fisola-housing` | Conoscere Venezia; August 1996 aerial | The aerial bounds only the latest year | C |
| `railway-bridge-four-tracks` | Two Wikipedia articles | Not independent, and they conflict | C |
| `palasport-gianquinto` | Reyer club history; August 1996 aerial | Independent: a dated aerial brackets the change for 1997 | B |
| `accademia-bridge-rebuilt` | The designer's project list; Art Bonus; La Nuova; Wikipedia | Independent | B |
| `australian-pavilion-cox` | Creative Australia; Architectural Record; Wikipedia | Independent | B |
| `fenice-fire-1996` † | Wikipedia; Venice Tourism; added: Teatro La Fenice, 29 January 1996 | The guide is not shown independent; the theatre's chronology is | B |
| `fenice-reconstruction` | Teatro La Fenice; Wikipedia | The theatre's chronology gives day-level dates from its own records | B |
| `rio-de-la-crea-reopened` | The two lists; OSM history | The lists are not independent; OSM bounds the reopening by 2012 | C |
| `australian-pavilion-replaced` | Four dated press reports, 2013–2015 | Independent | B |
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
| `santa-maria-nova-demolished` † | Tassini; Wikipedia (cites Tassini); added: Levi (1890) | Not independent; Levi conflicts (January 1839) | C |
| `anconetta-oratory-demolished` | Tassini; Wikipedia (cites Tassini) | Not independent | C |
| `sant-agostin-demolished` | Tassini, 1872; Wikipedia (cites Zorzi) | Tassini reports the works under way in his dated edition | B |
| `san-geminiano-rebuilt` | Wikipedia (it, en); Balletti and others (2020); 1500 woodcut | Independent: a study and a dated depiction | B |
| `zecca-rebuilt` | Two Wikipedia articles | Not independent | C |
| `teatro-san-benedetto-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, p. 598 | The two entries are one source; the 1847 account is independent | C → B |
| `teatro-sant-angelo-built` | Wikipedia (it, en) | Not independent | C |
| `teatro-san-moise-built` | Wikipedia (it, en) | Not independent | C |
| `teatro-san-samuele-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, p. 599 | The 1847 account is independent | C → B |
| `teatro-san-luca-built` | Wikipedia (it, en) | Not independent. The 1847 account confirms the theatre only “since 1661”. | C |
| `teatro-san-giovanni-grisostomo-built` † | Wikipedia (it, en); added: *Venezia e le sue lagune*, pp. 598–599 | The 1847 account is independent | C → B |
| `teatro-san-cassiano-rebuilt` | Wikipedia (it, en) | Not independent: the English entry is translated from the Italian | C |
| `teatro-san-cassiano-demolished` | Wikipedia (it, en) | Not independent: translated | C |
| `palazzo-mocenigo-san-stae-enlarged` | The Palazzo Mocenigo museum; Wikipedia (citing a page about the museum) | Not independent | C |

**Independent, grade B or better (20):** `libreria-sansoviniana-built`, `fenice-first-theatre`, `san-geminiano-demolished`, `macello-san-giobbe`, `accademia-iron-bridge`, `cotonificio-veneziano`, `biennale-palazzo-esposizione`, `piazzale-roma`, `scalzi-stone-bridge`, `palasport-gianquinto`, `accademia-bridge-rebuilt`, both Australian pavilions, `fenice-fire-1996`, `fenice-reconstruction`, `sant-agostin-demolished`, `san-geminiano-rebuilt`, and the three theatres that the 1847 account dates.

**Independent, but the date stays C (9):** `santa-lucia-rail-yard`, `sacca-fisola-first-patch`, `sacca-san-biagio-reclaimed`, `sacca-san-biagio-divided`, `sacca-fisola-completed`, `sacca-fisola-housing`, `sant-elena-housing`, `riva-dell-impero` and `santa-lucia-new-station`. Their sources are dated plans or aerials of unknown survey date, accounts that conflict, or accounts that bound only one end.

**Not independent, or not shown (35):** the rest.
