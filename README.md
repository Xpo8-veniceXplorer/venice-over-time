# Venice Over Time

A standalone, bilingual atlas of Venice. The English and Italian viewers open above the timber Rialto in 1500, looking up the Grand Canal. Drag to explore, right-drag or use the camera buttons to orbit, and choose from 20 dates on the timeline. Search **Places** by name or open the landmark index to read dated observations and jump to the map. The source controls for 1500 onward open the original woodcut, registered plans, satellite image or modern map. Shared links restore the place, edition, view and camera.

## Contribute

Anyone can help make the atlas more accurate, in English or Italian, with or without writing code.

- **Something on the map is wrong or missing:** [suggest a correction](https://github.com/Xpo8-veniceXplorer/venice-over-time/issues/new?template=correction.yml).
- **You know a dated plan, view, photograph or record the atlas does not use:** [add a source](https://github.com/Xpo8-veniceXplorer/venice-over-time/issues/new?template=new-source.yml).
- **The site misbehaves:** [report a bug](https://github.com/Xpo8-veniceXplorer/venice-over-time/issues/new?template=bug.yml).
- **You want to change the data or the code:** follow the [contributing guide](CONTRIBUTING.md) ([in italiano](CONTRIBUTING.it.md)). The [starter issues](https://github.com/Xpo8-veniceXplorer/venice-over-time/labels/good%20first%20issue) are a good place to begin.
- **You have a question:** [ask in Discussions](https://github.com/Xpo8-veniceXplorer/venice-over-time/discussions/categories/q-a).

No GitHub account? Write to [contact@venicexplorer.com](mailto:contact@venicexplorer.com).

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. English is at `/` and Italian at `/it/`. Both routes include the complete dated landmark index in their HTML. The viewer serves its map tiles, print, fonts and content locally.

## Collection

Eleven schematic lagoon editions cover 421 (the legendary founding date), c. 540, c. 700, c. 840, c. 1000, c. 1050, c. 1100, c. 1120, c. 1160, c. 1200 and c. 1346. Archaeology, documents and later maps guide the estimated shorelines, channels and selected settlements. The sea-level control shows how uncertain boundaries shift, and the 1500 terrain reference gives a comparison at the same extent. [Early lagoon sources and limits](research/notes/early/early-lagoon.md)

The 1500 woodcut has ten identified place markers, a modern locator and 582 searchable present-day names from the Venice Project Center’s tracings. Four additional research controls quantify the limits of geographic alignment. Five registered plans cover c. 1729, 1846, c. 1863, c. 1886 and 1913. A Landsat image records Venice on 17 September 1997. The modern basemap uses the 15 November 2026 OpenFreeMap extract. The bilingual landmark index lists 66 places with 174 dated observations and citations.

The nine city editions from 1500 through Today use local map data for the city fabric and dated geometry for selected waterways, shorelines and landmarks. Ordinary building heights, roofs and historical footprints are approximate. At Rialto, compare the wooden drawbridge with the later stone arch and the changing Fondaco frontage. At Accademia, follow an open channel through the iron and timber crossings. Each edition and landmark has reconstruction notes. [Landmark models](research/notes/city/city-landmarks.md) · [Historical sources](research/notes/city/city-sources.md) · [Geography and asset rebuild](research/notes/city/city-geography.md) · [Citywide plan by edition](docs/citywide-3d-delivery-plan.md)

Open **Inspect the reconstruction** to see evidence grades for six attributes and read the sources. The city reviews link to period tracings, the 1808 parcel reference and shareable building audit samples. Today also includes ARPAV surveyed footprints and eaves where they overlap the modern mapped city. The built atlas provides JSON downloads for every area–edition record (`/reviews/coverage.json`), the early records (`/reviews/early-coverage.json`) and the city records (`/district-tracings/coverage.json`). For 421 through c. 840, the review panel also links to a polygon-by-polygon audit (`/reviews/early-polygon-audit.json`). The records identify work awaiting historical verification. [Evidence and audit](research/notes/city/city-evidence.md) · [Cadastral sources](research/notes/city/cadastre.md) · [Regional building survey](research/notes/city/city-survey-evidence.md) · [Release and rollback](docs/city-release-handoff.md)

## Research

The research behind the atlas is in [`research/`](research/). The research notes are in `research/notes/` and the data files in `research/data/`. The [research directory](research/directory/) has a bilingual entry for every note and data file, every link the research cites, and every open question. The built atlas publishes it at `/research/` and `/it/research/`. There, readers can search and filter the sources, read each note, follow a place across time and see each area at each date with its review, sources and open questions. The map links each evidence source, place and area review to its entry. `npm test` fails when a research file or cited link has no entry.

Historic comparisons are appropriate at district scale. The five plan registrations have 90th-percentile held-out errors of 37–92 m. The Landsat scene has 30 m pixels. Each edition provides its own coverage, credit, rights, and accuracy notes. Place markers locate the modern site. When an observation comes from a different year, the card gives its date. The stories and translations have not received independent specialist signoff.

## Licences

The code is under the [MIT licence](LICENSE). The research notes, reader text and the project's own data are under CC BY 4.0, with ODbL 1.0 for data derived from OpenStreetMap and a few files under their own licence. Readings of the Austrian cadastre are published by permission and not licensed for reuse ([research and data licences](LICENSE-RESEARCH.md)). Each research file's licence is in the research directory.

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

To run the browser suite with a local Chrome installation, set `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome`. The build validates source records, footprints, tile availability and bilingual observations. Serve the contents of `dist/` at the root of a static host. Preserve its directories and serve both language index files. Publish the complete build together. A previous build or Git revision reproduces the previous collection. The atlas's own host is AWS, at `venicethroughtime.venicexplorer.com` ([publish and restore on AWS](docs/city-release-handoff.md#publish-and-restore-on-aws)).

Archive permissions, purchases, the physical-phone run, public deployment and optional specialist reviews need a person. They are listed with their status and drafts in [Human-only actions](docs/human-actions.md).

See the source records and control points in [scripts/surveys](scripts/surveys/), the [woodcut release notes](research/notes/city/woodcut-1500.md), and the [modern basemap credits](public/modern/CREDITS.txt). The [original plan](docs/venice-over-time-plan.md) and [Pocket mockup](mockups/04-pocket.html) describe the design and its wider vX integration.
