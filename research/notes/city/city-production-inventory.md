# Building inventory and remaining production

The [production-area GeoJSON](../../data/production-areas.geojson) contains eleven attributed city production features and 52 island outlines for the five island areas, which [The island areas in the city bake](islands-bake.md) describes. Six city features define the core sestieri. Giudecca is its own production area, supplemented by the Sacca Fisola polygon. San Giorgio Maggiore is assigned to San Marco. The Castello work area includes the existing mapped Sant’Elena land tracing, taken from the November 2026 OpenFreeMap extract. The Santa Croce work area includes both moles and the terminal head of Stazione Marittima, from OSM way 306834563 version 21. These are modern ownership extents for audit sampling across all eight editions. Historical shorelines remain in the evidence inventory. OpenStreetMap contributors provide these data under ODbL 1.0. [Sant’Elena tracing](../../data/district-work/castello.json) · [Port footprint](https://www.openstreetmap.org/way/306834563/history/21) · [OSM attribution](https://www.openstreetmap.org/copyright) · [Nominatim source records](https://nominatim.openstreetmap.org/lookup?osm_ids=W216882411%2CW216882423%2CW216882424%2CW216882429%2CW216882430%2CW216882432%2CR2683672%2CR5311604%2CW216882427&format=jsonv2&polygon_geojson=1)

The inventory reads the highest-zoom local city tiles. It clips tile buffers to avoid repeated area at seams, groups wall footprints by stable building ID and edition, and assigns the district with the greatest mapped overlap. A tie uses alphabetical district slug order, and all intersected districts are recorded. Each ordinary building is counted once per active edition. The separately authored terminal and exhibition volumes are mandatory reviews in the evidence register. Reported unassigned IDs have footprints outside the mapped districts. The production team can review them separately when checking areas such as the docks. [Evidence and review records](city-evidence.md)

Install the repository's Node dependencies before running the inventory from the repository root.

```sh
set -o pipefail
node scripts/city-audit-tiles.mjs \
  | uv run --with 'shapely==2.2.0' python scripts/city-audit-inventory.py \
  > city-inventory.json

node scripts/city-forecast.mjs baseline city-inventory.json > city-baseline.json

node scripts/city-audit-tiles.mjs \
  | uv run --with 'shapely==2.2.0' python scripts/city-audit-inventory.py \
      --area san-polo --era 1846 --run "$(git rev-parse --short HEAD)-1" \
  | node scripts/evidence-audit.mjs sample -
```

The first command exports the 56 counts, unassigned IDs and cross-boundary IDs. To review a draw, keep the sampling input as a file and make the audit findings against that exact inventory and run identifier. The audit input produced from tiles leaves `inventoryComplete` false. It describes the rendered features, including proxies. The historian and artist still need to check which parcels or block groups belong in the complete edition inventory.

The baseline counts those rendered ordinary features by area and edition, records dated work across areas, and distinguishes principal forms from their edition reviews. Rialto’s three-date and Accademia’s eight-date pilot forms have a record, including supported absence at Accademia. The Giudecca difficult case lists the Sacca Fisola and San Biagio revisions. The Castello case lists the separating island, channels and northern dry docks. Their distinct revisions can be used as identified units in time logs. These checks share source work when they concern the same dated event. The 1808 cadastre provides a separate reference population to reconcile against the Austrian sheets. [Cadastral reference counts and limits](cadastre.md)

## Published tile inventory

These are counts of distinct ordinary IDs in each edition, from the commands above at `f2c174c4` on 29 November 2026. The last bake (I4) will change them again. Historical totals describe the rendered geometry, including proxies. Today includes both source-backed and inferred geometry.

| Area | 1500 | c. 1729 | 1846 | c. 1863 | c. 1886 | 1913 | 1997 | Today |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cannaregio | 3,908 | 4,068 | 4,068 | 4,009 | 4,001 | 3,999 | 1,726 | 1,730 |
| Castello | 3,023 | 3,085 | 3,066 | 3,085 | 3,108 | 3,094 | 1,249 | 1,251 |
| Dorsoduro | 2,668 | 2,665 | 2,668 | 2,674 | 2,653 | 2,641 | 666 | 668 |
| San Marco | 2,429 | 2,464 | 2,531 | 2,531 | 2,507 | 2,506 | 811 | 815 |
| San Polo | 1,596 | 1,597 | 1,896 | 1,896 | 1,883 | 1,862 | 321 | 319 |
| Santa Croce | 1,558 | 1,575 | 1,558 | 1,569 | 1,574 | 1,564 | 720 | 734 |
| Giudecca | 334 | 334 | 333 | 331 | 336 | 333 | 377 | 462 |
| Outside mapped areas | 232 | 232 | 232 | 232 | 232 | 232 | 308 | 326 |
| Cross-boundary, included above | 4 | 4 | 4 | 4 | 4 | 4 | 20 | 20 |

The inventory contains 107,429 assigned ordinary feature–edition entries. The La Fenice stage house has its own record and leaves the Today ordinary population. In 1500 and c. 1729 most entries are block roof units, and from 1846 to 1913 1808 parcel walls. Both are smaller units than the modern outlines they replace. [Building parcels in the city bake](period-city.md#in-the-city-bake) It reports 12 open area–edition reviews, 16 distinct modeled principal forms across 64 site–edition reviews, and 96 distinct dated evidence records. Rialto’s pilot covers three editions and two modeled forms, and Accademia’s pilot covers eight editions and two modeled forms plus open-water states. The difficult cases each record three geometry IDs. Sacca Fisola has three dated evidence records and the Arsenale basin has two.

The fixed draw `source-verification-8058ed684a30-1` covers 2,784 ordinary samples and 862 mandatory record appearances in 56 packets. Palazzo Balbi enters the mandatory set for c. 1729 in Dorsoduro. The seven surveyed Today walls in Cannaregio, Castello and Giudecca have mandatory records. Removing the nine later theatre proxies reduces the ordinary San Marco samples from 41 to 40 in both 1500 and c. 1729. Today’s Dorsoduro packet adds the mapped Accademia boarding connections to its mandatory review. The San Polo 1846 packet draws 30 of 317 ordinary IDs alongside seven mandatory records. On 29 November 2026 the review register records 44 of the 56 city rows as passed. The 12 open rows are San Marco in 1500, c. 1729, 1846 and 1913, and all eight Giudecca editions ([release status](../../../docs/release-status.md)). [Current draw](../../../public/reviews/building-draws.json) · [Ordinary audit findings](../districts/ordinary-audit-findings.md)

### Frozen release baseline

Collection `42e9572cb73282229b3b063a14b4a36b1870325717d1d2669017c32c92097275` used the following populations. Its fixed draw `accademia-platforms-2` sampled 2,762 ordinary entries from 51,416 assigned feature–edition entries and recorded 550 mandatory appearances. The intervening `port-santelena-1` draw sampled 2,790 ordinary entries from 52,005 assigned entries after the production-area expansion. Findings recorded against those draws retain their original sample membership. [Frozen release draw](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3cf3d7a2dbd4fb83cd54f14c936d1cafa8953980/public/reviews/building-draws.json) · [Frozen release handoff](../../../docs/city-release-handoff.md)

| Area | 1500 | c. 1729 | 1846 | c. 1863 | c. 1886 | 1913 | 1997 | Today |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cannaregio | 1,679 | 1,679 | 1,679 | 1,679 | 1,687 | 1,687 | 1,731 | 3,200 |
| Castello | 1,050 | 1,051 | 1,050 | 1,050 | 1,075 | 1,075 | 1,103 | 3,089 |
| Dorsoduro | 587 | 587 | 587 | 587 | 587 | 587 | 668 | 1,576 |
| San Marco | 817 | 817 | 817 | 817 | 817 | 817 | 817 | 2,091 |
| San Polo | 321 | 321 | 321 | 321 | 321 | 321 | 321 | 952 |
| Santa Croce | 607 | 607 | 607 | 607 | 609 | 609 | 674 | 1,236 |
| Giudecca | 369 | 369 | 369 | 369 | 369 | 371 | 462 | 843 |
| Outside mapped areas | 291 | 291 | 296 | 296 | 306 | 306 | 540 | 710 |
| Cross-boundary, included above | 20 | 20 | 20 | 20 | 20 | 20 | 20 | 33 |

### Census cross-check at Sant’Elena and Stazione Marittima

The 2021 ISTAT sections place both 1997 study outlines in municipality `027042` and submunicipal area `27042001`, Venezia–Murano–Burano. The western mole lies inside section `270420001000`, classified as port infrastructure. That section covers 547,584 m², about 3.89 times the traced mole. At Sant’Elena, 43 sections intersect the tracing by at least one square metre. The largest intersection occupies 102,720 m² of sports section `270420000439`. Another 19,263 m² lies in water section `270420000766`. These areas were measured in the census files’ WGS84 / UTM 32N projection. ISTAT supplies its data under CC BY 4.0. [2021 submunicipal boundaries](https://www.istat.it/wp-content/uploads/2025/04/ASC_21.zip) · [2021 Veneto census sections](https://www.istat.it/storage/cartografia/basi_territoriali/2021/R05_21.zip) · [ISTAT definitions and licence](https://www.istat.it/wp-content/uploads/2024/07/Descrizione-dei-dati-Basi-territoriali.pdf)

The census geography establishes the municipal area and the 2021 census land-use classifications. It supplies no finer sestiere field for these sections. The Port Authority identifies Stazione Marittima, while La Biennale gives a Castello address for the nearby Giardini. The historical waterline in each edition requires its own evidence. [Port Authority](https://www.port.venice.it/in-evidenza/commissario-crociere-venezia-aggiudicato-il-contratto-per-la-progettazione-dellintervento-di-dragaggio-di-accesso-alla-stazione-marittima/) · [La Biennale](https://www.labiennale.org/it/sedi/giardini-della-biennale)

The 1997 Landsat outlines use 30 m pixels. In UTM zone 33N, Castello contains 302,056 m² of the 342,658 m² Sant’Elena trace. Of the 40,601 m² outside the district, 40,599 m² coincides with mapped modern water. Santa Croce contains 127,947 m² of the 140,750 m² western mole trace. Modern water accounts for 12,697 m² of the 12,802 m² outside Santa Croce. Neither trace intersects another production district. The remaining 2 m² and 105 m² are below what these images can resolve along the quay. [Production boundaries](../../data/production-areas.geojson) · [District extents](../../../public/reviews/traced-extents.json) · [17 September 1997 Landsat acquisition](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LT05_L2SP_191029_19970917_02_T1)

## Recalculate the remaining finish window

Time each accepted unit through research, digitization, engineering and review. For each role, capture accepted units, hours by unit and available weekly hours. Time the interval between an archive request and delivery and identify which tasks actually wait for it. Record one-off tasks such as release verification separately. The delivery plan's provisional window remains 16–29 months from kickoff, with 22 months as the planning assumption. A forecast for remaining elapsed weeks requires measured rates and real staffing capacity. [Delivery plan](../../../docs/citywide-3d-delivery-plan.md#recalculate-the-finish-date-after-accademia)

Save the current queue as JSON with `tasks` in intended production order and `capacity` keyed by role in hours per week.

- A modeling, engineering, editorial or review task has `id`, `role`, `units`, optional `accepted`, and `hoursPerUnit` as a measured low and high value. Use a single unit for a one-off task and record its remaining hours as the range. Give release work a task with the necessary upstream dependencies.
- An archive wait has `id` and `waitWeeks` as the current low and high values. Use `after` IDs on whichever task it blocks.
- Either task can have `after`, listing IDs already defined earlier in the queue. Each role works through its own tasks in order. Different roles can work in parallel when their dependencies permit.

```sh
node scripts/city-forecast.mjs estimate current-queue.json
```

The estimator subtracts accepted units, computes remaining role-hours and schedules both bounds from the present date. It reports elapsed weeks and the dependency chain for each bound. If any working rates, staffing capacities or archive intervals are missing, it reports the missing inputs and leaves the estimate pending. Preserve the rate measurements and current inventory used to issue each forecast.

## Measure the extent of period tracings

Run the measurement against the production build. It checks the validity of every published polygon, maps it to metres in UTM zone 33N, and takes the union of all candidates for each area–edition before measuring. Intersections with the modern production boundary quantify how much of that extent contains a dated tracing candidate. The output also counts square metres traced beyond the modern boundary, including period water and former shorelines. These numbers describe the research layer. The [published measurement report](../../../public/reviews/traced-extents.json) also records SHA-256 digests for the district GeoJSON and modern boundaries used in the calculation. The bilingual district reader displays the measured and unmapped square metres for its selected edition. After publishing a changed geometry packet, regenerate the report from the build, then rebuild to include the new measurements.

```sh
uv run --with 'shapely==2.2.0' --with pyproj python scripts/measure-traced-extent.py dist > public/reviews/traced-extents.json
```
