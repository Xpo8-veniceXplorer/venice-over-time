# Rebuilding the dated geography

The eight scenes use a shared OpenStreetMap extract for schematic building fabric. In 1500 and c. 1729 the block-group roof units carried back from the 1808 cadastre replace it inside the six sestieri, from 1846 to 1913 the EPFL 1808 parcel volumes do, and 1997 and Today take the pipeline heights. Elsewhere it takes the parcel pipeline's storey rule up to 1913. [Integration, overrides and dated events](period-city.md#in-the-city-bake) The generator joins outlines across source tile boundaries, preserves taller overlapping building parts, and clips ordinary buildings around separately modeled sites and period water. Today draws the modern outlines with the eaves of the ARPAV survey records attached to them; five reviewed survey outlines stand as their own volumes. Dated polygons and lines describe selected earlier canals, basins, reclaimed islands and railway works. See the [survey evidence](city-survey-evidence.md) and [edition sources](city-sources.md).

The two rectangular roofs west of the Accademia crossing are present-day ACTV boarding platforms. The source extract grouped their roofs with buildings, which produced two houses in the 1846 open-channel view. The city and roof bake excludes these two footprints from historical masonry across the seven historical editions. The August 1996 orthophoto shows waterfront activity, but the precise configurations and heights of both contemporary shelters in the historical editions remain unverified. The Today view retains their schematic volumes. [Western platform](https://www.openstreetmap.org/way/138842534) · [Eastern platform](https://www.openstreetmap.org/way/138842420)

Across the lagoon, 81 more footprint IDs match mapped boarding facilities. The August 1996 aerial shows aligned structures at 43 sites, including the Danieli and Jolanda access piers, and leaves 12 uncertain. The 1997 preview retains those 55 schematic structures. Another 25 footprints fall on open water in the 1996 images and first appear in Today. At Ferrovia by Scalzi, OpenStreetMap records the roofed platform in August 2012. Its 1997 configuration remains unresolved, so the modeled platform first appears in Today. The flights leave a one-year gap to the 1997 edition. The source table records each decision, including the unresolved Certosa pier. [Footprint identities and observations](district-work/ferry-platforms.csv) · [MASE flight index](https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0)

The c. 1886 Pescheria shows the legible band of the iron canopy as a flat projection from Beltrami’s 1901 plan. The registered 1907 wholesale loggia footprint is excluded from c. 1886 stock massing. The earlier layout beneath the proposed hall remains unresolved, and the older Stalon area retains schematic city fabric. In 1913 the cleared Campo is flat and the wholesale loggia and rebuilt Stalon use schematic 12 m envelopes. The hipped loggia roof is supported by Salviati’s 1908 photograph. The Stalon roof is approximate. Date-specific masks remove the overlapping stock walls and roofs in those views. The four evidence records remain available in Period tracings and through the geometry inspector. [Contemporary plan](https://archive.org/details/lediliziamoderna10unse/page/n22/mode/1up) · [1908 built view](https://archive.org/details/lediliziamoderna17unse/page/n116/mode/1up) · [Dated packet](../data/district-work/san-polo-market-1886-1913.json)

In September 1997 the model replaces the compound Pescaria proxy with separate roofs for the retail Stalon beside the Rio de le Becarie and the wholesale Pescheria at the Grand Canal. The August 1996 and July 1998 aerials support the two main envelopes, the open break and the approximately 038° Stalon ridge trend. The wholesale roof uses a short hipped ridge along the canal frontage, with the 1908 and 1915 views as form comparisons. The walls carry the 1913 records forward: their outlines, the 12 m height at C, appearance B and the A date of the rebuilding. Exact roof edges, ridge endpoints, pitch, eaves, covering, colours and façades remain unresolved. The chooser resolves the frozen San Polo row 24 to both roofs in 1997. [Roof evidence and versioned comparison outlines](../data/district-work/san-polo-market-1997.json)

Run the following commands at the repository root after installing the Node dependencies. The Python scripts use Shapely 2.2.0. Both output sets must be generated from the same intermediate file so buildings and roofs agree at each date. The first run downloads the pinned EPFL 1808 geometries and register entries into the ignored `.cache/` directory and checks their SHA-256.

```sh
uv run --python 3.13 --with 'shapely==2.2.0' python scripts/city-geography.py --keep-buildings
uv run --python 3.13 --with 'shapely==2.2.0' python scripts/roofscape-build.py
node scripts/shore-tiles.mjs
node scripts/period-city-draws.mjs
node scripts/listed-facade-exposure.mjs --write
rm .city-buildings.geojson
npm test
```

Pin Python 3.13 as shown: the gzip headers of the bake's compressed outputs differ between Python versions. The listed façade record feeds the bake's keep list, so repeat the five commands until `--write` leaves `data/domestic-facade-retirements.json` unchanged. The [block export](period-city-blocks.md) reads `public/city/revisions.geojson`. If a bake changes a revision that an event names there, such as a lagoon trace, rebuild the export with the command in that page and bake again.

Commit the revised surface file, shore lines and building tiles under `public/city/` together with the affected roof chunks and index under `public/roofscape/`. Commit the bake records under `data/period-city/` (`bake-overrides.json`, `tile-evidence.json` and `event-surfaces.json`), the listed façade record, the ordinary review downloads, and the fixed draws in `public/reviews/building-draws.json` with the district audit pins that `period-city-draws.mjs` updates. The z12 and z13 tiles omit the ridge tier, which the map draws only from zoom 14.5 to 15. The temporary GeoJSON is only needed for the bake. The running atlas loads the resulting assets from its own static host.

The checked-in ARPAV snapshot makes the city bake independent of the live service. These commands refresh the snapshot and the aerial flight-date checks.

```sh
uv run --with 'shapely==2.2.0' python scripts/ctrn-heights.py
python3 scripts/venice-aerial-dates.py
uv run --with 'shapely==2.2.0' python -m unittest discover -s test -p ctrn_heights_test.py
```
