# The island areas in the city bake

From 1500 onward the 3D model holds the city rectangle and five island production areas: `murano`, `burano-torcello`, `sant-erasmo`, `lido` and `minor-islands` ([production areas](../../data/production-areas.geojson), [plan](../../../docs/islands-3d-plan.md)). Today draws every island building at the city's quality. Every earlier edition, 1997 included, draws an island building only where the area's dated input places it. Until the area builders write that input, the islands stand empty before Today, on today's ground and water.

## The model's extent

Each island area is drawn from its OpenStreetMap island outlines, one feature per island with its way or relation and version. San Michele and San Cristoforo stay with the San Michele work. Pellestrina, the mainland, the Porto Marghera islands, Forte Marghera and the Treporti shore stay outside, and so do the unnamed salt-marsh islets, which hold no building.

[`lagoon-context.py`](../../../scripts/lagoon-context.py) widens each island area by 330 m over the water around it, never over land that no area holds, and joins the city rectangle. Marsh islets enclosed by that water stay in the model as modern ground. The muted context covers everything outside, the haze fades the model into it over 320 m, and the script writes a simplified copy for the status check ([`src/model-region.json`](../../../src/model-region.json)). Its bounds, `cityModelBounds` in [`src/lagoon-coverage.js`](../../../src/lagoon-coverage.js), bound the building, shore and base-map tiles. The bake writes an empty tile wherever those bounds hold no building, so a view over open water loads no missing tile.

The city bake still clips the OpenFreeMap stock to the city rectangle. An OpenFreeMap part that reaches an island area's registered polygons gives way to the island stock: Certosa, the west tip of the Vignole, San Secondo and parts at Murano's southern quay. The dated Murano Colonna ferry platform keeps its city record ([ferry platforms](../districts/ferry-platforms.csv)). The island walls give way to any city wall that reaches the island ground in the same edition, so nothing is drawn twice. The modern height pipeline keeps those parts in its calibration and type medians, so no city height moves.

## Today's island stock

The pinned OpenFreeMap z14 layer merges terraced houses into block multipolygons: on Burano it holds 228 parts for 1,060 house numbers. [`island-stock.py`](../../../scripts/island-stock.py) builds the island stock instead ([stock](../../data/period-city/island-stock.geojson.gz), [summary](../../data/period-city/island-stock-summary.json)).

- **Footprints** come from the Regione Veneto building layer, the CTRN survey at 1:5,000 updated in 2010 (IODL 2.0). An OpenStreetMap outline of 11 December 2026 that the survey covers for less than half is added, less the surveyed parts. A building belongs to the area whose registered island polygons it overlaps most; one that overlaps none, such as a pontoon off the mapped shore, is not island stock, and every drawn part keeps a footing on its own area's polygons. Where outlines overlap, the taller wins, and parts under 18 m² are dropped, as in the city bake. The pieces of one footprint or outline share its ID: the largest keeps it bare and the others take `-2`, `-3` and so on.
- **No roof Today.** A survey footprint on which the orthophotos show no roofed building is not drawn. The script's `ABSENT` table lists it by stock ID with that evidence. It holds the Ottagono Alberoni rampart, which the 2010 survey records but which is under trees in 1994, roofless in 2000 and 2006, without a clear roof in 2012 and bare ground in 2024 ([minor islands, 1997 review](../../../public/reviews/district-audits/minor-islands-1997-independent.json)). The summary's counts leave it out.
- **What a site model leaves.** A survey footprint can take its type from the outline of a church that a detailed site's model draws. The part left beside the model's plan is then another building, such as a portico or an annex, so the script's `MODEL_REMNANTS` table grades its appearance D and marks it `modelRemnant`, and its card says why. It holds the Torcello cathedral's portico and annexes ([Burano–Torcello, Today review](../../../public/reviews/district-audits/burano-torcello-today-independent.json)) and the part of a footprint beside the Santi Maria e Donato model on Murano.
- **Dated heights.** A named building whose height a dated or printed source gives, or lets be reasoned by type, takes that height before any other, from the script's `HEIGHTS` table by stock ID. Its wall carries the source's grade, a bilingual note and the sources, and its card shows them. See [Dated heights](#dated-heights).
- **Heights** otherwise come first from the 2008 MASE LiDAR, the eaves proxy of the [LiDAR check](veneto-lidar-verification.md): the 20th percentile of the surface above the terrain in a band 1.7–5.6 m inside the walls, with at least eight paired cells covering 75% of the band. Where OpenStreetMap gives a storey count and the proxy is below 60% of it, the proxy reads a courtyard or a low roof part and the storey count is used. On the Lido the proxy agrees with 59 of 86 OpenStreetMap storey counts within 3 m, with a median difference of 1.63 m. Next come an OpenStreetMap height, then a storey count at the city's calibrated 3.71 m. A house without any of these follows the storey rule of the parcel pipeline. Any other type takes the LiDAR median of its type in its area, or across the islands where its area has fewer than ten.
- **Coverage.** The contracted 2008 coastal cells cover the Lido and San Servolo, San Lazzaro, the Lazzaretto Vecchio and Poveglia. Their cells over Sant'Erasmo, the Vignole and the Certosa hold no valid return over the buildings. No contracted cell covers Murano, Burano or Torcello, and the ARPAV eaves service the city uses did not answer from the build machine on 11 December 2026. Most heights there follow the storey rule.

### Grades

| Attribute | Grade |
| --- | --- |
| Position | C, as for the city's Today outlines |
| Footprint | B for a survey footprint or an OpenStreetMap outline, as for the city's Today outlines. No footprint is graded A: the survey dates from 2010, and the date of an OpenStreetMap extract does not say when an outline was last observed |
| Height | C from the LiDAR, an OpenStreetMap tag or the LiDAR median of the type in the area; D from the storey rule or a median borrowed from other islands. A dated height takes the grade its source supports, C for all four |
| Roof | C, generated from the outline |
| Appearance | C where OpenStreetMap types the building: the wall's own outline, the outline that matches a survey footprint or the smallest outline that covers at least half of it gives a type such as a church, a tower, a shed, a house or works. D where the type comes from the footprint's size, as for an outline tagged only `building=yes` or a footprint that no outline matches or covers. Most island outlines carry only `building=yes`, so D is the commonest appearance grade in every area. D also where the outline that types the building is a roof on open sides, `building=roof`, such as a waterbus-stop shelter (see [Open roofs](#open-roofs)) |
| Date | C, the building's presence Today, as for the city's Today outlines. A survey footprint that an OpenStreetMap outline matches (intersection over union of at least 0.4) also takes that outline's tags |

Each wall's card gives the reasoning for its height and outline. The coverage rows give each area's commonest grade per attribute.

### Dated heights

The independent Today review of the Lido found three named buildings whose stock height contradicts what the Lido's dated input gives the same, unchanged building from 1913 or c. 1729 to 1997 ([Lido dated input](lido-dated-input.md)). It also noted that the Hungaria's Today height, from OpenStreetMap's four storeys, conflicts with the 20 m of 1906 that 1913 and 1997 give it. Each of the four now takes its dated height Today, method `dated-height`. None of the four outlines overlaps another wall. The Excelsior and the Des Bains are typed as houses by their size, and no wall takes a house median, while the Hungaria and the bell tower took no LiDAR height, so no other wall moves.

| Building | Stock ID | Was | Today | Basis (sources) |
| --- | --- | --- | --- | --- |
| Excelsior | `island-ctrn-c44d9675-…` | 6.54 m, LiDAR proxy, C | 18.6 m, C | Five storeys at 3.71 m by type, like the Hungaria; no source read counts its storeys. The proxy reads a courtyard or a low part (Baedeker 1913, Nicoletto) |
| Grand Hotel des Bains | `island-ctrn-31ff4c39-…` | 6.91 m, LiDAR proxy, C | 18.6 m, C | The five-storey wings of Sicher's form of 1924–1926, as in 1997. OpenStreetMap tags the outline as a ruin without a height, and no source read records a loss of height (Nicoletto, OpenStreetMap) |
| Hungaria | `island-ctrn-8d90cdac-…` | 14.84 m, OpenStreetMap's four storeys, C | 20 m, C | The Comune's objection to its height of about 20 m, Gazzettino of 19 March 1906 via Nicoletto, as in 1913 and 1997. The card gives OpenStreetMap's four storeys as an alternative reading (Nicoletto, OpenStreetMap) |
| Malamocco's bell tower | `island-ctrn-945ceb48-…` | 9.3 m, storey rule, D | 19 m, C | Levi (1890, p. 72), as in every edition from c. 1729 to 1997 (Levi) |
| San Pietro Martire’s bell tower on Murano | `island-ctrn-b9479446-…` | 6.2 m, storey rule, D | 32 m shaft, 46 m apex, C | Levi (1890, §151, pp. 95–96, plate VII O) |

The regional outline by San Pietro Martire matches OpenStreetMap bell tower way 142022712 (intersection over union 0.836). Way 156729266 across the canal is the Torre Merlata. [Levi](https://archive.org/details/icampanilidivene00levi) gives San Pietro Martire’s tower an overall height of about 46 m. The key on scan 138 identifies it as O in plate VII, scan 140. On that plate scaled to 1,160 pixels high, the foot, top of the square belfry and tip of the cross lie near rows 984, 603 and 440. The belfry occupies about 70% of the total rise, giving a shaft of about 32 m. A single taper stands for the narrower upper stage, curved cap and cross. Their proportions and survival are inferred. The 1997 input keeps its previous two-storey placeholder and height D. No neighbouring stock footprint overlaps the tower.

The card is headed “Building with a height from a dated source”, as in the dated editions, and its height row gives the table's note and sources. A rebuild applies the table before the LiDAR, so a new proxy cannot replace these heights.

### Open roofs

The independent Today review of Burano–Torcello found Burano's waterbus-stop shelter drawn as a closed pavilion with a hipped roof and graded C for its appearance. OpenStreetMap tags its outline `building=roof`, a roof on open sides, and the type `small` it gives drew walls that the type itself contradicts. The same holds wherever the outline that types a wall is a roof: the outline itself, or the outline that matches a survey footprint or covers at least half of it. In the stock that is 36 walls: 15 on Murano, 13 at Burano–Torcello, 2 on Sant'Erasmo, 4 on the Lido and 2 on the minor islands. Among them are the named waterbus-stop shelters at Burano and at Murano's Da Mula, Navagero, Serenella and Venier stops, and Burano's old fish market, the Pescaria Vecia. A 5 m² roof on the Lido is too small to draw. No outline is tagged `carport`.

These walls keep the type `small`, its pavilion façade and its height, a type median or the LiDAR. Their appearance is graded D, they carry `openRoof`, and the card says the closed walls are a placeholder for an open roof. The roofs themselves are real and present Today, so they are not left out. Leaving them out would also take away IDs that Murano's and the minor islands' 1997 inputs keep or remove, which stops the bake. The honest drawing is the city's, a roof on open supports (`roof_only` and `OPEN_SUPPORTS` in [`bake.py`](../../../scripts/period_city/bake.py)). The island walls could take it through the wall's `base`, but that changes the drawing, not only the grade, and is left to a later change.

## The dated input

Each area has one file, `research/data/islands/<area>.json`, which only its area builder edits: [Murano](../../data/islands/murano.json), [Burano–Torcello](../../data/islands/burano-torcello.json), [Sant'Erasmo](../../data/islands/sant-erasmo.json), [Lido](../../data/islands/lido.json) and [minor islands](../../data/islands/minor-islands.json). The bake reads all five through [`period_city/islands.py`](../../../scripts/period_city/islands.py) and stops on any entry that breaks the schema, before any of its geometry reaches a mask, a revision or a tile.

```json
{
  "area": "murano",
  "note": "…",
  "sites": { "murano-donato": { "clearance": { "type": "Polygon", "coordinates": [] } } },
  "editions": {
    "1846": {
      "builtExtent": { "type": "MultiPolygon", "coordinates": [] },
      "keep": ["island-ctrn-…"],
      "remove": ["island-ctrn-…"],
      "height": { "rule": "storey-rule", "storeyCap": 3 },
      "heights": { "island-ctrn-…": 20 },
      "surfaces": [{ "id": "sacca-san-mattia-1846", "kind": "water", "geometry": {} }],
      "landmarks": { "murano-donato": "present" },
      "grades": { "position": "C", "footprint": "C", "height": "C", "roof": "C", "appearance": "D", "date": "B" },
      "sources": [{ "id": "…", "title": "…", "url": "https://…" }],
      "note": { "en": "…", "it": "…" }
    }
  }
}
```

- `editions` takes the editions from 1500 to 1997 by their ids. An edition left out draws no island building. Today always draws the island stock.
- `builtExtent` holds the polygons, in longitude and latitude, where the edition's ordinary buildings stand. An island outline stands if its representative point lies inside, or if `keep` lists its ID, unless `remove` lists it. The IDs are those of the stock file: `island-ctrn-<classid>` or `island-osm-<way|relation>-<id>`.
- `height.rule` is `storey-rule`, two storeys below 50 m², three below 180 m² and four above at 3.1 m, capped at `storeyCap` storeys if given; or `today`, which keeps the Today height. The default is the storey rule.
- `heights`, optional, gives a building its own height by ID where a dated source gives one, such as a church's or a hotel's: finite positive `metres`, a `grade` (A–D), a bilingual `note` and `sources`, the IDs of the entry's sources that give it. The wall's card shows that grade, note and those sources for its height. Where a source that describes the building, such as a catalogue record, supports a better appearance grade than the entry's, an optional `appearance` gives that `grade` (A–D) and a bilingual `note`, which the card shows with the same sources, as for San Lazzaro's monastery in 1997.
- `surfaces` gives the edition's dated land and water: shorelines, reclamations, filled or dug channels and islands that did not yet exist. Each takes a `kind` of `water`, `land`, `reclaimed`, `garden`, `paved` (the edition's paved ground, which the citywide paving draws on the islands only from these surfaces) or `site-locator` (a documented building whose footprint is not established, marked without drawing one). It may take a bilingual `label` and `note` and its own six `grades`, A–D or N for an attribute that does not apply, for its evidence record; without them its height and roof are N. It joins the [surface revisions](../../../public/city/revisions.geojson) for that edition with the area's id in its `area` property, from which the style and the shore tiles draw it. Water also clears the island walls beneath it. No city pipeline reads the island surfaces, so they leave the city’s walls and roofs as they are without island input. The bake starts from modern water, so an island made later, such as Sacca Sessola, stands in every edition until an entry draws water over it.
- `sites` gives the plan of each detailed site's model, which no island wall enters in any edition, Today included, so a stock outline such as a bell tower's gives way to the model that draws it. Each clearance must hold the model's plan and is checked like a built extent.
- `blockGroups` lists massing where the evidence is at block scale, such as a fitted plan whose error allows blocks but not single buildings. Each group has a slug `id`, a Polygon or MultiPolygon `geometry` on the edition's land, a whole number of `storeys` from 1 to 8, a façade `type` of [`src/facade-types.js`](../../../src/facade-types.js) or `none` for a church, tower or works that takes no house façade, its own six `grades` (A–D), `sources` and bilingual `note`. It may give its `frontage`, the LineString or MultiLineString of its edges that face a street, canal or quay; a row `depth` from 4 to 30 m, 12 by default; and `whole: true` for a group that is one documented building. See [Block groups](#block-groups).
- `landmarks` records the state of the area's detailed sites by id. The bake writes them to the `islands` record of [bake overrides](../../data/period-city/bake-overrides.json) for the island landmark models to read.
- Every entry gives `grades` for all six attributes, its `sources`, each with an id, a title and an https link, and an English and an Italian `note`. Every wall the entry places carries that note, those sources and those grades.
- A built extent or surface must be a valid Polygon or MultiPolygon inside the area's own polygons widened by the model's 330 m of water, and must not reach the city rectangle or another island area. The area's own registered ground stays open where the city rectangle covers it, as at Certosa and the west tip of the Vignole. A wall fragment that a surface or mask leaves standing off the area's registered ground is not drawn, and the bake counts such fragments in its record. `keep` and `remove` must name IDs of the area's own stock, and `landmarks` must map ids to states.
- A source the research directory marks restricted, or one given with `"rights": "restricted"` or `"public": false`, such as an island sheet of the Austrian cadastre before its clearance, stops the bake. Links are compared without their fragment or trailing slash.

The landmarks of c. 1200 and c. 1346, Torcello, Santi Maria e Donato and San Nicolò, belong to the early editions and do not change. From 1500 the Torcello group and San Martino of Burano are drawn by [`burano-torcello-sites.js`](../../../src/burano-torcello-sites.js), which reads their states from the Burano–Torcello input. The Sant’Andrea fort and Sant’Erasmo’s named structures, the Tezon Grande, the Torre Massimiliana, the Ridotto Nuovo’s casemate and the parish church, are drawn by [`sant-andrea-fort.js`](../../../src/sant-andrea-fort.js) and [`sant-erasmo-works.js`](../../../src/sant-erasmo-works.js), which read their states from the Sant’Erasmo input.

## Block groups

The city draws 1500 and c. 1729 as block-group roof units because no survey of those dates places single buildings ([block groups](period-city-blocks.md)). An island edition can do the same where its evidence is at block scale. The bake draws each group after the area's island walls of that edition, cut around those walls, the edition's dated water and masks and the area's detailed-site clearances.

- **Typological units.** A group's built land is rendered as Venetian fabric after the row house ([Trincanato, *Venezia minore*](https://archive.org/details/guidetovenetiand0000trin)), not one slab. Along the edges it fronts the bake lays a band of an illustrative 12 m depth, unless the group gives its `depth`, and splits it into roof units at subdivision points a nominal 8–12 m apart along the frontage; neither dimension is taken from Trincanato's plates. Each unit has its own pitched roof, its ridge along the frontage and the edition's period façade of the group's type, and its storeys are the group's, one more or one fewer by the hash of its ID. The block's interior is left open as courtyards and gardens, unless the part is narrower than two row depths, when the band fills it; a part of about two houses or less is one unit. A group without `frontage` fronts its whole boundary. Where a group gives its `frontage`, a part the frontage does not reach has no row: it stays open, or is filled if it is narrower than two row depths. The spacing is drawn from the hash of the part's ID, so the same input gives the same units. A unit's ID is the part's, `island-block-<area>-<group id>` with `-2`, `-3` for further parts, followed by `-u1`, `-u2` and so on along the frontage.
- **Grades.** A unit keeps its group's position, height and date grades; its footprint is D, because the subdivision is typological, not a known building, and its roof and façade are C by type. Its card says the units are a typological rendering of documented built land, not individual buildings, and cites Trincanato for the footprint, height, roof and appearance.
- **Whole groups.** A group with `whole: true`, such as one documented building given its own outline, is drawn as one wall with its storeys and its own grades, its roof generated along its long axis.

The walls take the city's block source, `period-city-blocks`, so the period façades and the roofscape treat them as the city's roof units, and a unit unchanged between consecutive editions is drawn once across them, as one wall with one roof mesh. Groups of one edition must not overlap, and a group follows the same rules of ground, sources and restricted links as the rest of the entry. The bake counts each edition's group walls in the `blockWalls` of the area's record.

Typical grades for a group are position C, footprint C or D, height C or D, roof D, appearance C or D by type and date C. A group is not a building: where a dated source shows a building itself, keep its outline or give it a whole group of its own outline, and say so in the note.

## Rebuild

Fetch the footprints and the LiDAR cells, then build the island stock before the city bake in [Rebuilding the dated geography](city-geography.md). The LiDAR rasters stay outside the repository.

```sh
python3 scripts/fetch-veneto-lidar.py "$TMPDIR/lidar" --cell 81532:C45421236_0202 --cell 81538:C45401236_0202 …
uv run --python 3.13 --with 'shapely==2.2.0' --with rasterio python scripts/island-stock.py --fetch --lidar "$TMPDIR/lidar"
uv run --python 3.13 --with 'shapely==2.2.0' --with mapbox-vector-tile python scripts/lagoon-context.py
uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'period_city_islands_test.py'
uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'island_stock_test.py'
```

The summary lists the 21 contract-140 cells read on 11 December 2026. The 1 m cells over the east of Sant'Erasmo and the Tresse were not fetched.

**Appearance regrade, 12 December 2026.** The first build graded appearance C wherever an OpenStreetMap outline matched or contained a footprint, typed or not. The stock was regraded without a rebuild, because the cached sources and the LiDAR rasters were no longer at hand and a fresh fetch would have moved outlines and heights. The OpenStreetMap buildings were fetched as they stood at 02:00 UTC on 11 December 2026, by the build's own query run against the Overpass API's history with `[date:"2026-12-11T02:00:00Z"]`; the same 5,857 outlines stood at the same versions at 00:00 and 03:00 UTC that day, so the hour of the first fetch does not matter. The CTRN footprints were fetched again from the same `rv:edifici_veneto_feb2022` layer. The script's `footprints()` rebuilt each wall's matching and containing outlines from them, over the area polygons the stock was built from (commit `ec8de315a`, before the Certosa's breakwater, tidal flat and mud flat joined Sant'Erasmo). The rebuilt rows give every area's survey and OpenStreetMap counts, and for each of the 7,485 walls its area, source, type, intersection over union, OpenStreetMap reference, and version for an outline drawn on its own, survey state and year, its old appearance grade and its other five grades, with every drawn part inside its rebuilt footprint. Only the appearance grades and the summary's appearance counts were rewritten, with the script's `grades()`: 4,262 walls went from C to D and 32 from D to C, survey footprints whose matching outline gives a type but covers less than half of them. By area, C to D and D to C: Murano 790 and 6, Burano–Torcello 450 and 5, Sant'Erasmo 381 and 9, the Lido 2,530 and 12, the minor islands 111 and 0. A full rebuild grades by the same rule.

**Dated heights and open roofs, 12 December 2026.** The same snapshot and footprints rebuilt every wall's row. Each wall kept its committed height and method, except the four [dated heights](#dated-heights), which took the table's as `build()` does. The script's `feature()` then wrote every wall's properties, and its `write()` wrote the files, after it had written the unchanged stock and summary back byte for byte. 7,445 of the 7,485 walls came out identical. The four dated walls changed only their height, method, height grade (the bell tower's, D to C), `heightNote` and `heightSources`, and the Excelsior and the Des Bains dropped their LiDAR cell counts. The 36 [open roofs](#open-roofs) changed only their appearance, C to D, and gained `openRoof`. Geometry, IDs, order and the collection's sources are unchanged. In the summary only the height methods and the height and appearance counts moved: on the Lido, two LiDAR heights, one storey count and one storey rule became four dated heights.

The citywide period paving, from the `period-paving` work, has not reached `main`. The island areas draw OpenStreetMap's pedestrian surfaces with the edition's paving pattern, as the city does, so that work reaches the islands through the same layer.

**Attribution.** Regione del Veneto, Edifici del Veneto, IODL 2.0. © OpenStreetMap contributors, ODbL 1.0. Ministero dell'Ambiente e della Sicurezza Energetica, Piano Straordinario di Telerilevamento, Veneto 2 m DSM First and DTM, contract 140, CC BY 4.0.
