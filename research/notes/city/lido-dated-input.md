# The Lido's dated input, 1500 to 1997

This note explains how [the Lido's dated input](../../data/islands/lido.json) was built from the [Lido register](../registers/islands-lido.md) and its [event list](../../data/islands/lido-events.json), under the schema of [the island areas in the city bake](islands-bake.md). It follows the register's grades and holds. Nothing is read from the restricted Austrian sheets of group 10 (human-only action 30), and nothing is traced from Denaix's sheets, whose reuse is open (`islands-lido-denaix-reuse`): they are a presence check only.

## What each edition draws

| Edition | Ordinary buildings | Detailed site | Land and water | Grades (position, footprint, height, roof, appearance, date) |
| --- | --- | --- | --- | --- |
| 1500 | Malamocco's old core, on its modern outlines, storey rule capped at three storeys | The Romanesque basilica with the eastern and western blocks | Both jetties water; the Batteria Rocchetta's moat and the modern pools ground | C C D C D C |
| c. 1729 | As 1500, with Santa Maria Elisabetta's church | The church of 1627–1628, bell tower and monastery | As 1500 | C C D C D C |
| 1846 | Malamocco's core and Santa Maria Elisabetta's church, with the 2008 LiDAR eaves | As c. 1729 | San Nicolò jetty water; Rocchetta moat and pools ground | C C C C D C |
| c. 1863, c. 1886 | As 1846 | As c. 1729 | San Nicolò jetty water; pools ground | C C C C D C |
| 1913 | The outlines Baedeker's 1913 plan prints, with Malamocco's core outside it | As c. 1729 | The MOSE widening of the San Nicolò jetty water; pools ground | C C C C D C |
| 1997 | Only the buildings whose own dated records span 1997 | As c. 1729 | The MOSE widening water | C C C C D C |

**Malamocco's old core.** Denaix's sheet 33 (1809–1811) draws the village as three blocks of houses round the church, bounded by the canal of the Fondamenta della Madonna, the canal of the Squero Vecchio, the lagoon riva and the bridge to the Porta del Borgo; the fields around them are hatched. Those canals and streets still bound the core, so the built extent is drawn on them, 12.3366–12.3418° E and 45.37105–45.3748° N. It holds 175 outlines of the 2010 survey. The 42 small outlines (sheds and garages) are held in every edition, and from 1846, where the heights are the 2008 LiDAR eaves carried back, the 42 outlines whose Today height is a placeholder are held too. The village's presence in 1500 and c. 1729 rests on Treccani and Italian Wikipedia (the village that replaced Metamauco; the church of the fifteenth century).

**The 1913 plan.** Baedeker's plan of the Lido (Wagner & Debes, 1:20,000) was read on the Internet Archive's page image of p. 411 (2,510 × 3,875 pixels). It is north-up at 0.79 m per pixel. An affine fit on four points gives residuals of 0.3, 5.6, 6.8 and 0.8 m:

| Point | Plan pixel | Longitude, latitude |
| --- | --- | --- |
| West end of the Viale Vittorio Emanuele III (Gran Viale), at the landing | 985, 1415 | 12.36834, 45.41699 |
| Its east end at the Gran Viale a Mare (Piazzale Bucintoro) | 1745, 1720 | 12.37619, 45.41477 |
| Grand Hotel des Bains, centre of the printed block | 1600, 1890 | 12.37464, 45.41352 |
| Excelsior, centre of the printed block | 815, 3330 | 12.36629, 45.40384 |

As a check, the modern streets laid over the fitted plan follow its streets, the moat of the Forte Quattro Fontane and the Gran Viale a Mare within about 10 m. The printed buildings are the plan's orange pixels (red minus blue over 60, red over 150, red minus green over 25), opened and closed with a 5-pixel square to drop street casings and fill hatching, and blobs under 30 pixels are dropped. An outline inside the plan's frame stands in 1913 when at least 30% of it lies within 8 pixels (6.4 m) of a printed block: 242 outlines, with 33 more held for placeholder heights and every small outline held. The plan draws villas as generalised blocks, so a later house on a 1913 villa's plot can stand in its place; the footprint is C, though the plan depicts presence. The Stabilimento dei Bagni, the Colonia Bagni Marini, the bathing cabins and the plan's canals match no modern outline and are held, because the schema draws only outlines of the Today stock.

**Heights of the hotels.** The 2008 LiDAR eaves proxy reads a courtyard or a low part on the large hotels: 6.91 m for the Grand Hotel des Bains and 6.54 m for the Excelsior. In 1913 and 1997 the entry's `heights` gives the Hungaria 20 m, the height the Comune objected to in 1906, and the Des Bains 18.6 m, five storeys at the city's calibrated 3.71 m, from Nicoletto's undated description of its wings. The Excelsior keeps its Today height until a source gives its storeys (`lido-build-hotel-heights`).

**1997.** The register builds 1997 from frames with verified local dates either side of 17 September 1997. On 11 December 2026 the IUAV index listed the frames 1994venezia_19_511 (3 May 1994) and 1999venetocent_48_1362 (31 August 1999) over Santa Maria Elisabetta and the Excelsior with an empty URL field and the 1994 frames as prints, so no frame could be read. The national flight-date layer (`OI.DATEVOLO.1994`, `OI.DATEVOLO.2000`) answered every request with a database error, so the 1994–1998 orthophoto stays a check. Ordinary buildings are held. Standing are the Grand Hotel des Bains, the Hungaria and the Excelsior (1900–1908, still hotels), the Casinò (1938), the Palazzo del Cinema (1937), the airport terminal (1935) and the churches of Santa Maria Elisabetta and Malamocco.

**Held for lack of an open match.** The San Nicolò fort's barracks, powder magazine and guard posts, and the Alberoni's inn and customs houses, appear on Denaix's sheets 29 and 32, but no modern outline can be matched to them without a fit to Denaix, so they are held. The Forte Malamocco has no outline of its own, and the Batteria Rocchetta and the Forte Alberoni are earthworks without buildings in the stock.

## Land and water

The bake starts from today's ground, so each surface below draws what differs from it. The San Nicolò jetty and the Alberoni jetty are part of the Lido's registered outline.

| Surface | Kind | Editions | Geometry and evidence |
| --- | --- | --- | --- |
| `san-nicolo-jetty-before-1878` | water | 1500 to c. 1886 | The registered outline east of 12.4005° E, where the jetty leaves the beach. The 1878 map shows no jetty; c. 1886 holds the arm, so it is not drawn. |
| `san-nicolo-jetty-mose-widening` | water | 1913, 1997 | The same outline west of 12.4165° E less a 14 m band about the jetty's centreline, read on the 1994–1998 national orthophoto. The MOSE works widened the jetty from 14 May 2003. |
| `alberoni-jetty-before-1839` | water | 1500, c. 1729 | The registered outline from the beach's south-east corner at 12.3297° E, south of 45.3378° N. D'Alpaos dates the jetty 1839–1845. |
| `swimming-pools-before-1997` | ground | 1500 to 1913 | OpenStreetMap water of class swimming_pool on the Lido's ground, grown by 1 m. No source dates a pool before 1913; which stood in 1997 is held. |
| `rocchetta-moat-before-1849` | ground | 1500 to 1846 | OpenStreetMap water polygon 146174757, the battery's moat, grown by 2 m. The battery was built in 1849–1850. |

The Murazzi of 1744–1782 run along today's shore from Ca' Bianca to the Alberoni. Before them, in 1500 and c. 1729, the shore is not dated, so today's shore stands; the event list's alignment is provisional and is not drawn. The other MOSE works lie outside the Lido's ground. The shore at the north tip and the Alberoni, which grew after the jetties, is held.

## San Nicolò al Lido

The detailed site ([model](../../../src/lido-san-nicolo.js), [evidence](../../../src/lido-san-nicolo-evidence.js)) keeps the frame of the c. 1346 basilica ([note](../early/san-nicolo.md)).

- **1500.** The Romanesque basilica of the c. 1346 model, without its ground patch, which is not carried forward. Beside it the eastern block, on the east wing south of the basilica as far as the cloister's south side, since its southern extension, the refectory of 1496, is held; and the western block, on the west wing with its south front. Both are 8 m to the eaves, two storeys, because the dormitory was raised under a contract of 1584. The cloister of 1530, the Council of Ten's house, the walls and the bell tower are held. Every attribute is C; the roof covering is raised from the c. 1346 model's D to C by type, the curved tiles the woodcut of 1500 shows across the lagoon.
- **c. 1729 to Today.** The church of 1627–1628, the bell tower and the monastery. The church and the four ranges round the cloister follow the 2010 survey outlines, with the 2008 LiDAR eaves of 12.47 m and 12.12 m. Levi (1890, §141, p. 88) gives the bell tower “about 38 metres”, with a fifteenth-century shaft and a seventeenth-century belfry; the 2012 national orthophoto shows a round cap on the church's north flank, where the tower stands. Every attribute is C.

The model's plans clear the island stock in the editions that draw them ([landmark clearances](../../data/period-city/landmark-cutouts.json)), so in Today the survey outlines of the church and monastery give way to the model.
