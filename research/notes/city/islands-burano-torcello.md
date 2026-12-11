# Burano–Torcello in 3D: the block groups

The Burano–Torcello island area draws its dated landmarks in every edition from 1500 and holds every ordinary outline before 1997, as the [register](../registers/islands-burano-torcello.md) holds them. Where the register's accounts and views give the settlements' built land at the scale of blocks, it is drawn as [block groups](islands-bake.md#block-groups): typological row units along the frontage, not individual buildings. Nothing read on the Austrian island sheets is used ([human-only action 30](../../../docs/human-actions.md#actions)). [Islands plan](../../../docs/islands-3d-plan.md) · [Dated input](../../data/islands/burano-torcello.json) · [Island bake](islands-bake.md)

## What each edition draws

| Edition | Block groups | Grades (position, footprint, height, roof, appearance, date) |
| --- | --- | --- |
| 1500 | None. The woodcut draws Burano, Mazzorbo and Torcello only at the horizon, with their bell towers. | — |
| c. 1729 | Burano's blocks, carried back from 1837; Mazzorbo's row of houses on the canal, from the Tironi–Sandi view of about 1779 | Burano C C D D C C; Mazzorbo C C C C C C |
| 1846, c. 1863, c. 1886, 1913 | Burano's blocks | C C C C C C |
| 1997, Today | None: the outlines the orthophoto of 1994–1998 shows, and the island stock | Per building |

The bake draws each unit's footprint at D, because the subdivision is typological, and its roof and façade at C by type; its position, height and date keep the group's grades.

## Burano

Paoletti (1837, p. 128) and *Venezia e le sue lagune* (1847, p. 507) describe the same thing: the tongue of land on which Burano sits, divided by a canal, is crammed with buildings (*gremita di fabbriche*). Paoletti gives almost 8,000 inhabitants. Neither gives a plan, and no plan of the island of these dates is open, so the group is today's blocks: Burano's registered ground less the canals and the calli, fondamente and campi of the pinned OpenStreetMap tiles, the calli widened by 1 m either side. Today's parks, gardens, lawns and pitches are left out, because no source places a house on them. So are the detailed sites' clearances and the Cappuccine church, which stands on its own outline, with 0.25 m to spare. The group's frontage is its edges that lie on the edges of today's blocks, so the rows face the canals, calli and lagoon and not the open ground. The group covers 15.5 ha of the island's 22.2 ha in 146 parts with 23.5 km of frontage. When Burano's built land reached today's extent is not established ([`islands-burano-torcello-burano-infill`](../../directory/gaps/islands-burano-torcello.json)), so the extent is C.

The 1904 photographs in Molmenti and Mantovani, of the Rio di Mezzo, the Piazzetta and the Rio dei Cappuccini, show houses of two and three storeys under tiled pitched roofs. The group is three storeys, and the bake varies each unit by one, from type (C). The same blocks stand from 1846 to 1913.

In c. 1729 the same blocks are carried back on Paoletti's statement that Burano, though not large, always remained very populous (*conservossi mai sempre popolatissima*); no change to the island is recorded in between. No view or plan of Burano of that date was found, so the storeys are a placeholder (D). The convents of San Mauro, San Vito and the Cappuccine stood within the blocks at positions not established and are not drawn.

## Mazzorbo

The Tironi–Sandi view of Mazzorbo of about 1779 draws a row of low houses with tall chimneys on the water of a canal, beyond Santa Caterina's domed bell tower and its convent's walled garden. The view is not fitted. Its viewpoint, looking along the Canale di Mazzorbo with Santa Caterina on the right, puts the row on the canal's south bank, east of the convent. The group is a single row on that bank, from 5960 to 6250 m east in the bake's frame, as far as the 1930s houses by the bridge to Burano. It is 0.37 ha with 327 m of frontage, and two storeys from the view. It is B at the view's date and C carried back to c. 1729.

From 1846 the accounts give Mazzorbo orchards and almost nothing else: Paoletti writes that everything there has perished (*tutto in Mazorbo è perito*), and the 1847 guide that it is rich only in fruit orchards. Molmenti and Mantovani (1904) describe a few hovels scattered here and there on the grassy banks (*scarsi tugurii … qua e là su le ripe erbose*). No source places those houses, so Mazzorbo draws only Santa Caterina from 1846.

## Torcello

The 1847 guide gives a few damaged buildings where the square once was, two churches and the palaces. The palaces stand on their outlines. The other buildings are not placed, so Torcello has no block group.

## Rebuild

```sh
uv run --python 3.13 --with 'shapely==2.2.0' --with numpy --with mapbox-vector-tile python scripts/island-burano-torcello.py
```

The script rewrites only the `blockGroups` of the dated input, keeping the kept outlines, surfaces, landmark states, grades, sources, notes and clearances written there by hand. Then bake as in [Rebuilding the dated geography](city-geography.md). The scene reads the landmark states from [`burano-torcello-evidence.js`](../../../src/burano-torcello-evidence.js), which a test checks against the input, so the reader does not load the block geometry.

## Open

Recorded in [the build's gap file](../../directory/gaps/islands-burano-torcello-build.json).

- Fit the Tironi–Sandi view of Mazzorbo, or read the Napoleonic sheets, to place its row of houses and the convents.
- A plan or view of Burano before 1837, to bound its built land about 1729.
- Read the Austrian sheets once the archive confirms the island clearance, which would replace the blocks with outlines.
