# The island areas in the city bake

From 1500 onward the 3D model holds the city rectangle and five island production areas: `murano`, `burano-torcello`, `sant-erasmo`, `lido` and `minor-islands` ([production areas](../../data/production-areas.geojson), [plan](../../../docs/islands-3d-plan.md)). Today draws every island building at the city's quality. Every earlier edition, 1997 included, draws an island building only where the area's dated input places it. Until the area builders write that input, the islands stand empty before Today, on today's ground and water.

## The model's extent

Each island area is drawn from its OpenStreetMap island outlines, one feature per island with its way or relation and version. San Michele and San Cristoforo stay with the San Michele work. Pellestrina, the mainland, the Porto Marghera islands, Forte Marghera and the Treporti shore stay outside, and so do the unnamed salt-marsh islets, which hold no building.

[`lagoon-context.py`](../../../scripts/lagoon-context.py) widens each island area by 330 m over the water around it, never over land that no area holds, and joins the city rectangle. Marsh islets enclosed by that water stay in the model as modern ground. The muted context covers everything outside, the haze fades the model into it over 320 m, and the script writes a simplified copy for the status check ([`src/model-region.json`](../../../src/model-region.json)). Its bounds, `cityModelBounds` in [`src/lagoon-coverage.js`](../../../src/lagoon-coverage.js), bound the building, shore and base-map tiles. The bake writes an empty tile wherever those bounds hold no building, so a view over open water loads no missing tile.

The city bake still clips the OpenFreeMap stock to the city rectangle. An OpenFreeMap part inside an island area, widened by 20 m, gives way to the island stock: Certosa, the west tip of the Vignole, San Secondo and two parts at Murano's southern quay. The dated Murano Colonna ferry platform keeps its city record ([ferry platforms](../districts/ferry-platforms.csv)), and the island walls give way to it. The modern height pipeline keeps those parts in its calibration and type medians, so no city height moves.

## Today's island stock

The pinned OpenFreeMap z14 layer merges terraced houses into block multipolygons: on Burano it holds 228 parts for 1,060 house numbers. [`island-stock.py`](../../../scripts/island-stock.py) builds the island stock instead ([stock](../../data/period-city/island-stock.geojson.gz), [summary](../../data/period-city/island-stock-summary.json)).

- **Footprints** come from the Regione Veneto building layer, the CTRN survey at 1:5,000 updated in 2010 (IODL 2.0). An OpenStreetMap outline of 11 December 2026 that the survey covers for less than half is added, less the surveyed parts. A building belongs to the island whose outline, widened by 20 m, holds its representative point. Where outlines overlap, the taller wins, and parts under 18 m² are dropped, as in the city bake.
- **Heights** come first from the 2008 MASE LiDAR, the eaves proxy of the [LiDAR check](veneto-lidar-verification.md): the 20th percentile of the surface above the terrain in a band 1.7–5.6 m inside the walls, with at least eight paired cells covering 75% of the band. Where OpenStreetMap gives a storey count and the proxy is below 60% of it, the proxy reads a courtyard or a low roof part and the storey count is used. On the Lido the proxy agrees with 59 of 86 OpenStreetMap storey counts within 3 m, with a median difference of 1.63 m. Next come an OpenStreetMap height, then a storey count at the city's calibrated 3.71 m. A house without any of these follows the storey rule of the parcel pipeline. Any other type takes the LiDAR median of its type in its area, or across the islands where its area has fewer than ten.
- **Coverage.** The contracted 2008 coastal cells cover the Lido and San Servolo, San Lazzaro, the Lazzaretto Vecchio and Poveglia. Their cells over Sant'Erasmo, the Vignole and the Certosa hold no valid return over the buildings. No contracted cell covers Murano, Burano or Torcello, and the ARPAV eaves service the city uses did not answer from the build machine on 11 December 2026. Most heights there follow the storey rule.

### Grades

| Attribute | Grade |
| --- | --- |
| Position and footprint | A for a survey footprint that an OpenStreetMap outline of 2026 matches with an intersection over union of at least 0.7; B for a weaker match, an unmatched survey footprint or an OpenStreetMap outline alone |
| Height | C from the LiDAR, an OpenStreetMap tag or the LiDAR median of the type in the area; D from the storey rule or a median borrowed from other islands |
| Roof | C, generated from the outline |
| Appearance | C where OpenStreetMap types the building, otherwise D |
| Date | B where OpenStreetMap confirms the survey footprint or maps the outline; C for a survey footprint that nothing confirms since 2010 |

Each wall's card gives the reasoning for its height and outline. The coverage rows give each area's commonest grade per attribute.

## The dated input

Each area has one file, `research/data/islands/<area>.json`, which only its area builder edits: [Murano](../../data/islands/murano.json), [Burano–Torcello](../../data/islands/burano-torcello.json), [Sant'Erasmo](../../data/islands/sant-erasmo.json), [Lido](../../data/islands/lido.json) and [minor islands](../../data/islands/minor-islands.json). The bake reads all five through [`period_city/islands.py`](../../../scripts/period_city/islands.py) and stops on any entry that breaks the schema.

```json
{
  "area": "murano",
  "note": "…",
  "editions": {
    "1846": {
      "builtExtent": { "type": "MultiPolygon", "coordinates": [] },
      "keep": ["island-ctrn-…"],
      "remove": ["island-ctrn-…"],
      "height": { "rule": "storey-rule", "storeyCap": 3 },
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
- `surfaces` gives the edition's dated land and water: shorelines, reclamations, filled or dug channels and islands that did not yet exist. Each takes a `kind` of `water`, `land`, `reclaimed` or `garden` and joins the [surface revisions](../../../public/city/revisions.geojson) for that edition, from which the style and the shore tiles draw it. Water also clears the island walls beneath it. The bake starts from modern water, so an island made later, such as Sacca Sessola, stands in every edition until an entry draws water over it.
- `landmarks` records the state of the area's detailed sites by id. The bake writes them to the `islands` record of [bake overrides](../../data/period-city/bake-overrides.json) for the island landmark models to read.
- An entry that draws walls or surfaces gives `grades` for all six attributes, its `sources`, each with an id, a title and a link, and an English and Italian `note`. Every wall the entry places carries that note, those sources and those grades.

The landmarks of c. 1200 and c. 1346, Torcello, Santi Maria e Donato and San Nicolò, belong to the early editions and do not change.

## Rebuild

Fetch the footprints and the LiDAR cells, then build the island stock before the city bake in [Rebuilding the dated geography](city-geography.md). The LiDAR rasters stay outside the repository.

```sh
python3 scripts/fetch-veneto-lidar.py "$TMPDIR/lidar" --cell 81532:C45421236_0202 --cell 81538:C45401236_0202 …
uv run --python 3.13 --with 'shapely==2.2.0' --with rasterio python scripts/island-stock.py --fetch --lidar "$TMPDIR/lidar"
uv run --python 3.13 --with 'shapely==2.2.0' --with mapbox-vector-tile python scripts/lagoon-context.py
uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'period_city_islands_test.py'
```

The summary lists the 21 contract-140 cells read on 11 December 2026. The 1 m cells over the east of Sant'Erasmo and the Tresse were not fetched.

The citywide period paving, from the `period-paving` work, has not reached `main`. The island areas draw OpenStreetMap's pedestrian surfaces with the edition's paving pattern, as the city does, so that work reaches the islands through the same layer.

**Attribution.** Regione del Veneto, Edifici del Veneto, IODL 2.0. © OpenStreetMap contributors, ODbL 1.0. Ministero dell'Ambiente e della Sicurezza Energetica, Piano Straordinario di Telerilevamento, Veneto 2 m DSM First and DTM, contract 140, CC BY 4.0.
