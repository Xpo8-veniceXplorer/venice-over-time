# Five Dorsoduro sites in the 1913 atlas

26 November 2026. The five dispositions use the frozen Dorsoduro ordinary draw. Its IDs, coordinates, order and coverage status stay as released. The 1911 balloon photoplan supplies dated evidence of roof coverage. The 1808 cadastral entries identify earlier gardens, courts, passages and candidate wall lines. The two-year carry from 1911 to the 1913 edition is an inference. The audit’s footprint, eaves, roof profile, finishes and construction dates remain at grade D. [Fixed draw](../../public/reviews/building-draws.json) · [Controls, observations and evidence](../../public/reviews/district-audits/dorsoduro-1913-five-sites.json) · [1911 photoplan](https://www.conoscerevenezia.it/?p=123301) · [1808 cadastre](https://doi.org/10.5281/zenodo.16761169)

| Draw | 1913 model | Open evidence |
| --- | --- | --- |
| 2 · Brusà | Four separate covered cores at Calle Franchi, the west bank, the short east roof and the south run. The interior pocket stays clear. | Court limits, through passages, roof joins and party walls. |
| 15 · Ognissanti | Eastern and Rio Ognisanti runs. The new roof cores leave space at the bright central court, planted strip, probable southwest court and Rio Terà corridor. A retained 5 m model wall crosses the corridor probe. | Southwest court edges, back ranges and wing additions. The 1866 fill dates the corridor. |
| 18 · Spezier | Three separate roof cores. The northeast envelope stops short of the passage near its traced end. The new cores stop short of the water-margin probe, which falls inside the retained 5 m model wall. | Small court limits, the Tagiapiera undercroft, the second passage and their widths. |
| 19 · Incurabili | North cross-range, small west service roof and patch across the lane. The former church site stays open within the main court. | Exact returns, service connections and north projections. The Zattere waterfront is outside the draw. |
| 24 · Sbiaca | Volume withheld. Its evidence record remains selectable at the frozen anchor. | The 1982 frames resolve the neighbors. OSM way 332735624 v1 on 14 March 2015 is the earliest mapping found that resolves the sliver. Its construction date and historical eaves are open. |

The 5 m walls carry the original display height into the four covered groups. The new horizontal envelopes are conservative picks within the visible coverage. The separately registered axis picks and candidate cadastral edges remain evidence of position and direction at their respective scales. The coarse caps and detailed roof meshes use the same schematic envelopes. [Rio Terà Ognissanti](https://www.conoscerevenezia.it/?p=38493) · [Incurabili church demolition](https://www.conoscerevenezia.it/?p=31813) · [IUAV 25 May 1982](https://circe.iuav.it/anteprime/foto-aeree/1982veneziacol/1982veneziacol_36_447.jpg) · [OSM way history](https://www.openstreetmap.org/way/332735624/history)

## Registration replay

Use the 7,416 × 4,344 scan with SHA-256 `ce2bc2cd9fceba7d8384bdc843ffb37e59f0f557a586a7b532785c8f483b77ff`. For each site convert the control coordinates to metres relative to the packet’s origin using its metres-per-degree factors. Fit independent east and north affine equations to the ground points marked `fit`. Apply the resulting coefficients to the source pixels. Withheld residuals are Euclidean distances in metres. Refit with each ground point omitted in turn for the leave-one-out range. Ognissanti’s northing refit from the listed coordinates changes the held-out distance by about a millimetre. The table uses the replayed values. The original raster is linked at source. [Reference scan](https://www.conoscerevenezia.it/wp-content/uploads/2026/01/Fotopiano-1911.jpg) · [Machine-readable replay inputs](../../public/reviews/district-audits/dorsoduro-1913-five-sites.json)

| Draw | Fit RMS | Held-out distances | Leave-one-out range | Working allowance |
| --- | ---: | --- | --- | --- |
| 2 | 0.37 m | 6.35, 2.22 m | 0.83–0.97 m | 7–9 m |
| 15 | 0.57 m | 1.22 m | 1.89–3.03 m | 4–6 m in the core, about 8 m to the west |
| 18 | 0.71 m | 2.23, 0.65 m | 2.19–4.56 m | 4–6 m |
| 19 | 0.61 m | 2.32 m | 0.66–2.11 m | 6–9 m at the north range |
| 24 | 0.58 m | 1.52 m | 0.73–1.61 m | 5–8 m |

## Shared bake files

This release changes 13 city tiles and three roof chunks. Decoding the tiles at z12–16 and comparing roof triangles and ridge strokes by edition and tone confines the geometry delta to the five target IDs in 1913. This includes shared output with the already released Carmini 1846 and Dorsoduro 1846 changes. [Carmini #139](https://github.com/AuvreyDurelle/vx-interactive-old-map/pull/139) · [Dorsoduro 1846 #145](https://github.com/AuvreyDurelle/vx-interactive-old-map/pull/145)

| Released or integrated city bake | Shared output with this branch |
| --- | --- |
| Frari 1913 campanile | Tiles `12/2188/1466`, `13/4376/2932`, `14/8752/5865`, `14/8753/5865`, `15/17505/11731`, `15/17506/11731` and `16/35011/23462`. Roof chunk `-1080_0`. |
| Giudecca 1913 eastern shore | Tiles `12/2188/1466`, `13/4376/2933`, `14/8753/5866` and `15/17506/11732`. |
| San Polo 1997 market roofs | Tiles `12/2188/1466`, `13/4376/2932` and `14/8753/5865`. |
| Lavraneri housing volume | Tiles `12/2188/1466` and `13/4376/2933`. |
| Palazzo Grassi garden | Tiles `12/2188/1466`, `13/4376/2932`, `14/8753/5865` and `15/17506/11731`. |

The canonical exporters reproduced all 225 base geometry files byte for byte before building the combined changes. The ten shared tiles and roof chunk `-1080_0` include the earlier corrections. The other five files match the reviewed Dorsoduro bake byte for byte. Comparing all eight edition slots confined the change to the five Dorsoduro draws in 1913. [Lavraneri #167](https://github.com/AuvreyDurelle/vx-interactive-old-map/pull/167) · [Grassi #165](https://github.com/AuvreyDurelle/vx-interactive-old-map/pull/165)
