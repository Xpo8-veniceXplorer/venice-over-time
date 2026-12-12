# Wellheads and the flagstaff in 1500

The 1500 edition stands a wellhead or a flagstaff in a campo only where Jacopo de’ Barbari’s woodcut of 1500 shows one. The Venice Project Center traced 22 wellheads and one flagstaff on the print. Each was read on the museum’s full-resolution scan, and 15 wellheads and the flagstaff are drawn. Each one stands on open ground in its present-day campo, as an Istrian stone wellhead on a step or a timber mast on a stone pedestal. The other six tracings are held with the reason. c. 1600 keeps all sixteen with their date at C ([c. 1600](period-city-1600.md#wellheads-and-the-flagstaff)), and c. 1729 to c. 1886 keep the wellheads that still stand on their open ground ([later editions](#later-editions)). 1913 and later draw none. [Cleveland impression](https://www.clevelandart.org/art/1949.565) · [Data](../../data/period-city/campo-fixtures-1500.json) · [Meshes](../../../src/campo-fixtures-1500.js) · [Card](../../../src/campo-fixture-evidence.js)

## Method

**Reading list.** The Venice Project Center’s de’ Barbari layer holds 22 wellhead tracings and one tracing named the San Luca flagstaff pedestal. Their data is CC0. [Names on the woodcut](woodcut-labels.md) moves each tracing onto our print, sheet by sheet, but states that the positions describe the print and never place anything in the city. They are used here only to find each feature on the print. [VPC placements, pinned](https://raw.githubusercontent.com/veniceprojectcenter/VPC_Cartography/319cba7b883454ee3f07c32db59cd1264f27d479/data/placements.csv)

**Reading the print.** The web derivative is too coarse for a wellhead, which is two or three proof pixels across. Each label was read on the museum’s 31,686 × 15,253 TIFF, checked against the SHA-256 in [the print release](woodcut-1500.md), on crops 30 and 16 proof pixels either side of the label with a 10-pixel grid. A wellhead counts only where the print draws a small block with a dark mouth in open ground. Several stand on raised paved platforms with drain grates beside them, the catchment of the cistern below. The record keeps the proof pixel read. It lies within 11 pixels of the transferred label, and 17 for the flagstaff, whose tracing marks the banner rather than the pedestal. [Full-resolution scan](https://openaccess-cdn.clevelandart.org/1949.565/1949.565_full.tif)

**Placing it in the city.** The woodcut is not to scale. Each fixture is identified by its campo, named by the church inscriptions beside it, and placed in the present-day campo in one of three ways. The coordinates come from OpenStreetMap, queried through Overpass on 11 December 2026. [OpenStreetMap](https://www.openstreetmap.org/copyright)

| Placement | Fixtures | How |
| --- | ---: | --- |
| Present-day wellhead | 4 | OpenStreetMap maps a wellhead in the same part of the campo: two in Campo Santa Margherita, one each in San Provolo and Santa Maria Mater Domini. San Provolo’s moves 0.8 m west so that its step clears the 1500 wall. |
| Campo centre | 4 | No present-day wellhead is mapped. The print draws the fixture in the middle of the campo, so it stands at the centre of the campo’s outline: San Gallo, San Geremia, Sant’Aponal and the San Luca flagstaff. |
| Offset on the print | 8 | No present-day wellhead is mapped, and the campo holds more than one fixture or the print places it off-centre. The offset on the print from the church, or for Santa Giustina from Ponte al campo Santa Giustina, is converted to metres at about 1.07 proof pixels per metre across the view and 0.66 up it, rotated to the print’s bearing of 347°, the scales of [the print release](woodcut-1500.md). A point that fell inside a 1500 wall moves to the nearest open ground in the same part of the campo. |

OpenStreetMap maps only 87 wells across the historic centre and the Giudecca, against the more than 600 wellheads that survive, so most campi have none mapped.

**Grades.**

| Attribute | Grade | Reasoning |
| --- | --- | --- |
| Position | C | The present-day wellhead, campo centre or converted offset, as above. The woodcut is not to scale. |
| Footprint | C | Too small on the print to measure. A wellhead is 1.2 m square on a 2.4 m step. The flagstaff pedestal is 1.3 m square. |
| Height | C | The wellhead stands 1 m above a 0.2 m step. On the print the mast rises about one and a half times as high as the eaves beside it, so it reaches 18 m on a 1.8 m pedestal. |
| Roof | N | Neither has a roof. |
| Appearance | C | The black-and-white print shows the form, not the material. The Gothic capital form in Istrian stone was the most common form of public wellhead. The mast is plain timber and the banner is left out. |
| Date | B | The woodcut draws each one standing in 1500. |

Public cistern wells were rainwater cisterns under a raised, paved catchment, entered through one or two Istrian stone steps. The Great Council ordered fifty in 1322 and thirty more in 1424, and the city counted about 180 public wells in 1858. [Pozzo veneziano, Wikipedia](https://it.wikipedia.org/w/index.php?title=Pozzo_(Venezia)&oldid=152614282)

The flagstaff of Campo San Luca recalls the conspiracy of 1310. Volunteers of the Scuola Grande della Carità and the painters’ guild routed the conspirators in this campo, and the Republic let both fly their emblems beside the banner of Saint Mark there. The woodcut shows a tall mast flying a banner over a pedestal. The pedestal in the campo today carries the emblems of the Carità and the painters and is a later replacement. [Tiepolo conspiracy, Wikipedia](https://en.wikipedia.org/w/index.php?title=Tiepolo_conspiracy&oldid=1387411901) · [Images of Venice](https://imagesofvenice.com/evidence-of-the-1310-conspiracy/)

**Drawing.** `src/campo-fixtures-1500.js` adds one instanced mesh for the wellheads, one for the pedestal and one for the mast to the 1500 scene, at ground level. Each instance names its record, so a click opens its card with the reading, the six grades and the sources. `test/campo-fixtures-1500.test.js` checks that every tracing is drawn or held once and that each footprint stands clear of every 1500 wall in the baked tiles.

## Fields

The data file holds `sources`, `forms` (the dimensions and the grades each form shares), `placements` (the position grade of each way of placing), `fixtures` and `holds`. Coordinates come from OpenStreetMap, so the file is under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © OpenStreetMap contributors.

- **Fixture.** `id`, `kind` (`wellhead` or `flagstaff`), `name`, `vpc` (VPC item id), `alsoVpc` (a second tracing of the same wellhead), `code` (VPC’s wellhead code, where it has one), `pixel` (proof pixel read on our print), `coordinate`, `placement`, `osm` (the OpenStreetMap node of a present-day wellhead), `reading` (what the print shows and how the fixture was placed, in English and Italian) and `confidence`.
- **Hold.** `id`, `name`, `vpc`, `code`, `pixel` with `pixelSource` `vpc` (the transferred label), `reason` and `note`.

## Counts

| Campo | Drawn | Proof pixel | Placement | Confidence |
| --- | ---: | --- | --- | --- |
| San Gallo | 1 | 1211, 861 | campo centre | high |
| San Fantin | 2 | 907, 851 · 918, 864 | offset | high · medium |
| San Geremia | 1 | 694, 403 | campo centre | high |
| San Provolo | 1 | 1682, 914 | present-day wellhead | medium |
| Santa Giustina | 1 | 1961, 750 | offset | medium |
| Santa Margherita | 2 | 496, 686 · 485, 701 | present-day wellheads | high |
| Santa Maria Formosa | 3 | 1600, 777 · 1581, 752 · 1566, 735 | offset | high |
| Santi Apostoli | 1 | 1303, 551 | offset | high |
| San Giacomo dall’Orio | 1 | 860, 503 | offset | high |
| Sant’Aponal | 1 | 1048, 637 | campo centre | high |
| Santa Maria Mater Domini | 1 | 1007, 553 | present-day wellhead | medium |
| San Luca, flagstaff | 1 | 1126, 756 | campo centre | high |

Held:

- **Not confirmed.** Campo dei Do Pozzi, whose tracing falls on a roof edge. A second San Fantin tracing on the church roof. The Ghetto, whose tracing falls on the inner façade of the ring of houses. Corte de le Gorne, where a tall narrow shape by the Arsenale wall could be a post, a shrine or a wellhead with an iron frame.
- **Not a wellhead.** Madonna dell’Orto, whose tracing falls on the arch the 1500 bridges record as Ponte Madonna dell’Orto.
- **No present-day position.** Santa Lucia. The print draws a clear wellhead before the church, but the church and campo were demolished for the railway station from 1861.

The two VPC tracings at Santa Giustina, items 732 and 499, mark the same wellhead, so one fixture records both.

## Later editions

c. 1729, 1846, c. 1863 and c. 1886 keep the wellheads of c. 1600, so that the [people at work](people-at-work.md) can draw water at them ([decision](../../data/period-city/campo-fixtures-later.json)). A wellhead is kept in an edition where its whole step stays clear of that edition’s walls in the baked tiles. c. 1729 keeps all fifteen. From 1846 the buildings cover the southern wellhead of Campo San Fantin, on the side where the Teatro La Fenice was built in 1792, so 1846, c. 1863 and c. 1886 keep fourteen and hold that one. The flagstaff is not carried past c. 1600.

Position, footprint, height and appearance keep their 1500 grades, all C. The date is C in each edition, because no dated view or survey of that edition has been read for any of them. The public cistern wells stayed in use throughout: the city counted about 180 public wells in 1858, and from February 1884 the new aqueduct’s water was let into the wells and fountains before the aqueduct opened on 23 June 1884. [VeneziaToday, 2024](https://www.veneziatoday.it/attualita/acquedotto-venezia-140-anni.html)

1913 and later draw no wellheads. Many still stand in the campi, but no source read says which public wells were still in use once the aqueduct supplied the city, so none is carried.

## Limits

- Positions inside a campo are approximate. Where no present-day wellhead is mapped, the campo centre or the converted offset can be several metres off.
- The wellhead form, size and stone are one type for all. The print shows neither carving nor material, and several wellheads of 1500 have since been replaced or moved.
- The print shows more wellheads than VPC traced. One stands on a platform east of the San Luca mast. They are not drawn until they are read and placed.
- Courtyard wellheads and the Piazza’s standards are out of scope. The later editions carry the woodcut’s wellheads forward and add none, so a wellhead dug after 1500 is missing until a dated view or survey places it.
