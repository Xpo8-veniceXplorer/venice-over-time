# The minor islands from 1500 to 1997

The `minor-islands` area's dated input, [`minor-islands.json`](../../data/islands/minor-islands.json), follows the area's [register](../registers/islands-minor.md) and its [event list](../../data/islands/minor-islands-events.json) edition by edition. Where the register holds a footprint, nothing is drawn. The schema and the bake are described in [The island areas in the city bake](islands-bake.md). Nothing read on the Austrian cadastre sheets enters the input.

## What each edition draws

| Edition | Ordinary buildings | Modelled landmarks | Land and water |
| --- | --- | --- | --- |
| 1500 | None | None | Sacca Sessola and Isola Nuova delle Tresse are lagoon; San Lazzaro at 7,900 m²; San Servolo and San Clemente on their convents’ ground |
| c. 1729 | None | Poveglia’s bell tower | As in 1500 |
| 1846 | None | San Lazzaro’s bell tower, Poveglia’s bell tower | As in 1500; San Lazzaro at 13,700 m²; San Servolo doubled to the south |
| c. 1863 | None | As in 1846 | Sacca Sessola is made ground at today’s outline; the Tresse fill is lagoon; San Lazzaro, San Servolo and San Clemente as in 1846 |
| c. 1886 | None | As in 1846 | Sacca Sessola stands without buildings; the Tresse fill is lagoon; San Lazzaro at 13,700 m²; San Servolo and San Clemente at today’s outlines |
| 1913 | None | San Lazzaro’s bell tower and church, Poveglia’s bell tower | The Tresse fill is lagoon; San Lazzaro at 16,970 m² |
| 1997 | 109 of today’s 176 outlines | San Lazzaro’s bell tower and church, Poveglia’s bell tower | Today’s outlines; the Tresse fill is land without buildings |

The register admits the outlines of San Clemente’s and San Servolo’s churches from 1846, but it holds their height, roof and front, and a named church drawn by itself may not carry a D after 900. Both are held until a dated source gives those attributes.

**Dated land.** Where the register dates an island’s making, the edition draws only that: Sacca Sessola, made in 1860–1870, and the Tresse fill, tipped through the twentieth century with no extent known in 1913, are lagoon before then. San Lazzaro measured 7,900 m² before the fill to the north of 1815, 13,700 m² after it and 16,970 m² in 1912, against about three hectares after the fills of 1947–1949 (Harutyunyan and Samuelyan). No dated plan of its shore has been read, so each edition draws it at its dated area as a placeholder, graded D for position and outline, and the rest of today’s island is lagoon. Before 1815 that is the convex hull of the monastery, whose area, 7,929 m², matches the dated one; the 1815 fill is added to its north, and the growth to 1912 only on the half of the island facing its western corner, where the account places that year’s works. San Servolo was doubled to the south in 1822–1824, enlarged to the north-east in 1849 and brought to its present 4.82 ha in 1863–1867 (Fatuzzo and Panarotto); before 1822 it is drawn on the ground of its convent and church of 1734–1759, from 1822 at twice that area to the south, and the 1849 enlargement, with no dated shape, is not drawn. San Clemente was “recently enlarged” in 1875; before then it is drawn on the ground of its church and convent, whose site the asylum of 1858–1873 took. Each of these grounds is graded D for position and outline and marked unresolved, and the rest of today’s island is lagoon. From c. 1886 San Servolo and San Clemente stand at today’s outlines, and every other shoreline is today’s as a placeholder.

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

The register admits the outlines of Mekhitar’s bell tower on San Lazzaro from 1846, of San Lazzaro’s church from 1913 and of San Vitale’s bell tower on Poveglia from c. 1729, but the island stock gives a 6.2 m storey-rule height to both towers, whose footprints are too small for the LiDAR eaves band. They are modelled in [`minor-islands-landmarks.js`](../../../src/minor-islands-landmarks.js) on their OpenStreetMap outlines, and San Lazzaro’s church stands from 1913 to Today. The input’s `sites` clear the three outlines, so no island wall stands inside them in any edition, Today included.

Their heights come from the 2 m MASE coastal surface model and terrain model of 9–12 February 2008, cells `C45401236` (San Lazzaro) and `C45381232` (Poveglia), read with `scripts/fetch-veneto-lidar.py` on 11 December 2026. Each figure is the surface model less the terrain model in the cells whose centres fall inside the outline.

| Feature | Cells | Highest return | Other returns |
| --- | ---: | ---: | --- |
| San Lazzaro bell tower (way 141987051) | 11 | 34.2 m | 17.9–22.8 m over the belfry’s shoulders |
| Poveglia bell tower (way 146037529) | 10 | 35.5 m | 26.1–32.4 m over the belfry and its spire |
| San Lazzaro church (way 326955044) | 134 | 11.8 m | eaves proxy 9.3 m on the stock’s nave footprint |

A 2 m cell can miss a slender cross, so each top is a lower bound. Today’s forms and materials follow dated photographs on Wikimedia Commons: San Lazzaro’s tower in 2013, 2019 and 2021, with a brick shaft, a pale stone belfry with three round-headed openings a face, a square attic and a fluted metal onion with a lantern and cross; its church’s rendered west front and pantile roof in 2021; and Poveglia’s tower in 2024, with a brick shaft, a pale belfry with one large opening a face and a tall octagonal brick spire. The levels are proportioned from those photographs to the measured tops. The models leave out what the photographs show but the model cannot carry at its scale: the clock, pilasters, attic panels, the front’s relief and the windows. No dated source shows these materials or openings in an earlier edition, so before Today the models keep only the silhouettes the dated sources support, in neutral tones: San Lazzaro’s square shaft and onion cap, after the 1847 description’s “indizio del gusto orientale”, Poveglia’s shaft under the pyramid spire of Visentini’s plate, and the church’s walls and pitched roof to the measured eaves and ridge. All three features carry C grades for every attribute, with their reasoning in [`minor-islands-evidence.js`](../../../src/minor-islands-evidence.js).

## The city bake

The island surfaces join the published revisions and mask only the island walls. No city pipeline reads them, so the city’s walls and roofs are the same as in a bake without island input.

## Not drawn

- Spignon’s lighthouse, which the register admits from c. 1886, lies outside the area’s registered islands, so no building can stand there.
- The octagons, Campana and the nineteenth-century batteries keep today’s ground and draw no building before 1997, as the register holds them.
- San Marco in Boccalama is under water in every edition from 1500.
