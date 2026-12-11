# The Lido's dated input, 1500 to 1997

This note explains how [the Lido's dated input](../../data/islands/lido.json) was built from the [Lido register](../registers/islands-lido.md) and its [event list](../../data/islands/lido-events.json), under the schema of [the island areas in the city bake](islands-bake.md). It follows the register's grades and holds. Nothing is read from the restricted Austrian sheets of group 10 (human-only action 30), and nothing is traced from Denaix's sheets, whose reuse is open (`islands-lido-denaix-reuse`): they are a presence check only.

## What each edition draws

| Edition | Ordinary buildings | Detailed site | Land and water | Grades (position, footprint, height, roof, appearance, date) |
| --- | --- | --- | --- | --- |
| 1500 | Malamocco village, a block group on its old core's land; the church on its outline at its own height, the older bell tower held | The Romanesque basilica with the eastern and western blocks | Both jetties water; the Batteria Rocchetta's moat and the modern pools ground | Outlines C C C C D C; village C D D D C C |
| c. 1729 | As 1500, with Santa Maria Elisabetta's church and Malamocco's bell tower on their outlines at their own heights | The church of 1627–1628, bell tower and monastery | As 1500 | As 1500 |
| 1846 | Malamocco's core and Santa Maria Elisabetta's church, with the 2008 LiDAR eaves; the bell tower at Levi's 19 m | As c. 1729 | San Nicolò jetty water; Rocchetta moat and pools ground | C C C C D C |
| c. 1863, c. 1886 | As 1846 | As c. 1729 | San Nicolò jetty water; pools ground | C C C C D C |
| 1913 | The buildings a dated source identifies: three hotels, Santa Maria Elisabetta's church, seven dated villas and Malamocco's church and bell tower; the plan's other buildings traced as whole block groups; Malamocco village a block group | As c. 1729 | The MOSE widening of the San Nicolò jetty water; pools ground | Outlines C C C C D C; traced C D D D C B; village C D D D C C |
| 1997 | The buildings whose own dated records span 1997; the Landsat scene's built-up land as a block group | As c. 1729 | The MOSE widening water; pools ground with the held stock | Outlines C C C C D C; built-up C D D D C C, units' footprint D |

**Malamocco's old core.** Denaix's sheet 33 (1809–1811) draws the village as three blocks of houses round the church, bounded by the canal of the Fondamenta della Madonna, the canal of the Squero Vecchio, the lagoon riva and the bridge to the Porta del Borgo; the fields around them are hatched. Those canals and streets still bound the core, so the core is drawn on them, 12.3366–12.3418° E and 45.37105–45.3748° N. In 1500 and c. 1729 no source places single houses and Denaix is only a presence check, so the village is a block group: today's blocks in the core, less its canals and a 3 m band along each street, fronting those streets and canals, rendered as row units of two storeys give or take one. Denaix and the 1500 sources place the village (position C), but its perimeter follows modern streets and canals that no dated source shows the blocks kept, so the footprint is a placeholder (D), as are its height and roof. Only the buildings a dated source identifies stand on their outlines: the church, and from c. 1729 the bell tower and Santa Maria Elisabetta. From 1846 to c. 1886 the core's modern outlines stand as the register's open baseline: it holds 175 outlines of the 2010 survey. In 1913, where every single outline must be identified, the village is again a block group, of three storeys give or take one, with its church and bell tower on their outlines. The 42 small outlines (sheds and garages) are held in every edition, and from 1846, where the heights are the 2008 LiDAR eaves carried back, the 41 houses whose Today height is a placeholder are held too. The village's presence in 1500 and c. 1729 rests on Treccani and Italian Wikipedia (the village that replaced Metamauco; the church of the fifteenth century). The churches and the bell tower are not ordinary houses, so they take their own heights through the entry's `heights` (below), never the storey rule.

**The 1913 plan.** Baedeker's plan of the Lido (Wagner & Debes, 1:20,000) was read on the Internet Archive's page image of p. 411 (2,510 × 3,875 pixels). It is north-up at 0.79 m per pixel. An affine fit on four points gives residuals of 0.3, 5.6, 6.8 and 0.8 m:

| Point | Plan pixel | Longitude, latitude |
| --- | --- | --- |
| West end of the Viale Vittorio Emanuele III (Gran Viale), at the landing | 985, 1415 | 12.36834, 45.41699 |
| Its east end at the Gran Viale a Mare (Piazzale Bucintoro) | 1745, 1720 | 12.37619, 45.41477 |
| Grand Hotel des Bains, centre of the printed block | 1600, 1890 | 12.37464, 45.41352 |
| Excelsior, centre of the printed block | 815, 3330 | 12.36629, 45.40384 |

As a check, the modern streets laid over the fitted plan follow its streets, the moat of the Forte Quattro Fontane and the Gran Viale a Mare within about 10 m. The printed buildings are the plan's orange pixels (red minus blue over 60, red over 150, red minus green over 25), opened and closed with a 5-pixel square to drop street casings and fill hatching.

The plan depicts presence, but a modern outline inside a printed block can be a later house on the same plot, so the plan alone does not identify a building. An outline stands in 1913 only where a dated source identifies it:

- the Grand Hotel des Bains, the Hungaria and the Excelsior, which Baedeker keys as b, e and a and OpenStreetMap names on their survey outlines;
- Santa Maria Elisabetta's church;
- seven villas whose records in *L'architettura del Lido* give a year from 1905 to 1913 and an address that the house numbers of the OpenStreetMap snapshot, within 35 m of the named street, place on a single survey outline: the Villa Gemma (via Dardanelli 22, 1905–1906), the Villa Romanelli (via Enrico Dandolo 20, 1906), the Villa Margherita, now the Hotel Atlanta (via Lepanto 15, 1908–1909), the Villa Quarti (Riviera San Nicolò 7, 1909), the Villa Lisa (via Negroponte 11, 1912), the Villa Tripoli (via Smirne 4a, 1912) and the Villa Dalla Baratta (Gran Viale Santa Maria Elisabetta 61, 1913). Three more dated records, the Villa Isabella (1913), the Padri Armeni's Villa Terapia (1907) and via Sandro Gallo 25 (1911), have house numbers that fall on two outlines, so they are held.

Every other printed building is traced from the plan as a whole block group, one wall to each printed block, not drawn on a modern outline: the Stabilimento dei Bagni with the post office and the Colonia Bagni Marini, where the plan names them (two storeys, a placeholder), the bathing cabins seaward of the Gran Viale a Mare (one storey) and the rest (three storeys by the villa type, a placeholder). A block narrower than 3 m is a street casing and is dropped, and a block that lies, for more than 30%, within 12 m of an identified outline, the plan's error, is that building and gives way to it. Presence is depicted by the dated plan (B), the outline is generalised at 1:20,000 (D). The plan's canals are still held (`lido-build-1913-traced`).

**Heights of their own.** A wall whose height a dated source gives takes it through the entry's `heights`, with its own grade, reasoning and sources on its card, which is headed as a building with a height from a dated source; a wall whose Today height is carried back is headed as such, and only a storey-rule wall as one:

| Building | Editions | Height | Evidence |
| --- | --- | ---: | --- |
| Santa Maria Assunta, Malamocco | 1500, c. 1729 | 12.5 m | 2008 LiDAR eaves of the standing fifteenth-century church, carried back (C) |
| Santa Maria Elisabetta | c. 1729 | 7.25 m | 2008 LiDAR eaves of the church consecrated in 1671 (Levi, p. 73), carried back (C) |
| Malamocco's bell tower | c. 1729 to 1997 | 19 m | Levi (1890, p. 72): 19 m, seventeenth century, replacing an older tower, which is held in 1500 (C) |
| Grand Hotel des Bains | 1913 | 18.6 m | Five storeys at 3.71 m by type, like the Hungaria of 1907; Nicoletto's six and five storeys are undated and may describe the rebuilding of 1924–1926 (C) |
| Grand Hotel des Bains | 1997 | 18.6 m | Nicoletto's five-storey wings of the form Sicher gave it in 1924–1926 (C) |
| Hungaria | 1913 | 20 m | The Comune's objection to its height of about 20 m, Gazzettino 19 March 1906, via Nicoletto (C) |

The 2008 LiDAR eaves proxy reads a courtyard or a low part on the large hotels, 6.91 m for the Des Bains and 6.54 m for the Excelsior, so neither is used for the Des Bains. The Excelsior keeps it until a source gives its storeys (`lido-build-hotel-heights`), and the Hungaria in 1997 keeps its Today height, an OpenStreetMap storey count.

**1997.** The register builds 1997 from frames with verified local dates either side of 17 September 1997. On 11 December 2026 the IUAV index listed the frames 1994venezia_19_511 (3 May 1994) and 1999venetocent_48_1362 (31 August 1999) over Santa Maria Elisabetta and the Excelsior with an empty URL field and the 1994 frames as prints, so no frame could be read; the national AIMA index has since dated its sample points on the Lido to August 1996, a single frame before the date whose reuse terms are outstanding. Ordinary buildings are therefore not drawn one by one. Standing on their outlines are the Grand Hotel des Bains, the Hungaria and the Excelsior (1900–1908, still hotels), the Casinò (1938), the Palazzo del Cinema (1937), the airport terminal (1935), the churches of Santa Maria Elisabetta and Malamocco and Malamocco's bell tower. The modern pools belong to the held hotels and villas, so they are not drawn as water either.

The built-up land is a block group from the one image dated exactly to the edition, the Landsat 5 scene of 17 September 1997 (USGS, public domain). Its 30 m pixels count as built where they are not water (modified water index below 0), redder than blue (red over 1.2 times blue, the tiled roofs and paving) and not dense vegetation (vegetation index below 0.55), which separates the villa quarters from the golf course, the pine wood, the airfield's grass and the beaches. At 30 m it still reads a paved apron or a bright beach as built, so the open land the snapshot maps is taken out: beaches and sand, the airfield and its apron, sports grounds, parks, cemeteries, woods and fields. Of 3.44 km² the scene reads as built within today's blocks, 0.86 km² lies on such land; less that land and a 4 m margin round it, 2.49 km² is left. That land, smoothed by 10 m, within today's blocks (less canals and a 3 m band along each street), in parts of at least 600 m², is the group, fronting the Lido's roads, not its paths or canals, except in Malamocco's old core, whose houses face its calli and canals. The blocks and roads are today's, so a street laid out after 1997 inside the built-up land would bring its later alignment into the group. It is rendered as row units of three storeys give or take one, the median of the Lido's residential buildings in the 2011 census: position C, footprint D, height D, roof D, appearance C and date C. The scene places built land, not buildings, so a unit is not a building of 1997.

**Held for lack of an open match.** The San Nicolò fort's barracks, powder magazine and guard posts, and the Alberoni's inn and customs houses, appear on Denaix's sheets 29 and 32, but no modern outline can be matched to them without a fit to Denaix, so they are held. The Forte Malamocco has no outline of its own, and the Batteria Rocchetta and the Forte Alberoni are earthworks without buildings in the stock.

## How it is made

[`scripts/island-lido.py`](../../../scripts/island-lido.py) writes the geometry of the input: the core's extent and lists, the block groups, the dated land and water and San Nicolò's clearance. It keeps each edition's note, grades, sources, heights and landmarks and each surface's and group's text, storeys and type as they are written by hand in the input. It reads the plan's page image from the Internet Archive and the Landsat bands from the Planetary Computer into `.cache/island-lido`, and the streets and water from the pinned OpenStreetMap tiles of `public/modern/14`.

## Land and water

The bake starts from today's ground, so each surface below draws what differs from it. The San Nicolò jetty and the Alberoni jetty are part of the Lido's registered outline.

| Surface | Kind | Editions | Geometry and evidence |
| --- | --- | --- | --- |
| `san-nicolo-jetty-before-1878` | water | 1500 to c. 1886 | The registered outline east of 12.4005° E, where the jetty leaves the beach. The 1878 map shows no jetty; c. 1886 holds the arm, so it is not drawn. |
| `san-nicolo-jetty-mose-widening` | water | 1913, 1997 | The same outline west of 12.4165° E less a 14 m band about the jetty's centreline, read on the 1994–1998 national orthophoto. The MOSE works widened the jetty from 14 May 2003. |
| `alberoni-jetty-before-1839` | water | 1500, c. 1729 | The registered outline from the beach's south-east corner at 12.3297° E, south of 45.3378° N. D'Alpaos dates the jetty 1839–1845. |
| `modern-swimming-pools` | ground | 1500 to 1997 | OpenStreetMap water of class swimming_pool on the Lido's ground, grown by 1 m. No source dates a pool before 1913, and in 1997 the pools belong to the held hotels and villas. |
| `rocchetta-moat-before-1849` | ground | 1500 to 1846 | OpenStreetMap water polygon 146174757, the battery's moat, grown by 2 m. The battery was built in 1849–1850. |

The Murazzi of 1744–1782 run along today's shore from Ca' Bianca to the Alberoni. Before them, in 1500 and c. 1729, the shore is not dated, so today's shore stands; the event list's alignment is provisional and is not drawn. The other MOSE works lie outside the Lido's ground. The beaches at the north tip and the Alberoni grew after the jetties, but no source with established reuse terms dates the earlier shore, so today's stands in every edition before the jetties as a placeholder (D), which the edition notes state. The map of 1878 on the MOSE site shows the north tip's shore inland of today's beach, but the site reserves all rights, so no geometry is derived from it (`lido-build-1878-shore-reuse`).

## San Nicolò al Lido

The detailed site ([model](../../../src/lido-san-nicolo.js), [evidence](../../../src/lido-evidence.js)) keeps the frame of the c. 1346 basilica ([note](../early/san-nicolo.md)).

- **1500.** The Romanesque basilica of the c. 1346 model, without its ground patch, which is not carried forward. Beside it the eastern block, on the east wing south of the basilica as far as the cloister's south side, since its southern extension, the refectory of 1496, is held; and the western block, on the west wing with its south front. Both are 8 m to the eaves, two storeys, because the dormitory was raised under a contract of 1584. The cloister of 1530, the Council of Ten's house, the walls and the bell tower are held. Every attribute is C; the roof covering is raised from the c. 1346 model's D to C by type, the curved tiles the woodcut of 1500 shows across the lagoon.
- **c. 1729 to Today.** The church of 1627–1628, the bell tower and the monastery. The church and the four ranges round the cloister follow the 2010 survey outlines, with the 2008 LiDAR eaves of 12.47 m and 12.12 m. Levi (1890, §141, p. 88) gives the bell tower “about 38 metres”, with a fifteenth-century shaft and a seventeenth-century belfry; the 2012 national orthophoto shows a round cap about 5 m across on the church's north flank, where the tower stands. The model draws a brick shaft 6.2 m square to 28 m, a belfry to 33.8 m and a drum and conical cap to 38 m; the width and these proportions are inferred from that cap and from the lagoon's towers of that height. Every attribute is C.

The input's `sites` gives the plan of the model from c. 1729 to Today as San Nicolò's clearance, which no island wall or block group enters in any edition, so in Today the survey outlines of the church and monastery give way to the model. A click on the model opens its card in both states.
