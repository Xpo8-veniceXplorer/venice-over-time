# Early lagoon landforms

The six editions cover 421, c. 540, c. 700, c. 840, c. 1200 and c. 1346, with 1500 as an optional reference. Archaeology, sediment studies and histories of lagoon waterways guide broad positions and chronology. The outlines, channel widths and surface elevations are authored proxies. Modern names and location anchors help orient readers. The early Rivoalto channel follows an inferred course through the marsh islands. The Malamocco opening illustrates an approximate barrier break, and the location of old Metamauco remains unresolved. See the research in the project’s early lagoon notes and the references in [sources.json](sources.json).

[landforms.py](landforms.py) records the six water ranges from the research synthesis in metres relative to 1897 Punta della Salute tide-gauge zero (ZMPS). The low, working and high levels are plausible comparison scenarios, with a single plane per edition. The source studies do not establish a spatial correction for north–central subsidence or a tidal envelope for each date. No modern terrain or bathymetry enters the surface. A polygon’s relative height in the inputs describes its schematic position above or below the working water level. Adding that value to the working level fixes the surface for all three scenarios in that edition.

The model defines land as at least 0.30 m above water, marsh from water level to below +0.30 m, mudflat from −0.50 m to below water level, and channel below −0.50 m. The land class includes low dry ground between +0.30 m and +1 m. The channel class includes deeper basin water as well as narrow channels. A change of class between low and high marks the entire polygon as sensitive. The working view highlights those polygons separately. This is the mapped sensitivity of the proxy surface at its authored resolution. It does not represent a surveyed shoreline, a probability band or a measured area of uncertainty. Grade C denotes broad position and chronology. Grade D applies to schematic shape, height and appearance, and to the inapplicable roof field in the shared evidence interface.

The generator builds a shared set of polygon boundaries and assigns each resulting cell to the highest-priority landform or channel covering it. This covers the map extent without double-counting area. Uncertainty area uses a local rectangular approximation, with longitude scaled by the cosine of the map centre latitude and latitude converted to metres with the mean Earth radius. Reported area is rounded to square metres for calculation and comparison.

Regenerate the checked-in output with Python and Shapely 2.1.2 installed in your Python environment.

```sh
python3 -B data/early-lagoon/build.py
```

## Location controls and shoreline limits

The Altinum rise surrounds the aerial survey’s known city centre and the anchors of the late Roman site packet. Its higher proxy value distinguishes the rise from adjacent mainland ground. The survey’s topographic relief belongs to its own reference frame. The landscape proxy height remains an authored value above the working water level.

Torcello’s small first-millennium port cell follows the excavation vicinity, and its separate cathedral ground begins in the seventh-century edition. The surrounding low island and Sile delta retain their own surfaces. The partly contested walking horizon in the Torcello cores belongs to the survey’s sea-level reference frame. It constrains the qualitative placement without supplying a converted surface height. At San Francesco del Deserto the marsh island and the earlier palisaded north bank have distinct proxies. The early fifth-century −2.15 m estimate in Beltrame et al. refers to local sea level. The bank elevation remains schematic. The late edition adds a separate ground unit near the attested monastery.

San Lorenzo di Ammiana sits on a small cell around the excavation locality in Gelichi and Moine, with the Piave proxy passing north of that cell. Its c. 540 surface expresses local inundation and possible reclamation. Sant’Ariano and La Cura follow the relative locations in Cottica et al., figure 1, with authored shorelines. The dated Lio Piccolo dry-bank cell follows the villa vicinity used by the northern site packet. Submerged Rigà evidence and the adjacent Treporti shoals retain separate interpretations.

The Adriatic has a distinct zone seaward of the schematic barrier. It shares the channel/deep-water class with the basin. The San Nicolò and Sant’Erasmo openings retain approximate positions across all six dates. D’Alpaos discusses the later drawings used to suggest their c. 1346 arrangement. The Malamocco opening is a conjectural barrier break. Early mouth positions and shorelines at Treporti, Lio Maggiore and Albiola remain unresolved.

Area and classification describe the base landscape. Scenario- and date-specific archaeology, structures and superseding surfaces in the separate site packets are outside that calculation. Local site footprint grades and render heights belong to those packets. The current edition water planes lack an independently calibrated spatial correction. Differences in source datum and proxy type leave an estimated 0.20–0.34 m unresolved comparison band in the research notes. The c. 1346 source list includes Camuffo et al. for comparison with observations beginning in 1350.


The 1500 lagoon reference uses the same map extent, scenario classification and datum as the early editions. [Read the source and integration notes](reference-1500.md).
