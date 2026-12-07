# San Marco II cadastral interior screen

The Austrian archive’s San Marco II overview, ASVE_MA_003229, was compared with EPFL’s 1808 building polygons using the San Marco affine fit committed in `d4cef2c`. The comparison uses the exact 1,273 × 981 pixel IIIF JPEG pinned in the parcel register and the exact CC BY 4.0 EPFL geometry release. This is a numerical screen for apparent building fill near Rialto. The archival image, pixel masks and Austrian footprint coordinates stay out of the repository. [Archive record](https://asve.arianna4.cloud/patrimonio/f784f97b-4c59-494e-8363-a1396ae92801) · [Exact image and checksums](../../data/parcel-reconciliation/rialto-accademia.json) · [EPFL release](https://doi.org/10.5281/zenodo.16761169)

## Method

1. Reuse the four fit anchors and WGS84 / UTM zone 33N transform from the parcel reconciliation script. Their convex hull covers 6,128.47 m². Examine the EPFL buildings intersecting that hull. Require a wholly contained footprint for pixel sampling.
2. Erode the contained polygons inward by 3.94 m, the existing local fit’s held-out P90. This guard leaves distance from estimated parcel boundaries. A vanished interior or fewer than 25 retained scan pixel centres leaves the parcel unresolved. The local P90 comes from three held-out points and is a sampling rule for this screen.
3. Compute the integer pink score `R + B − 2G` on the overview pixels. Treat scores of 18 or greater as pink. The selected 5 × 5 reference patches calibrate against ordinary pink and stronger church pink, unfilled open ground and canal water. The two canal patches are just outside the hull and serve only as color references. No building geometry is evaluated outside the hull.
4. Report an interior as pink-consistent when at least 85% of its retained pixels meet the threshold. Mixed or low pink fractions remain unresolved. Ink, labels, paper tone, painted subdivision and imperfect registration can all affect the result.

| Reference patches | Count | Pixel centres | Median pink score | Pink |
| --- | ---: | ---: | ---: | ---: |
| Building fill | 4 | 100 | 32.0 | 100 |
| Open ground | 3 | 75 | −7.0 | 0 |
| Canal water | 2 | 50 | −5.5 | 0 |

These patches test separation of visible colors in the pinned scan. They do not estimate the method’s accuracy across other colors, sheets or districts.

## Results

Of 54 EPFL building polygons intersecting the fit hull, 30 were fully contained. Twenty-four straddled the hull, 24 lost their interior after the margin was removed, and one had only one retained pixel. The remaining five met the pink threshold. The overall screen counts are five pink-consistent and 49 unresolved.

| EPFL feature ID | 1808 parcel | Pink pixels | Retained pixels | Pink fraction |
| --- | --- | ---: | ---: | ---: |
| `relation/307` | 1837 | 119 | 119 | 100.0% |
| `way/12564` | 1855 | 34 | 38 | 89.5% |
| `way/12579` | 1836 | 121 | 121 | 100.0% |
| `way/12656` | 1844 | 151 | 152 | 99.3% |
| `way/12729` | 1851 | 93 | 93 | 100.0% |

The five observations show pink fill where the fitted interiors are expected. Edge agreement, subdivision, parcel numbering and unchanged building outlines still require individual interpretation. The human-reviewed nine-case register stays independent. Its case 1830/711 straddles the fit hull and is unresolved by the numerical screen, which samples none of its pixels. [Human comparison and registration](rialto-accademia-parcel-check.md)

Run the screen from the repository root. It verifies both source digests and reports only IDs, counts, color scores and classification reasons in JSON.

```sh
uv run --with 'Pillow==13.0.0' --with 'numpy==2.4.4' --with 'pyproj==3.8.0' \
  --with 'shapely==2.2.0' python scripts/screen-cadastral-interiors.py
```

Use `--epfl-file` and `--sheet-file` to supply local copies of the same pinned files. [Archive reproduction terms](https://archiviodistatovenezia.it/servizi-al-pubblico/servizio-di-fotoriproduzione/uso-di-immagini-di-documenti/)
