# Venice Over Time

A standalone, bilingual atlas of Venice. The English and Italian viewers open above the timber Rialto in 1500. Drag to explore, right-drag or use the camera buttons to orbit, and change the timeline date to compare the same spot across eight engraved 3D scenes. The source controls open the original woodcut, registered plans, satellite image or modern map. Shared links restore the place, edition, view and camera.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. English is at `/` and Italian at `/it/`. Both routes include the complete dated landmark index in their HTML. The viewer serves its map tiles, print, fonts and content locally.

## Collection

The 1500 woodcut has ten identified place markers and a modern locator. Four additional research controls quantify the limits of geographic alignment. Five registered plans cover c. 1729, 1846, c. 1863, c. 1886 and 1913. A Landsat image records Venice on 17 September 1997. The modern basemap uses the 15 November 2026 OpenFreeMap extract. Fifty places across the six sestieri and Giudecca have 104 dated observations with citations in English and Italian.

The 3D scenes use local map data for the city fabric and dated geometry for selected waterways, shorelines and landmarks. Ordinary building heights, roofs and historical footprints are approximate. At Rialto, compare the wooden drawbridge with the later stone arch and the changing Fondaco frontage. At Accademia, follow an open channel through the iron and timber crossings. Each edition and landmark has reconstruction notes. [Landmark models](docs/city-landmarks.md) · [Historical sources](docs/city-sources.md) · [Geography and asset rebuild](docs/city-geography.md) · [Citywide plan by edition](docs/citywide-3d-delivery-plan.md)

Open **Inspect the reconstruction** to inspect separate evidence grades for six attributes, source-linked period tracings, the 1808 parcel reference and shareable building audit samples. The Today edition includes ARPAV surveyed footprints and eaves where they overlap the modern mapped city. The inventory tracks all 56 area–edition reviews and identifies the work awaiting historical verification. [Evidence and audit](docs/city-evidence.md) · [Cadastral sources](docs/cadastre.md) · [Regional building survey](docs/city-survey-evidence.md) · [Release and rollback](docs/city-release-handoff.md)

Historic comparisons are appropriate at district scale. The five plan registrations have 90th-percentile held-out errors of 37–92 m. The Landsat scene has 30 m pixels. Each edition provides its own coverage, credit, rights, and accuracy notes. Place markers locate the modern site. When an observation comes from a different year, the card gives its date. The stories and translations have not received independent specialist signoff.

## Verify and publish

```sh
npm test
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

To run the browser suite with a local Chrome installation, set `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`. The build validates source records, footprints, tile availability and bilingual observations. Serve the contents of `dist/` at the root of a static host. Preserve its directories and serve both language index files. Publish the complete build together. A previous build or Git revision reproduces the previous collection.

See the source records and control points in [scripts/surveys](scripts/surveys/), the [woodcut release notes](docs/woodcut-1500.md), and the [modern basemap credits](public/modern/CREDITS.txt). The [original plan](docs/venice-over-time-plan.md) and [Pocket mockup](mockups/04-pocket.html) describe the design and its wider vX integration.
