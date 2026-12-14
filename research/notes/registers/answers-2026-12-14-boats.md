# Answers to the boat gaps · 14 December 2026

This note records the second research round on the open questions in the boat gap files: [boats-1200-1346](../../directory/gaps/boats-1200-1346.json), [boats-1500](../../directory/gaps/boats-1500.json), [boats-c1729](../../directory/gaps/boats-c1729.json), [boats-1846-1886](../../directory/gaps/boats-1846-1886.json), [boats-1863-1886-motion](../../directory/gaps/boats-1863-1886-motion.json), [boats-1913-today](../../directory/gaps/boats-1913-today.json), [boats-1997-today-motion](../../directory/gaps/boats-1997-today-motion.json) and the other boat files. Each section is headed by the gap's id. It gives the answer, the sources with page references, the grade under the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard) and what the answer changes on the map.

Two entries are settled and removed from their gap files: `boats-c1729-bucintoro-shed` and `boats-today-water-traffic-regulation`. A third, `boats-c540-san-francesco`, was returned to its gap file after review. The others named below stay open with what was found.

## Settled

### boats-c1729-bucintoro-shed

**Answer.** The Bucintoro's shed is the Squero del Bucintoro, which still stands in the south part of the Arsenale Vecchio. On Maffioletti's plan it stands on the east side of the Darsena dell'Arsenale Vecchio, between the old basin and the water of the Arsenale Nuovo.

- Gian Maria Maffioletti's plan of the Arsenale as it stood on 12 May 1797, presented in 1798 ([Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gian_Maria_Maffioletti_-_The_Arsenal_of_Venice.jpg), CC BY-SA 4.0), lists "101 Ponte del Buccintoro" and "102 Sq. col Buccintoro e Feluca, e caichio dorato" in its *Dichiarazione de' luoghi e cose in terra* (right-hand legend). On the view, number 102 is a roofed slip on the east side of the old basin, with the gilded Bucintoro and two smaller boats drawn inside it. The water towers and the Porta Magna are to its south-west.
- Giovanni Casoni's *Guida per l'Arsenale di Venezia* (1829), transcribed by [Conoscere Venezia](https://www.conoscerevenezia.it/?p=22715), describes the "Sala del deposito del Bucintoro": "Qui dentro stava tirato a terra il Bucintoro". It gives its front to Michele Sanmicheli, about 1544–1547, and puts its crane "al di fuori del locale verso la darsena d'Arsenal vecchio".
- [La Nuova Venezia, 21 December 2018](https://www.nuovavenezia.it/cronaca/venezia-lo-squero-del-bucintoro-tra-i-nuovi-restauri-in-partenza-allarsenale-v4fglkpw), on the roof repairs, places the Squero del Bucintoro "nella parte sud, nel cosiddetto Arsenale Vecchio". Its Istrian stone façades were "innalzati nel 1547" by Sanmicheli.
- Gilberto Penzo, [*Il bucintoro* (Arte Navale, August–September 2000)](http://www.veniceboats.com/images/g_penzo_Bucintoro_%20Arte%20navale_Ago-sett_2000.rtf.pdf), p. 40, adds that until 1728 the Arsenale held an older and a disused Bucintoro besides the one in service, as Antonio di Natale's plan of the Arsenale notes. That plan was not read.

The repository's c. 1729 note follows Penzo in calling the shed the Tesa del Sansovino. Casoni and the 2018 report give its front to Sanmicheli, not Sansovino.

**Grade.** Position B: a dated 18th-century plan depicts the shed, and the building survives. Date B for c. 1729: the front dates from 1544–1547 and the plan from 1797, so the shed stood throughout.

**Map change.** In `castello/c1729`, the shed can be marked on Ughi's plan on the east side of the Darsena dell'Arsenale Vecchio, where Maffioletti draws it. The Bucintoro stays unplaced, as the exclusion in `research/data/boats/c1729.json` says, because on an ordinary day it lay dry inside. That exclusion's reason can now name where the shed stands.

### boats-today-water-traffic-regulation

**Answer.** Article 2 of the City's *Regolamento per la circolazione acquea*, in the text of March 2016, sets these limits for motor boats:

| Water | ACTV | Others |
| --- | --- | --- |
| Grand Canal and the Grand Canal of Murano | 11 km/h | 7 km/h |
| Rio Novo – Ca' Foscari | – | 5 km/h |
| Canale di Cannaregio | 7 km/h | 5 km/h |
| All other rii and canals | 7 km/h | 5 km/h |

Article 3 cuts the limit to 5 km/h on the Grand Canal and the Canale di Cannaregio at tides of 1.10 m or more, or of −0.50 m or less. The City's own copy ([comune.venezia.it](https://www.comune.venezia.it/sites/default/files/flex/files/f/a/4/D.c442a6c2ee4f14450b01/Regolamento_circolazione_acquea_marzo_2016.pdf)) still refuses automated requests. The text was read in [ReadKong's transcription](https://it.readkong.com/page/regolamento-per-la-circolazione-acquea-nel-comune-di-venezia-3374658) of that file. Its preamble lists the amendments: council deliberations 145/2010, 64/2011 and 39/2014, the commissioner's 17/2015, and council deliberation 7/2016, in force from 1 March 2016. A [copy of the 2011 text](https://www.gruppocanoeroma.it/Documenti/Varie/Regolamento_circolazione_acquea.pdf), p. 4, prints the same table. Grandesso's thesis, [*La difficile governance di un ambiente complesso* (Padua, 2025–26)](https://thesis.unipd.it/retrieve/d8a91df5-a646-415f-b833-02aa3ccc21bd/Grandesso_Giorgio_1200257.pdf), section 2.5, reads the article the same way. It adds that the regulation does not cover the Giudecca canal or the Fondamente Nove canal, where all boats, ACTV's included, are held to 11 km/h by their own rules. It also says the speed cameras allow a tolerance of 2 km/h.

ACTV's boats therefore keep higher limits than other boats, written into the regulation itself.

**Grade.** A for the limits, which are the text of the regulation. The drawn speeds stay C.

**Map change.** In `research/data/boats/today.json`, the motor topo, motorboat and taxi drawn at 6 km/h exceed the 5 km/h limit wherever they run in the rii and the Canale di Cannaregio. They should go at 5 km/h or less there and 7 km/h or less on the Grand Canal. The vaporetto and motoscafo at 8 km/h are within ACTV's 11 km/h on the Grand Canal but above its 7 km/h in the rii. On the Giudecca canal and the Fondamente Nove canal, 11 km/h applies to all.

## Advanced

### boats-c540-san-francesco

**Returned to advanced after review, 14 December 2026.** The settle test places a boat only if it lay afloat at the wharf. Housley does not say so, the boat lay 0.13 m above the poles, and De Min’s report was not read. / **Riportata ad approfondita dopo la revisione, 14 dicembre 2026.** La verifica colloca una barca solo se era a galla presso l’approdo. Housley non lo dice, la barca giaceva 0,13 m sopra i pali e la relazione di De Min non è stata letta.

**Answer.** The boat lay in the 1993 trench with the wharf poles, not in the bank, but the source does not say it was afloat at the wharf. Housley, Ammerman and McClennen, [*That sinking feeling* (2004)](https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf), pp. 147–148, report the 1993 excavation on the north side of the church: "the remains of a boat", with ribs of oak, a hull of lime and pegs of dogwood or cornelian cherry. AMS dates on two pegs put its building between AD 425 and 550. It lay at −1.67 m. "At a lower level in the same excavation, −1.80 m", vertical and horizontal poles are read as "an enclosure or simple wharf of similar age to the boat". The bank revetments of the late 4th to early 6th century come from a different trench, dug in 1998 next to it (p. 148; fig. 4, p. 149). So the boat was not part of the bank.

Pomey and Boetto, [*Ancient Mediterranean sewn-boat traditions* (IJNA 48.1, 2019)](https://www.ancientportsantiques.com/wp-content/uploads/Documents/ETUDESarchivees/Navires/Documents/Pomey2019-SewnShips.pdf), p. 13, describe a different find: two planks of a dismantled Roman sewn boat, reused in a submerged early medieval embankment near the island and found in 2004. That reuse does not concern the 1993 boat.

**Grade.** Date A: two AMS dates on the hull's pegs. Position C: the boat lay in the same excavation, 0.13 m above the wharf poles, but whether it was moored afloat or abandoned there is not stated. Footprint D: no length or beam is reported. De Min's report was not read; it could refine the position but not the date.

**Map change.** None yet. A boat placed now would need footprint D at a site dated before 900, which the grade-D rule does not allow, and the test places one only if the boat lay afloat at the wharf.

### boats-medieval-ship-sizes

**The Venetian ships of 1268.** The Venetian answer to Louis IX of 1268 is printed by Leibniz, [*Codex juris gentium diplomaticus* (1693)](https://archive.org/details/bub_gb_8cMJ0H457Y0C), pp. 24–27, with the ships' measures on p. 25. They are given in feet, and the contract is Venetian, so they are Venetian feet of 0.3477 m. Tucci's [*L'impresa marittima: uomini e mezzi*](https://www.treccani.it/enciclopedia/l-impresa-marittima-uomini-e-mezzi_(Storia-di-Venezia)/) (Storia di Venezia II, 1995), drawing on Pryor (his n. 34), gives the same ships in metres.

| Ship | Length | On the keel | Beam (*ampla in ore*) | Floor | To the first deck | Second deck | Corridors | Heads of the posts | Sailors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Roccafortis | 110 ft, 38.3 m | 70 ft, 24.4 m | 29 ft, 10.1 m | 9½ ft | 11½ ft, 4.0 m | 6½ ft | 3½ ft | 39½ ft, 13.7 m | 110 |
| Sanctus Nicolaus | 100 ft, 34.8 m | 75 ft | 27 ft, 9.4 m | 9 ft | 11 ft | 6½ ft | 5½ ft | unclear in the scan | 86 |
| Each of the seven new ships, and five private ships of the same size | 86 ft, 29.9 m | 58 ft, 20.2 m | 21½ ft, 7.48 m | 8 ft | 9½ ft, 3.3 m | 5½ ft, 1.9 m | 3¾ ft, 1.3 m | 29 ft, 10.1 m | 50 |

For the standard ship the print gives "triginta octo" feet for the rakes of bow and stern, although 86 − 58 = 28. Tucci notes that the Venetian offer gives no masts, yards or sails (his n. 41, after Pryor, pp. 378–379). He also cites Lane (*Navires et constructeurs*, p. 34) that Venetian builders raised capacity by widening the hull. A Great Council decree of 1229 banned building ships under 56 feet on the keel, 24 in beam and 9 in depth (his n. 76).

So the round ship no longer needs Jal's conversion of the Genoese contract. The ordinary Venetian ship of 1268 was 29.9 m long and 7.48 m in beam, longer and narrower than the 24.4 × 9.85 m now drawn. Its hull rose about 6.5 m from the floor to the top of the corridors (9½ + 5½ + 3¾ feet), with the posts at 10.1 m.

**The great galley's beam.** Tucci, at his n. 65, cites Lane (*Navires et constructeurs*, pp. 220–221): early in the 14th century the ratio of deck length to greatest beam was 7.6 to 1 in the great galley and 8.1 to 1 in the light galley. On the 40.6 m length now drawn, that gives a beam of about 5.3 m. Michael of Rhodes, [*Book*, p. 135b](https://brunelleschi.imss.fi.it/michaelofrhodes/manuscript/page_135b.html), gives the galley of Flanders of 1434 a length of 23 paces 3½ feet, a beam of 17½ feet and a depth to the deck of 8 feet less 2 fingers. That beam is about 6.1 m, and the galley's length to beam is about 6.8 to 1. So the great galley widened between the early 14th century and 1434. The drawn 6 m beam fits 1434, not c. 1346.

Michael's 23 paces 3½ feet are 118½ Venetian feet, about 41.2 m. That is the same length Rossi gives for the Flanders galley of about 1400. The Museo Galileo's [galley page](https://brunelleschi.imss.fi.it/michaelofrhodes/ships_galleys.html) converts it to 36.9 m. The 1500 merchant galley, sized between Michael's 36.9 m and de Nicolò's 48.0 m, rests on that smaller figure.

**Still open.** No mast of a Venetian galley or ship of the 13th or 14th century, and no draught, was found. Lane (1934) and Pryor's reconstructions remain unread. Martín López's thesis on the medieval galley, [*La galera en el horizonte mediterráneo* (Zaragoza, 2009)](https://zaguan.unizar.es/record/7419/files/TESIS-2012-068.pdf), was searched for mast lengths and gives none.

**Grade.** Footprint C for both ships. The figures are dated Venetian specifications, but a contract of 1268 stands in for the ships of c. 1200 and c. 1346, and Lane's ratio is an average.

### boats-421

Housley et al. (2004), pp. 147–149, date the earliest waterside structure at San Francesco del Deserto, a row of vertical planks (phase II, unit 9054), to the late 4th century. It is a bank revetment, not a landing. The boat begins at AD 425. Nothing read dates a boat or a landing to the early 5th century, so the 421 edition still carries no boats.

### boats-1500-bucintoro

Penzo, [*Il bucintoro* (2000)](http://www.veniceboats.com/images/g_penzo_Bucintoro_%20Arte%20navale_Ago-sett_2000.rtf.pdf), p. 36, says the first depiction of a Bucintoro is de' Barbari's of 1500, and that it shows the hull built in 1449 under Doge Francesco Foscari. The documents always call that hull "mazzor di quello che era l'altro", larger than the one before. He reads the woodcut's hull as unlike the usual galley form and like a round ship, without oar ports. He reads the small rectangles along the wale as the heads of the deck beams, and notes the statue of Justice already on it. He gives no dimension and no colour. Grade B for form, from the woodcut as Penzo reads it; size and colour stay placeholders.

### boats-1500-rii

The website [venetocultura.org](https://venetocultura.org/la_gondola.php) says that in 1493 Sanudo counted fifteen thousand gondolas, with each family owning more than one. This is secondary, cites no edition and was not checked against Sanudo's *De origine, situ et magistratibus* (1493). If confirmed, it would be a citywide bound for 1500 to set beside the 10,000 of 1580. It would not give a count by parish or ferry station.

### boats-1846-1886-lloyd-steamers

Saracino, [*Quando i vapori Lloydiani portavano a Venezia* (Trieste.news, 20 April 2024)](https://www.triesteallnews.it/2024/04/vaporetti-battelli-e-pacchebotti-quando-i-vapori-lloydiani-portavano-a-venezia/), after Spazzapan (2003), says the Lloyd put two new paddle steamers, the *Trieste* and the *Venezia*, on the Venice service in 1846. The list of the Lloyd's own Trieste yard on [oceania.pbworks](http://oceania.pbworks.com/w/page/8449483/Arsenal%20Lloyd) gives them 407 and 448 tons, launched on 14 October and 7 December 1847. The [aTrieste wiki's fleet list](https://www.atrieste.eu/Wiki/doku.php?id=navi_del_lloyd%3A1837-1887) keeps the *Trieste* in service until 1870 and the *Venezia* until 1873. So the steamers of c. 1863 were very likely these two; the steamer of 1846 was probably an older one, since both were launched in 1847. Their lengths and their berth at Venice were not found. Saracino adds that the Lloyd ran the *Trieste* and the *Metcovich* from 1893, and gave the service in 1913 to the turbine steamer *Venezia*, ex-*Kingfisher*, and the *Graf Wurmbrand*.

### boats-1846-1886-gondola-asymmetry

Caniato, [*La gondola dei Tramontin*](https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-648-0/978-88-6969-648-0-ch-10_ShD85AL.pdf) (in *Venezia and Suzhou*, Edizioni Ca' Foscari), pp. 200–208, is a scholarly account of the yard. Domenico Tramontin, born in 1854, trained in the Casal yard and probably founded his own at about thirty, in 1884. The frame template (*sèsto da corbàme*), "perfezionata a fine Ottocento", gives every frame, and the heights of the two sides are marked separately on the main frames. Caniato gives no measure of the asymmetry and no date for it.

The Associazione Navimodellisti Bolognesi sells [a plan of a gondola 10.87 m long](https://www.anb-online.it/?p=1945) taken "nel 1880" from drawings by Admirals Acton and Fincati. If those drawings survive, they would be a dated measured drawing from just before Tramontin's yard opened. The drawings themselves were not found.

### boats-1863-1886-gondola-heights

The same Acton and Fincati drawings of 1880 ([ANB](https://www.anb-online.it/?p=1945)) are the nearest lead to a measured gondola of the 1880s. No firmly dated photograph of the 1880s showing a gondola in profile was found in this round.

### boats-1863-1886-speeds-and-crews

Hare's [*Venice*](https://archive.org/details/venicehare00hareiala), second edition (the Internet Archive dates it [1885?], but the text mentions 1888), gives three dated timings. "The station is about an hour in a gondola from the Piazza S. Marco", with one gondolier for 1 franc (p. 1). The Grand Canal from the station to San Marco is about 3.5–3.8 km, so that is about 3.5–4 km/h for one rower, luggage included. "Steamers leave the Schiavoni constantly for the Lido, returning every hour" (ch. VII). The Chioggia steamer "leaves at 9½ A.M., and arrives at Venice again at 6½ P.M., allowing five hours at Chioggia" (ch. VIII): about two hours each way for some 25 km, about 12 km/h. No timetable of the Grand Canal vaporetti of 1881–1883 and no deck plan of the Rouen boats were found.

### boats-1846-1886-steamers-1880s

Hare (c. 1888) says the Lido steamers left from the Riva degli Schiavoni and returned every hour. This places their landing but gives no size. No notice of the Lido service and no Gazzetta di Venezia column were found.

### boats-1913-steamer-sizes

Saracino (2024) names the steamers on the Lloyd's Trieste–Venice line in 1913: the *Venezia*, ex-*Kingfisher*, "il primo piroscafo a turbine della marina mercantile austriaca", and the *Graf Wurmbrand*. Their dimensions were not read. For the vaporetti, Penzo's page on [vaporetto no. 20 of 1905](https://www.veniceboats.com/vaporetto-1905.htm) and INO's [account of its conversion](https://www.ino-art.eu/blog/memos/der-umbau-des-historischen-vaporetto-nr-20-baujahr-1905/) were read again and give no length or beam.

### boats-1997-speed-limits

The City's regulation was approved by the council on 7 October 1996 and 28 July 1997. It then needed the favourable opinions of the Capitaneria di Porto (6 October 1997), the Magistrato alle Acque (2 April 1998) and the Ispettorato di Porto (24 June 1998), as its own preamble says ([ReadKong](https://it.readkong.com/page/regolamento-per-la-circolazione-acquea-nel-comune-di-venezia-3374658)). So it was not in force during 1997. The limits of 1997 were those of the Magistrato alle Acque's ordinance no. 10806 of 18 August 1992 and its amendment of 1994, whose texts were not found online.

### boats-1997-modern-bridges

Italian Wikipedia, [*Ponte della Costituzione*, revision 151677739](https://it.wikipedia.org/w/index.php?title=Ponte_della_Costituzione&oldid=151677739), says works began in 2003 and the bridge opened to pedestrians on the night of 11 September 2008. It cannot stand in 1997. This needs a builder, not more research.

### boats-modern-gondola-asymmetry and boats-modern-gondola-bow

A measured survey of the contemporary gondola exists. Penzo's [catalogue of construction plans](https://www.veniceboats.com/it-progetti-piani-barche-gondola.htm) offers a *Rilievo della gondola contemporanea*, drawn with Antonio Rosada: eight sheets, P 262–269, at 1:10 or 1:15. They include frames (P 264), longitudinal sections (P 265), side view and bottom (P 266), and the bow iron and stern blade (P 267). They are sold, not published online, so neither the half-breadths nor the heights were read.

## Searched, nothing found

- **boats-medieval-speeds-and-crews.** Wikimedia Commons was searched for the Cappella Zen mosaic of St Mark in a boat. No photograph of that scene was found.
- **boats-1500-1600-speeds-and-crews.** Coryat's [*Crudities*, vol. II of the 1776 reprint](https://archive.org/details/india.history.resource.72525) was searched for timed passages. It has a gondola to Murano, "about a little mile from the citie" (p. 18), but no time.
- **boats-1500-1600-felze-and-ferro.** Eton College's [catalogue entry for Fialetti's view of 1611](https://catalogue.etoncollege.com/object-fda-p-166-2010), FDA-P.166-2010, publishes the painting only as five images 600 pixels wide. They are too small to show a gondola's ends. McBurney's monograph on the painting (2014) is the next place to look for detail plates.
- **boats-1846-speeds-and-crews.** Murray's [*Handbook for travellers in Northern Italy* (1843)](https://archive.org/details/india.history.resource.53625) was searched for gondola times to Mestre, Fusina and Chioggia. The Internet Archive's OCR of this copy is too poor to find them.

The other open boat entries were not reached in this round.

## Map changes for a builder

| File | Feature | Change | Source and grade |
| --- | --- | --- | --- |
| `research/data/boats/c1200.json`, `research/data/boats/c1346.json` | `types.nave.form` | `lengthM` 24.4 → 29.9, `beamM` 9.85 → 7.48; with the model's draught of 30% of freeboard, the 6.5 m hull gives `freeboardM` about 5.0 | Venetian contract of 1268, Leibniz 1693, p. 25; Tucci 1995: footprint C |
| `research/data/boats/c1346.json` | `types.great-galley.form.beamM` | 6 → 5.3 | Lane's early 14th-century ratio of 7.6 to 1, via Tucci 1995, n. 65: C |
| `research/data/boats/1500.json` | Merchant galley length | Recheck the midpoint: Michael's galley is 118½ Venetian feet, about 41.2 m, not 36.9 m. The midpoint with de Nicolò's 48.0 m is about 44.6 m, not 42.4 m | Michael of Rhodes p. 135b; Rossi's 118½ feet: C |
| `research/data/boats/c1729.json` and the Arsenale labels for `castello/c1729` | Casa del Bucintoro | Mark the shed on the east side of the Darsena dell'Arsenale Vecchio; name it in the Bucintoro exclusion | Maffioletti 1797, no. 102; Casoni 1829; La Nuova Venezia 2018: position B |
| `research/data/boats/today.json` | Speeds of motor craft | Non-ACTV motor craft at most 5 km/h in the rii and the Canale di Cannaregio and 7 km/h on the Grand Canal; vaporetto and motoscafo at most 7 km/h in the rii and 11 km/h on the Grand Canal; 11 km/h for all on the Giudecca and Fondamente Nove canals | Regolamento art. 2 (March 2016 text); Grandesso 2025–26: A for the limits |
| The 1997 bridge set used by the boat bake | Ponte della Costituzione (OpenStreetMap way 199257611) | Remove for 1997 | Italian Wikipedia: opened 11 September 2008 |
| `research/data/boats/c1886.json` | `types.gondola.form.speedKmh` | Consider lowering 5.5 toward 4–4.5 km/h for one rower | Hare, c. 1888: an hour from the station to San Marco with one gondolier, C |
