# Geographic checks on the 1500 woodcut

The woodcut records adjacency, prominent buildings and historical open water. Its composite perspective also changes scale and direction across the city. To test local geographic correspondence, we inspected the shipped 8,192 × 3,943 derivative at its highest tile level and kept its full margins. Coordinates are expressed in the same uncropped 3,400 × 1,637 proof pixels as the seven original markers. [Cleveland impression and rights](https://www.clevelandart.org/art/1949.565) · [Print release](woodcut-1500.md)

The [control records](../../data/woodcut-controls.json) preserve the seven original pixel positions and add Frari, Santi Giovanni e Paolo and San Pietro di Castello as atlas markers. Four more visible sites serve as research controls. Their current names and sites are established, and they have no existing atlas place IDs.

- **Western sites.** The Frari control is the foot of the tower beside the Friars Minor inscription. The basilica records that the tower was completed in 1396 and the crown altered after the 1490 lightning strike. San Geremia and San Nicolò dei Mendicoli have distinguishing inscriptions at their church sites. The San Nicolò control uses an approximate church-site point below the S. Nicolò inscription at proof pixel `(152,735)`. The previous pick at `(348,913)` falls beside the tower at Sant’Agnese, whose inscription is visible in the museum’s full-resolution image. The Carità inscription names the compound at the surviving Gothic church, now part of the Gallerie dell’Accademia. Its vicinity in the woodcut precedes the bridge of 1854. [Frari tower history](https://www.basilicadeifrari.it/il-campanile/) · [San Geremia](https://www.venice-tourism.com/en/places/cannaregio-district/church-san-geremia-and-grave-santa-lucia) · [San Nicolò church and tower](https://en.wikipedia.org/wiki/San_Nicol%C3%B2_dei_Mendicoli) · [Study of the Carità construction](https://doi.org/10.2307/1568632) · [Cleveland original TIFF](https://openaccess-cdn.clevelandart.org/1949.565/1949.565_full.tif)
- **Eastern sites.** Santi Giovanni e Paolo is the prominent church below its inscription. San Pietro is the church and detached tower on the labeled Castello island. The far-right monastery below Subsolanus is labeled Sant’Elena, with the modern church used as a site reference. Its island has since been enlarged. The Arsenale check uses the gateway reference used in the atlas reconstruction, approximately 250 m west of the catalogue pin for the overall shipyard. [Santi Giovanni e Paolo](https://www.venice-tourism.com/en/places/castello-district/saints-john-and-paul-basilica) · [San Pietro di Castello](https://www.venice-tourism.com/en/places/castello-district/saint-peters-basilica-castello-district) · [Sant’Elena OSM church footprint](https://www.openstreetmap.org/way/138800732) · [Arsenale gateway reference](../../../src/scene-location.js)

## Reproduce the held-out checks

```sh
node scripts/woodcut-alignment.mjs
node --test test/woodcut-alignment.test.js
```

The script projects the modern reference longitude and latitude into local east and north metres about 12.34° E, 45.435° N. A separate affine least-squares fit maps proof pixels to metres within each group. Each fold omits one control, fits to the remaining points and measures where the omitted point lands relative to its reference. Fewer than four controls or a collinear training set cannot supply a complete set of independent checks. The script gives the signed east and north residual of every fold and the IDs used to fit it.

| Region | Independent checks | Median | p90 and maximum | Largest residual |
| --- | ---: | ---: | ---: | --- |
| Basin | 5 | 26 m | 164 m | San Giorgio Maggiore |
| East | 4 | 233 m | 1,567 m | San Pietro di Castello |
| West | 5 | 466 m | 665 m | Rialto |

The nearest-rank p90 equals the largest error for these sample sizes. Each fold tests independence from the other controls, and the summary describes only this set of sites. Basilica domes are elevated above the ground reference, some church locations are approximate across rebuilds, and a few markers are representative points within large sites. Residuals therefore include both the woodcut’s distortion and uncertainty about the corresponding landmark point.

Four basin checks cluster within 16–28 m of their references. The across-basin San Giorgio check is 164 m. The east fit uses exactly three points in each training fold. When San Pietro is held out, the three training points lie in a thin triangle and produce an unstable prediction farther east. The western Rialto check extrapolates from four points farther west and has a 665 m residual. San Nicolò itself has a 466 m residual when held out. These checks limit the fit to regional diagnostics. The intact woodcut remains the source of these observations. Its image coordinates do not move based on the fits.

Separate fits for the northern fringe, Giudecca away from the basin and the outer lagoon lack enough verified, independent anchors. An original labeled site whose exact footprint moved or vanished requires archival evidence before it can serve as a close geographic control. The measured errors constrain how this atlas uses the woodcut for historical forms. They do not justify parcel-scale tracing or provide a geographic fit for the entire island.
