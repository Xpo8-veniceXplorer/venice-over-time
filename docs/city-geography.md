# Rebuilding the dated geography

The eight scenes use a shared OpenStreetMap extract for schematic building fabric. The generator joins outlines across source tile boundaries, preserves taller overlapping building parts, and clips ordinary buildings around separately modeled sites and period water. Today uses individual ARPAV survey footprints and eaves where the outlines agree with the modern building fabric. Dated polygons and lines describe selected earlier canals, basins, reclaimed islands and railway works. See the [survey evidence](city-survey-evidence.md) and [edition sources](city-sources.md).

Run the following commands at the repository root after installing the Node dependencies. The Python scripts use Shapely 2.2.0. Both output sets must be generated from the same intermediate file so buildings and roofs agree at each date.

```sh
uv run --with 'shapely==2.2.0' python scripts/city-geography.py --keep-buildings
uv run --with 'shapely==2.2.0' python scripts/roofscape-build.py
rm .city-buildings.geojson
npm test
```

Commit the revised surface file and building tiles under `public/city/` together with the affected roof chunks and index under `public/roofscape/`. The temporary GeoJSON is only needed for the bake. The running atlas loads the resulting assets from its own static host.

The checked-in ARPAV snapshot makes the city bake independent of the live service. These commands refresh the snapshot and the aerial flight-date checks.

```sh
uv run --with 'shapely==2.2.0' python scripts/ctrn-heights.py
python3 scripts/venice-aerial-dates.py
uv run --with 'shapely==2.2.0' python -m unittest discover -s test -p ctrn_heights_test.py
```
