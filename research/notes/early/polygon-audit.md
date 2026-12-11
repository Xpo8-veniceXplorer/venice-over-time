# Engineering audit of early polygons

Run the audit from the repository root. It reads the same site, landscape, sources and area ownership used by the atlas. The report covers terrain in all six early editions and site polygons from 421 through c. 840 (`siteAudit: true`). Standard output is a deterministic JSON report. The command exits with status 1 for a recorded engineering failure. The versioned build serves the same report at `/reviews/early-polygon-audit.json` within each release. The 30-row early coverage inventory remains a separate document. [Audit command](../../../scripts/audit-early-polygons.mjs) · [Coverage generator](../../../scripts/early-coverage.mjs)

```sh
node scripts/audit-early-polygons.mjs > early-polygon-audit.json
```

## Results from the delivered geometry

| Edition | Site records / polygon parts | Alternative site records | Site records with D | Terrain records | Working channel / mudflat / marsh / land | Scenario-sensitive cells / area |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| 421 · legendary | 12 / 39 | 0 | 12 | 37 | 10 / 8 / 8 / 11 | 15 / 70.43 km² |
| c. 540 | 15 / 44 | 1 | 13 | 39 | 11 / 8 / 12 / 8 | 18 / 126.65 km² |
| c. 700 | 11 / 11 | 0 | 11 | 38 | 11 / 6 / 9 / 12 | 13 / 125.99 km² |
| c. 840 | 20 / 22 | 5 | 20 | 40 | 12 / 6 / 6 / 16 | 14 / 127.28 km² |
| c. 1200 | — | — | — | 121 | 19 / 44 / 8 / 50 | 80 / 133.36 km² |
| c. 1346 | — | — | — | 138 | 23 / 43 / 7 / 65 | 91 / 134.71 km² |

Before 900 each terrain zone is one record, a multipolygon whose parts the 2002 channels and the Rivoalto creeks separate. The four editions hold 440, 463, 483 and 479 parts. From c. 1200 each part is its own record. All six editions cover about **558.65 km²** on the builder’s local area approximation. The sum of terrain polygon areas agrees with the rectangular scene extent within 1 m². The calculated sensitivity area agrees with the stored figure within 1 m². The Shapely 2.2 waterfront tests check that each terrain union equals the scene rectangle with no positive-area overlap. The JavaScript report checks ring closure, finite coordinates, bounds and positive net area. Its area sum checks conservation. [Landform construction and datum](../../data/early-lagoon/README.md) · [Early coverage standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard)

The report enumerates every site and terrain record and each polygon part within it, including extent, area, ring and vertex counts. It checks the support IDs against the viewer records, preserves their bilingual notes, and exposes all six grades. The terrain records recompute the class from the fixed surface and each low, working and high mean level. They verify that all scenarios use the same coordinates and height, and that the working rendering marks a change between low and high as sensitive. Counts report the cell classification before that display treatment. These are sensitivity counts for the model’s scenario bounds. [Landscape record implementation](../../../src/early-landscape.js) · [Matched datum and proxy limits](early-lagoon.md#what-the-observations-resolve)

## Absences, alternatives and evidence limits

- **421 and c. 540 at Rivoalto.** The delivered inventory contains zero site polygons for Rivoalto. In both editions the selected Rialto camera anchor falls inside a working channel cell. The model leaves the legendary foundation as text. The channel course remains inferred. [421 and c. 540 notes](early-421-540.md) · [Lagoon landforms](../../data/early-lagoon/README.md)
- **Malamocco and the mainland edge.** All four editions contain terrain polygons there and zero site polygons. Earlier Metamauco appears as an unlocated historical reference. This count describes the delivered model and leaves actual occupation and the old settlement position open. [Pact register](../../data/early-pact.json) · [c. 700 and c. 840 notes](early-700-840.md)
- **The ducal centre.** The castrum and first church models are absent through c. 700. The c. 840 report includes four separate readings and counts Dorigo’s atrium as a fifth alternative feature. Shared features appear once. Alternatives are mutually exclusive in the viewer, and their counts describe the review workload. [Ducal chronology and alternative plans](ducal.md)
- **Grade D within detailed sites.** Before 900 a detailed site may carry D only for height and roof, because no excavation preserves a wall height or roof. Examples are the heights of the traced Altinum monuments, the c. 540 Torcello warehouse roof and the schematic c. 840 ducal massing. Every other applicable detailed-site attribute is A, B or C. From 421 to c. 840, terrain and records without a roof, such as open ground, water, quays and the open-air Altinum monuments, carry roof N. Outside the detailed sites D still marks unresolved attributes, such as the c. 840 Olivolo castle footprint. Read D by attribute and with each record’s note. C identifies an inference or approximation, and A identifies a cited measurement for that attribute. Period-depiction grade B is unavailable in these four editions. [Northern evidence and publication limits](north.md) · [Rivoalto evidence](rivoalto.md)

The audit tests source resolution, attribution and consistency of the delivered geometry. Original measurement acceptance, interpretation of archaeological context, external specialist review and native Italian review remain pending. [Coverage review policy](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard)
