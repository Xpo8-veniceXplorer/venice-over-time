# 1500 · Boats and ships

The 1500 edition puts boats and ships on its water: small boats moored along the banks and others under way, placed by rule, the boats under way rowed or sailed along their routes, and 82 larger vessels placed one by one where Jacopo de’ Barbari’s woodcut draws them, in the basin of San Marco, off the Riva degli Schiavoni and Castello, and in the Arsenale. This note gives the sources read, the vessel types and their sizes, their speeds and crews under way, how the densities were counted and how each berth was placed. The record is [`research/data/boats/1500.json`](../../data/boats/1500.json); the [method note](boats-method.md) explains how the placement script and the renderer use it.

## Sources read

| Source | What it shows | Used for |
| --- | --- | --- |
| Jacopo de’ Barbari, *View of Venice*, 1500, read on the atlas’s level-13 tiles (8,192 × 3,943 px). [Cleveland Museum of Art](https://www.clevelandart.org/art/1949.565) | Some 80–100 sizeable vessels in the basin of San Marco, along the Riva degli Schiavoni and off Castello; galleys and the Bucintoro in the Arsenale; cargo boats with cabins at the Molo and Rialto; gondolas and rowing boats under way on the Grand Canal and the open water. | Types, counts, positions, form. Never colour. |
| Vittore Carpaccio, *Miracle of the Relic of the Cross at the Ponte di Rialto*, c. 1494–1496, Gallerie dell’Accademia. [Commons file in the directory](https://commons.wikimedia.org/wiki/File:Accademia_-_Miracle_of_the_Holy_Cross_at_Rialto_by_Vittore_Carpaccio.jpg) · [Yorck Project reproduction](https://commons.wikimedia.org/wiki/File:Vittore_Carpaccio_-_The_Miracle_of_the_Relic_of_the_Cross_at_the_Ponte_di_Rialto_-_Gallerie_dell'Accademia_Venice.jpg) | Gondolas with low, nearly symmetrical, dark pitched hulls; the felze as an arched frame under a dark cover, on about half of them; oarsmen rowing standing from the stern; boats packed along the bank below the timber bridge. | Gondola form and colour, the dark pitch of small boats, a dense landing. |
| Vittore Carpaccio, *Meeting of the Betrothed and Departure of the Pilgrims*, Saint Ursula cycle, 1495, Gallerie dell’Accademia. [Commons file](https://commons.wikimedia.org/wiki/File:Accademia_-_Incontro_e_partenza_dei_fidanzati_-_Vittore_Carpaccio.jpg) | A three-masted round ship at anchor, others behind, and a ship careened on its side: dark brown hulls, paler castles, brown masts. Penzo cites the same canvas for its round ships. [Penzo, navi grosse](https://www.veniceboats.com/it-flotta-navi-navi-grosse.htm) | Colour of the round ships, and by inference of the galleys and lateen ships. |
| *The Book of Michael of Rhodes*, 1434, Museo Galileo project site. [Galleys](https://brunelleschi.imss.fi.it/michaelofrhodes/ships_galleys.html) · [Sailing ships](https://brunelleschi.imss.fi.it/michaelofrhodes/ships_sailing.html) · [Sails](https://brunelleschi.imss.fi.it/michaelofrhodes/ships_sails.html) | Galley of Flanders 23 paces 3.5 feet × 17.5 feet × 7 feet 10 inches (36.9 × 6.12 × 2.74 m); galley of Romania 36.72 m long, its breadth not given; the light galley’s dimension pages lost. *Nave latina* 12 paces × 24 feet × 9.5 feet (18.61 × 8.41 × 3.33 m), two lateen masts, the foremast three times the breadth. *Nave quadra* 13 paces × 27 feet × 14 feet (20.16 × 9.46 × 4.90 m), square main and lateen mizzen. Each galley carries two lateen masts; his drawing of the galley of Flanders shows a yard almost as long as the ship. | Hull sizes of the great galley, the lateen ship and the round ship, and the mast rule. |
| Gilberto Penzo, the wrecks of San Marco in Boccalama. [veniceboats.com](https://www.veniceboats.com/it-flotta-archeologia-boccalama.htm) | A 14th-century galley 38 m long and 5 m wide, with a graffito of oars in threes, and a flat-bottomed rascona 23.6 × 6 m. | The light galley’s size; the proportion of the cargo boat. |
| Gilberto Penzo, Venetian oared ships. [veniceboats.com](https://www.veniceboats.com/it-flotta-navi-navi-sottili.htm) | Theodoro de Nicolò’s manuscript of the mid-16th century: light galley 122 feet (42.42 m) over the posts, 5.04 m wide, 1.73 m deep; great galley 138 feet (47.98 m), 7.91 m wide, 3.12 m deep. | The later bracket of the galley sizes. |
| Gilberto Penzo, Venetian parade boats. [veniceboats.com](https://www.veniceboats.com/it-flotta-barche-e-navi-da-parata.htm) | A Bucintoro built in 1449 under Doge Francesco Foscari, larger than its predecessor, replaced in 1526, then 1606 and 1728; a detail of the woodcut captioned as the 15th-century Bucintoro; the last hull 100 feet (34.8 m) on the keel and 21 feet (7.30 m) wide, every hull with two decks. | The Bucintoro’s identity, date and size. |
| Gilberto Penzo, models of Venetian work boats. [veniceboats.com](https://www.veniceboats.com/it-modelli-barche-lavoro.htm) | A sandolo model 80 cm long at 1:10, so 8 m. | The rowing boat’s length. |
| Italian Wikipedia, *Bucintoro*. [Revision 152308675](https://it.wikipedia.org/w/index.php?title=Bucintoro&oldid=152308675) | The Bucintoro was kept first in a basin of the Arsenale, as the woodcut shows, later in a covered shed; in 1492 the Senate found it too old to stay afloat much longer and repairs began. | The Bucintoro’s place in 1500. |
| Italian Wikipedia, *Gondola*. [Revision 152935227](https://it.wikipedia.org/w/index.php?title=Gondola&oldid=152935227) | First named in a privilege of Doge Vitale Falier of 1094. Gentile Bellini’s painting of about 1500 shows gondolas shorter, wider and less slender than today’s, without asymmetry, their decks flat and very low; the black came from pitch; about 10,000 gondolas in 1580; today’s gondola 10.85 × 1.5 m. | The gondola’s size, date and count. |
| Italian Wikipedia, *Burchio*. [Revision 149200177](https://it.wikipedia.org/w/index.php?title=Burchio&oldid=149200177) | A large flat-bottomed cargo boat of the lagoon, 20–35 m long, drawing up to 2 m, with a raised pointed bow, two masts with lug sails, also rowed or poled. | The cargo boat’s size. |
| Gentile Bellini, *Miracle of the Relic of the Cross at the Bridge of San Lorenzo*, 1500, Gallerie dell’Accademia. [Commons file](https://commons.wikimedia.org/wiki/File:Accademia_-_Miracolo_della_reliquia_della_Croce_al_ponte_di_San_Lorenzo_-_Gentile_Bellini_-_cat.568.jpg) | Dark gondolas rowed standing by one or two gondoliers, with carved forcole on the gunwale; the gondoliers in doublets, coloured hose and black caps. | The gondola’s crew and the crews’ dress. |
| Gilberto Penzo, Venetian rowing and river boats. [Voga alla veneta](https://www.veniceboats.com/it-flotta-barche-voga.htm) · [Barche fluviali](https://www.veniceboats.com/it-flotta-barche-fluviali.htm) | The rower stands facing forward with the oar in a forcola, two or more rowing on alternate sides; the burcio had oars and two lug sails. | The crews’ stance and oar sides; the burchio’s crew. |
| Murray, *Handbook for Travellers in Northern Italy*, 1852, p. 349, and Capelli and others, *Energy cost and efficiency of sculling a Venetian gondola*, 1990. [Murray](https://archive.org/details/handbookfortrav18firgoog) · [Capelli](https://pubmed.ncbi.nlm.nih.gov/2347317/) | 4–5 hours with two rowers for the 20 miles from Venice to Chioggia; a gondola’s drag rising as the 2.21 power of its speed. | The rowed boats’ speeds, carried back. |
| Alessandro Marzo Magno, *Venezia, le leggende dei ferri*, Il Gazzettino, 16 May 2021. [Article](https://www.ilgazzettino.it/nordest/venezia/gondole_leggende_ferri_denti_gondole-5963180.html) | Marzo Magno writes that Carpaccio’s and Bellini’s gondolas show a simple metal covering at the bow, and that the irons at bow and stern became matched between the 16th and 17th centuries; the smith Ermanno Ervas, whom he quotes, reads the ferro as a guard for the bow against the bank. | Why no ferro is drawn in 1500. |
| OpenStreetMap ways 960676911 and 173629659 v23, read through the OpenStreetMap API on 11 December 2026. [Darsena Arsenale Vecchio](https://www.openstreetmap.org/way/960676911) · [Darsena Grande](https://www.openstreetmap.org/way/173629659/history/23) | The present outlines of the old basin and of the joined new basins. | The plan of the Arsenale’s basins. |

Frederic C. Lane’s *Venetian Ships and Shipbuilders of the Renaissance* (1934) is only lendable online, and no open copy of the *Fabrica di galere* or of Renard Gluzman’s *Venetian Shipping* (2021) was found, so no dimension is taken from them.

## Vessel types

| Type | Hull | Length × beam, freeboard | Masts | Grades (footprint, height, appearance, date) | Basis |
| --- | --- | --- | --- | --- | --- |
| Gondola | gondola | 9.5 × 1.6 m, 0.35 m; ends 0.5 m higher; felze 1.1 m high over 0.40–0.62 of the length | none | C, C, B, B | No gondola of 1500 was measured. Bellini’s and Carpaccio’s are shorter and wider than today’s 10.85 × 1.5 m and the same at both ends. |
| Rowing boat (*barca*) | flat | 8 × 1.5 m, 0.4 m | none | C, C, C, B | Length of Penzo’s sandolo; beam inferred; the woodcut’s small boats in the same proportion to their oarsmen. |
| Cargo boat (*burchio*) | flat | 20 × 5 m, 0.8 m; cabin aft 1.6 m | one lug mast, 11 m | C, D, C, B | The low end of Wikipedia’s 20–35 m, in the rascona’s proportion. The woodcut draws one mast and a cabin aft. |
| Lateen ship (*nave latina*) | round | 18.6 × 8.4 m, 2.0 m; sterncastle 2 m | lateen 22 m and 15 m, yards 22 and 15 m | C, C, C, B | Michael of Rhodes, 1434; foremast three times the breadth less the draught. |
| Round ship (*nave*) | round | 20.2 × 9.5 m, 3.0 m; sterncastle 3 m, forecastle 2.2 m | square 26 m and 18 m, lateen mizzen 16 m | C, C, B, B | Michael’s *nave quadra* of 1434, with the three masts the woodcut and Carpaccio draw. |
| Merchant galley (*galea grossa*) | galley | 42.4 × 7 m, 1.4 m; poop 1.8 m | lateen 20 m and 14 m, yards 32 and 22 m | C, C, C, B | Midway between Michael’s 36.9 × 6.1 m of 1434 and de Nicolò’s 48.0 × 7.9 m of about 1550. |
| Light galley (*galea sottile*) | galley | 40 × 5 m, 1.0 m; poop 1.6 m | one lateen, 16 m, yard 28 m | C, D, C, B | Between the Boccalama wreck, 38 × 5 m, and de Nicolò’s 42.4 × 5.0 m; the mast is a placeholder. |
| Bucintoro of 1449 | galley | 34.8 × 7.3 m, 1.6 m; saloon 2.4 m high over 0.10–0.85 | none | C, C, C, B | The last Bucintoro’s size; the woodcut draws the 1449 hull about as long as the galleys beside it. |

The supported years run from the earliest dated evidence used to the latest: the gondola from 1094 to today, the rowing boat from Carpaccio’s canvas to today, the cargo boat from 1500 to today, the lateen ship and the merchant galley from 1434 to 1500, the three-masted round ship from 1495 to 1500, the light galley from the 14th-century Boccalama wreck (taken as 1300) to 1500 and the Bucintoro of 1449 to its replacement in 1526. Each type is older or longer-lived than its range, which records only what was read.

**How the woodcut identifies them.** The basin’s large ships have deep round hulls seen end-on or broadside, castles fore and aft, and two or three masts, some with tops; Penzo reads them as round ships and galleys at anchor. The smaller ships along the outer row of the Riva and at the Molo carry two masts with long lateen yards. The galleys are long and low, with the rectangular oar frame along the side and a raised poop: two are under oars and two at rest off Castello, two lie without masts in the Arsenale’s old basin beside the Bucintoro, and one rigged with two masts lies in the 1325 basin with another hull to its east. The Bucintoro in the old basin is a long hull under a latticed, roofed upper saloon. The cargo boats at the Molo and Rialto have a cabin aft and one mast. Painters enlarge ships: the woodcut draws the round ship off the Molo about 100 m long against a 71 m palace front, so its sizes come from the written sources, not the print.

## Colour

Colour comes only from dated paintings: the two Carpaccio canvases and, for the crews’ dress, Gentile Bellini’s canvas of 1500, sampled as mean RGB over patches of each reproduction.

- **Gondolas and small boats.** The directory’s Commons file of the Rialto canvas (4,326 × 4,068 px) gives the hulls #1c2420 and #0d1d1b and the felze cover #282a1e. The Yorck Project reproduction (3,176 × 2,967 px) is warmer and lighter: hulls #352726 and #3b2a2b, felze #62473e. The two photographs differ in exposure and varnish, so the record takes the mean of the two: hull #272525, felze #45382e. Both agree that the hulls are almost black.
- **Ships.** The Saint Ursula canvas (5,558 × 2,506 px) gives the round ship’s lower hull #654e55, its castle #b78170 and its mainmast #957373. The photograph has a slight rose cast. The lateen ships and galleys take the same colours as a related type, graded C.
- **The Bucintoro.** No painting of the 1449 hull was found. Its dark wood (#4a3a33) and saloon (#6b4a3a) are placeholders.

## Moored boats

The woodcut draws boats under way far more often than boats moored. Sample stretches, read on the level-13 tiles:

| Stretch | Tile area (level 13) | Under way | Moored | Moored per 100 m of bank |
| --- | --- | ---: | ---: | ---: |
| Grand Canal, Rialto to San Benedetto, about 450 m | tile 2_1, x 0–620, y 540–680 | 7 | about 1 | about 0.1 |
| Grand Canal, the bend at Ca’ Foscari to the Carità, about 900 m | tile 1_1, x 180–1024, y 590–1024 | 17 | about 2 | about 0.1 |
| Rialto market bank, about 200 m | tile 2_1, x 620–1024, y 220–640 | about 8 on the reach above | about 12, some with masts | about 6 |
| Zattere towards the customs point, about 400 m | tile 1_2, x 250–1024, y 560–740 | none clear | about 5 small lateen craft | about 1.2, ships only |

Carpaccio shows a line of boats moored against the bank beyond the Rialto bridge, a market landing like the woodcut’s. The woodcut hides most rii behind roofs, so no rio was counted. The stretch lengths are estimated from the print at about 2.5 level-13 pixels to the metre across the city.

The working densities sit between the palace fronts and the landings: 2.5 boats per 100 m of one bank on the rii (1–6), 2 on the canals (0.5–6) and 1.5 on open water (0.5–4). The placement script’s own slots measure the 1500 banks as 79.8 km of rio, 12.2 km of canal and 20.9 km of open water, so the working values give about 2,000 boats moored in the rii, 245 on the canals and 313 on open water, about 2,550 in all (960 low, 6,360 high). That is a quarter of the roughly 10,000 gondolas Wikipedia counts for 1580, many of which lay in boathouses, under houses or away at work.

The mixes follow the woodcut: gondolas and rowing boats half and half in the rii; on the canals half gondolas, 35% rowing boats and 15% cargo boats, as at Rialto; on open water 45% rowing boats, 20% gondolas, 25% cargo boats and 10% lateen ships, as along the Zattere. The 20 m cargo boats stay out of the rii.

## Boats under way

Counted on the woodcut:

- **Grand Canal.** About 8 on the reach above Rialto, 7 from Rialto to San Benedetto, 17 from Ca’ Foscari to the Carità and about 15 from the Carità to the mouth, with about 10 estimated on the upper reach towards Santa Lucia, where they were not counted one by one: about 55 (40–70). The canal class also holds the Cannaregio canal, where the print shows almost none.
- **Open water.** About 74 small boats under way across the basin of San Marco, the Giudecca canal, the water off Castello and San Pietro and the lagoon edge north of the city, not counting the galleys and the boats far out on the lagoon: 70 (50–90).
- **Rii.** Hidden in the print. The Grand Canal carries about 0.9 boats per 100 m of its length; at a fifth of that rate the rii, about 40 km long, carry about 80 (30–160).

## Speeds and crews under way

Each type in the under-way mixes has a working speed and a crew, graded together as its motion. Sampled colours are mean RGB over patches of the same reproductions as above.

| Type | Speed | Crew | Motion | Basis |
| --- | ---: | --- | --- | --- |
| Gondola | 5.5 km/h | one gondolier standing on the stern deck, oar to starboard | C | Carpaccio’s Rialto canvas (c. 1494–1496) and Gentile Bellini’s *Miracle at the Bridge of San Lorenzo* (1500) paint covered gondolas rowed by one standing gondolier at the stern, Bellini’s with carved forcole on the gunwale; Bellini also paints one rowed by two. Murray’s 4–5 hours with two rowers for the 20 miles to Chioggia (1852) give 6.4–8 km/h; with Capelli’s drag rising as the 2.21 power of speed, one rower gives 5.2–6.4 km/h. |
| Rowing boat (*barca*) | 6 km/h | two standing rowers, stern and bow, on alternate sides | C | The woodcut draws the working boats in the basin rowed standing by two to five and the smaller boats on the Grand Canal by one or two; a little below the two-rower gondola, as often laden. |
| Cargo boat (*burchio*) | 3 km/h | a helmsman at the stern tiller and two standing rowers forward of the cabin | D | Wikipedia and Penzo give the burchio oars, poles and lug sails and a tiller at the stern; no crew of 1500 was read. Penzo quotes Goldoni’s burchiello of 1760, towed on the Brenta at a mile every twenty minutes, about 5 km/h, but no speed of a burchio rowed or sailed about 1500. |
| Lateen ship (*nave latina*) | 6 km/h | a helmsman forward of the sterncastle and five hands | D | Michael of Rhodes gives the ship a stern rudder, and the Museo Galileo’s commentary notes that the lateen rig required a great deal of manpower; no crew list or speed was read. The lateen ships under way keep to the basin of San Marco, the Giudecca canal and the water off Castello and the Arsenale, where the woodcut draws its ships. |

**Dress.** Carpaccio’s gondoliers at Rialto wear short doublets, most of them light blue (sampled #7a999b and #546a70), red hose and small red caps (#ba5d36 and #6e372a); Bellini’s at San Lorenzo wear doublets of teal blue (#649eaa) or dark cloth, coloured hose and black caps. The crews are drawn in the mean of the three blue doublets, #668b92, the renderer drawing the legs a darker shade of it; the gondoliers wear the mean of Carpaccio’s red caps, #944a30. No sash is drawn, as neither painter shows one. No painting read tells the working boatmen and sailors apart, so the other crews wear the same doublet, bareheaded.

**Sails.** Under way on open water the burchio sets its lug sail and the lateen ship both lateen sails; moored, at a berth or in a canal they are furled. Both take #e2b4a3, the lit part of the set mainsail of the round ship in Carpaccio’s Saint Ursula canvas, read on the Commons file at 1,920 px, with its slight rose cast. No bowsprit is drawn on the lateen ship; the round ship, which is never under way, carries one, as the woodcut draws. The burchio’s cabin is drawn with a band of glazed windows along each side and a door at each end, which no source shows.

**The gondola’s ends.** No ferro is drawn in 1500. Carpaccio paints only a small pale cap at the tip of some bows, and Bellini plain bows: Marzo Magno, writing in Il Gazzettino (2021), sees in both a simple metal covering like the s-ciopon’s, and dates matched irons at bow and stern only to between the 16th and 17th centuries. The renderer’s felze is a closed cloth cabin with small windows and a door, where both painters show a frame of hoops with open sides, so the gondola’s appearance is graded C. [Open questions](../../directory/gaps/boats-1500-1600-motion.json)

## Berths

Each berth’s level-13 pixel is the hull’s waterline at mid-length. Proof pixels are level-13 pixels × 3,400/8,192. Every berth was checked with the placement script’s exact water test for 1500 (`waterTest('1500')` in `scripts/boats.mjs`): its footprint lies on water, a footprint one beam wider on every side lies on water, and no two footprints come within 2 m of each other.

- **Basin fit (14 vessels).** The affine fit of the five basin controls in `research/data/woodcut-controls.json` (Piazza, campanile, basilica, palace and San Giorgio; held-out median 26 m, p90 164 m), with `affineFit` from `scripts/woodcut-alignment.mjs` and the script’s metres about 12.34° E, 45.435° N. One proof pixel is about 0.6 m eastward across the print and 1.44 m southward down it. The nine vessels off the Molo and the Ponte della Paglia, 40–110 m off the quay and close to the controls, are graded B. The two large ships at anchor in the middle of the basin and the three off the customs point, where the fit is weak, are C.
- **The Riva degli Schiavoni (33).** The fit does not reach east of the palace. The print’s Riva runs from the Ponte della Paglia at level-13 x 3662 to the mouth of the Rio dell’Arsenale at x 5720; each ship keeps its place in proportion between 12.3410° E and 12.3485° E. Walking north from 45.4300° N on the 1500 water finds the quay. The inner row (13 ships) lies 30 m out and the outer row (20), moored side by side, 90 m out, every ship bow to the basin at 180°. C.
- **Castello (19 and 4 galleys).** The print’s shore from the Rio dell’Arsenale (x 5720) to Sant’Antonio (x 6800) is mapped onto the line from 12.3485° E, 45.4330° N to 12.3565° E, 45.4287° N. Each ship is set 30, 90 or 190 m out from the 1500 shore along 217.5°, bow out. The four galleys lie 260–330 m out in the print’s order, heading 117–127° towards San Nicolò. C.
- **The customs point (7).** The tip is read from the 1500 water at 12.337077° E, 45.430971° N. Four lateen ships lie stern-on along its Giudecca-canal side, one every 25 m from 30 m along 222.5°, 22 m out along 132.5°. Three lie along its Grand Canal side at 40, 70 and 100 m along 275°, 21 m out along 5°. C.
- **The Arsenale (5).** The eastern fit is unusable, so the vessels lie on the plan of the basins. The old basin’s axis runs at 20°, about 60 m wide, from OpenStreetMap way 960676911. The Bucintoro lies on that axis at its north end, with the two galleys side by side 7 m either side of the axis south of it. In the 1325 basin, the 1500 water’s north bank, the front of the slip row, runs from 12.352782° E, 45.436301° N to 12.355218° E, 45.435671° N, at 110°. The rigged galley and the second hull lie 15 m off it, 60 m apart, bows east as the print draws them. C.

A dry run of the placement script (`placeBoats` with the 1500 context, nothing written) first moved six berths by 2–8 m: molo-2, molo-3 and riva-inner-9, 10, 11 and 13. The script also keeps boats 4 m from the pinned map’s bridges and piers and 0.4 m from one another. The record gives the positions it accepted, so all 82 now place without a move. Bearings follow the print where it shows the hull broadside or end-on. Where it does not settle bow from stern, ships moored at a quay point their bows out to the water. The coordinating thread runs the water check again when it places the berths and records any nudge.

| Berth | Type | Coordinate (E, N) | Bearing | Position |
| --- | --- | --- | ---: | --- |
| 1500-molo-1 | lateen ship | 12.340523, 45.432780 | 248 | B |
| 1500-molo-2 | lateen ship | 12.340854, 45.432817 | 158 | B |
| 1500-molo-3 | lateen ship | 12.340809, 45.433047 | 248 | B |
| 1500-molo-4 | lateen ship | 12.341319, 45.432792 | 158 | B |
| 1500-molo-5 | lateen ship | 12.341609, 45.432800 | 158 | B |
| 1500-molo-6 | cargo boat | 12.341707, 45.433179 | 248 | B |
| 1500-paglia-1 | lateen ship | 12.342138, 45.432610 | 175 | B |
| 1500-paglia-2 | lateen ship | 12.342342, 45.432692 | 175 | B |
| 1500-paglia-3 | lateen ship | 12.342319, 45.433225 | 265 | B |
| 1500-bacino-nave-1 | round ship | 12.342020, 45.431343 | 265 | C |
| 1500-bacino-nave-2 | round ship | 12.338987, 45.430927 | 265 | C |
| 1500-dogana-nave-1 | round ship | 12.337790, 45.431966 | 265 | C |
| 1500-dogana-nave-2 | round ship | 12.337889, 45.431583 | 175 | C |
| 1500-dogana-nave-3 | round ship | 12.338140, 45.430767 | 175 | C |
| 1500-riva-inner-1 | lateen ship | 12.343110, 45.433483 | 180 | C |
| 1500-riva-inner-2 | lateen ship | 12.343347, 45.433476 | 180 | C |
| 1500-riva-inner-3 | lateen ship | 12.343566, 45.433512 | 180 | C |
| 1500-riva-inner-4 | lateen ship | 12.343784, 45.433523 | 180 | C |
| 1500-riva-inner-5 | lateen ship | 12.345278, 45.433462 | 180 | C |
| 1500-riva-inner-6 | round ship | 12.345570, 45.433438 | 180 | C |
| 1500-riva-inner-7 | round ship | 12.345789, 45.433420 | 180 | C |
| 1500-riva-inner-8 | round ship | 12.345971, 45.433404 | 180 | C |
| 1500-riva-inner-9 | round ship | 12.346117, 45.433321 | 180 | C |
| 1500-riva-inner-10 | round ship | 12.346355, 45.433340 | 180 | C |
| 1500-riva-inner-11 | lateen ship | 12.346769, 45.433298 | 180 | C |
| 1500-riva-inner-12 | lateen ship | 12.347006, 45.433312 | 180 | C |
| 1500-riva-inner-13 | round ship | 12.347484, 45.433212 | 180 | C |
| 1500-riva-outer-1 | round ship | 12.342782, 45.432912 | 180 | C |
| 1500-riva-outer-2 | round ship | 12.343128, 45.432945 | 180 | C |
| 1500-riva-outer-3 | round ship | 12.343365, 45.432936 | 180 | C |
| 1500-riva-outer-4 | round ship | 12.343638, 45.432977 | 180 | C |
| 1500-riva-outer-5 | round ship | 12.343894, 45.432990 | 180 | C |
| 1500-riva-outer-6 | round ship | 12.344076, 45.432997 | 180 | C |
| 1500-riva-outer-7 | round ship | 12.344276, 45.432997 | 180 | C |
| 1500-riva-outer-8 | round ship | 12.344513, 45.432997 | 180 | C |
| 1500-riva-outer-9 | lateen ship | 12.344732, 45.432979 | 180 | C |
| 1500-riva-outer-10 | lateen ship | 12.344932, 45.432959 | 180 | C |
| 1500-riva-outer-11 | lateen ship | 12.345133, 45.432939 | 180 | C |
| 1500-riva-outer-12 | lateen ship | 12.345333, 45.433067 | 180 | C |
| 1500-riva-outer-13 | lateen ship | 12.345534, 45.432903 | 180 | C |
| 1500-riva-outer-14 | lateen ship | 12.345734, 45.432885 | 180 | C |
| 1500-riva-outer-15 | lateen ship | 12.345934, 45.432867 | 180 | C |
| 1500-riva-outer-16 | lateen ship | 12.346171, 45.432846 | 180 | C |
| 1500-riva-outer-17 | round ship | 12.346386, 45.432828 | 180 | C |
| 1500-riva-outer-18 | round ship | 12.346714, 45.432824 | 180 | C |
| 1500-riva-outer-19 | lateen ship | 12.347024, 45.432770 | 180 | C |
| 1500-riva-outer-20 | lateen ship | 12.347334, 45.432709 | 180 | C |
| 1500-castello-1 | lateen ship | 12.348843, 45.432453 | 218 | C |
| 1500-castello-2 | lateen ship | 12.349377, 45.432189 | 218 | C |
| 1500-castello-3 | round ship | 12.349892, 45.431906 | 218 | C |
| 1500-castello-4 | lateen ship | 12.350422, 45.431638 | 218 | C |
| 1500-castello-5 | round ship | 12.352251, 45.430794 | 218 | C |
| 1500-castello-6 | lateen ship | 12.352925, 45.430486 | 218 | C |
| 1500-castello-7 | round ship | 12.353519, 45.430212 | 218 | C |
| 1500-castello-8 | lateen ship | 12.354233, 45.430069 | 218 | C |
| 1500-castello-9 | lateen ship | 12.354843, 45.429766 | 218 | C |
| 1500-castello-10 | round ship | 12.355336, 45.429464 | 218 | C |
| 1500-castello-11 | lateen ship | 12.355812, 45.429146 | 218 | C |
| 1500-castello-12 | lateen ship | 12.350071, 45.431533 | 218 | C |
| 1500-castello-13 | round ship | 12.351430, 45.430527 | 218 | C |
| 1500-castello-14 | round ship | 12.352269, 45.430144 | 218 | C |
| 1500-castello-15 | round ship | 12.353375, 45.429833 | 218 | C |
| 1500-castello-16 | round ship | 12.354255, 45.429400 | 218 | C |
| 1500-castello-17 | round ship | 12.355434, 45.428596 | 218 | C |
| 1500-castello-18 | round ship | 12.346799, 45.431767 | 218 | C |
| 1500-castello-19 | round ship | 12.348682, 45.430747 | 218 | C |
| 1500-castello-galley-1 | light galley | 12.349657, 45.429433 | 127 | C |
| 1500-castello-galley-2 | light galley | 12.350280, 45.428928 | 127 | C |
| 1500-castello-galley-3 | light galley | 12.353048, 45.427157 | 117 | C |
| 1500-castello-galley-4 | light galley | 12.353925, 45.426346 | 117 | C |
| 1500-arsenale-bucintoro | Bucintoro | 12.350699, 45.436300 | 20 | C |
| 1500-arsenale-galley-1 | light galley | 12.350399, 45.435902 | 20 | C |
| 1500-arsenale-galley-2 | light galley | 12.350567, 45.435859 | 20 | C |
| 1500-arsenale-great-galley | merchant galley | 12.353934, 45.435859 | 110 | C |
| 1500-arsenale-galley-3 | light galley | 12.354657, 45.435675 | 110 | C |
| 1500-dogana-south-1 | lateen ship | 12.336999, 45.430655 | 133 | C |
| 1500-dogana-south-2 | lateen ship | 12.336724, 45.430527 | 133 | C |
| 1500-dogana-south-3 | lateen ship | 12.336446, 45.430401 | 133 | C |
| 1500-dogana-south-4 | lateen ship | 12.336170, 45.430273 | 133 | C |
| 1500-dogana-north-1 | lateen ship | 12.336592, 45.431208 | 5 | C |
| 1500-dogana-north-2 | lateen ship | 12.336209, 45.431234 | 5 | C |
| 1500-dogana-north-3 | lateen ship | 12.335827, 45.431260 | 5 | C |

## Limits and open questions

- **Sizes before and after.** No hull of 1500 was measured. The galleys sit between Michael of Rhodes (1434) and de Nicolò (about 1550); the lateen and round ships take Michael’s 1434 sizes, although the largest round ships the woodcut draws were probably bigger by 1500. Lane’s chapters on the round ships would settle this. [Open question](../../directory/gaps/boats-1500.json)
- **Rig.** No mast or yard was measured for any type. Michael’s rule of a foremast three times the breadth sets the ships’ main masts; the others are scaled from the print, and the light galley’s mast is a placeholder.
- **The gondola.** Its 1500 size is read from paintings, not measured.
- **The Bucintoro.** The 1449 hull’s size and colours are unknown; the size is the 1728 hull’s.
- **Rii.** The print hides the rii, so their moored density and traffic are inferred, bounded above by the count of 1580.
- **Positions.** Only the nine vessels near the basin controls are within the fit’s tens of metres. The Riva and Castello rows keep the print’s order and spacing, not a measured position, and the Arsenale’s vessels lie on the plan of its basins. The water outlines are the 1500 edition’s own, built from today’s water under its dated ground.

## Left out

- The small craft rafted against the Molo and the Riva, and the ships of which only the masts show among the rows or behind the customs sheds, are left to the mooring rule.
- The galley hulls drawn under the Arsenale’s covered slips and the ship on the stocks in its open yard stand on land.
- The sailing and rowing boats far out on the lagoon lie beyond the under-way rule’s reach. The boats under way nearer the city that carry sails set them on open water.
