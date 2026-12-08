# Rialto block-group candidates from Ughi

Five hand-traced outlines follow visible blocks on both approaches to the Rialto Bridge as depicted by Lodovico Ughi, c. 1729. The period tracing viewer shows them in that edition. The selected outlines cover part of the blocks around the bridge. The map shows streets and some internal marks whose construction, ownership and use these outlines leave open. [Library of Congress sheet and rights advisory](https://www.loc.gov/item/2006629148/)

| Approach | Candidates and source checks |
| --- | --- |
| San Polo | The bridgehead group follows the stepped footprint west of the depicted bridge deck and leaves the wider open approach legible. A narrow diagonal row follows the parallel edges farther southwest. The canal-side opening and the lane between the two outlines remain clear. |
| San Marco | The northern group fronts the waterway labeled Rio del Fontego and turns at a lane. A smaller quadrangular group lies inland from the landing. A separate narrow row follows the frontage farther south. All three sit east of the prominent scan seam. |

The source inspection used a north-up mosaic of shipped Ughi tiles at zoom 16, columns 35012–35014 and rows 23460–23462. The trace coordinates refer to a 4× enlargement of the crop with mosaic pixel bounds `(320, 385, 600, 510)`, counted from the upper left. Hand-picked outlines were drawn back over the crop for an edge-by-edge visual check. The original map locates the bridge center around mosaic pixel `(440, 447)`. That mark helped identify both approaches and was left out of the geometry.

The export retains the atlas’s published Ughi registration. Its 13 held-out checks have a median offset of 35 m and P90 of 68 m. These are sheet-wide observations. The pilot establishes neither local residuals nor precise corner positions. Its block perimeters and date have grade B as a cartographic depiction. Geographic position is grade C because it comes from approximate registration. Height, roof, and appearance stay at grade D. The candidates use zero extrusion height, recorded dates apply only to the c. 1729 edition and specialist review remains open. [Survey registration and original control points](../../../scripts/surveys/README.md)

Recreate and verify the two bank datasets from the fixed pixel traces:

```sh
node scripts/trace-rialto.mjs
node scripts/trace-rialto.mjs --check
```
