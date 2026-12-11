# Ordinary bridges in 1500

The 1500 edition draws an ordinary bridge only where Jacopo de’ Barbari’s woodcut of 1500 shows one. Each bridge is drawn on the outline of the present-day bridge at that crossing, from the basemap’s OpenFreeMap extract. The crossings drawn as landmarks (the timber Rialto, the Guglie crossing and the San Lorenzo bridge) stay out of this layer. The area files draw 35 bridges and hold 208 VPC entries, each with its reason. Per-district readings add to them. [Cleveland impression](https://www.clevelandart.org/art/1949.565) · [Data](../../data/period-city/bridges-1500/) · [Loader](../../../src/bridges-1500.js)

## Method

**Reading list.** The Venice Project Center traced 249 bridges on its own scan of the woodcut. 74 entries carry a name, including 5 duplicates and 2 landmark crossings, and 175 are numbered (K1, K2 …) with only a position on their scan. Their data is CC0. We use it as a reading list only. Every bridge is confirmed on our print before it is drawn, and no VPC name is taken without checking it. [VPC items, pinned](https://raw.githubusercontent.com/veniceprojectcenter/VPC_Cartography/319cba7b883454ee3f07c32db59cd1264f27d479/data/items.csv) · [VPC placements, pinned](https://raw.githubusercontent.com/veniceprojectcenter/VPC_Cartography/319cba7b883454ee3f07c32db59cd1264f27d479/data/placements.csv)

**Finding a VPC bridge on our print.** The VPC stores positions on its scan as Web-Mercator longitude and latitude of an image. A scratch transfer takes u = longitude and v = ln(tan(π/4 + latitude/2)) and fits an affine to our proof pixels on 11 shared landmarks (the 3,400 × 1,637 proof of the [control records](../../data/woodcut-controls.json)). The median residual is 18 proof pixels. On the VPC’s de’ Barbari map, San Giorgio, San Nicolò dei Mendicoli, Santi Giovanni e Paolo and Sant’Elena are items 106, 2436, 111 and the Convento di S. Elena. The lower item numbers for these churches belong to the VPC’s later maps. The transfer is not committed: the woodcut-labels work owns the committed version.

The transfer is good around the basin and Rialto and poor in the northern sheets. Our proof shows the joins between the woodcut’s six sheets, for example near proof x ≈ 1,103 and y ≈ 818 in San Marco, and the sheets sit differently in the two scans. In northern Cannaregio the transferred VPC positions fall on roofs 20–50 px from any canal.

**Reading the print.** Each candidate is read on the level-13 tiles of `public/prints/1500-v1`, enlarged 1.5–2.4 times. A bridge is recorded only where an arch or a deck is drawn across a canal. The record keeps the proof pixel read, the material (timber, stone or unclear), the profile (flat, ramped or arched) and the parapets.

**Identifying the present-day bridge.** A woodcut position never places a bridge: a local fit to the real world errs by a median 120 m. Each bridge is identified by its name or by what surrounds it on the print, such as a labelled church, a campo or the canal it crosses. The record then names the basemap feature (source `venice`, layer `transportation`, class `bridge`), whose numeric id is stable within the extract.

**Grades.**

| Attribute | Grade | Reasoning |
| --- | --- | --- |
| Position | C | The present-day outline at the crossing the woodcut shows. The woodcut is not to scale, so the landings of 1500 are assumed unchanged. |
| Footprint | C | The present-day outline is carried back. The woodcut gives neither span nor width. |
| Height | C | The deck follows the profile the print shows (flat, ramped or arched), but the print gives no measurement, so the rise is illustrative. |
| Roof | N | A bridge has no roof. |
| Material | B or C | B where the print shows the material: masonry arches with stepped approaches, or a thin flat deck read as timber. C where it shows an arch but not its material. Those are drawn as timber without steps, because the first bridges were timber on piles without steps and arched stone bridges were begun only in 1486. [Malgarotto, *Il Gazzettino*, 1923, via Conoscere Venezia](https://www.conoscerevenezia.it/?p=44140) · [Dorigo on early bridges](https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/) |
| Colour | C | The woodcut is black and white and grades no colour. The timber or Istrian-stone tone is inferred from the material. |
| Date | B | The woodcut draws the bridge standing in 1500. |

**Drawing.** `src/city-style.js` adds the `city-1500-bridges` fill layer in 1500 only, filtered to the recorded feature ids, in a timber colour or Istrian stone. From zoom 15 `src/ground-relief.js` raises each deck along the footpath that the basemap draws over it. Stone bridges are drawn as in Today: straight flights of even steps up to a level landing, standing on a brick arch with a stone ring between the shores. Timber bridges rise smoothly with no risers, 0.25 m when flat, 0.4–1 m when ramped and the stone rise (0.8–2.4 m) when arched, over a thin fascia, on pairs of posts at most 3 m apart over the water. Parapets follow the print: a stone wall where it draws walls, a rail on posts where it draws rails, and none where it draws none or leaves them unclear. The rises, arches, posts and parapet sizes are illustrative.

**Water.** `test/bridges-1500.test.js` checks that no recorded bridge sits on a canal cut after 1500 (the `canal-cut` events in [the event list](../../data/period-city/events.json)) or on ground that the 1500 map draws over today’s water. A bridge the print shows over a canal filled since 1500 has no present-day outline. It is recorded as a hold with reason `no-present-outline`. Six are held so: five arches on the Rio Terà de San Polo and one at the mouth of the Rio de Sant’Agnese.

## Fields

The area files hold basemap feature ids and outline centres derived from OpenStreetMap, so they are under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © OpenStreetMap contributors. Our readings and grades are released with them under the same licence.

Each area file holds `bridges` and `holds`.

- **Bridge.** `id`, `name`, `features` (basemap feature ids), `lonLat` (the centre of the present-day outline), `vpc` (VPC item id), `pixel` (proof pixel read on our print), `print` (`material`, `profile`, `parapets`), `reading` (what the print shows and how the bridge was identified, in English and Italian), `confidence` (`high` or `medium`), and `grades` for position, footprint, height, roof, material, colour and date, each with its reasoning in both languages.
- **Hold.** `id`, `name`, `vpc`, `pixel` with `pixelSource` (`vpc` for the transferred VPC position, `read` for our reading), `reason`, `note` in both languages, and `candidates`: basemap features whose name matches, given only where one present-day bridge carries the name near the rough position. A candidate is a hint for the next reader, not an identification.

Holds without a candidate are filed in the area of the nearest bridge on the print whose present-day area is known, so a later reader may move them.

## Counts

| Area | Drawn | Held | Held by reason |
| --- | ---: | ---: | --- |
| Cannaregio | 6 | 53 | 36 not confirmed, 5 ambiguous, 5 VPC misidentifications, 5 duplicates, 1 not a bridge, 1 landmark |
| Castello | 18 | 34 | 24 not confirmed, 7 ambiguous, 2 not a bridge, 1 landmark |
| Dorsoduro | 1 | 35 | 24 not confirmed, 9 ambiguous, 1 no present outline, 1 not a bridge |
| Giudecca | 0 | 2 | 2 ambiguous |
| San Marco | 7 | 32 | 17 not confirmed, 11 ambiguous, 3 duplicates, 1 not a bridge |
| San Polo | 2 | 38 | 22 not confirmed, 5 ambiguous, 5 no present outline, 3 duplicates, 2 not a bridge, 1 landmark |
| Santa Croce | 1 | 14 | 14 not confirmed |
| **Total** | **35** | **208** | |

All 74 named VPC entries are recorded: 15 drawn and 59 held. Of the 175 numbered entries, 169 have been read: 20 are drawn and 149 held. The other six are K1 on Burano, outside the seven areas, and five in Santa Croce (K2, K13, K199, K200, K201) that fall on walls and roofs. The readings used the museum’s full-resolution scan and transfers fitted locally on labelled churches and towers in each area.

### Drawn

| Bridge | Area | VPC | Proof pixel | Print | Confidence |
| --- | --- | --- | --- | --- | --- |
| Ponte della Paglia | San Marco | 2384 | 1520, 978 | stone arch | high |
| Ponte de la Zecca | San Marco | -KFy6Jqf_zPETp-m2eZG | 1255, 990 | stone arch | high |
| Ponte alla bocca ovest del rio dei Giardinetti | San Marco | 2356 (K214) | 1121, 983 | arch with rails | high |
| Ponte San Moisè | San Marco | 474 | 1009, 917 | timber, gently ramped | high |
| Ponte Manin | San Marco | 467 | 1188, 688 | arch | medium |
| Ponte del Lovo | San Marco | 468 | 1197, 721 | arch | medium |
| Ponte Cavallo | Castello | 465 | 1556, 662 | arch | medium |
| Ponte dei Tre Archi | Cannaregio | 2291 | 607, 340 | timber deck on posts, ramped | high |
| Ponte Storto | Cannaregio | 185 | 909, 433 | arch | high |
| Ponte de l’Anconeta | Cannaregio | 190 | 920, 412 | arch | high |
| Ponte de Sant’Alvise | Cannaregio | 150 | 995, 342 | arch | medium |
| Ponte Madonna dell’Orto | Cannaregio | 183 | 1134, 396 | arch | medium |
| Ponte San Canzian | Cannaregio | 189 | 1390, 563 | arch | medium |
| Ponte Bembo | Santa Croce | 2294 (K152) | 808, 464 | arch | medium |
| Ponte de Sant’Antonio | Castello | 456 | 1386, 679 | arch | medium |
| Ponte de la Fava | Castello | 464 | 1361, 710 | arch | medium |
| Ponte del Mondo Novo | Castello | 2375 (K233) | 1525, 762 | timber deck | medium |
| Ponte de le Bande | Castello | 2377 (K235) | 1535, 784 | arch | medium |
| Ponte de San Provolo | Castello | 2385 (K243) | 1642, 921 | arch with rails | medium |
| Ponte de San Severo | Castello | 2393 (K251) | 1715, 873 | timber deck with rails | high |
| Ponte del Vin | Castello | 2395 (K253) | 1668, 980 | arch | high |
| Ponte Lion | Castello | 2399 (K257) | 1822, 881 | timber deck with rails | medium |
| Ponte dei Greci | Castello | 2400 (K258) | 1832, 906 | timber deck with rails | medium |
| Ponte de la Pietà | Castello | 2401 (K259) | 1861, 991 | arch | high |
| Ponte del Sepolcro | Castello | 2402 (K260) | 1968, 1004 | arch | high |
| Ponte drio la Pietà | Castello | 2403 (K261) | 1963, 963 | arch | medium |
| Ponte de Sant’Antonin | Castello | 2404 (K262) | 1950, 907 | arch | medium |
| Ponte al campo Santa Giustina | Castello | 2405 (K263) | 1917, 750 | timber deck | medium |
| Ponte de Santa Giustina | Castello | 2406 (K264) | 1917, 732 | timber deck | medium |
| Ponte de la Ca’ di Dio | Castello | 2413 (K271) | 2226, 1042 | timber deck with rails | high |
| Ponte San Pietro | Castello | 2421 (K279) | 2847, 945 | long timber deck on piles, ramped, with rails | high |
| Ponte di campo San Maurizio | San Marco | 2306 (K164) | 770, 773 | arch | medium |
| Ponte dei Frari | San Polo | 2287 (K132) | 722, 600 | arch with rails | high |
| Ponte San Polo | San Polo | 2302 | 843, 638 | arch | medium |
| Ponte Foscari | Dorsoduro | 2279 (K124) | 540, 684 | arch | medium |

Medium confidence means the print clearly draws the bridge and the identification is probable. The arch read as the Ponte dei Barcaroli is held as ambiguous: the Ponte de Piscina, 35 m further south on the same canal, is an equal reading.

The basemap gives two drawn crossings no name: they are recorded as the Ponte al campo Santa Giustina and the Ponte di campo San Maurizio, after the campo each one lands in.

### VPC misidentifications

- **188 Ponte Molin della Stazione Marittima** is placed in Cannaregio near Santa Caterina. The only present-day Ponte Molin is at the Stazione Marittima, about 1.6 km away.
- **156 Ponte Loredan** has no present-day namesake. The basemap match is a campiello. VPC gives the same polygon a second name, **158 Ponte de la Malvasia**, whose present-day namesake is near San Zulian, about 1 km away.
- **151 Ponte del Forno** shares one polygon with two entries for the Ponte de Sant’Alvise (150, 159). The present-day Ponte del Forno is 158 m from that bridge, so one polygon cannot be both.
- **167 Ponte de la Sacca de la Misericordia** is placed on the arch in front of the Madonna dell’Orto, recorded under item 183. The present-day Ponte de la Sacca is at the Sacca della Misericordia, about 170 m east.

180 Ponte Widmann, listed here at first, falls on the canal north of the Miracoli once the sheet is registered locally. It is now held as not confirmed.

### Other holds

- **Duplicates.** 159 repeats 150, 184 and 187 repeat 173, 179 repeats 175, and 459 repeats 461. K163 and K165 repeat K164, and K240 repeats K239. K181, K183 and K186 repeat arches on the Campo San Polo row.
- **Landmarks.** 108 Ponte di Rialto and 181 Ponte delle Guglie. The Guglie polygon falls on the bell tower of San Geremia. K254 is the San Lorenzo crossing, which the 1500 edition also draws as a landmark.
- **Ambiguous.** 472 Ponte de la Cortesia: the print draws one arch on the Rio de San Luca beside the church it labels S. Paterniano, and the present-day Ponte di San Paternian and Ponte de la Cortesia are 17 m apart. K237: an arch at proof pixel (1444, 784) north of the Basilica, which cannot be matched to one present-day crossing. In Cannaregio, 169 Ponte dei Lustraferi and 178 Ponte de l’Aseo trace one arch that either present-day bridge fits; 175 Ponte Sant’Antonio fits the Ponte Sant’Antonio or the Ponte Correr; and 458 Ponte de la Erbe and 461 Ponte del Cristo trace one arch that either fits. In Castello and San Marco, the arches at San Zaninovo (K245), two on the Rio de San Martin (K266, K267), near San Daniele (K280), and on the Rielo (K281) each fit more than one present-day crossing. K276, an arch west of San Domenico, is either today’s Ponte Nuovo on the Rio de Sant’Anna or a crossing of the canal of Castello filled in 1807–09 as Via Eugenia, today’s Via Garibaldi, which has no present outline. So do K191 on the canal towards Santo Stefano, 469 Ponte de le Pignate south of the Lovo, the two decks behind San Marco (K239, K241), the arches south of San Maurizio (476, 477) and those around Santa Maria Zobenigo (K128, K129, K167). On the Giudecca, the arch at proof pixel (678, 1430), first drawn as the Ponte de la Croce, is now held: Levi and the bell-tower readings take the spired tower beside it, under the inscription S +, for Santa Croce’s, while the Giudecca frontage study names the crossing there the Sant’Eufemia crossing and the 1500 Sant’Eufemia bell-tower model takes the spire for Sant’Eufemia’s. The two candidate bridges are about 800 m apart. The long timber deck further west (K5) is held with it: the print draws no canal between the two, so K5 is the Ponte di San Biagio on the Sant’Eufemia reading and the Ponte Longo on the Santa Croce reading. In San Polo and Dorsoduro, 14 VPC entries are held as ambiguous: the arch or deck each one marks fits two to four present-day crossings, or none closely enough to name, as at K177 by San Boldo, K211 by San Cassiano and K118 by San Pantalon. K127 is a flat deck, and K121 and K122 may be two faces of one bridge.
- **Not a bridge.** K215 falls on the façade of the Terranova granaries. The print draws one bridge on that canal, K214. K207 falls on an arched roof beside the church the woodcut labels Servi, with windows drawn beneath it. K269 and K270 fall on the railing of the quay beside the Ca’ di Dio; the print draws one crossing there, at the canal mouth. K176 falls on the bell tower of San Boldo, K224 on a curved wall at Sant’Aponal and K7 on the roof of the Gesuati.
- **No present outline.** Five small arches with railings over a narrow canal along the curved east side of Campo San Polo (K180, K182, K184, K185 and K187). The canal, the Rio Terà de San Polo, is filled today and the event list does not yet date its filling. K8 is the arch at the mouth of the Rio de Sant’Agnese on the Zattere, filled in 1863–65.
- **Not confirmed.** The rest. Most fall on roofs or on a sheet join, and the VPC polygons near the Mercerie and Santa Maria Nova are 10–40 px from any drawn crossing. Two VPC polygons carry the one present-day Ponte dei Gesuiti (162, 172).

## Adding bridges in a per-district PR

1. Take the area’s holds and the VPC numbered entries that fall in it. Read them on the museum’s full-resolution TIFF, four times the shipped level 13, where the small bridges of northern Cannaregio should be legible. [Source TIFF](https://openaccess-cdn.clevelandart.org/1949.565/1949.565_full.tif)
2. Register the area’s sheet locally first: a few labelled churches in the same sheet give a much closer transfer than the citywide fit.
3. For each bridge confirmed on the print, identify the present-day crossing by name or surroundings, then move the record from `holds` to `bridges` in the area’s file with its feature id, `lonLat`, the proof pixel read and the seven attribute grades (position, footprint, height, roof, material, colour and date), each with its reasoning in English and Italian.
4. Record a bridge over a canal filled since 1500 as a hold with reason `no-present-outline`. Never draw a bridge on a canal cut after 1500.
5. Run `node --test test/bridges-1500.test.js`. The test checks the fields, the basemap feature and position, the layer filter, the canal cuts and the landmark crossings. The change needs no re-bake: the bake does not read these files.
