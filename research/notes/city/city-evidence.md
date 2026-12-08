# Evidence and review records

The coverage inventory lists seven production areas across eight editions. Its extent fields describe the areas to be reviewed. These descriptions include San Giorgio Maggiore and Sacca Fisola. The current ordinary geometry uses modern-outline proxies and selected historical changes. The inventory records outstanding parcel checks, uncertain water edges and missing measured dimensions. Sources in the candidate column still need acquisition, verification or reconciliation for that area and edition.

Run the audit commands from the repository root with the project’s Node version.

```sh
node scripts/evidence-audit.mjs inventory
node scripts/evidence-audit.mjs evidence request.json
node scripts/evidence-audit.mjs sample audit.json
node scripts/evidence-audit.mjs score audit.json
node scripts/evidence-audit.mjs residuals checks.json
```

An evidence request contains `eraId` and `id`, for example `{"eraId":"1846","id":"ponte-dell-accademia"}`. Detailed-site records carry the modeled state, six grades, bibliographic links and dated events. A grade for an absent site applies to the evidence supporting absence and the interpretation of the remaining site. Height and roof are inapplicable to the absent structure itself. Chronology from the existing place catalogue is a lead when the record still needs corroboration. A contemporary depiction dates what it shows. The publication date of a guidebook leaves the underlying survey date open. See the original [place observations](../../data/places.json), [registration design](../../../scripts/surveys/README.md), [model notes](city-landmarks.md), [geography notes](city-sources.md) and [Austrian sheet register](austrian-cadastre-sheets.csv) and [landmark source comparisons](landmark-source-comparisons.md).

## Assemble a review

1. Name the production area and edition. Export the stable ordinary feature IDs and assign area ownership before sampling. Use one ID per building from 1846 onward and one per block group for the first two editions. Tile fragments and roof tiers share the parent ID. Record any unassigned extent separately. For each source, confirm the archive record, depiction or survey date, publication date, scale, rights, acquisition state and archive quote where relevant. Attach any later source corrections to the same area–edition record.
2. Confirm the event interval with a primary record or two demonstrably independent sources. File a citation for each claim. Keep chronology leads, source date disputes and unresolved earlier forms visible until they can be resolved. Record the precision of each landmark dimension separately.
3. For each cadastral sheet, preserve the fit point IDs and independent check point offsets. Supply `sheetId`, `fitIds` and `checkPoints`, where each check point has `id`, `eastMeters` and `northMeters` measured from the source fit to the chosen reference. The residual report calculates the magnitude and nearest-rank 90th percentile, with a 3 m target. The five existing district-scale registration results are published in the survey notes. They are distinct from local cadastral fit checks.
4. After the artist traces all six attributes to their evidence, prepare the editor's sample. An audit input supplies `eraId`, `area`, `run` and `ordinaryIds`. Set `inventoryComplete: true` after ownership, extent and deduplication have been verified. Use the production revision and a run number as the run identifier. The draw samples 5%, rounded up, with a minimum of 30 or the whole population if smaller. It also lists the full detailed-site and dated-change review set. Preserve the inventory and draw with the audit.
5. To score a draw, add `findings` to the same input. Each finding contains `id`, `attribute`, boolean `supportsGrade` and a traceable `record` with the citation and review reasoning. For a change whose other attributes do not apply, record that conclusion in the finding for each affected attribute. More than 2% failures require corrections and a fresh draw with a new run identifier. A partial inventory or missing findings leaves the audit pending.
6. File the sample audit, fixed-camera images and unresolved interpretations. A reviewer who did not produce the batch checks its sources, dated event register, held-out residuals and sample findings. Record decisions by area and edition in `research/data/city-reviews.json`, using keys such as `san-polo/1846`. Release requires passed `research`, `artist`, `editor` and `independent` stages. From 421 to c. 840 an early area–edition also requires a passed `archaeology` stage. Each decision records its `status`, `reviewer`, ISO calendar `date` and evidence `record`. Use `passed` or `corrections-required`. An omitted stage is pending. Record any additional specialist or Italian opinion in its optional stage. The findings and coverage note identify the scope and uncertainty of each accepted approximation. [Review register](../../data/city-reviews.json)

The district and building inventories awaiting archival checks remain open. The register includes only the evidence and review records available in the repository. [Citywide accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard)

## Evidence cards

Per-building evidence cards are data. Each production area has one module in [`src/evidence-cards/`](../../../src/evidence-cards/index.js), and the reader looks cards up by edition and by the picked feature. To add a card, add one record to the module for the building’s area. The reader needs no change.

- `id`: a stable, unique name. Use the façade or feature ID when there is one.
- `edition`: an edition ID, or a list of them.
- `slot`: where the card appears. `card` replaces the whole record and needs `recordId`. `appearance` replaces the period-material section. `section` adds a collapsible section to the record. `record` adds one under the record ID. `intro` replaces the opening note with `text`. `trace` adds a section to a period tracing. `place` adds the record of `feature` to a landmark’s review panel.
- `match`: what the pick must carry. `feature` is the picked ID, `ordinary-building` for city walls. `building` is the wall ID or a list of them, and `facade` the face ID. `tier`, `base` and `height` must equal the tile values. `range` is `within` when the wall’s edition span includes the edition and `exact` when it covers that edition only. `flag` names a tile property that must be set. `trace`, `place`, `sample` and `heightSource` name a tracing, a place, a building or feature ID, or a height source. `parcelEdges: true` limits the card to walls drawn with dated parcel edges.
- `title` and `marker`: the section heading and the `data-` attribute that tests and end-to-end specs select.
- `blocks`: the paragraphs in order. `{ grade, label, text }` is a graded paragraph, where `label` is `measured`, `depicted`, `inferred`, `placeholder` or `unresolved`. `{ text }` is a plain paragraph and `{ paragraphs }` splits a note at blank lines. `{ findings }` lists graded attributes, and `view` or `link` adds a link to a camera or a released file.
- `sources`: records with `title`, `url` and `rights`, or IDs from [`evidence-sources.js`](../../../src/evidence-sources.js).

Write each text as `{ en, it }`, usually with `bi()`. Area modules hold data and may import other data modules, never a mesh module. Mesh modules keep their geometry and read card fields from the registry when they need them. A new kind of block or slot is a reader change: add it to the renderer in [`review-reader.js`](../../../src/review-reader.js) and to this list. [Registry checks](../../../test/evidence-registry.test.js)

## Prepared building samples

The atlas includes one reproducible draw for each of the 56 city area–edition records from 1500 through Today. The baseline is the published wall population for the named run. Open **Inspect the reconstruction → Building audit sample** to choose a building, read its grade or share its camera and stable ID. The downloadable file includes the mandatory features and event records for each area alongside its sampled ordinary building IDs. Each packet still needs its six attribute checks and review findings.

Rebuild the baseline after a geometry release. Choose a new run identifier for a fresh draw after corrections.

```sh
set -o pipefail
node scripts/city-audit-tiles.mjs \
  | uv run --with 'shapely==2.2.0' python scripts/city-audit-inventory.py --packets \
  | node scripts/sample-citywide.mjs source-verification-8058ed684a30-1 > building-draws.json
```

Compare the result to [the published draws](../../../public/reviews/building-draws.json) before replacing them. The published draw contains 2,784 ordinary feature–edition samples and 862 mandatory record appearances. An independent historian can also generate the 192 landmark approaches and 112 district views, with a camera and edition index against a built collection.

```sh
node scripts/review-cameras.mjs http://127.0.0.1:4188 review-images
```

## Period tracing downloads

Each row in the downloadable coverage inventory names its district’s full-precision GeoJSON when tracings exist for that edition. Resolve `traceGeometry` beside the inventory URL. Each feature retains its source IDs, date range, six grades and bilingual note. The file’s `sources` object carries the attribution and reuse terms. Source OpenStreetMap data and derivatives carry ODbL 1.0. [OpenStreetMap copyright and licence](https://www.openstreetmap.org/copyright)

The public build reads the [publication register](../../data/tracing-publication.json). Each entry records the SHA-256 of the checked research packet and the sources permitted for its geometry. Recheck the provenance and terms against the district study whenever coordinates, sources or notes change. Linked contextual consultations can have different terms from the source of the coordinates. The historical review decisions are recorded separately in the coverage inventory.

## Ordinary housing comparisons

Margaret Anne Morse’s Venetian housing discussion describes rows of attached rental houses facing a street or common courtyard. Figure 12 identifies an example on Calle Rielo, and the discussion cites Gianighian and Pavanini’s study of housing from 1492–1803. This arrangement gives an editor a comparison for the space between a row and its court. It does not supply a storey count or wall height for an unidentified row elsewhere in Venice. [Morse, p. 48 and fig. 12](https://hdl.handle.net/1903/4127) · [Gianighian and Pavanini, exhibition catalogue](https://openlibrary.org/books/OL43748883M)

Trincanato’s 1948 study has a 1995 English guide covering Castello and Dorsoduro. The catalogue records 160 drawings of buildings from the twelfth through eighteenth centuries. The digitized guide has restricted access. Matching the actual address, date and plate to a particular traced building remains necessary before using its section to infer a height or roof. [Guide record and acquisition details](https://archive.org/details/guidetovenetiand0000trin)

One published comparison identifies the case dei Cappello on Calle del Magazen, dated 1547, among the houses drawn by Trincanato. It discusses the organization of service rooms at ground level and residences above, with separate access to stacked dwellings. The same study distinguishes this standing example from Trincanato’s unbuilt 1947 Burano and Pellestrina designs. This case can guide a comparison of storeys at an identifiable frontage. [Study of Trincanato’s housing comparisons, pp. 227–229](https://uifs.zrc-sazu.si/sites/default/files/eng_proceedings_2_2.pdf)

## San Giacomo dall’Orio in 1500

Chorus Venezia dates the campo-facing apses to the fifteenth century and describes other work on the church through the sixteenth century. The 1500 candidate therefore shows only the three projecting ends of the apses. It uses the standing church’s mapped outline as an approximation of that surviving part. The plan of EPFL’s 1808 parcel `way/17044` (geometry ID 15926, San Giacomo dall’Orio parish) also shows three projections at this side of the church. The compact ends are visible individually in **Period tracings**. [Chorus church record](https://chorusvenezia.org/visita/chiesa-di-san-giacomo-dallorio/) · [Chorus catalogue API](https://www.chorusvenezia.org/wp-json/wp/v2/listdom-listing/7760) · [EPFL data](https://doi.org/10.5281/zenodo.16761169)

The [candidate](../../data/district-work/santa-croce-giacomo.json) uses three arcs of OSM way 138843481, version 10 of 16 May 2026. From south to north their terminal node pairs are 298932428–1522324116, 1522324108–1522325485 and 1522325496–1522326910. Closing each arc by a straight chord gives 10.93, 13.61 and 13.30 m² in UTM zone 33N. The chords are cuts across the fabric for comparison. The exact 1500 wall positions, dimensions and roof heights remain unresolved. [OSM object history](https://www.openstreetmap.org/way/138843481/history/10) · [ODbL](https://www.openstreetmap.org/copyright)

## Ca’ d’Oro in 1500

The Galleria Giorgio Franchetti describes the late Gothic house-fondaco on the Grand Canal, the original courtyard wellhead made in 1427 and Franchetti’s extensive restoration before the gift to the state in 1916. The [study area](../../data/district-work/cannaregio-ca-doro.json) locates this medieval building with the intersection of two later outlines. EPFL’s 1808 building polygon `way/13742`, geometry ID 10353, belongs to parcel 5149 in Santa Sofia. It measures 632.8 m² in UTM zone 33N. The 2026 OpenStreetMap palace outline measures 679.5 m², of which 422.8 m² lies inside the 1808 polygon. The shared area includes two components. This candidate leaves differences between the plans visible and the exact morphology in 1500 unresolved. Four separate courtyard polygons in the 1808 parcel and the museum’s account of the mosaic added by Franchetti preclude treating the present pavement as a dated plan of the original courtyard. [Museum history](https://www.cadoro.org/il-museo/) · [EPFL dataset](https://doi.org/10.5281/zenodo.16761169) · [OpenStreetMap way 162227289, version 37](https://www.openstreetmap.org/way/162227289/history/37)
