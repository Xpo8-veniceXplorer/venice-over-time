# Boats on the water: method

From c. 1200 to Today each edition shows boats and ships on its water, including small boats moored along the banks, a few under way, and the larger vessels a dated source places one by one. The editions from c. 700 to c. 1100 keep the conjectural boats of their settlements ([early settlement](../../data/early-settlement.json)). This note describes how the boats are placed and drawn. The period notes give the vessel types, their sizes and the evidence for each edition:

- [c. 1200 and c. 1346](../early/boats-1200-1346.md)
- [1500](boats-1500.md)
- [c. 1600](period-city-1600.md#boats)
- [c. 1729](boats-c1729.md)
- [1846, c. 1863 and c. 1886](boats-1846-1886.md)
- [1913, 1997 and Today](boats-1913-today.md)

## Records

Each edition's record is `research/data/boats/<edition>.json`. It names the vessel types of the edition, each with its form (hull, length, beam, freeboard, deckhouses, masts and yards, funnels and colours) and a grade with its reason for footprint, height, appearance and date. It then gives three rules for placing them:

- **Moored.** For each class of water, the boats moored per 100 m of one bank, as a low, working and high value, and the share of each type.
- **Under way.** For each class of water, the boats under way across the city, as a low, working and high count, and the share of each type.
- **Berths.** Vessels placed one by one, each with its coordinate, its heading and a graded reason for its position.

Each rule carries the grade of the position it gives. A boat's grades are its type's footprint, height, appearance and date, and its rule's position. A boat has no roof, so its roof is graded N.

## Classes of water

[`scripts/boats.mjs`](../../../scripts/boats.mjs) measures the water's width across from each bank. A *rio* is narrower than 25 m, a *canal* from 25 to 90 m, such as the Grand Canal and the Cannaregio canal, and *open water* wider, such as the basin of San Marco, the Giudecca canal and the Arsenale's basins.

## Placement

The script reads each edition's water as the map draws it.

- **1500 to Today.** The pinned water tiles under the edition's dated ground, read as the shoreline bake reads them ([`scripts/shore-tiles.mjs`](../../../scripts/shore-tiles.mjs)), and the edition's shore lines.
- **c. 1200 and c. 1346.** The early lagoon's channels and mudflats at the working water level, the city's canals, and the ground and water of the edition's dated sites.

Every bank of the seven city areas, including San Giorgio and Sacca Fisola, is cut into 4 m slots, and each slot is classed by its water's width. The script places, in this order:

1. **Berths.** Each vessel goes at its recorded place. A vessel recorded partly on land moves to the nearest place within 80 m where it lies wholly on water, and the reader states the move.
2. **Moored boats.** For each class, the script fills the slots in a fixed pseudo-random order until it reaches the working density. Each boat lies 0.8 m off its bank, along it, with its bow either way. A boat is placed only where the bank runs straight along its length, so the longer types can fall short of their share where straight banks are short.
3. **Boats under way.** These follow the same order. A boat under way keeps to the middle of a rio or canal, or lies 15–135 m out on open water, heading along the bank. In c. 1200 and c. 1346 a keeled vessel under way (a galley, round ship or ship) keeps to the deep channels, and only flat-bottomed boats cross the mudflats.

Every boat lies wholly on the edition's water. It keeps 4 m from a bridge or pier of the pinned map and 0.4 m from every other boat. From c. 1200 to 1913 the Arsenale is a closed state, then naval, yard. Its walled water, traced on the c. 1729 water around the 1808 register's precinct ([Arsenale precinct](../../data/district-work/castello-arsenale-precinct.json)), holds only the vessels placed one by one, never moored boats or boats under way. The outline takes in the Darsena Vecchia, the Darsena Grande, the Canal delle Galeazze and the Novissima. It closes at the water gate and at the circuit wall Ughi draws along the lagoon, and leaves out the rii outside the west wall and the Vergini canals. In c. 1200 and c. 1346 it is larger than the yard of the time, so some open lagoon beside the yard stays empty too. In 1997 and Today the Arsenale is no longer wholly closed, and small boats moor in its basins as the orthophotos show, so the rule does not apply. From c. 1886 the dry docks north-east of the Porta Nuova hold no ordinary boat either: the two finger docks, and from 1913 the long dock, which c. 1886 does not yet draw. In 1997 and Today the long dock lies dry. [`test/boats.test.js`](../../../test/boats.test.js) finds each dock on the edition's water, closed at its mouth, and checks it is empty. Before 1500 it also keeps clear of the edition's dated buildings, such as the crossing on boats at Rialto in c. 1200. The script checks each boat at points no more than half a metre apart over its whole footprint, against the water polygons themselves rather than the 1 m raster. The water tiles are themselves quantised to about 0.42 m, so half a metre is the tolerance. Its output, `public/city/boats/<edition>.json`, lists each boat's id, type, position, heading, rule, class of water, area and any move. [`test/boats.test.js`](../../../test/boats.test.js) checks every shipped boat against the edition's water and the record's ranges. Re-run the script whenever an edition's water changes.

## Island traffic

The city sample ends at the city banks. Its reviewed positions, routes and totals stay separate. The island pass uses the same water, clearance, vessel forms and crew records. Each island has a local grid so the bake can read the approach to a distant landing without rasterising the whole lagoon at once. The box of each previous route or berth, padded by the vessel’s length, stays clear. The output gives separate totals by area in `stats.islands`. When only the island inputs change, `node scripts/boats.mjs --islands` refreshes this pass from the shipped city fleet.

The neighbourhoods follow the [Murano](../registers/islands-murano.md), [Burano and Torcello](../registers/islands-burano-torcello.md), [Sant’Erasmo](../registers/islands-sant-erasmo.md), [Lido](../registers/islands-lido.md) and [minor island](../registers/islands-minor.md) registers. On the Lido the first banks are around San Nicolò and Malamocco. Santa Maria Elisabetta joins by c. 1729 and Alberoni by 1846. The northern register dates the San Giacomo hospice from 1046 and the convents on Santa Cristina and Madonna del Monte in c. 1346. The Vignole’s documented works join by 1846. The minor islands are limited to places with documented activity, leaving out bare batteries, recent fill and abandoned compounds. The fish ponds on Santa Cristina are excluded. At the medieval working water level a documented place can have no bank at all in the coarse terrain. A small boat may pass west of its location where a route has enough depth and room to turn.

**Grade D.** The number, mix and positions are illustrations. The city record for each water width supplies the relative shares of the period’s lagoon rowing, fishing, freight and passenger craft. The island pass leaves out the city gondola trade, sea traffic and scheduled lines. Murano, Burano and Mazzorbo take 60% of the city’s mooring rate on inner waters. Exposed and rural banks take 20%, with no use of narrow rural drainage channels. The illustrative rates under way are 1.2 boats per kilometre of bank in these three towns and 0.6 elsewhere. The bake tries up to twelve places per moving boat sought and leaves out any for which it finds no safe route. No island count supports a more precise estimate. The one individually placed vessel is the [galley at San Nicolò](../early/boats-1200-1346.md#placed-vessels) in c. 1200, with an inferred position graded C. The early editions retain their own water-level rules.

## Drawing

[`src/boat-forms.js`](../../../src/boat-forms.js) builds a low mesh for each type from its form. Sails are set under way on open water and furled elsewhere. [`src/boats.js`](../../../src/boats.js) draws one instanced mesh for each type.

- **Level.** The boats float at the foot of the quay walls, 2 m below the street. In c. 1200 and c. 1346 they float on the flat working water they were placed on, so the low and high water scenarios leave them out.
- **Distance.** Vessels 20 m long or more show from any distance. Smaller boats show from zoom 15.5 within 700 m of the centre in the city, and from zoom 14 within 1,100 m on the islands.
- **Inspection.** In the inspection modes each boat takes the colour of its grade for the inspected attribute.
- **Reader.** Selecting a boat opens its record: type, description, size, rule, any move, its six graded attributes with their reasons, and its sources.

## Review

The boats are reviewed edition by edition, separately from the area–edition reviews in `research/data/city-reviews.json`, which they do not reopen. A reviewer who did not research or place an edition's boats checks its record against its sources. They check every berth and a seeded sample of moored boats and boats under way against the edition's water and its views. [`research/data/boat-reviews.json`](../../data/boat-reviews.json) records the result.
