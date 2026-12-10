# 1500 · Names on the woodcut

The woodcut view can show and search 582 present-day names on Jacopo de’ Barbari’s print: churches, bell towers, convents, the Scuole Grandi, campi, bridges, canals, canals since filled, wellheads, a flagstaff base and the Alpine peaks on the horizon. The names and their tracings come from the Venice Project Center. Their positions are moved onto our copy of the print, sheet by sheet, and every label was checked against it. The positions describe the print. They never place anything in the city. [Print release](woodcut-1500.md) · [Labels](../../data/woodcut-labels.json) · [Controls](../../data/woodcut-label-controls.json)

## Source

The Venice Project Center’s *Venetian Historical Map Explorer* traces and names features on eight views and plans of Venice. Its repository is under CC0 1.0. The atlas pins `data/placements.csv` at commit `319cba7b883454ee3f07c32db59cd1264f27d479`, which carries each tracing with its item’s name. The script checks its SHA-256 digest, `feb95b31…70f0`, and caches it in the ignored `.cache/` folder. It uses names and tracings only. Their scans and tiles carry no recorded rights, and the atlas neither uses nor ships them. [VPC_Cartography](https://github.com/veniceprojectcenter/VPC_Cartography)

Their de’ Barbari layer holds 1,001 tracings. The names are present-day names, and placeholders are common: 175 of 249 bridges are named like “Bridge K12”, 15 of 27 campi are numbered, and wells are named like “Castello 1”. Some names are junk, such as “?” or “Removed 4”, and some identifications are wrong. Their own audit, `docs/legacy-audit.md`, lists more. Every identification is a lead to confirm on our print, not evidence on its own.

## Method

Each tracing is a polygon in the Web-Mercator longitude and latitude of their scan, not of the city. The script undoes the projection, so that `u` is the longitude and `v` is ln(tan(π/4 + lat/2)), both in radians. The frame is then linear in their scan.

The six sheets of the woodcut are joined differently in their scan and in ours, so one affine fit for the whole print fails at the joins. North Cannaregio’s bell towers, for example, land on roofs. The transfer therefore fits an affine for each sheet. The joins on our 3,400 × 1,637 proof are at x 1,102 and 2,295, and at y 811, or 815 under the right-hand column. They were found as the darkest line in each band of the full-resolution derivative. The top-right sheet holds only the northern islands and the horizon, so its controls lie in a thin band. It takes the scale and shear of the top-middle sheet and fits only its own offset.

The 55 controls in `woodcut-label-controls.json` were read fresh on our print, at least six on each sheet. Each was read by laying the traced outline over the print and moving it until it sat on the same feature. For a bell tower that means the spire tip and both edges of the shaft. 43 are bell towers, whose tall shapes fix both axes. The rest are four churches, a cloister, a Giudecca bridge and six Alpine peaks. For a peak only the height was read: their tracings are bars set on the summit, and the bar’s top was put on the ridge directly below it. Each control records the VPC item, the centroid of its tracing in their frame, the pixel on our proof and the detail used.

A label sits at the area centroid of its tracing, moved by the fit for its sheet. Where a tracing is concave and its centroid falls outside it, the label moves to the middle of the nearest span inside it on the same row. A tracing with no area, such as the two-point sliver for Ponte del Ghetto Vecchio, uses the mean of its vertices. A peak’s label sits at the top of its bar.

To reproduce, run `node scripts/woodcut-labels.mjs` to fetch the pinned files and write the labels, `node scripts/woodcut-labels.mjs --check` to print every held-out error, and `node --test test/woodcut-labels.test.js`.

## Accuracy

Each control was left out in turn, the fits were rebuilt from the other 54 and the distance to where the held-out control landed was measured. Errors are in proof pixels. One proof pixel is about 0.8 mm on the printed sheets.

| Sheet | Controls | Median | Largest |
| --- | ---: | ---: | ---: |
| Top left | 13 | 3.2 | 11.9 |
| Top middle | 13 | 3.2 | 11.8 |
| Top right | 6 | 3.4 | 5.0 |
| Bottom left | 7 | 4.4 | 8.0 |
| Bottom middle | 9 | 6.3 | 8.3 |
| Bottom right | 7 | 4.7 | 8.4 |
| All | 55 | 4.2 | 11.9 (p90 8.3) |

A single affine for the whole print, fitted to the same 55 controls, has a held-out median of 10.3 px, a p90 of 17.4 px and a maximum of 30.8 px. Fitted to the eleven landmarks first shared with the atlas’s markers, using their de’ Barbari tracings, its median is 27 px. The largest per-sheet errors are two horizon peaks, Col de Moi and Monte Guslon, both off in height only, and Sant’Alvise’s tower at the northern edge of the city. The errors measure the transfer between two images of one woodcut. They do not measure the woodcut against the city, which [the alignment note](woodcut-1500-alignment.md) shows is off by hundreds of metres.

## What is labelled

| Type | Labels |
| --- | ---: |
| Canals | 137 |
| Bell towers | 101 |
| Churches | 100 |
| Peaks | 65 |
| Bridges | 61 |
| Convents | 46 |
| Filled canals | 32 |
| Wellheads | 22 |
| Campi | 12 |
| Scuole Grandi | 5 |
| Flagstaff base | 1 |

Names are built in English and Italian from their names: “Church of San Zulian” and “Chiesa di San Zulian”, “Bell tower of the Frari” and “Campanile dei Frari”. Abbreviated saints are spelt out in Venetian usage. Lost buildings carry “(demolished)” and “(demolita)” or “(demolito)” where their layer says so. A filled canal reads “Canal, now Rio Terà …”. Their spellings of a few dedications and canals are corrected, such as San Giovanni Elemosinario and Rio Terà dei Saoneri. On the print a church, convent or bell tower shows only its dedication, and the dot’s colour and shape give the kind. The search and the chosen label show the full name.

Left out: the 146 islands, the six squeri and 245 placeholder or junk names, among them three private bridges named by a street address. Wellhead codes such as `SC194W` and spot heights such as “Q 1.830” count as placeholders. The labels keep the CC0 names and tracing ids but not the item links, which point to an outside wiki.

## Check against the print

Every label was drawn with its tracing on full-resolution crops of our print, district by district: western, central and eastern Cannaregio; Santa Croce; San Polo and the Rialto; Dorsoduro and the Accademia; San Marco; Castello and the Arsenale; the Giudecca and San Giorgio; Murano and the northern islands; and the horizon. Positions were checked against the feature drawn on the print, and identifications against the print’s own inscriptions where it has them. The dedications themselves are their identifications. Only those the inscriptions confirm, such as S. Chiara, S. Andrea, S. Aluise, S Stai, S. Secondo, S. Bernardo on Murano and S. petri in castello, were verified independently.

22 tracings were dropped. The labels file records each with its reason.

- **Repeats.** Ten tracings repeat another of the same feature at the same spot: San Lorenzo, San Gregorio, San Zan Degolà, Sant’Anna, the Celestia, San Giovanni Battista on the Giudecca, Ponte del Cristo, Ponte Sant’Alvise, Ponte Sant’Antonio and Ponte dei Mori.
- **Conflicting bridge names.** In north Cannaregio several bridges were traced at one spot under different names. Where a neighbouring church or canal fits one name, that one stays: Ponte Sant’Alvise over Ponte del Forno, and Ponte de la Madona de l’Orto by the church over Ponte de la Sacca de la Misericordia. A second Ponte de la Madona de l’Orto, traced at the spot of Ponte dei Mori, is dropped. Ponte Loredan and Ponte de la Malvasia share a spot that nothing settles, so both are dropped.
- **Wrong place.** A second convent named San Francesco della Vigna is traced around the complex beside San Lorenzo. A bridge named after the Stazione Marittima of western Dorsoduro is traced near the Misericordia. A second wellhead named Campo Rusolo is traced near San Moisè, while the campo lies beside the Bacino Orseolo.
- **Not on the print.** No tower is drawn where they trace the bell tower of San Giuseppe on Murano. The church of Sant’Elena is traced over the print’s right edge, so its label fell on the frame. Their convent tracing still marks Sant’Elena. One tracing named San Giorgio Maggiore lies far above the print.
- **Misidentified.** The tower they name Santa Maria Assunta, the Torcello cathedral, stands on the islands left of the TORCELLO inscription. The tower by the inscription is unnamed in their data.

One name is made specific: the tower they name Santa Caterina stands by the MACORBO inscription, so its label reads “Bell tower of Santa Caterina, Mazzorbo”.

## Limits

- Names are present-day names. Several buildings in 1500 had other names or other forms, and some named buildings, such as the wellhead beside the Teatro La Fenice, postdate the print in name only.
- The peaks are their identifications of the summits on the horizon. The woodcut draws the Alps schematically, and the identifications are not checked here.
- Wellheads and many small bridges are too small on the print to confirm one by one. They are checked for position against their campo or canal, not individually.
- Of the 249 bridges they traced, 175 are numbered placeholders and stay unlabelled.

## Their other maps

The same repository traces features on seven more views and plans. For this atlas each has a different value.

- **de’ Barbari, 1500.** An original view and the main value of the data set. It is the source of these labels.
- **Vavassore, 1525; Merlo, 1696; Probst, 1750.** Largely copies of earlier views, so they corroborate at most. Their tracing of Probst’s view still shows the Carità campanile, which fell in 1744.
- **Bordone, 1528.** A small book map.
- **Ughi, c. 1729.** A survey plan and a cross-check for the c. 1729 edition.
- **Combatti, 1847.** A survey plan, but not the 1846 plan the atlas registers. Their Combatti tracings of Corpus Domini, the Servi and Santa Marina conflict with the atlas’s events (`corpus-domini-demolished`, `santa-maria-dei-servi-demolished`, `santa-marina-demolished`), which rest on direct reads of the Austrian cadastre sheets. Those reads stand. Their tiles are too coarse to settle the question.
- **Merian, 1635.** 219 tracings, a reading list for the [c. 1600 research](period-city-1600.md), which lists Merian’s view as `merian-1636`.

## Open questions

The de’ Barbari tracings show four canals open that the event register has no fill for: Rio Terà de Sant’Ana in Castello, Rio Terà de Riva de Biasio in Santa Croce, and Rio Terà de San Polo and Rio Terà dei Saoneri in San Polo. Their tracings also list Santi Filippo e Giacomo, near San Zaccaria, as a demolished church, which this research has not yet covered. The research directory records each as an open question.
