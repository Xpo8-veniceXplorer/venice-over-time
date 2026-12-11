# Murano in 3D, 1500 to Today

The Murano island area draws its ordinary buildings in every edition from 1500, on dated land and water, with Santi Maria e Donato and its bell tower as its detailed site. It follows the [Murano register](../registers/islands-murano.md) and its [event list](../../data/islands/murano-events.json): what the register holds stays undrawn, and nothing read on the Austrian island sheets is used. [Islands plan](../../../docs/islands-3d-plan.md) · [Dated input](../../data/islands/murano.json) · [Island bake](islands-bake.md)

## What each edition draws

| Edition | Ordinary buildings | Land and water | Grades (position, footprint, height, roof, appearance, date) |
| --- | --- | --- | --- |
| 1500 | Today's outlines within 30 m of a canal bank, where the plan of about 1880 draws built land | Sacca San Mattia and Sacca Serenella are water | C C C C D C |
| c. 1729 | The same bank frontage | The same | C C C C D C |
| 1846, c. 1863, c. 1886, 1913 | Today's outlines where the plan of about 1880 draws built land | The same | C C C C D C |
| 1997 | Today's outlines that the CTR raster of 1994 draws | Today's | C C D C D C |
| Today | The island stock ([island bake](islands-bake.md#todays-island-stock)) | Today's | Per building |

The storey rule is capped at three storeys before 1997 and graded C, as the city grades its stock outside the 1808 cadastre ([period city](period-city.md)); 1997 keeps the Today height, which on Murano is mostly the storey rule or a type median, at D. Each edition's note in the dated input gives its reasons and sources, and each wall's card repeats them.

## The plan of about 1880

The undated *Pianta di Murano* at 1:5000, a Commons photograph of a plan whose lettered works date it to about 1870–1890 ([file](https://commons.wikimedia.org/wiki/File:Pianta_di_Murano_sec._XIX.jpg)), colours built land pink with red outlines and draws gardens and vineyards over much of the island. Its holder and print date are unknown, so the register grades it C until its holder's copy is found.

- **Fit.** An affine transform from the photograph's pixels to the bake's metric frame, over 11 control points: five canal corners and junctions read on the OpenStreetMap water, the Rio dei Vetrai mouth and three standing churches (Santa Maria degli Angeli, San Pietro Martire, Santi Maria e Donato). The residual is 17.7 m RMS. Held out one at a time, the points fall a median 20.4 m, at the 90th percentile 46.4 m and at most 46.5 m from their place. A thin-plate spline did no better held out. The worst points are the San Donato canal branch and the church beside it, which the plan draws closer together than they stand.
- **Built land.** Pixels whose red exceeds green by 28 and whose blue is within 40 of green, with the red outlines closed around buildings, holes under 400 px filled and specks under 60 px dropped, inside the island and outside the key. The result, warped, grown by 6 m for the fit and simplified to 1.5 m, covers 27.5 ha.
- **Bank frontage.** The plan's built land within 30 m of today's canals covers 13.4 ha. The de' Barbari woodcut shows building along every bank in 1500 and the plan shows the same banks built about 1880, so these blocks are bracketed. The woodcut itself is not fitted; the register's B for its block groups waits on a fit with held-out points.

## 1997

The CTR raster of element 128093 (1994) is read through the regional WMS at 0.39 m a pixel. A Today outline, shrunk by 0.8 m, stands in 1997 when at least 6% of the raster's pixels inside it are ink; hatched buildings read 15–50%, open ground under 2%. 107 of the 1,245 outlines fall below, mostly sheds, recent workshops on the Sacche and a few rebuilt glassworks; they are taken out of 1997. The frames of 29 April 1994 and 31 August 1999 bracket the raster but were not checked one by one, so presence is C.

## Land and water

- **Sacca San Mattia** is everything north of the San Mattia canal's centre line and of the water north of the Fondamenta San Giovanni dei Battuti. The fitted plan puts Murano's north shore of about 1880 within 30 m of that canal. It is water to 1913: the plan draws lagoon there, and the frame of October 1955 first shows a partly filled enclosure.
- **Sacca Serenella** is the made ground west of the Canale di Serenella; the water drawn over it, 13.8 ha, takes in the canals round it, where Insula gives about 10 ha of ground. It is water to 1913: it was begun between the World Wars.
- **Held.** The medieval San Mattia islet, which the woodcut draws north of Murano, until a historical fit places it; the iron lighthouse of 1912; and the churches, convents and palaces pulled down between 1806 and 1861, which are label points from texts and street names.

## Santi Maria e Donato

The c. 1200 and c. 1346 model in [`early-donato.js`](../../../src/early-donato.js) is unchanged. From 1500 the church and the bell tower are two landmark models in [`murano-donato-editions.js`](../../../src/murano-donato-editions.js), each with its own evidence card. Their plans are the input's site clearances, which keep every island wall off the models in every edition, Today included ([island bake](islands-bake.md)).

| Measurement | Value | Source |
| --- | --- | --- |
| Width | 24.1 m | West elevation, Rahtgens fig. 4, 1:250; the 2010 survey outline measures 24.2 m |
| Aisle eaves, clerestory foot, clerestory eaves, gable apex | 7.1, 10, 14.3 and 17.1 m | Rahtgens fig. 4; Forcellini's elevation of 1862 (fig. 4a) agrees within 0.2 m |
| Transept | 9 m deep, eaves 14.2 m, ridge 17 m, across the church | Fig. 3a and the level top of its south arm on fig. 4 |
| South range of the sacristy and baptistery | 5.3 m deep lean-to, 9.5 m to 7.2 m, along the choir and transept | Forcellini's plan and transept section (figs. 3a and 8a) |
| Cappella Filomena (1838) | 4.2 × 6.1 m, eaves 8.1 m, hipped roof to 9.7 m | Fig. 4a and the plan |
| Bell tower | 45 m, 8.5 × 8.1 m, 8.5 m off the church's south-west corner and turned against it | Rahtgens p. 92; the 2010 outline; the 8.07 m belfry plan (fig. 99) |

The scale bars of figs. 4, 8 and 8a read 94 px a metre on the Internet Archive page images; the plan's axis agrees with the survey outline within about a metre. The scan omits the tower's elevation and section (figs. 96–97), so its storey, belfry and cube levels are scaled from the type and only its total is measured.

| Edition | State | Church grades | Tower grades |
| --- | --- | --- | --- |
| 1500 | The church without annexes; the old baptistery to the west, pulled down in 1719, has no recorded form and is held. The tower with the tall spire Rahtgens reads on the woodcut. | C C C C C B | C C C B C B |
| c. 1729 | The south range of the sixteenth or seventeenth century; the tower's cube of about 1536 and pyramid roof | C C C C C C | C C C C C C |
| 1846 | Also the Cappella Filomena of 1838 | C C C C C C | C C C C C C |
| c. 1863 | Forcellini's survey of 1862, the church closed and shored since 1858 | C C A A C A | C C C C C C |
| c. 1886 | Restored: the south side cleared. The sacristy and baptistery chapel built on the north side stand as ordinary buildings. | C C C C B C | C C C C C C |
| 1913, 1997, Today | Restored | C C C C C C | C C C C C C |

No attribute of the site is D. The height and roof of the church are A only in c. 1863, the edition of Forcellini's survey; Rahtgens' survey of about 1903 falls in no edition, so it carries to c. 1886, 1913, 1997 and Today at C. The roof covering is not named by any source read and is drawn as tile, from type.

## Measured hours

The finish-date method asks for the time each unit took ([citywide plan](../../../docs/citywide-3d-delivery-plan.md#recalculate-the-finish-date-after-accademia)). One agent built Murano on 11 December 2026; the times are wall-clock, including the dead ends.

| Unit | Hours |
| --- | ---: |
| Reading the plan, the register and the bake | 0.1 |
| 1846–1913 block groups: fitting the plan of about 1880 and segmenting its built land | 0.55 |
| 1997: the CTR raster check of 1,245 outlines | 0.2 |
| 1500 and c. 1729 bank frontage, and the woodcut read without a fit | 0.2 |
| Dated land and water: the two Sacche | 0.05 |
| Detailed site research: Rahtgens' and Forcellini's figures | 0.85 |
| Generator script and dated input with notes | 1.05 |
| Detailed site models, cards and clearances | 0.4 |
| Bakes, test fixes and screenshots | 1.0 |
| Moving to the Burano–Torcello build's clearances and surface text, and the reader's copy of the inputs | 0.75 |
| **All of Murano, 1500 to 1997 with its detailed site** | **5.15** |

## Rebuild

```sh
uv run --python 3.13 --with 'shapely==2.2.0' --with numpy --with scipy --with pillow --with rasterio --with mapbox-vector-tile python scripts/island-murano.py
```

The script caches the plan photograph and the four CTR tiles under `.cache/island-murano/`, rewrites the built extents, removed outlines, water and site clearances of the dated input, and keeps its grades, notes, sources, storey rules and landmark states. Then bake as in [Rebuilding the dated geography](city-geography.md). The bake also writes the inputs without their geometry to [`reader-inputs.json`](../../data/islands/reader-inputs.json), which the reader's coverage rows and surface revisions read: the startup script carries the surface revisions, and Murano's built extents alone would take it past its 1 MB budget.

## Open

Recorded in [the build's gap file](../../directory/gaps/islands-murano-build.json).

- Fit the woodcut with its own held-out points, which would let 1500 draw the districts lost between 1806 and 1861 and grade its blocks B.
- Find the plan's holder's copy, which would raise 1846–1913 to B; read the Austrian sheets once the archive confirms the island clearance.
- Check the 1997 outlines against the frames of 1994 and 1999 one by one.
- Measure the bell tower's storeys on an uncut copy of Rahtgens' figs. 96–97.
- Date the paving of Murano's campi and fondamente; until then the ground before Today is bare.
