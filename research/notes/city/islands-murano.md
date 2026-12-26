# Murano in 3D, 1500 to Today

The Murano island area draws its ordinary buildings in every edition from 1500, on dated land and water, with Santi Maria e Donato and its bell tower as its detailed site. It follows the [Murano register](../registers/islands-murano.md) and its [event list](../../data/islands/murano-events.json): what the register holds stays undrawn, and nothing read on the Austrian island sheets is used. [Islands plan](../../../docs/islands-3d-plan.md) · [Dated input](../../data/islands/murano.json) · [Island bake](islands-bake.md)

## What each edition draws

| Edition | Ordinary buildings | Land and water | Grades (position, footprint, height, roof, appearance, date) |
| --- | --- | --- | --- |
| 1500 | Estimated canal rows on the bank strips, with a nominal two storeys. Palazzo Da Mula and Santa Chiara stand as dated buildings; San Pietro Martire and Santa Maria degli Angeli, being rebuilt, are site locators | Sacca San Mattia and Sacca Serenella are water | C C D D C C |
| c. 1729 | A block group: the plan's built blocks within 30 m of a canal bank, and the five dated buildings | The same | C C D D C C |
| 1846, c. 1863, c. 1886, 1913 | A block group: the plan's built land within today's blocks, and the five dated buildings | The same | C C D D C C |
| 1997 | Today's outlines that the CTR raster of 1994 hatches | Today's | C C D C D C |
| Today | The island stock ([island bake](islands-bake.md#todays-island-stock)) | Today's | Per building |

Before 1997 no modern outline stands on its own. The plan's fit allows blocks, not single buildings, so its built land is one [block group](islands-bake.md#block-groups) with the edges it fronts, today's block edges along streets, canals, campi and the lagoon. The bake renders it typologically: rows of roof units along that frontage, an illustrative 12 m deep and split at a nominal 8–12 m, of two storeys in 1500 and three later, give or take one, with the period house façade, each with its own pitched roof, and the blocks' interiors open as courtyards and gardens. The units are not buildings, so their footprints are D. In 1846 the group's 21.6 ha give 1,312 units; a part of the group that the frontage does not reach stays open unless it is narrower than two rows. The buildings a dated source shows standing are groups of their own 2010 outlines in the editions that source supports, each with its own note and a placeholder height: San Pietro Martire and Santa Maria degli Angeli from c. 1729, both being rebuilt in 1500; Palazzo Da Mula and Santa Chiara from 1500; Palazzo Giustinian from c. 1729, rebuilt after 1689. 1997 keeps the Today height, which on Murano is mostly the storey rule or a type median, at D. Each edition's note in the dated input gives its reasons and sources, and each wall's card repeats them.

## The plan of about 1880

The undated *Pianta di Murano* at 1:5000, a Commons photograph of a plan whose lettered works date it to about 1870–1890 ([file](https://commons.wikimedia.org/wiki/File:Pianta_di_Murano_sec._XIX.jpg)), colours built land pink with red outlines and draws gardens and vineyards over much of the island. Its holder and print date are unknown, so the register grades it C until its holder's copy is found.

- **Fit.** An affine transform from the photograph's pixels to the bake's metric frame, over 11 control points: five canal corners and junctions read on the OpenStreetMap water, the Rio dei Vetrai mouth and three standing churches (Santa Maria degli Angeli, San Pietro Martire, Santi Maria e Donato). The residual is 17.7 m RMS. Held out one at a time, the points fall a median 20.4 m, at the 90th percentile 46.4 m and at most 46.5 m from their place. A thin-plate spline did no better held out. The worst points are the San Donato canal branch and the church beside it, which the plan draws closer together than they stand.
- **Built land.** Pixels whose red exceeds green by 28 and whose blue is within 40 of green, with the red outlines closed around buildings, holes under 400 px filled and specks under 60 px dropped, inside the island and outside the key. The result is warped and grown by 6 m for the fit.
- **Blocks.** Today's blocks are the island's ground less its OpenStreetMap water, campi and a 1 m band either side of each street. The plan's built land within them, less the five dated buildings and parts under 40 m², is the 21.6 ha block group of 1846–1913.
- **Bank frontage.** The part of that group within 30 m of today's canals, 8.6 ha, is the block group of c. 1729. The plan of about 1880 gives the blocks; the de' Barbari woodcut shows building along every bank in 1500, at the scale of the banks, not the blocks, so building on these banks is bracketed by the two at C. The woodcut cannot be fitted at block scale ([below](#the-woodcut-fit)). For 1500, the rows in de’ Barbari and Bordone (1528) support a settlement on those banks. Their placement on the later strips and their height are illustrative (D). A nominal two storeys and the spaces behind the rows suggest Bordone’s houses with gardens. No furnace or ordinary house is identified.

## The woodcut fit

The de' Barbari woodcut was tested for a fit on the Cleveland Museum of Art's full-resolution scan of its impression, 31,686 × 15,253 pixels, CC0. [Impression](https://www.clevelandart.org/art/1949.565) Nine points stand on both the woodcut and today's map: the mouth and the junction of the Rio dei Vetrai, the junction of the Canal Grande and the San Donato canal, the south-east corner of the ground between the Rio dei Vetrai and the Canal Grande, the tip of the San Giacomo strip, Santa Chiara, the bell tower of Santi Maria e Donato, Santa Maria degli Angeli and San Michele in Isola. Each was held out in turn. [`murano-woodcut-fit.py`](../../../scripts/murano-woodcut-fit.py)

| Transform | Held-out median | 90th percentile | Maximum |
| --- | ---: | ---: | ---: |
| Projective | 128 m | 564 m | 879 m |
| Affine | 199 m | 374 m | 508 m |
| Thin-plate spline | 88 m | 478 m | 563 m |

The plan of about 1880 holds out at a median 20 m and at most 47 m, which allows blocks. The woodcut misses by four times that at best. It draws Murano at the horizon of the view, squeezing the west end, where Santa Maria degli Angeli lands about 500 m from its place under every transform, and stretching the east. No fit to it supports tracing its built blocks, so 1500 keeps the estimated rows on the bank strips at D. What the woodcut supports is a reading bank by bank, which the rows already follow: it draws houses along every bank of the Canal Grande, the Rio dei Vetrai and the San Donato canal.

It also draws a deep bay on the south shore between Santa Chiara and the mouth of the Canal Grande, where land stands today. When it was filled, if it was, is open ([`islands-murano-woodcut-south-bay`](../../directory/gaps/islands-held-fabric.json)).

## 1997

The CTR raster of element 128093 (1994) is read through the regional WMS at 0.39 m a pixel, its four tiles joined into one mosaic so an outline across a seam is read whole. Inside each Today outline shrunk by 0.8 m, and within 0.6 m of its edge, the share of ink is measured ([each outline's reading](../../data/islands/murano-1997.json)). The raster hatches buildings, which reads 15–50% inside; a single line crossing an outline reads under 8%, so an outline stands in 1997 only with at least 15% inside. The raster and the 2010 outlines sit up to about a metre apart, so the edge is not required. Of the 1,245 outlines, 1,065 stand, 78 the raster leaves blank (under 4% inside and 15% along the edge) are absent, and 102 in between, lines crossing outlines or unhatched structures, are disputed and held. The frames of 29 April 1994 and 31 August 1999 bracket the raster, but their records link no image and neither was checked, so presence is C. Buildings standing in 1994 and gone today are not traced: hatching found by machine on the raster outside today's outlines fell mostly on spot heights, lettering and bank lines.

## Land and water

- **Sacca San Mattia** is everything north of the San Mattia canal's centre line and of the water north of the Fondamenta San Giovanni dei Battuti. The fitted plan puts Murano's north shore of about 1880 within 30 m of that canal. It is water to 1913: the plan draws lagoon there, and the frame of October 1955 first shows a partly filled enclosure.
- **Sacca Serenella** is the made ground west of the Canale di Serenella; the water drawn over it, 13.8 ha, takes in the canals round it, where Insula gives about 10 ha of ground. It is water to 1913: it was begun between the World Wars.
- **Held.** The medieval San Mattia islet, which the woodcut draws north of Murano, until a historical fit places it; the iron lighthouse of 1912; and the churches, convents and palaces pulled down between 1806 and 1861, which are label points from texts and street names.

## Santi Maria e Donato

The c. 1160, c. 1200 and c. 1346 model joins the apse in [`early-donato.js`](../../../src/early-donato.js) to the body in [`murano-donato.js`](../../../src/murano-donato.js). Rahtgens (1903; [Getty copy](https://archive.org/details/sdonatozumuranou00raht), [Google copy](https://archive.org/details/sdonatozumurano00rahtgoog)) assigns the choir, nave and transept to one campaign in the first half of the twelfth century, with the choir in its second quarter (pp. 71–72, 96). He reads the pavement inscription as 1140 and takes it as the campaign's end (p. 96); the atlas dates the inscription to September 1141. That dates the building. It does not date the levels, which come from two later sets of drawings: Forcellini's survey of 1862, before the restoration, which Rahtgens reprints as copies (p. 13, note; figs. 3a–8a, pp. 14–20), and the restored church (figs. 3–9, pp. 15–21). Every early dimension is therefore inferred at C for c. 1160, c. 1200 and c. 1346.

**Body.** The early model takes the width, wall heights, ridges and transept in the table below, over a length of 37.6 m to the chapel fronts. The transept does not project beyond the aisles (p. 42). The model makes it 8.9 m deep on the outside, from 17.8 to 8.9 m behind the chapel fronts. Rahtgens prints 7.55 m for its clear width before the restoration (p. 43). The main ridge runs unbroken over the crossing at 17.1 m, and the transept ridge crosses it at 17 m. The early model omits the later annexes and keeps the walls behind the apse plain.

**Early apse.** The plan keeps the seven plinth faces Ruskin measured, which Rahtgens repeats (p. 61) and which the restoration made equal (p. 61, note). The levels are read off Forcellini's drawings of 1862 (figs. 5a–7a, pp. 17–19), in metres above the ground, and match the `early` levels in the code:

| Part | Level in the model |
| --- | --- |
| Plinth top | 0.21 m |
| Lower shafts; spring of the lower arches | 0.5 to 2.18 m; 2.43 m |
| Foot of the inlaid triangles; foot of the string course | 4.32 m; 4.62 m |
| Gallery floor | 5.65 m |
| Upper shafts; spring of the upper arches | 5.9 to 7.4 m; 7.7 m |
| Top of the cornice; roof foot above the raised course | 9.65 m; 10.1 m |
| Tip of the roof | 13.3 m |

One wall closes the niches and the gallery, 3.4 m in front of the chapel fronts at the middle bay and 0.95 m behind the plinth face. Its five middle faces come to 1.88–2.01 m, within 0.1 m of the 1.91–2.05 m Rahtgens measured on the old gallery wall (p. 61, note). The 0.45 m course between cornice and roof stood until the restoration, which took it down and did not rebuild it (p. 27).

**Apse roof and east walls.** The drawings of 1862 set the east end in two planes: the low walls of the side chapels, and the high choir gable behind them. The apse roof runs back over the chapel line to the high gable.

| Reading | Value | Basis |
| --- | --- | --- |
| Plinth in front of the low chapel wall | 4.35 m | Ruskin's seven faces, as modeled; the apse front on fig. 5a stands about 4.0–4.1 m out |
| Plinth in front of the high gable | 6.0–6.5 m | Figs. 5a and 7a |
| High gable behind the low chapel wall | 1.95 m, selected | Fig. 5a gives 1.8–2.0 m, depending on which line of the chapel wall is taken |
| Roof foot and tip | 10.1 m and 13.3 m | Fig. 7a gives about 10.1 m and 13.2 m |
| Pitch | about 26° | The slope drawn on fig. 7a; a rise of 3.2 m over the 4.55 m eaves projection and the 1.95 m setback gives the same |

The model follows these values: the chapel fronts are its zero line, and the high choir wall, the main gable and the tip of the roof stand 1.95 m behind them. Between the chapels, plain brick fills the 1.95 m from the chapel wall heads at 7.1 m up to the roof foot, and the roof runs back over it. That fill is inferred. The editions from 1500 keep both walls in one plane.

**Alternatives for the early apse.**

- One east wall at the chapel line, with the tip on it, would make the same 3.2 m rise over 4.55 m, a pitch of about 35°. Fig. 7a does not show that.
- The restored section (fig. 7, p. 19) has no raised course. Its roof starts at about 9.8 m and climbs at about 32°. It shows the nineteenth-century roof, so the early editions follow fig. 7a.
- The raised course may itself be later than the twelfth century. Without it the roof would start at the cornice, at 9.65 m.
- The levels used from 1500 (gallery floor 5 m, cornice 8.9 m, tip 10.3 m) are estimates from a photograph and are not used here.

**Limits for c. 1160.**

- Rahtgens prints no height for any of these parts of the church. The levels are scaled from drawings at 1:250, so they are readings and not his figures. On the Getty copy's page images the scale bars of pp. 17 and 19 give about 55 px a metre, and one drawn line is 2–4 px wide (0.04–0.07 m). Readings of the same edge on two figures differ by 0.1 m or more, so the second decimal is not evidence.
- The 1862 figures are copies of Forcellini's drawings (p. 13, note), not the drawings themselves. Fig. 5a had large window pairs pencilled in on the original (p. 22), so not every line on these drawings need record the standing church.
- The survey of 1862 records the church after the alterations that began in the 1690s (pp. 11–12). The restoration then rebuilt the nave, the transept's south front and west wall, and its north front from about 10 m up (p. 21). The levels of the restored church are not independent evidence for the twelfth century in those parts.
- The open timber roof belongs to the fourteenth or fifteenth century (p. 75), so the ridges and pitches of c. 1160 are inferred. No source read dates the apse roof. Rahtgens compares the raised course with an original one at Santa Fosca (p. 27) but does not date Murano's.
- The transept had early blind arches, windows and a zigzag frieze (pp. 22, 51), which the model leaves out.

From 1500 the church and the bell tower are two landmark models in [`murano-donato-editions.js`](../../../src/murano-donato-editions.js), each with its own evidence card. Their apse keeps the earlier estimates from Ponti's photograph, a gallery floor at 5 m, a cornice at 8.9 m and a roof tip at 10.3 m, and does not follow the readings of 1862 above. Their plans are the input's site clearances, which keep every island wall off the models in every edition, Today included ([island bake](islands-bake.md)).

| Measurement | Value | Source |
| --- | --- | --- |
| Width | 24.1 m | West elevation, Rahtgens fig. 4, 1:250; the 2010 survey outline measures 24.2 m |
| Aisle eaves, clerestory foot, clerestory eaves, gable apex | 7.1, 10, 14.3 and 17.1 m | Rahtgens fig. 4; Forcellini's elevation of 1862 (fig. 4a) agrees within 0.2 m |
| Transept | 8.9 m deep, eaves 14.2 m, ridge 17 m, across the church | Fig. 3a and the level top of its south arm on fig. 4 |
| South range of the sacristy and baptistery | 5.3 m deep lean-to, 9.5 m to 7.2 m, along the choir and transept | Forcellini's plan and transept section (figs. 3a and 8a) |
| Cappella Filomena (1838) | 4.2 × 6.1 m, eaves 8.1 m, hipped roof to 9.7 m | Fig. 4a and the plan |
| Bell tower | 45 m, 8.5 × 8.1 m, 8.5 m off the church's south-west corner and turned against it | Rahtgens p. 92; the 2010 outline; the 8.07 m belfry plan (fig. 99) |
| Bell tower top in 1500 | A 1.9 m balustrade flush with the shaft, sixteen balusters to a face; an octagonal drum 6.2 m across its flats, rising 1.8 m above the rail; an octagonal spire 9.2 m high, to 48.75 m | Rahtgens' sketch of the woodcut's tower top (p. 94), scaled at the belfry's 8.1 m width. He reads the top as octagonal or conical; the octagon is his reading |

The scale bars of figs. 4, 8 and 8a read 94 px a metre on the Internet Archive page images; the plan's axis agrees with the survey outline within about a metre. The tower's storey, belfry and cube levels are scaled from the type and only its total is measured. The item's PDF keeps Rahtgens' measured drawings of the tower whole on p. 93 (figs. 96–99 at 1:250, page 110 of the file), though the viewer's page images drop them, and the model has not yet used them. Read from fig. 96's ground line, the datum of the model's levels, the top of the belfry cornice stands at about 39.3 m against the model's 35.85 m, the eaves at about 44.2 m and the apex at about 46.0 m, and the pyramid roof rises about 1.8 m against the model's 5.4 m. Re-levelling the tower in every edition is an open question ([islands-murano-build-campanile-storeys](../../directory/gaps/islands-murano-build.json)).

| Edition | State | Church grades | Tower grades |
| --- | --- | --- | --- |
| 1500 | The church without annexes; the old baptistery to the west, pulled down in 1719, has no recorded form and is held. The tower with the balustrade, set-back drum and tall spire of Rahtgens' sketch of the woodcut. | C C C C C B | C C C B C B |
| c. 1729 | The south range of the sixteenth or seventeenth century; the tower's cube of about 1536 and pyramid roof | C C C C C C | C C C C C C |
| 1846 | Also the Cappella Filomena of 1838 | C C C C C C | C C C C C C |
| c. 1863 | Forcellini's survey of 1862, the church closed and shored since 1858 | C C A A C A | C C C C C C |
| c. 1886 | Restored: the south side cleared. The sacristy and baptistery chapel built on the north side stand as ordinary buildings. | C C C C C C | C C C C C C |
| 1913, 1997, Today | Restored | C C C C C C | C C C C C C |

No attribute of the site is D. The height and roof form of the church are A only in c. 1863: Forcellini measured them in 1862, and the church stood closed and unchanged between the emergency works of 1858 and the works let in 1866, so his survey is the state of that edition. Those grades rest on the body: the apse of that edition still stands at the lower estimated levels. Rahtgens' survey of about 1903 falls in no edition, so it carries to c. 1886, 1913, 1997 and Today at C. The roof covering is not named by any source read and is drawn as tile, from type, which the appearance grades C. Naya's photograph of the 1880s shows only the restored apse, so in c. 1886 the apse's form and its brick and marble are B, while the other fronts rest on Ruskin's and Rahtgens' descriptions and the colours and covering are inferred; the appearance as a whole is C. The clock fitted in the tower in 1673 is not drawn from c. 1729: no source read gives its position or size. The side walls take the restored windows only from c. 1886; before the restoration no measured drawing places their openings, so they are drawn plain.

## The lighthouse

The Istrian-stone lighthouse of 1934–1936 stands from 1997 as a small model of its own on the round 5.8 m outline of the 2010 survey, 35 m high, with the black bands near its top and the glass lantern Italian Wikipedia describes; its card grades everything C. The Today stock drew it as a 2.76 m pavilion, the small-building median of the island stock, and gives way to it through its site clearance. The iron tower of 1912 stood inland of it on a site no source places, so it is held.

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
| Review round 1: block groups in the island engine, with tests and documentation | 0.15 |
| Review round 1: Murano on block groups and dated buildings, the 1997 hatch test, the lost-building attempt and the lighthouse | 0.4 |
| Review round 1: Donato's windows and card, the reader copy, bake, tests and screenshots | 0.35 |
| Typological row units for block groups, with the edition merge, bake, tests and screenshots | 0.7 |
| Review round 2: the frontage fallback, the wording of the row dimensions, bake, tests and a screenshot | 0.3 |
| Wave 5 review: the 1500 bell tower top from Rahtgens' sketch, the cards' sources and notes, tests and a close view | 1.3 |
| **All of Murano, 1500 to 1997 with its detailed site** | **8.35** |

## Rebuild

```sh
uv run --python 3.13 --with 'shapely==2.2.0' --with numpy --with scipy --with pillow --with rasterio --with mapbox-vector-tile python scripts/island-murano.py
```

The script caches the plan photograph and the four CTR tiles under `.cache/island-murano/`, rewrites the built extents, removed outlines, water and site clearances of the dated input, and keeps its grades, notes, sources, storey rules and landmark states. Then bake as in [Rebuilding the dated geography](city-geography.md). The bake also writes the inputs without their geometry to [`reader-inputs.json`](../../data/islands/reader-inputs.json), which the reader's coverage rows and surface revisions read: the startup script carries the surface revisions, and Murano's built extents alone would take it past its 1 MB budget.

## Open

Recorded in [the build's gap file](../../directory/gaps/islands-murano-build.json).

- Find a plan of Murano from the sixteenth century: the woodcut cannot be fitted at block scale ([above](#the-woodcut-fit)), so 1500 draws no district lost between 1806 and 1861.
- Read Denaix's plan of Murano of 1809–1811 ([sheet 15](https://phaidra.unipd.it/detail/o:329317)), the dated plan closest to c. 1729, as Burano's sheet is read ([register](../registers/islands-burano-torcello.md#denaixs-survey-of-18091811)).
- Find the plan's holder's copy, which would raise 1846–1913 to B; read the Austrian sheets once the archive confirms the island clearance.
- Check the 1997 outlines against the frames of 1994 and 1999 one by one.
- Measure the bell tower's storeys on an uncut copy of Rahtgens' figs. 96–97.
- Date the paving of Murano's campi and fondamente; until then the ground before Today is bare.
