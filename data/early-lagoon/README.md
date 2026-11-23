# Early lagoon landforms

The six editions cover 421, c. 540, c. 700, c. 840, c. 1200 and c. 1346. Archaeology, sediment studies and histories of lagoon waterways guide broad positions and chronology. The outlines, channel widths and surface elevations are authored proxies. Modern names and location anchors help orient readers. The early Rivoalto channel follows an inferred course through the marsh islands. The Malamocco opening illustrates an approximate barrier break, and the location of old Metamauco remains unresolved. See the research in the project’s early lagoon notes and the references in [sources.json](sources.json).

[landforms.py](landforms.py) records the six water ranges from the research synthesis in metres relative to 1897 Punta della Salute tide-gauge zero (ZMPS). The low, working and high levels are plausible comparison scenarios, with a single plane per edition. The source studies do not establish a spatial correction for north–central subsidence or a tidal envelope for each date. No modern terrain or bathymetry enters the surface. A polygon’s relative height in the inputs describes its schematic position above or below the working water level. Adding that value to the working level fixes the surface for all three scenarios in that edition.

The model defines land as at least 0.30 m above water, marsh from water level to below +0.30 m, mudflat from −0.50 m to below water level, and channel below −0.50 m. The land class includes low dry ground between +0.30 m and +1 m. The channel class includes deeper basin water as well as narrow channels. A change of class between low and high marks the entire polygon as sensitive. The working view highlights those polygons separately. This is the mapped sensitivity of the proxy surface at its authored resolution. It does not represent a surveyed shoreline, a probability band or a measured area of uncertainty. Grade C denotes broad position and chronology. Grade D applies to schematic shape, height and appearance, and to the inapplicable roof field in the shared evidence interface.

The generator builds a shared set of polygon boundaries and assigns each resulting cell to the highest-priority landform or channel covering it. This covers the map extent without double-counting area. Uncertainty area uses a local rectangular approximation, with longitude scaled by the cosine of the map centre latitude and latitude converted to metres with the mean Earth radius. Reported area is rounded to square metres for calculation and comparison.

Regenerate the checked-in output with Python and Shapely 2.1.2 installed in your Python environment.

```sh
python3 -B data/early-lagoon/build.py
```
