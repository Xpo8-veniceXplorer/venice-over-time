# The minor islands from 1500 to 1997

The `minor-islands` area's dated input, [`minor-islands.json`](../../data/islands/minor-islands.json), follows the area's [register](../registers/islands-minor.md) and its [event list](../../data/islands/minor-islands-events.json) edition by edition. Where the register holds a footprint, nothing is drawn. The schema and the bake are described in [The island areas in the city bake](islands-bake.md). Nothing read on the Austrian cadastre sheets enters the input.

## What each edition draws

| Edition | Ordinary buildings | Modelled landmarks | Land and water |
| --- | --- | --- | --- |
| 1500 | None | None | Sacca Sessola and Isola Nuova delle Tresse are lagoon |
| c. 1729 | None | Poveglia’s bell tower | As in 1500 |
| 1846 | The churches of San Clemente and San Servolo | San Lazzaro’s bell tower, Poveglia’s bell tower | As in 1500 |
| c. 1863 | As in 1846 | As in 1846 | Sacca Sessola is made ground at today’s outline; the Tresse fill is lagoon |
| c. 1886 | As in 1846 | As in 1846 | Sacca Sessola stands without buildings; the Tresse fill is lagoon |
| 1913 | As in 1846 | San Lazzaro’s bell tower and church, Poveglia’s bell tower | Today’s outlines, the Tresse fill held |
| 1997 | 109 of today’s 176 outlines | San Lazzaro’s and Poveglia’s bell towers | Today’s outlines; the Tresse fill is land without buildings |

The two churches are today’s survey footprints, which the register admits because the 1847 description shows them standing. They keep today’s heights, which follow the islands’ storey rule or the median of the building type, so their height is graded D. Every other shoreline is today’s as a placeholder. Those of San Lazzaro, San Servolo and San Clemente before their dated fills are unknown, as are Sacca Sessola’s in c. 1863 and the Tresse fill’s in 1913.

## 1997

Each of today’s 176 outlines was compared with the national orthophotos of the layers labelled 1994 (`OI.ORTOIMMAGINI.1994.32`) and 2000 (`OI.ORTOIMMAGINI.2000.32`), fetched from the MASE WMS at about 1 m per pixel on 11 December 2026 with the outlines drawn over them. An outline stands only where both layers show the building. The flight index (`OI.DATEVOLO.1994` and `OI.DATEVOLO.2000`) answered with a database error that day, so the capture dates over these islands stay unconfirmed and the edition is graded C.

| Island | Outlines today | In 1997 | Left out |
| --- | ---: | ---: | --- |
| San Lazzaro degli Armeni | 9 | 5 | Two sheds both images leave unclear, a third shed, and the tower, which is modelled |
| San Servolo | 14 | 9 | Five outlines neither image clearly shows, the largest 214 m² |
| San Clemente | 17 | 10 | The curved range and two buildings on the west side under trees, and four small buildings |
| La Grazia | 16 | 13 | Three sheds under 32 m² |
| Sacca Sessola | 30 | 18 | A range and eleven sheds and kiosks under 100 m² that neither image shows |
| Poveglia | 18 | 13 | Four small buildings, and the tower, which is modelled |
| Lazzaretto Vecchio | 7 | 5 | The Tezon Grande and a west range, roofless under trees |
| Santo Spirito | 6 | 5 | One shed |
| San Secondo | 1 | 0 | The ruin, hidden under trees |
| San Giorgio in Alga | 3 | 3 | |
| Sant’Angelo della Polvere | 6 | 4 | Two sheds |
| Isola Nuova delle Tresse | 3 | 0 | The register draws the fill as land without buildings |
| Isola delle Tresse | 2 | 2 | |
| Ottagono Alberoni | 2 | 2 | |
| Campalto | 3 | 1 | Two outlines neither image clearly shows |
| San Giacomo in Paludo | 8 | 3 | Three roofless ranges under trees, and two small buildings |
| Santa Cristina | 14 | 5 | The house in a field to the south, absent from both images, and eight small buildings |
| Carbonera | 8 | 5 | Three sheds |
| Buel del Lovo | 3 | 1 | Two sheds |
| Isola Tessera | 6 | 5 | One shed |

## The modelled bell towers and church

The register admits the outlines of Mekhitar’s bell tower on San Lazzaro from 1846, of San Lazzaro’s church from 1913 and of San Vitale’s bell tower on Poveglia from c. 1729, but the island stock gives a 6.2 m storey-rule height to both towers, whose footprints are too small for the LiDAR eaves band. They are modelled in [`minor-islands-landmarks.js`](../../../src/minor-islands-landmarks.js) on their OpenStreetMap outlines, and their survey footprints are left out of every dated edition. Today still draws the survey footprints inside the models.

Their heights come from the 2 m MASE coastal surface model and terrain model of 9–12 February 2008, cells `C45401236` (San Lazzaro) and `C45381232` (Poveglia), read with `scripts/fetch-veneto-lidar.py` on 11 December 2026. Each figure is the surface model less the terrain model in the cells whose centres fall inside the outline.

| Feature | Cells | Highest return | Other returns |
| --- | ---: | ---: | --- |
| San Lazzaro bell tower (way 141987051) | 11 | 34.2 m | 17.9–22.8 m over the belfry’s shoulders |
| Poveglia bell tower (way 146037529) | 10 | 35.5 m | 26.1–32.4 m over the belfry and its roof |
| San Lazzaro church (way 326955044) | 134 | 11.8 m | eaves proxy 9.3 m on the stock’s nave footprint |

A 2 m cell can miss a slender finial, so each top is a lower bound. The levels below it are proportioned, not measured. San Lazzaro’s bulbous cap follows the 1847 description’s “indizio del gusto orientale” and Poveglia’s pyramid roof Visentini’s plate of 1735–1738. All three features carry C grades for every attribute, with their reasoning in [`minor-islands-evidence.js`](../../../src/minor-islands-evidence.js).

## Not drawn

- Spignon’s lighthouse, which the register admits from c. 1886, lies outside the area’s registered islands, so no building can stand there.
- The octagons, Campana and the nineteenth-century batteries keep today’s ground and draw no building before 1997, as the register holds them.
- San Marco in Boccalama is under water in every edition from 1500.
