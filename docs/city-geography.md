# Rebuilding the dated geography

The eight scenes share the current OpenStreetMap extract. The generator joins building outlines across source tile boundaries, preserves the taller of overlapping building parts, and estimates eaves where heights are missing. It clips ordinary buildings around separately modeled landmarks and across historical water. Dated polygons and lines describe selected earlier canals, basins, reclaimed islands and railway works. Ordinary neighborhood footprints, roof directions and heights are approximations. See the [edition sources](city-sources.md) for what each map can establish.

Run the following commands at the repository root after installing the Node dependencies. The Python scripts use Shapely 2.2.0. Both output sets must be generated from the same intermediate file so buildings and roofs agree at each date.

```sh
uv run --with 'shapely==2.2.0' python scripts/city-geography.py --keep-buildings
uv run --with 'shapely==2.2.0' python scripts/roofscape-build.py
rm .city-buildings.geojson
npm test
```

Commit the revised surface file and building tiles under `public/city/` together with the affected roof chunks and index under `public/roofscape/`. The temporary GeoJSON is only needed for the bake. The running atlas loads the resulting assets from its own static host.
