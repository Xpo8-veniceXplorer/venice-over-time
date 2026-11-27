# Building heights for Today and 17 September 1997

Run the standalone pipeline from the repository root after `npm ci`.

```sh
PYTHONDONTWRITEBYTECODE=1 uv run --with 'shapely==2.2.0' python -m scripts.period_city.modern
```

The outputs are `data/period-city/today-heights.json.gz`, `city-1997.geojson.gz` and `modern-summary.json`. Both compressed outputs use sorted JSON keys and zero gzip modification time. Today is a lookup by `osm-<id>-<digest>`. The 1997 GeoJSON uses the same IDs, slots `first: 6` and `last: 6`, six attribute grades and their source IDs, and English and Italian evidence notes. The tables are candidates for integration. The bake's separate surveyed walls carry their own CTRN geometry and eaves. [Coverage and provenance counts](../data/period-city/modern-summary.json)

## Stock and height evidence

These height-source labels follow the P4 brief. In the candidate lookup, A means a measured CTRN eaves value and B means an explicit OSM height. For 1997, B means a carried-back CTRN measurement with an assumption of persistence. The atlas's published accuracy standard uses C for persistence from a later survey, and its survey evidence grades the current CTRN Today carry-forward C. Resolve how the candidate labels map to published grades at integration. [Accuracy standard](citywide-3d-delivery-plan.md#accuracy-standard) · [Published survey grades](city-survey-evidence.md)

The pipeline runs `node scripts/city-extract.mjs` against the pinned 15 November 2026 OpenFreeMap extract. It follows the bake's group, sort, clip and overlap order, applies the bake's 18 m² floor, and imports its footprint digest before simplification. The 6,351 IDs identify stock components, which can comprise several physical buildings. The seven production polygons assign each component by largest intersecting area. A separate count covers components outside those polygons but within the bake bounds. [Extract and attribution](../public/modern/CREDITS.txt) · [Production areas](../data/production-areas.geojson)

1. **CTRN eaves (A in Today, B in 1997).** The pipeline validates each survey measurement with the bake's rules. At least 75% of a survey polygon must lie on stock fabric, and a candidate hit must include at least half of that survey component. Qualifying hits must collectively cover at least half of the target footprint. Where the tile merges buildings, the area-weighted median selects one observed eaves elevation after deduplicating overlaps. The entry records the selected survey ID, the contributing IDs and the total cover. It describes a representative eaves elevation for that stock footprint. [Survey sources, acquisition dates and caveats](city-survey-evidence.md)
2. **OSM height (B in Today).** A source OSM geometry must cover at least 60% of the stock outline and vice versa. The pipeline uses explicit `height` in metres, or converts tagged feet. Plausible tags range from 2 to 110 m. OSM typically measures relative to the ground and can include the roof. CTRN `gronda` is an elevation in the survey's vertical reference. These conventions differ and the source field identifies the convention available for each value. [OpenStreetMap height](https://wiki.openstreetmap.org/wiki/Key:height)
3. **OSM levels (C).** The multiplier is the median of CTRN eaves elevation divided by OSM `building:levels`, using 134 strongly matched survey IDs once each. The fit is **3.7692 m per storey** on the bake's eaves scale. The multiplier absorbs the typical elevation of the survey foot. The pipeline accepts whole and half-storey tags. Holding out 26 survey IDs (every ID divisible by five) gives **1.847 m mean absolute error**, 1.045 m median absolute error and 2.630 m RMSE against their CTRN eaves. The sample covers mapped storeys, so the error measures only that population. [OpenStreetMap building levels](https://wiki.openstreetmap.org/wiki/Key:building:levels)
4. **CTRN comparables (C).** Untagged footprints use the median eaves of survey-matched neighbors in the same connected fabric. A 1 m gap tolerance admits tile seams. Contiguous fabric approximates blocks and can join opposite sides of very narrow lanes. In blocks with no matched neighbor, the pipeline tries the area-and-type cohort, the citywide type cohort, the area cohort and finally the citywide survey. The separate `ctrn-type-median` source identifies 2,418 such inferences in Today and 2,416 in 1997.

The tile's `render_height` preserves the bake's overlap order. Explicit height, levels and façade-type hints come from the compact `osm-tags.json.gz` snapshot. It stores the strongest matching raw OSM feature reference, tags and overlap for each eligible stock component. The source snapshot uses the same nominal timestamp as the tiles. To refresh it, save a dated Overpass response in a local staging directory and pass the file via `--osm-overpass`.

```sh
curl -fsSL -G 'https://maps.mail.ru/osm/tools/overpass/api/interpreter' \
  --data-urlencode 'data=[out:json][timeout:70][date:"2026-11-15T08:00:22Z"];nwr[~"^(building|building:part)$"~"."][~"^(height|building:levels|historic|start_date|construction:date|name)$"~"."](45.419,12.303,45.453,12.377);out geom;' \
  -o .worktrees/modern-osm.json
PYTHONDONTWRITEBYTECODE=1 uv run --with 'shapely==2.2.0' python -m scripts.period_city.modern \
  --osm-overpass .worktrees/modern-osm.json
```

OSM geometry and derived tag matches are © OpenStreetMap contributors, ODbL 1.0. CTRN values derive from ARPA Veneto Edifici, CC BY 3.0. The Veneto LiDAR verification found no usable paired returns for building eaves. The outputs use the pinned CTRN survey, whose base mapping is 2007 or earlier and includes later updates of uncertain acquisition date. [OSM attribution](https://www.openstreetmap.org/copyright) · [CTRN source](https://gaia.arpa.veneto.it/layers/geonode:v_edifici) · [LiDAR coverage](veneto-lidar-verification.md)

## 1997 building set and checks

The dated inventory records confirmed later forms, cases owned by the existing bake, and unresolved changes. It includes the People Mover, Ponte della Costituzione, La Fenice, the Junghans conversions and new residential ranges, ex Fregnan, Molino Stucky and port additions. An `after` and `by` interval dates the observable change when the completion date is unknown. Unresolved stock is retained with inferred height. The inventory covers the investigated sites and sampled blocks. Additional construction and demolitions, especially smaller replacements, can remain in the proxy. Buildings demolished before the modern extract are outside the stock baseline. [Post-1997 inventory](../data/period-city/post-1997.json)

For Giudecca, the pipeline uses the published 1997 scene mask and the existing stock cutouts, with the same 0.35 m allowance and held envelopes as `trim_stock`. Of 147 affected stock components, the mask suppresses 93 and clips 54. The existing scene has 93 building shapes. Inventory actions suppress ten more stock components beyond the mask. The 1997 bake's landmark, crossing and ferry-platform masks suppress a further 35 stock components and clip partial overlaps. The inventory reproduces the fixed landmark and crossing cutouts in geographic coordinates. The pipeline imports the dated build masks, including the two ferry platforms. [Published Giudecca scene](../public/city/giudecca-1997.geojson) · [Giudecca cutouts](../data/giudecca-1997-stock-cutouts.json)

The spot check compared **56** stock envelopes, eight per production area, with August 1996 monochrome and 9 July 1998 color MASE orthophotos. It sampled the pinned windows by stable ID, prioritized CTRN matches and spaced the picks apart. Forty sample IDs had a Today survey match. Both flights show a consistent roof envelope for 39 of the 56. Seventeen are inconclusive, for example where a roof is obscured, where adjacent roofs merge, or where part of the modern footprint falls in open space. The 56 spot checks include the inconclusive results. Each row records a building ID and anchor, with both image links and flight-index queries under its view. Use the anchor to locate the same outline in each recorded bounding box. [Per-building observations and WMS requests](../data/period-city/1997-aerial-checks.json) · [Nearest aerial evidence](city-survey-evidence.md#1997)

The flights support roof presence at their dates. Oblique or street-level photographs would be needed to verify façades, and an independent elevation survey would be needed to verify eaves. Plausible CTRN matches carry the measured eaves into 1997 at grade B under an explicit persistence assumption. An inconclusive or changed aerial match, or an unresolved inventory entry, falls back to grade C. The same C applies to the modern tag and neighbor estimates for 1997. Position, footprint, roof and appearance are inferred. Façade types use tags, size and height as cues, with Trincanato's domestic typology as context for generic houses. [Domestic architecture source](https://archive.org/details/guidetovenetiand0000trin)

## Integration

The signed Dorsoduro and Santa Croce 1997 packets require grade D for 666 and 730 surviving IDs, respectively. The new candidate height sources assign those rows B or C. The existing ordinary-review hook checks the grade against the signed packet and rejects a mismatch. Reconcile those packets against the candidate evidence before passing the updated grades to the hook. The summary records the affected counts and packet paths. [Dorsoduro signed packet](../data/district-work/dorsoduro-1997-ordinary-review.json) · [Santa Croce signed packet](../data/district-work/santa-croce-1997-ordinary-review.json) · [Review hook](../scripts/ordinary_review.py)

## Coverage

| Population | Before | Candidate output |
| --- | ---: | ---: |
| Today, bake wall count supplied for P4 | 7,644 of 13,350 rendered walls with CTRN eaves (57.26%) | An evidence-backed fallback exists for every OSM stock ID |
| Today, stock lookup | 0 of 6,033 published OSM wall IDs have an A–C height source (0%) | 6,351 of 6,351 have an A–C source (100%). Of those, 575 have a direct survey match (9.05%) |
| 1997, stock reconstruction | 0 of 6,199 published OSM wall IDs have an A–C height source (0%) | 6,213 of 6,213 have a B–C source (100%), including 547 carried CTRN eaves (8.80%) |

The bake's wall count includes separate CTRN survey polygons laid over modern stock. One tile footprint can produce many such walls. For the published OSM baseline, each distinct `osm-` ID with a wall at zoom 16 counts once per edition. The candidate denominator is the stock footprint set after the edition-specific exclusions. The estimates still need integration and visual review in the dated renderer. [Machine-readable coverage by area, source and grade](../data/period-city/modern-summary.json)
