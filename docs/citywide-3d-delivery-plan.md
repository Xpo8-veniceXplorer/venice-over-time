# Venice in 3D across fourteen editions

## What ships

A visitor can orbit Venice above the rooftops, follow the Grand Canal from Santa Lucia to the basin at San Marco, and change the year while keeping the same view. The timeline starts at 421, the legendary founding, and the six editions before 1500 show the lagoon becoming a city. In 421 Altinum and a few working islands stand beside empty marsh at Rialto. In c. 700 the first timber reclamation appears at Rivoalto. By c. 840 the ducal palace and the first San Marco stand on the basin. Ziani's enlarged Piazza appears in c. 1200 and the Gothic building sites in c. 1346. In 1500 the visitor sees a timber Rialto. Around 1729 the stone arch carries shops. At Accademia the visitor can watch a crossing appear where there was once open water. Each date looks like Venice at that time, in its own materials and colours: timber, thatch and reused Roman brick in the early lagoon, red plaster, brick and white Istrian stone in 1500, and the present city Today.

**Allow 16–29 months from the start of Rialto through citywide release. Use 22 months to organize the work until the pilots supply measured rates.** The estimate assumes one full-time web-map engineer, one full-time GIS/3D artist, a historical editor available two to three days per week and an independent reviewer at fixed review points. Most of the increase over the earlier 6–12 month estimate comes from modeling individual buildings from 1846 onward and completing each district's research before its modeling starts. The dates below are elapsed weeks from kickoff. Proposed landmark choices and numerical targets are planning assumptions that the team can test in the pilots.

**The six editions before 1500 add about 135 provisional artist-days on top of these ranges.** With one artist that moves the 22-month release to about 28 months. A second GIS/3D artist building them alongside district production keeps the release near 22 months. Independent review covers them as it does the city editions. See [editions before 1500 on the calendar](#editions-before-1500-on-the-calendar).

**Period materials and façades add about 70 provisional artist-days, 30–45 engineer-days and 20–30 editor-days.** The engineer builds the material and façade renderer during the Rialto pilot. With one artist the release moves out about 14 weeks, to about 31 months with the early editions. A second artist can take this work alongside the early editions. See [how each date looks](#how-each-date-looks).

| Release commitment | How to tell it is complete |
| --- | --- |
| Seven production areas in eight editions from 1500 | Cover Cannaregio, Castello, Dorsoduro, San Marco, San Polo, Santa Croce and Giudecca in 1500, c. 1729, 1846, c. 1863, c. 1886, 1913, 1997 and Today. Review all **56 area–edition combinations**. Record boundary islands explicitly, including San Giorgio Maggiore under San Marco and Sacca Fisola with Giudecca. |
| The lagoon and city in six editions before 1500 | In 421, c. 540, c. 700 and c. 840, cover three areas: **Rivoalto**, the future historic centre with Olivolo; the **northern lagoon**, from Altinum and Torcello to Murano, Lio Piccolo and San Francesco del Deserto; and the **Lido and mainland edge**, with Malamocco and Fusina. In c. 1200 and c. 1346, cover the seven city areas plus the two lagoon areas. Review all **30 area–edition combinations**, 86 across fourteen editions. The footprint runs from 12.24° to 12.52° E and 45.33° to 45.56° N. Cittanova, Equilo and Sant'Ilario appear as edge labels. [Scene footprint](early-lagoon.md#scene-footprint) |
| Building-level city where records exist | From 1846 through Today, each ordinary building follows a cadastral parcel, aerial photograph or modern survey of that date or the nearest bracketing dates, with a measured height or one carried back under the height rule in the accuracy standard. In 1500 and c. 1729, which lack a building-by-building survey, each area has reviewed block groups traced from the period source. Every area has a continuous reviewed land/water outline, principal canals, open squares and a legible skyline at rooftop-orbit distance. Period open water counts as a historical result. Unmodeled territory stays visible in the coverage inventory. Before 1500, model individual buildings only where an excavation or a surviving, measured building supports them. Each early area has a reviewed land, marsh and water outline for its date, three water surfaces and its dated sites. |
| Venice as it looked at each date | Every building, quay, bridge and landmark is drawn in the materials and colours of its date. Ordinary houses have façades with windows, doors, chimneys, *altane* and stone trim, laid out from the building types of that date. A dated painting, view or photograph sets a frontage wherever one shows it. Appearance carries its own evidence grade. The engraved print style is retired, and the 1500 woodcut stays in the print viewer. See [how each date looks](#how-each-date-looks). |
| Accuracy standard met | Every feature carries source IDs and an evidence grade for each attribute. Every area–edition has passed its applicable audit and an independent review. See the [accuracy standard](#accuracy-standard). |
| Eight proposed detailed sites | Give each site a recognizable silhouette from at least three directions, a grounded position, dated forms or absences, and a cited explanation of its approximations. One cross-district bridge counts once. The existing 50-place bilingual reader remains available throughout. Each of the eight also has a dated state or absence for the six earlier dates. |
| Three early detailed sites | Altinum in 421 and c. 540. Torcello from 421 to c. 1346. The ducal centre at San Marco, from the castrum and first church in c. 840 to the basilica of c. 1200 and c. 1346. Each states which parts are excavated, documented or inferred. |
| A usable atlas | Visitors can select a date and place, orbit with gestures or buttons, return to a flat view, open the original source, compare with Today at the same camera, and share that view. Preserve existing atlas links and the English and Italian entry points. The 421 edition carries its legendary label. |

The running atlas at revision `3e4052f` supplies the MapLibre geographic viewer, OpenSeadragon print viewer, eight dates, 50 places and 104 dated observations. Build from that application. The two pilots establish the period materials and façades, controls and source handoff to reuse citywide. [Pilot and edition design](historical-3d-plan.md) · [Atlas baseline](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/README.md)

## Research before modeling

Research starts on day one and stays at least one batch ahead of modeling. A district enters production once its research is adequate: its sources for all its editions are registered, acquired and dated, its dated event list is complete, the sheets it depends on are georeferenced with held-out residuals, and an independent reviewer has checked the register and event list. No district waits for a human specialist. A specialist's review is welcome at any time and is recorded with the batch, but it gates neither modeling nor release. The historical editor leads the research. The GIS/3D artist georeferences the sources and measures their error.

1. **Register every candidate source.** For each area and edition, record the holding archive, shelfmark or record link, survey date and publication date separately, scale, what the source can establish (position, footprint, height, appearance or date), reuse terms, reproduction cost and lead time. Send reproduction requests to the slowest archives in week one.
2. **Read the scholarship on each source before relying on it.** Record known distortions, copying histories and dating problems in the register. For ordinary housing, use the typological studies in Trincanato's *Venezia minore* (1948) and Gianighian and Pavanini's *Dietro i palazzi* (1984) to support inferred storeys and roof forms, and cite the comparison used.
3. **Build a dated event list.** For each construction, demolition, canal fill, reclamation and bridge replacement, record the earliest and latest supported dates and the primary record, such as a works record, decree, cadastral correction or dated photograph. A secondary history can lead to a primary record but does not replace one that exists.
4. **Georeference with held-out checks.** Fit each map sheet to features unchanged since its survey. Reserve separate check points to measure error, and publish the residuals sheet by sheet.
5. **Agree what the evidence supports before modeling.** At the end of each pilot and before each district batch, a reviewer who did not prepare the batch checks its register and event list, names missing sources, and agrees which features can be modeled closely and which stay as massing.

These sources make building-level work possible:

| Source | What it establishes | Use in the reconstruction |
| --- | --- | --- |
| Napoleonic cadastre of 1808, vectorized by EPFL | Over 20,000 parcel polygons for the six sestieri, linked to owners and uses, under CC BY 4.0. The authors aligned it to OpenStreetMap and report that bridges, canals and banks are less accurate. | Starting footprints for 1846 and for working back to c. 1729. Recheck water edges against the original sheets. [Dataset paper](https://openhumanitiesdata.metajnl.com/articles/10.5334/johd.371) · [Data](https://github.com/epfl-timemachine/venice-1808-landregister) |
| Austrian cadastre city maps, 1838–1846 | Updated copies of the Napoleonic maps at 1:1000. Each sestiere's map is assembled from several sheets, followed by later correction maps. The Archivio di Stato di Venezia makes them available as digital reproductions. | The 1846 building state, and dated building changes toward c. 1863, c. 1886 and 1913. [ASVe series](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache) · [Maps by sestiere](https://www.conoscerevenezia.it/?p=123238) |
| Catastici of 1740, transcribed by EPFL | A house-by-house tax survey by parish, with 32,361 located records. Many are linked to 1808 parcel IDs. The repository does not state reuse terms. | Which 1808 parcels and uses already existed around 1729. [Data](https://github.com/epfl-timemachine/venice-1740-landregister) |
| Regione Veneto aerial archive | 93 flights from 1929 to 2013. The Region's own frames from 1978 onward can be downloaded under IODL 2.0. | Building-level evidence for 1997. [Aerofototeca](https://idt2.regione.veneto.it/portfolio/aereofototeca/) |
| CTRN buildings and Veneto LiDAR | Building footprints with base and eaves heights from the regional technical map (2007 or earlier), and a first-return surface model collected 2008–2010. | Measured heights and roof directions for Today and 1997, and the starting heights carried back to earlier editions. [CTRN buildings](https://gaia.arpa.veneto.it/layers/geonode:v_edifici) · [LiDAR surface model](https://data.europa.eu/data/datasets/m_amte-299fn3-f451a878-27b3-43be-bc19-6eeb1362392a?locale=en) |

Italo Pavanello's *I catasti storici di Venezia 1808–1913* is the guide to the cadastral series. Confirm the reuse terms of each source before publishing geometry derived from it.

### Sources for the editions before 1500

No survey exists before Sabbadino's lagoon maps of the 1540s and 1550s, and no picture survives from before 900. The early editions rest on measured water levels, excavations, documents and surviving buildings.

| Source | What it establishes | Use in the reconstruction |
| --- | --- | --- |
| Sea-level index points and curves: Ammerman et al. 1999 and 2017, Fontana et al. 2017, Beltrame et al. 2025 | Mean sea level by date on the 1897 Punta della Salute datum, fitted to the measured index points. About −0.95 m in 421, rising to about −0.56 m in c. 1346. The low-to-high ranges are 0.38–0.58 m wide and widen as the points thin out after AD 1000. The 1500 reference keeps about −0.65 m. The levels are conditional on the assumed datum conversion of the compiled points. Matched points put the northern lagoon 0.25 ± 0.35 m lower, which leaves the difference unresolved. | Low, working and high water surfaces for each edition. [Sea level by date](early-lagoon.md#sea-level-by-date) |
| Sabbadino's surveys of 1546–1557 in the Archivio di Stato and the Marciana. CNR-ISMAR channel multibeam, 2013, 0.5 m, CC BY 4.0. | The first surveyed marsh, channels and inlets, and today's channel beds | The 1500 lagoon base, carried back after removing later river and inlet works. Modern depths are never used as medieval ones. [Method](early-lagoon.md#method-for-building-each-editions-land-and-water) |
| Altinum aerial survey of July 2007 and geophysics: Ninfo et al. 2009, Mozzi et al. 2016 | Walls, streets, canals, forum, theatres and harbour gate of the Roman city | Altinum in 421 and c. 540. Obtain permission or the source data from the University of Padua. [Altinum](early-421-540.md#altinum) |
| Excavations at Torcello, Lio Piccolo, San Lorenzo di Ammiana, San Francesco del Deserto, Olivolo, Ca' Foscari, Teatro Malibran, ex-Cinema San Marco and San Lorenzo di Castello | Dated structures, partial footprints and ground levels from the late 4th to the 9th century | Dated sites for 421 to c. 840. Request the trench plans from the Soprintendenza and Ca' Foscari. [Centre excavations](early-700-840.md#excavations-and-cores-in-the-historic-centre) |
| Cassiodorus's letter of 537–538, the wills of 828–829 and 853, the Pactum Lotharii of 840, John the Deacon's chronicle of about 1000 | Presence and dates of places and institutions, and a few descriptions | Labels, placeholders and the reader text. No measured forms. [Written sources](early-700-840.md#written-sources) |
| Dorigo's *Storia di Venezia* chapter (1995) and *Venezia romanica* (2003). Schulz, *The New Palaces of Medieval Venice* (2004). | Deeds, fires, materials, house heights, measured palace plans and the edge of built ground, 1100–1360 | Block groups and palaces for c. 1200 and c. 1346. License or redraw Dorigo's plates. [Plan reconstructions](early-1200-1346.md#plan-reconstructions) |
| Fra Paolino's plan, dated between the 1320s and 1346: Marciana Lat. Z. 399, fol. 7r | Which churches, islands and canals existed | Presence for c. 1346 and a topological fit. No footprints. [Fra Paolino's plan](early-1200-1346.md#fra-paolinos-plan) |

Request the excavation reports, the Sabbadino maps and the Paolino master in week one, because they come from the slowest holders. Each research note records its sources, dated events, contested readings and questions for the reviewer. [The lagoon before 1500](early-lagoon.md) · [421 and c. 540](early-421-540.md) · [c. 700 and c. 840](early-700-840.md) · [c. 1200 and c. 1346](early-1200-1346.md)

## Accuracy standard

Accuracy means every visible form can be traced to evidence of its date, and the remaining uncertainty is measured and published. The targets below are proposals to confirm or tighten in the Rialto pilot.

**Grade each attribute.** Record position, footprint, height, roof, appearance and date separately for every feature, and grade each one.

| Grade | Meaning | Where it may appear |
| --- | --- | --- |
| A · Measured | A survey of the edition's date or the nearest bracketing dates fixes the attribute: a cadastral sheet, aerial photograph, LiDAR or measured drawing. For a date, a primary record or a scientific date fixes it. | Anywhere |
| B · Depicted | A dated view, photograph or plan shows the attribute without measuring it. | Anywhere, with the source cited |
| C · Inferred | Reasoned from building type, neighboring evidence or persistence from a later survey, with the reasoning recorded. | Anywhere, with the reasoning recorded |
| D · Placeholder | Nothing is known beyond the presence of built land. | Distant massing, and ordinary buildings where nothing more is known. In a detailed site, only the height and roof of a feature dated before 900. Highlighted in review. |
| N · Not applicable | The feature has no such attribute, such as the footprint of a label or material sample, or the roof of open ground, water or paving. | Anywhere, with the reason. Never for position or date. |

**Proposed targets.**

- **Footprints.** For editions built from the cadastres, held-out check points fall within 3 m at the 90th percentile after the local fit. A sheet that misses the target states its measured error in the edition note.
- **Heights.** Today and 1997 use measured heights within 1 m of the LiDAR surface or the CTRN eaves height. No cadastre records heights, so carry a building's measured height back only while its footprint is unchanged, and check sampled frontages against the nearest dated view or photograph. Carried-back heights stay within one storey of the dated view. A building whose footprint changes returns to grade C until a view confirms its height.
- **Detailed sites.** Principal dimensions such as span, length, height and dome diameter come from a cited measurement or measured drawing. A form based only on views states its uncertainty in the source note.
- **Dates.** Every dated change rests on one primary record or on two independent sources that do not derive from each other. A map's publication date is not its survey date.

**Appearance.** Grade the materials of walls, trim and roof separately from their colours.

- **Colour needs a colour source.** A dated painting, autochrome or colour photograph grades the colour it shows at B. A colour orthophoto grades roof colour at A. A black-and-white source, such as the woodcut, an engraving or a 19th-century photograph, grades form and material, never colour.
- **Ordinary houses follow their type.** A façade laid out from the building type of its date, with its colour from the dated plaster studies, is grade C, with the type and study cited. Replace it wherever a dated depiction shows the real frontage.
- **Paintings have a purpose.** Painters moved viewpoints and adjusted buildings. Check each painted frontage against the plan or print of the same date before using it.
- **Nothing appears before its date.** A material or form appears only from its first supported date, such as Istrian stone trim from the second half of the 13th century and *marmorino* from the 15th. [Dated forms that must not appear early](period-appearance.md#dated-forms-that-must-not-appear-early)
- **Excavated material is evidence.** Before 900, an excavated material is grade A at the excavated part. Its colour stays C, and the roof above it C or D.

**Evidence before 1500.** The grades stay the same. These rules apply them to archaeology and documents.

- **No pictures before 900.** Grade B is unavailable for 421 to c. 840. An excavated or imaged part of a structure is grade A for position and footprint, taken from its published plan with a recorded georeferencing residual. Its date is A when tree rings or radiocarbon date a structural element, and C when pottery or finds date it. No excavation preserves a wall height or roof, so heights and roofs stay C or D. They are the only attributes of a detailed site that may be D. Every other applicable attribute of a detailed site is A, B or C, with its reasoning recorded.
- **Documents date places, not shapes.** A will, pact or chronicle can grade a place's presence and date. A primary document that dates a structure grades its date A. A secondary source that reports the date grades it C. A document gives no position or form unless it describes one. An unlocated place such as Metamauco is a label, never geometry.
- **Water has a range.** Each edition has low, working and high water surfaces from the measured index points. Land that changes class between them is drawn as uncertain shoreline, and the source note states its area.
- **Legend is text.** The 421 founding, the Paduan consuls and the first church at Rialto appear only in the edition note, with their first written sources. The edition is labelled "legendary".
- **Contested readings stay switchable.** The default follows the best-supported reading. Each alternative carries its citations, such as the four proposed plans of the first San Marco.
- **Inferred massing can carry an early site.** Before 900, grade C massing may form most of a detailed site, such as the castrum, provided its source note says so.
- **Audit sites, not samples.** From 421 to c. 840, the editor checks every dated site and every land and water polygon against its source, instead of sampling ordinary buildings.
- **Say what is missing.** 421, c. 540, c. 700 and c. 840 carry "Reconstructed from archaeology. No picture survives." The editions of c. 1200 and c. 1346 state that no survey of either date exists.

**Review in three passes.**

1. **Artist's check.** Before handoff, the artist confirms that every feature has a source ID and a grade for each attribute.
2. **Editor's sample audit.** Where ordinary building sampling applies, the editor draws a random 5% of ordinary buildings in each area–edition, at least 30, and checks every dated change and detailed site, tracing each attribute back to its source. If more than 2% of sampled attributes fail their stated grade, the batch returns for correction and a fresh sample.
3. **Independent review.** A reviewer who did not produce the batch reviews it from the fixed cameras, with the event list and audit results, and signs off each area–edition. A disagreement the evidence cannot settle is published in the source note as an alternative reading. A separate reviewer checks the Italian notes against the English and their sources. For 421 to c. 840, the review also checks each archaeological reading against its published report.

**Show the evidence.** A review mode colors features by grade so reviewers can find weak areas from the elevated camera. The public reader states the grade of each detailed site and links the evidence for each dated change.

## Where the modeling time goes

Work from water inward. Trace the period shoreline, canal mouths, quays and open squares first. From 1846 onward, model ordinary buildings one by one from the period survey. In 1500 and c. 1729, group them by block with heights and roof directions inferred from the print or dated views. At city scale, towers, domes, warehouses and open basins should still read as distinct forms. Spend hand-modeling time on structures whose shape or replacement a visitor can recognize from an elevated camera.

Before 1500, the landscape is most of the work. Build the lagoon base once: water surfaces, marsh, mudflat, channels and inlets for each edition. Carry them back from Sabbadino's surveys and switch them by dated river and inlet changes. Then place the dated sites. The editions of c. 1200 and c. 1346 are block groups like 1500, built back from the woodcut with Dorigo's dated deeds and measured palaces.

| Detailed site | Production owner | Historical detail to resolve |
| --- | --- | --- |
| Ponte di Rialto | San Polo, with San Marco checking the eastern landing | Open water before the first bridge of 1173 or about 1180. A crossing on boats in c. 1200 and the 1255 timber bridge on piles in c. 1346. Timber ramps and lifting leaves in 1500, then the stone arch and shop rows. Complete the five editions beyond the three-date pilot. |
| Ponte dell’Accademia | Dorsoduro, with San Marco checking the opposite landing | Open channel before the 1854 crossing, iron bridge in the later nineteenth-century editions, timber crossing after replacement in 1933. |
| Campanile di San Marco | San Marco | The belfry and spire of 1156–1172 stand in c. 1200 and c. 1346. Lightning destroyed the spire in 1489, so the 1500 plank roof must not be carried back. Establish the earlier tower’s silhouette from dated views. The 1913 edition has the successor inaugurated in 1912 after the 1902 collapse. Keep both identities legible in the reader even where they look similar. |
| Santa Maria della Salute | Dorsoduro | Model the site in 1500 and the dome at the mouth of the Grand Canal by c. 1729. The vow dates to 1630 and consecration to 1687. |
| San Stae | Santa Croce | Distinguish the earlier church from the later waterfront façade designed in 1709. Find evidence of the earlier form before detailing it. |
| Ponte delle Guglie | Cannaregio | Establish the crossing and landings for each edition. A timber predecessor dates from 1285. The characteristic stone pinnacles were added in 1823. |
| Arsenale gateway | Castello | The land entrance and twin water-gate towers can be identified in the 1500 print. Detail that ensemble and treat the surrounding yards, sheds and basins at district scale. Dorigo describes a 12th-century state yard with corner towers for c. 1200. The Arsenale Nuovo basin of 1325 is present by c. 1346. The Porta Magna dates from about 1460. |
| Il Redentore | Giudecca | The church built in 1577–1592 changes the skyline facing Venice. Give the 1500 waterfront its own treatment. |
| Altinum | Northern lagoon | Walls, canals, forum, theatres, harbour gate and the episcopal church of the late 4th to first half of the 5th century, in 421 and c. 540. Lower a monument only where a published date for its stripping supports it. |
| Torcello | Northern lagoon | Warehouses and a 6th-century bank, the church dated 639 by a contested inscription, its baptistery, and water-facing timber houses. The cathedral rebuilt in 1008 stands in c. 1200 and c. 1346. |
| The ducal centre at San Marco | Rivoalto, then San Marco | The towered castrum and the first San Marco in c. 840, with switchable church plans. The basilica consecrated in 1094 has low domes in c. 1200, and raised outer domes and the horses by c. 1346. |

Use the existing observations as leads. A design date, ceremony or first written mention can establish chronology while leaving the shape of the building uncertain. Acquire a dated depiction for distinctive geometry. Before 1500, Accademia, Salute, Redentore and San Stae are water, marsh or an earlier building of unknown form. Record which applies at each date. If review shows a proposed site cannot support close detail, record the gap and substitute an evidenced landmark serving the same area. Frari in San Polo and the Basilica di San Marco are candidates for additional detail if the forecast leaves capacity. [Dated landmark catalogue](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/data/places.json) · [Woodcut identifications](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/docs/woodcut-1500.md)

## How each date looks

Each date shows Venice in the materials and colours of its time. Up close, house fronts show their windows, doors, chimneys, *altane* and stone trim. In the distance the city keeps coloured massing with its roofs.

- **One material library.** The artist builds the period materials once: timber, wattle and daub, reed thatch, shingle, reused Roman brick, *altinella* and Gothic brick, clay roof tiles, generic masonry, marble, lead, Istrian stone, Verona red stone, *regalzier*, lime plaster, *cocciopesto*, *marmorino* and iron. Tune each against a dated colour source where one exists.
- **Façade types for each date.** The editor defines the house types of each date from Trincanato, Gianighian and Pavanini, Dorigo and Schulz: storey heights, window rhythm, the main-floor window group (*polifora*), string courses, doors, chimneys and *altane*. Ordinary buildings take a type and a colour for their date. Detailed sites, and frontages a dated depiction shows, are modeled individually.
- **Colour from the plaster studies.** Acquire Doglioni, Scappin, Squassina and Trovò, *Conoscenza e restauro degli intonaci e delle superfici murarie esterne di Venezia* (2017), which samples and dates Venetian finishes. [What Venice looked like at each date](period-appearance.md)

| Edition | How it looks | Appearance evidence | Check from a saved camera |
| --- | --- | --- | --- |
| 421 and c. 540 | Altinum in weathered Roman brick and stone with tiled roofs. The lagoon sites in timber, wattle and plastered daub, with thatched roofs. Torcello's warehouses of reused Roman brick by c. 540. | Excavated materials. No picture survives, so colours and roofs stay C. | At Torcello the houses read as timber and thatch. No white stone appears in the lagoon. |
| c. 700 and c. 840 | Wattle banks and timber houses with plastered walls on the reclaimed ground. Thatch or shingle roofs, unresolved. In c. 840 the ducal enclosure reads as masonry and the first San Marco has four possible forms. | Excavated fabric informs the scene. The enclosure's masonry and colour are C, inferred from the wall Galli recorded inside the Doge's Palace. Its rock type and quarry are unidentified, so the model shows generic masonry. Roof coverings may stay D. | From the Molo, the castrum reads as stone among timber houses. |
| c. 1200 | A mostly timber city with straw and shingle roofs outside the parish cores, beside masonry houses of small *altinella* brick and the first tiled roofs. Marble-faced arcades on the Veneto-Byzantine palaces. San Marco in brick and marble with low domes. Herringbone brick in the Piazza. No Istrian stone. | Dorigo's deeds, surviving dated fabric and the plaster studies | On the Grand Canal at Ca' Loredan and Ca' Farsetti, marble frontages stand beside timber houses. |
| c. 1346 | Larger Gothic brick, red *regalzier* with white false joints, the first Istrian stone at bases, column bases and window frames, and more tiled roofs. San Marco with its marble skin, tall lead domes and gilded horses. The Doge's Palace basin wing unfinished. | The same, with the Sant'Alipio mosaic for San Marco's west front | From the basin, the lead domes and red Gothic fronts read clearly. The palace has no finished lozenge wall. |
| 1500 | Red, pink and ochre plaster and *regalzier*, white Istrian stone trim and quays, tall inverted-cone chimneys, timber *altane* and tiled roofs. The timber Rialto. The campanile with its temporary plank roof. | The True Cross canvases of 1496–1501, checked against the woodcut | From Carpaccio's viewpoint at Rialto, the chimneys, bridge and frontages match his canvas. |
| c. 1729 | The stone Rialto and the white Istrian stone of the Salute and the Redentore. *Marmorino* and coloured plaster fronts, with the 16th-century painted façades in the state the views show. | Canaletto's views for colour. Visentini, Carlevarijs and the 1740 Catastici for form. | From the mouth of the Grand Canal, the Salute and the plaster fronts match a dated Canaletto view. |
| 1846, c. 1863 and c. 1886 | The plaster city carried forward, with the railway bridge, the iron Accademia bridge from 1854 and the new industrial buildings at the Arsenale and Giudecca. | Daguerreotypes and the photographs of Ponti and Naya for form, material and tone. Colours from the plaster studies stay C. | At Accademia, the iron span reads as iron between the stone and plaster banks. |
| 1913 | The rebuilt brick campanile, the exhibition pavilions in the Giardini and the plaster city in its 1912 colours | Auguste Léon's autochromes of 1912, CC0 or CC BY 4.0 per image | A frontage Léon photographed matches his autochrome from the same viewpoint. |
| 1997 and Today | The materials and colours of their dates. The timber Accademia bridge. | The 1999–2000 and 2024 colour orthophotos, dated photographs and street-level imagery | From the same camera, Today matches current photographs of Rialto and Accademia. |

## Calendar and handoffs

Read each column from the same week-one start. The 16-month path assumes a reusable renderer after Rialto, sufficient sources for the eight sites, Austrian sheets that differ little from the 1808 parcels, and district production at the favorable end of the pilot measurements. The 29-month path allows more research, archive waits, alignment and revision for the same release. Reserve the closing weeks in every scenario for integrated review, the final independent review, fixes and publication.

| Phase and handoff | 16 months | 22 months | 29 months |
| --- | --- | --- | --- |
| **Research setup.** Alongside Rialto, the editor registers sources for all fourteen editions, sends the slowest reproduction requests and agrees the evidence grades with the independent reviewer. The artist georeferences the Austrian sheets for both Rialto banks and measures their residuals. | W1–4 | W1–6 | W1–8 |
| **Rialto.** In the first two weeks, the editor assembles dated references, the artist models both banks and the crossing, and the engineer puts a rotating scene in period materials in the actual viewer. Deliver the three-date scene, timed parcel checks for both banks, source handoff and first phone measurements. | W1–6 | W1–8 | W1–10 |
| **Accademia and revised estimate.** Deliver the second area through all eight dates from 1500, at building level from 1846. Check the absent, iron and timber states. During both pilots, inventory remaining work and sample one reclaimed shoreline and one industrial basin. Issue the revised forecast at the end of this phase. | W7–11 | W9–14 | W11–17 |
| **Citywide geography and the 1846 base.** Check every 1808 parcel against the Austrian sheets to build the 1846 building state for the whole city. Assemble an overview for every date with land, water, major canals and district extents. Fix cross-boundary joins before dividing production into district batches. The editor obtains missing references ahead of the artist. | W12–25 | W15–34 | W18–42 |
| **Neighborhoods and landmarks.** Deliver all four geographic batches below, each after its research review. Publish accepted previews as they become usable. Review each batch against the adjacent district and across all eight dates. | W26–62 | W35–85 | W43–113 |
| **Integrated release.** Follow routes across district boundaries, correct historical and visual exceptions, complete the final independent review, test both languages and target devices, then publish and exercise rollback. | W63–70 | W86–96 | W114–126 |

### District production on the 22-month schedule

| Window | Area and deliverable | Evidence for acceptance |
| --- | --- | --- |
| **W35–46** | San Polo and San Marco. Complete the Rialto editions, markets, central waterfront, Piazza San Marco and surrounding buildings. Establish the basin silhouette, including San Giorgio Maggiore. | Orbit the campanile from the basin and follow both Rialto approaches. Cross the district boundary in all eight dates from 1500 without losing a quay or drawing a bridge twice. |
| **W47–58** | Dorsoduro and Giudecca. Integrate the Accademia pilot with the Salute and Redentore silhouettes, the Giudecca waterfront and Sacca Fisola. | The two shores frame the channel from one saved view. In c. 1886, water separates the two mapped patches at Sacca Fisola. Trace later housing from dated aerials or construction records. The catalogue dates the proposal to 1956. |
| **W59–73** | Cannaregio and Santa Croce. Model the northern canal network, San Stae, Ponte delle Guglie, the station approach and the western transport and reclamation changes. | Rio de San Leonardo is open around 1729 and filled by 1846. Check the railway against dated records where the 1846 sheet omits the causeway. In 1997 the future Ponte della Costituzione landings are separated by water. |
| **W74–85** | Castello. Complete the Arsenale, eastern housing blocks, waterfront, Giardini and Sant’Elena. Integrate with the San Marco edge. | Compare the c. 1886 and 1913 basins with a dated independent reference. Orbit the gate, then pull back far enough to see whether the yards, roofs and basin read together. |

Inventory Castello and Giudecca during the pilots even though most of their assets ship later. A missing nineteenth-century basin reference needs lead time, and the editor can investigate it while modeling proceeds elsewhere.

### Editions before 1500 on the calendar

Research starts in week one with the other sources. An independent reviewer checks the early register before the 421 pilot.

- **With one artist.** Run the 421 pilot after Accademia, in weeks 15–19, and move the later phases back five weeks. Build the other early editions as a fifth batch after Castello, in weeks 91–112. Integrated release moves to weeks 113–123, about 28 months.
- **With a second GIS/3D artist from week 15.** The pilot and the early batch run alongside district production. The c. 1200 and c. 1346 work for each district follows that district's 1500 batch. Release stays near weeks 86–96.

Re-estimate both paths after the 421 pilot, using its measured rates.

## Production plan by time period

Each edition from 1500 delivers a navigable scene for the six sestieri and Giudecca, a dated state for each of the eight selected landmarks, and an English and Italian source note explaining the most consequential estimates. Editions before 1500 cover the lagoon footprint and their early detailed sites. Use the same saved cameras across editions. The strongest comparisons include both visible change and continuity, such as Rialto keeping its stone arch while nearby waterfronts change.

**Work order.** Start modern alignment, 1500 Rialto and c. 1729 Rialto together. Accademia then exercises all eight dates from 1500. Build the 1846 building state once for the whole city from the 1808 parcels and the Austrian sheets. During district production, carry each area's buildings and water forward to Today and back to c. 1729, check them against each edition's sources, and author a new form wherever the evidence shows a difference. A form reused across editions still needs a dated reason for being there. The artist owns the models, the editor resolves source conflicts and the engineer integrates all dates into the shared viewer. Start the early research with the pilots. Run the 421 pilot after Accademia, then build the other five early editions outward from it.

### 421 · The legendary founding and the lagoon before the city

- **Research first.** Treat the date as legend.
  - The earliest witnesses read so far are Martino da Canal (1267–1275), who gives the year, and Jacopo Dondi (about 1334), who adds the Paduan consuls.
  - Two secondary sources report the year in Venetian annals of the late 12th and early 13th centuries.
  - The common attribution to the *Chronicon Altinate* is unconfirmed. Read Cessi's edition and the annals before naming a first source.
  - San Giacomo di Rialto is first recorded in 1152. Register the Altinum plan data, the 2025–2026 Ca' Foscari excavation of its episcopal church, and the reports for Torcello, San Lorenzo di Ammiana, San Francesco del Deserto and Lio Piccolo. [421 and c. 540 research](early-421-540.md)
- **Establish the geography.** Set mean sea level at about −0.95 m on the 1897 Punta della Salute datum, within −1.14 to −0.76 m, from the index-point fit. Model a lower northern zone only if matched index points resolve it; they do not yet. Draw the northern shore along Treporti, Lio Piccolo and Lio Maggiore. Model the landward belt of the northern lagoon as dry ground or fresh marsh, and the future centre as tidal flat, small marsh islands and channels. Do not flood the modern terrain. [Lagoon research](early-lagoon.md)
- **Build the working lagoon.** Trace Altinum's walls, canals, forum, theatres and harbour gate from the 2007 aerial plan and the geophysics. Set its episcopal church at an angle to the grid. Add the villa at San Lorenzo di Ammiana, the timber building at Lio Piccolo, the north-shore palisades of San Francesco del Deserto and a thinly used Torcello. Leave Rialto, San Marco and Olivolo empty.
- **Accept the scene.** The edition shows "421 · legendary" and its note. Rialto shows water and marsh. Altinum lines up with the georeferenced plan within its stated error, and every elevation there is grade C.

### c. 540 · Cassiodorus's lagoon

- **Research first.** Read Cassiodorus's letter to the maritime tribunes, *Variae* 12.24. It was written in 537–538 and survives in 13th-century copies. It supports scattered houses on wattle-built ground, boats tied to walls and salt pans at grade C. Record Dorigo's doubt that it describes this lagoon. Confirm Altinum's state from the forum and Campo Rialto excavations. No destruction layer dated to Attila's invasion of 452 has been found.
- **Establish the geography.** Raise the water to about −0.90 m. Test the late-Roman flooding of the landward belt. Add the Piave Vecchia entering the northern lagoon after its 6th-century avulsion.
- **Build the changes since 421.** Add Torcello's plinth warehouse, possibly begun in the 6th century, and its 6th-century bank and port quarter. At Lio Piccolo, replace the timber foundation marker with two foundation markers for the proposed open courtyard. Keep Altinum occupied, and lower a monument only where a published date for its stripping supports it. Leave the centre empty, apart from an optional contested marker at Olivolo.
- **Accept the scene.** From the same camera at Torcello, the warehouse and bank appear. The note gives the letter's writing date and its manuscript date separately.

### c. 700 · The first reclamation at Rivoalto

- **Research first.** Combine Meadows, Martinelli and Fozzati's dating (2018) with Ammerman's San Marco cores (2017). Read from their plot, the most probable starts run from about 640 at Ca' Foscari to about 670 at ex-Cinema San Marco and San Lorenzo. Meadows et al. 2012 date the first Ca' Foscari structure to cal AD 610–665. Obtain the trench plans for Ca' Foscari, Teatro Malibran, ex-Cinema San Marco and San Lorenzo di Castello from the Soprintendenza and Ca' Foscari, and the San Marco core logs from the Procuratoria. [c. 700 and c. 840 research](early-700-840.md)
- **Establish the geography.** Raise the water to about −0.83 m. Keep the Grand Canal wider than today and the centre as separate low islands.
- **Build only what is dated.** Place the wattle reclamation boxes, banks and timber structures from their trench plans, with the canal being filled under the later basilica. Show the undated land between sites faintly, at grade D. At Torcello, add the church dated 639 by its inscription, with the readings that accept, move or doubt the stone. Add the baptistery, the quay and the water-facing rows of timber houses. Do not draw Ammerman's San Pietro–Santi Apostoli axis, because no church there is securely attested in the 8th century.
- **Accept the scene.** Above the basin, the future centre reads as separate islands with no palace or San Marco. Each dated site opens its report. The Olivolo pin opens the dated excavation phases and explains why the structures around 700 remain uncertain. [Olivolo evidence](early-700-840.md#excavations-and-cores-in-the-historic-centre)

### c. 840 · The ducal seat at Rivoalto

- **Research first.** The ducal seat moved to Rivoalto in about 811. Use Justinian Particiaco's will of 828–829, Bishop Orso's will of 853, the Pactum Lotharii of February 840 and John the Deacon's chronicle of about 1000. They date places and institutions but give no measured forms.
- **Establish the geography.** Raise the water to about −0.77 m. Keep the island John the Deacon calls Dorsoduro unreclaimed. He records its reclamation in the third quarter of the 9th century. Ca' Foscari's 7th-century works lie on the Grand Canal edge of the modern sestiere.
- **Build the ducal centre.** Add the towered castrum at the basin as grade C massing, with the first San Marco beside it. Make the four proposed church plans, after Cattaneo, Forlati, Dorigo and Herzner, switchable. Add San Zaccaria, San Lorenzo with its walled vineyards, and the rebuilt Olivolo cathedral with a castle placeholder. Mark Metamauco on the Lido as an unlocated label. List every place in the 840 pact as placed or unlocated.
- **Accept the scene.** Switch from c. 700 at the Molo, and the palace and church appear together. Toggling the church plans changes only the church. No Venetian well-head appears at Rialto.

### c. 1200 · Ziani's Piazza and the Romanesque city

- **Research first.** Dorigo's *Storia di Venezia* chapter (1995) covers deeds, fires, materials, house heights and measured palaces. License or redraw the plates of his *Venezia romanica* (2003). Use Schulz's *The New Palaces of Medieval Venice* (2004) for palace frontages. [c. 1200 and c. 1346 research](early-1200-1346.md)
- **Establish the geography.** Raise the water to about −0.62 m. Draw the edge of built ground from Dorigo's dated deeds and plates. Old Metamauco has been lost. The Brenta has entered the lagoon at Sant'Ilario since 1143.
- **Build back from the woodcut.** Carry back from 1500 only forms with dated evidence:
  - the basilica consecrated in 1094, with its low domes
  - the campanile with its spire (1156–1489)
  - the Piazza enlarged over the filled Rio Batario in 1172–1178
  - Ziani's palace and Procuratie
  - the measured plans of Ca' Loredan and Ca' Farsetti

  Add the crossing on boats at Rialto. Mix timber houses with straw or shingle roofs, open plots and gardens beyond the parish cores.
- **Accept the scene.** Orbit the basilica from the Piazzetta. Its domes are low and it has no horses. No canal crosses the Piazza. A low crossing meets both Rialto banks.

### c. 1346 · Paolino's plan and the Gothic building sites

- **Research first.** Order the Marciana master of Fra Paolino's plan (Lat. Z. 399, fol. 7r). Check whether Vat. lat. 1960 holds a second copy, because its fol. 270v may be his plan of Rome. The plan's date is contested between the 1320s and 1346, and its geometry may be older. Date each label by its building's own record.
- **Establish the geography.** Raise the water to about −0.56 m. Fit the plan topologically to about 60 church symbols and publish the held-out residuals. Use it for which churches, islands and canals existed, not for footprints. The Fondamente Nove do not exist yet.
- **Build the changes since c. 1200.** Raise the basilica's outer domes and add the horses. Replace the crossing with the 1255 timber bridge on piles. Start the Doge's Palace basin wing (1340) and Dandolo's fitting-out of the older Baptistery. Show the Frari and Santi Giovanni e Paolo as building sites. Add the Arsenale Nuovo basin (1325), Ca' da Mosto and the towered frontage of Ca' Palmieri-Pesaro, later the Fondaco dei Turchi.
- **Accept the scene.** The palace's Piazzetta front is still Ziani's, and the campanile keeps its spire. Switching to 1500 replaces the spire with the plank roof and adds the Gothic Piazzetta wing.

### 1500 · Venice in de’ Barbari’s woodcut

- **Research first.** Read Schulz's analysis of how the woodcut was made. He found it assembled from many partial views, broadly consistent with a modern plan in the east and increasingly compressed toward the west. Fit western districts with more local control points and state their wider error. Compare Rialto with Carpaccio's *Miracle of the Relic of the Cross at the Ponte di Rialto* (c. 1496, Gallerie dell'Accademia), which shows the timber bridge with shops along its sides and a movable central section. Where the woodcut and the 1808 parcels agree on a block's edges, use the parcel edges and record the match. [Schulz, *The Art Bulletin* 60:3 (1978)](https://doi.org/10.1080/00043079.1978.10787588) · [Carpaccio's painting](https://en.wikipedia.org/wiki/Miracle_of_the_Relic_of_the_Cross_at_the_Ponte_di_Rialto)
- **Establish the geography.** Begin with the print’s seven identified positions. Around Rialto, the Arsenale and the San Marco basin, match recognizable canal bends, squares and waterfronts to local geographic anchors. Inspect the remaining districts individually. The woodcut combines several viewpoints, so fit each neighborhood locally and record where its position is approximate. [Woodcut, source and identified details](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/docs/woodcut-1500.md)
- **Build the skyline from the print.** Model the timber Rialto’s ramps and raised leaves, the period campanile and the Arsenale gateway. Read roof ridges, tower proportions and block gaps from the visible sides. Group obscured buildings and estimate their heights from comparable visible rows. Reconstruct the earlier waterfronts at the future Salute and Redentore sites. The later domes would materially change the view from the basin.
- **Accept the scene.** Orbit the timber bridge from upstream, downstream and one bank. Both ends meet their period quays and the opening reads over water. From the basin, compare the principal silhouettes with their print details. Selecting Rialto opens the matching detail of the woodcut and returning restores the camera.

### c. 1729 · The stone Rialto and the two votive churches

- **Research first.** Use the 1740 Catastici to establish which 1808 parcels and uses already existed, and confirm their reuse terms. For Grand Canal frontages, compare Visentini's *Prospectus Magni Canalis Venetiarum*, engraved after Canaletto and published in 1735, to set heights and roof lines. Ordinary buildings stay as block groups, except frontages where a Catastico entry, an 1808 parcel and a dated view agree. Model those individually. [1740 land register](https://github.com/epfl-timemachine/venice-1740-landregister) · [Visentini's plates](https://www.wga.hu/html/v/visentin/prospec1.html)
- **Trace the first plan-based city.** Use Ughi’s joined sheets for islands, quays, squares and block outlines. Flag damaged edges and sheet joins in the working layer. The published registration has a 68 m held-out 90th-percentile offset. Refine the fit at bridge landings and use dated elevations or views for heights. [Ughi’s plan](https://www.loc.gov/item/2006629148/)
- **Build the changes since 1500.** Replace the timber bridge with the stone arch, stepped approaches and shop blocks. Add the domes of Santa Maria della Salute and Il Redentore. Check the built form of San Stae’s waterfront façade against a period view following the 1709 design. Keep the future Rio Terà San Leonardo as water with quays and the future Accademia crossing open.
- **Accept the scene.** Switch from 1500 at Rialto and then at the mouth of the Grand Canal. The bridge structure changes in the first view and the skyline in the second. Follow the San Leonardo canal from the Cannaregio Canal to establish the comparison for 1846.

### 1846 · Filled canals and the western approach

- **Research first.** Build the building-level city here, because every later edition starts from it. Begin with the 1808 parcel polygons and compare them sheet by sheet with the Austrian maps of 1838–1846. Where a parcel differs, it takes the Austrian form. Recheck canal and bank edges against the original sheets, since the 1808 vectorization is weakest there. Record each sheet's survey year, since a sheet surveyed in 1838 can miss changes made before 1846, and date those changes from the cadastral registers or other records. [1808 dataset paper](https://openhumanitiesdata.metajnl.com/articles/10.5334/johd.371) · [ASVe Austrian maps](https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache)
- **Resolve what the sheet dates.** The plan inscription records revisions through 1846. Use its district outlines and check the published 37 m registration offset locally. The sheet omits the railway causeway. Obtain dated works or opening records, select the state the scene represents, and explain any discrepancy in the edition note. [1846 plan](https://ark.digitalcommonwealth.org/ark:/50959/ht2509636)
- **Model water becoming streets.** In Cannaregio, turn the former Rio de San Leonardo and its two quays into the pedestrian route after the 1818 infill. In Castello, build the road created by the 1807 canal fill and check its label against the 1846 sheet. The catalogue records Via Eugenia as an earlier name and dates the Via Garibaldi name to 1866. Add the pinnacles fitted to Ponte delle Guglie in 1823. Carry forward the supported stone Rialto and church silhouettes.
- **Accept the scene.** From the same camera, switch between c. 1729 and 1846 at San Leonardo. The canal, both banks and street change together. At Accademia the sightline still crosses open water. At the western approach, a reviewer can trace the chosen causeway state to its dated source.

### c. 1863 · The iron Accademia bridge and the railway

- **Research first.** Carry the 1846 building state forward using the Austrian cadastre's correction maps and maintenance registers, which record changes by parcel. Confirm what the Venice correction maps cover, and from when, before relying on them. For the railway, the terminus and the iron bridge, find dated engineering drawings or photographs. The regional guide to historical photographic collections lists where Venetian fonds are held. [Guide to Venetian photographic fonds](https://www.culturaveneto.it/uploads/attachments/file/fondi_fotografici_venezia-2018.pdf)
- **Locate two new approaches.** Start from Ettling’s atlas plan. It shows the railway entering western Venice, has an unknown survey year and has the largest published registration offset of the five plans, 92 m. Align the rail corridor and the Accademia landings separately using local reference points. Seek a dated view for the early station frontage. [Ettling’s plan](https://ark.digitalcommonwealth.org/ark:/50959/k643h212m)
- **Build the crossings and terminus.** Introduce the iron Ponte della Carità at Accademia following its 1854 opening. Model the railway yards and the Santa Lucia site after the church demolition in 1861. Use a simplified terminus volume where only its footprint is supported. The design competition for the later station building took place in 1934.
- **Accept the scene.** Toggle from 1846 over Accademia and orbit above the adjoining rooftops. The iron span visibly joins both period banks. From western Cannaregio, follow the track into the city and identify which parts of the terminus are inferred.

### c. 1886 · The islands west of Giudecca and the eastern yards

- **Research first.** Take building changes since c. 1863 from the cadastral corrections. Use the Menichelli study cited in the [edition sources](city-sources.md) for the Arsenale works. Before modeling a new warehouse, shed or housing block individually, find a dated photograph, drawing or works record for it.
- **Recover the shoreline.** Use the Wagner & Debes guidebook plan, especially grid B7 at Sacca Fisola. Trace its separate land patches, intervening water and quay edges. Use dated views for warehouse heights and the shape of the Arsenale sheds. Check local alignment against the sheet’s 63 m published offset. [Wagner & Debes plan](https://www.loc.gov/item/2001620482/)
- **Build the city before later reclamation and exhibitions.** Model the separate Sacca Fisola landforms and carry the iron Accademia crossing forward. Establish an 1886 outline for the Arsenale basins, rail yards and Sant’Elena to compare with 1913. At the eastern gardens, derive the grounds from the period sheet. The first Biennale exhibition opened in 1895.
- **Accept the scene.** From west of Giudecca, water is visible between the two mapped patches even at overview scale. Save a second view over the Arsenale where a reviewer can follow a basin edge against the guidebook. Around the Giardini, review any proposed pavilion against its construction date.

### 1913 · A rebuilt campanile and the exhibition gardens

- **Research first.** The archival description of the Austro-Italian cadastre dates map updates to 1903–07. Check whether the Venice correction maps reach that date. Close the remaining gap to 1913 with dated photographs, building permits, Biennale construction records and records of the campanile reconstruction. [Austro-Italian cadastre record](http://dati.san.beniculturali.it/SAN/complarc_SIAS_san.cat.complArch.70436)
- **Separate map revisions from construction.** Compare Baedeker’s 1913 edition with the c. 1886 plan at the Arsenale, the western railway yards and Sant’Elena. The underlying survey date is unknown and its published registration offset is 71 m. Confirm each apparent shoreline or basin change with a dated plan, photograph or works record before moving it in 3D. [1913 plan](https://maps.lib.utexas.edu/maps/historical/venezia_italy_1913.jpg)
- **Build what the date supports.** Use the replacement San Marco campanile inaugurated in 1912 after the 1902 collapse. Add the evidenced footprints and roof volumes of the early exhibition buildings in the Giardini. The first national pavilion opened in 1907. Keep the iron Accademia bridge, whose timber replacement followed in 1933.
- **Accept the scene.** Compare the tower from the basin with c. 1886. The reader identifies the predecessor and successor even where their silhouettes look similar. At the Giardini, account for each visible pavilion by 1913. At Castello, show the reviewer which basin changes are corroborated and which outlines are approximate.

### 17 September 1997 · Reclaimed neighborhoods and late-century Venice

- **Research first.** Landsat fixes only the broad extent. For buildings, search the Regione Veneto aerial archive for the Venice frames nearest 17 September 1997, such as the 1994 Volo Italia flight or the 1999–2000 color orthophoto, and record the gap in years. Compare them with the CTRN building layer (2007 or earlier) to date changes between 1997 and Today. [Regione Veneto aerofototeca](https://idt2.regione.veneto.it/portfolio/aereofototeca/) · [IUAV aerial photo catalogue](https://www.iuav.it/it/laboratorio-geomatica-circe-cataloghi-on-line/foto-aeree-del-veneto)
- **Use the right scale of evidence.** Trace the broad lagoon edge and built-up land from the dated Landsat 5 capture. Its 30 m pixels can combine a narrow canal, a quay and roofs in one pixel. Obtain dated aerials, photographs or municipal records for individual blocks, small waterways and bridges. Record the year of any supplementary image in the source note. [USGS scene record](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LT05_L2SP_191029_19970917_02_T1)
- **Build the late-century changes.** Replace the iron Accademia crossing with its timber form. Trace the developed Sacca Fisola shoreline and use near-date imagery to group its apartment blocks. The 1956 housing proposal dates a planning decision. At Santa Lucia, establish the postwar terminus frontage and leave the channel open between the future Ponte della Costituzione landings.
- **Accept the scene.** Switch from 1913 at Accademia and from c. 1886 at Sacca Fisola. A visitor should see a change of bridge material and a change in the extent of land. At the station, confirm that the 2008 crossing is absent. A close landmark view identifies its architectural source separately from the satellite capture.

### Today · The modern comparison, November 2026

- **Research first.** Measure heights rather than estimating them. Use the Veneto LiDAR surface model for eaves, ridges and roof direction, and the CTRN building layer for base and eaves heights. Check buildings changed since the 2008–2010 LiDAR survey against the 2018, 2021 and 2024 regional orthophotos. These measured heights are the starting point for every earlier edition. [LiDAR surface model](https://data.europa.eu/data/datasets/m_amte-299fn3-f451a878-27b3-43be-bc19-6eeb1362392a?locale=en) · [CTRN buildings](https://gaia.arpa.veneto.it/layers/geonode:v_edifici)
- **Build the geographic reference.** Inventory water, buildings and height attributes in the atlas’s 15 November 2026 OpenFreeMap extract. Use consistently positioned modern landmarks and quays for saved cameras. Supplement missing heights or unusual roof shapes from suitable modern surveys or elevations. Label the extract date and credit the data providers. [Modern extract and credits](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/public/modern/CREDITS.txt)
- **Finish the recognizable modern forms.** Model the present stone Rialto and timber Accademia, and include Ponte della Costituzione as a district-scale crossing following its 2008 opening. Fit the eight detailed landmarks into the surrounding roof groups and remove overlapping generic building volumes. Give today’s scene the same light and camera settings as the historical editions. Take its roof colours from the 2024 orthophoto and its frontages from current photographs.
- **Accept the scene.** From the station, toggle 1997 to Today and see the fourth Grand Canal crossing appear between the same banks. At Rialto, compare Today with both c. 1729 and 1500. The stone arch persists in one comparison and gives way to timber in the other. Reopen a shared 3D view in both languages and verify the same place, date and camera.

### Effort by edition

Use the following **provisional GIS/3D artist-day allowances** for the 22-month schedule. Weeks 15–85 provide 355 gross artist-days after the two pilots. Building-level work from 1846 onward takes most of that time. The 1846 base carries the largest share because every later edition starts from it. Source research, audits and bilingual review use the historical editor's separate allocation. The engineer develops the viewer and export pipeline across all dates, including extraction of measured heights.

| Work during weeks 15–85 | Artist-days | What drives the allowance |
| --- | ---: | --- |
| 1500 | 28 | Local fits to the woodcut's distortion, obscured blocks and early landmark forms |
| c. 1729 | 21 | First plan-based city footprint, canal network, later skyline and frontages matched to the 1740 Catastici |
| 1846 | 85 | Checking about 20,000 parcels from 1808 against the Austrian maps, plus canal fills and causeway evidence |
| c. 1863 | 26 | Cadastral corrections, local registration, iron bridge landings and early terminus |
| c. 1886 | 24 | Cadastral corrections, Giudecca shoreline and industrial basin tracing |
| 1913 | 27 | Corrections to the end of the cadastral record, verified yard changes, tower and early pavilions |
| 1997 | 51 | Building changes dated from aerials and the CTRN layer, plus the coarse Landsat extent |
| Today | 37 | Reconciling OpenStreetMap with the CTRN layer and LiDAR heights, plus modern comparison landmarks |
| Heights, 1846–1913 | 36 | Checking carried-back heights against dated views at sampled frontages |
| Shared across dates | 20 | District joins, reusable roof forms, exports and integration fixes |
| **Total** | **355** | **71 production weeks at five artist-days per week** |

For the editions before 1500, use these **provisional allowances on top of the 355 days**.

| Work before 1500 | Artist-days | What drives the allowance |
| --- | ---: | --- |
| Shared lagoon base | 30 | Water surfaces, marsh and channels for six editions over about 560 km², carried back from the 1556 survey, with river and inlet changes |
| 421 | 20 | Altinum from the 2007 plan and the geophysics, the working islands and the legend note. Includes the pilot. |
| c. 540 | 8 | Torcello warehouse and bank, the Lio Piccolo rebuild and the Piave Vecchia |
| c. 700 | 12 | Georeferencing trench plans at five centre sites, the Torcello church and house rows |
| c. 840 | 15 | The castrum, the first San Marco with alternative plans, Olivolo, San Zaccaria, San Lorenzo and the 840 pact's places |
| c. 1200 | 25 | Block groups changed from 1500 in seven city areas, basilica and campanile, Ziani's Piazza and palace, measured palaces and Dorigo's edge of built ground |
| c. 1346 | 25 | Block groups changed from c. 1200, raised domes, the 1255 bridge, building sites, the Arsenale Nuovo and the Paolino fit |
| **Total** | **135** | **27 production weeks at five artist-days per week** |

For period materials and façades, use these **provisional allowances on top of both tables**.

| Work on appearance | Artist-days | What drives the allowance |
| --- | ---: | --- |
| Material library | 10 | About 18 materials, from reed thatch to iron, tuned against dated colour sources |
| Façade types | 25 | Storeys, window rhythm, trim, chimneys and *altane* for each date from 421 to Today |
| Detailed sites | 15 | Materials and frontages for the eight city landmarks and the three early sites |
| Dated depictions | 20 | Frontages modeled from a dated painting, view or photograph, mainly in 1500, c. 1729, 1913 and Today |
| **Total** | **70** | **14 production weeks at five artist-days per week** |

The engineer's 30–45 days build the material renderer, the façade layout from building types and the distance levels, and tune them on the agreed phone. The editor's 20–30 days register the colour sources, define the façade types and check each date's appearance.

After Accademia, replace these allowances with the remaining counts and measured hours for each edition. Credit accepted pilot models once, charge reused forms only for their edition checks, and add archive waits only where they delay a dependent task. The two pilot phases occupy weeks 1–14 and integrated release occupies weeks 86–96 in this scenario. [Dated observations for the edition checks](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/data/places.json) · [Registration measurements and source footprints](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/scripts/surveys/README.md)

## How a district is produced

1. **Define the extent, research it and count the work.** The GIS artist draws adjoining district boundaries and assigns each shared canal edge, island and crossing one owner. The editor records the usable source footprint by edition, then identifies known construction, demolition, infill and reclamation. List the parcels, ordinary block groups, dated changes, unique landmark forms and difficult source gaps. Modeling starts only when the area's research is adequate and its source register and event list have passed the independent research review.
2. **Build the dated geography.** Give each land edge, waterway, block and detailed site a stable identifier. Store reusable geometry once and attach dated replacements or absences. Closing a canal changes its water, quays and adjoining street together. For a complex source, fit local control points and reserve separate points to measure error. The five existing plan registrations have district-scale 90th-percentile offsets of 37–92 m.
3. **Choose the detail the evidence supports.** Use the 1500 composite woodcut for silhouettes, relative heights and adjacency. It has seven identified print positions and varying perspective. Use the 1808 parcels and the Austrian maps for building footprints from 1846, the five plans to check district shapes, and dated aerials, the CTRN layer and LiDAR for 1997 and Today. Check each survey or depiction date against its publication. Use the 1997 Landsat image only for broad shoreline because its pixels are 30 m across. Before 1500, use excavation plans, cores and dated documents for 421 to c. 840. For c. 1200 and c. 1346, use Dorigo's dated deeds, the measured surviving palaces and the Paolino plan. Seek dated photographs or aerials for close forms. Record position, footprint, height, roof, appearance and date evidence separately, each with its grade, rights, source location and a short reason for each inferred form. [Survey sources and accuracy](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/scripts/surveys/README.md)
4. **Build and publish the scene.** The artist delivers individual building volumes from 1846 onward, block roofs from c. 1200 through c. 1729, the dated landscape and sites for 421 to c. 840, and locally positioned meshes for the detailed sites. Each carries its materials, colours and façade type for the date, with their grades. The engineer loads the visible area and edition in MapLibre, reuses unchanged geometry, and swaps distant geometry for close detail as the camera approaches. Keep a shared water level, coordinate frame and material library across district exports. Version each release manifest and its referenced assets together so the previous release can be restored.
5. **Review one batch as a visitor.** From fixed cameras, examine a district overview, a boundary crossing and a close landmark orbit. Switch dates, inspect source notes and repeat against the adjacent district. The editor runs the sample audit and reviews forms and rights. The artist fixes gaps, floating geometry and failed attributes. The engineer checks interaction, asset loading and frame times. An independent reviewer then signs off each area–edition. Record corrections and accepted approximations alongside the relevant feature and edition.

## Recalculate the finish date after Accademia

Start timing work on day one. A **block group** is a contiguous group delivered with one modeling rule. A **dated change** is one coherent revision such as a canal fill and its two banks. A **landmark form** is a separately authored shape such as the timber Rialto. Reusing the same approved form in four editions counts once for modeling and four times for edition review. Count shared bridges once across district boundaries. A **parcel check** confirms or corrects one 1808 parcel against the Austrian map. A **building change** is one building added, removed or reshaped between two editions.

| Measure during the pilots | What the forecast uses |
| --- | --- |
| Inventory by area and edition | Remaining counts of block groups, dated changes, unique landmark forms and area–edition reviews. Mark a reviewed reuse, confirmed absence, unresolved source and unstarted item separately. Subtract approved pilot output. |
| Hours per accepted unit | Separate research and rights, tracing/alignment, 3D modeling, engineering integration and review. Include corrections through acceptance. Record one-off renderer/tooling costs separately and add only unfinished one-off work to the remaining estimate. |
| Research rates and lead times | Hours per registered source and per dated event, review time per batch, sample-audit failure rates and each archive's actual reproduction lead time. |
| Representative difficult work | In parallel with Accademia, time one Sacca Fisola shoreline change and one Arsenale basin change through research, digitization and review. If a class of work still lacks a sample, carry a wider explicit range and schedule it early in production. |
| Real weekly capacity and waiting | Record each role’s available production hours and actual elapsed external waits. Parallel research performed while another area is in production need not extend the finish date. Identify the specific batch that each outstanding source blocks. |

For each role, multiply remaining counts by measured hours per unit, then add its remaining one-off tasks. Divide by available weekly hours for that role. Lay those workloads against the actual handoffs. Work can overlap once an area's references or geometry are ready. Count sequential dependencies and unavoidable source waits on the critical path, then add the final citywide release period. Use the observed easier and harder cases to produce a range. Two bridge pilots alone cannot establish a reliable citywide average.

**Illustrative arithmetic only.** Suppose the pilots end in week 14. The remaining artist inventory includes 20,000 parcel checks at 1.2 minutes (400 hours), 2,400 later building changes at 7.5 minutes (300 hours), height reconciliation for 20,000 modern buildings at 0.6 minutes (200 hours), 1,500 sampled frontage height checks at six minutes (150 hours), 70 block groups for 1500 and c. 1729 at four hours (280 hours), 24 dated changes at three hours (72 hours), six landmark forms at 12 hours (72 hours), 80 hours of georeferencing and 48 hours to set up the cross-district exports. That gives 1,602 hours, or 67 weeks at 24 available production hours per week. If editorial research, audits and review require 1,100 hours at 20 hours per week, they take 55 weeks. If engineering fits within those windows, handoffs permit the overlap, and four weeks of archive delay are unavoidable, the forecast with 11 additional weeks of release work is **week 96**. Use actual counts, rates, handoffs and release-work estimates in the decision.

At the pilot review, publish one page with the remaining inventory, hours by role, best-supported finish window, critical dependency and proposed eight-site list. Recalculate at each completed district batch. Forecast the editions before 1500 separately, from the 421 pilot's measured rates. If the estimate passes week 96, show the cost of the bottleneck and the effect of a specific remedy. In the illustrative case, a GIS technician taking the parcel checks, building changes and height reconciliation (900 hours) would cut the artist's remaining work to about 29 weeks while the technician's share takes about 38, but the editor's 55 weeks would then set the finish at about week 84 unless editorial time also rises. Recover time by adding capacity or releasing named districts later, never by lowering evidence grades. A smaller public preview should name its completed districts and dates. Keep the agreed citywide release definition visible when deciding scope or funding.

## Staffing, cost and release decisions

| Owner | Responsibility through release |
| --- | --- |
| Web-map engineer | Own the viewer, dated asset loading, camera continuity, source switching, accessible controls, the evidence-grade review mode, height extraction from LiDAR and the CTRN layer, repeatable performance tests, deployment and rollback. Reduce repeated manual export work where the pilots demonstrate a measurable cost. |
| GIS/3D artist | Own the inventory, georeferencing with held-out residuals, parcel checks, local alignment, shared boundaries, roof library, landmark forms, evidence grades, levels of detail, dated exports and visual corrections. Track time through acceptance. |
| Historical editor | Own the source register, the dated event list, reference acquisition, reuse terms, sample audits and public uncertainty notes. Prepare each batch for independent review. Arrange English and Italian proofing and identify its availability at kickoff. |
| Independent reviewer | Independent of the batch under review. Check each batch's research before modeling, review each area–edition before release, and record any disagreement. |
| External specialists (optional) | An architectural or urban historian of Venice and an archaeologist of the early lagoon, independent of production. When available, review any batch and record findings and disagreements alongside it. Nothing waits for their review. |
| Project owner | Confirm the eight sites and target phone at the pilot review, resolve scope or staffing tradeoffs using the revised forecast, and accept the release against the coverage inventory. |

For a **96-week staffing envelope**, allow about 480 engineer-days, 480 GIS/artist-days, 190–290 editor-days and 30–40 specialist-days before holidays or other commitments. Period materials and façades add about 70 artist-days, 30–45 engineer-days and 20–30 editor-days. The editions before 1500 add about 135 artist-days, 60–90 editor-days, 10–15 days of archaeology review and 8–12 more historian-days for the 30 extra sign-offs. With one artist the envelope runs to about 123 weeks, adding about 135 engineer-days unless the engineer is released in the meantime. These figures are provisional until the 421 pilot. The engineer's load may fall during district production, so measure it in the pilots before committing the full allocation. Budget labor at actual day rates. Quote archive reproductions, any additional language review and device testing separately. Estimate hosting from measured bytes per visit and expected traffic.
Keep one coverage inventory from kickoff to release. Each row names the area, edition, usable extent, source IDs and rights, evidence grades, completed geometry, audit result, independent review, outstanding questions, owner and review date. Distinguish a reviewed approximation from an area still awaiting evidence. If a source is unavailable, the editor can seek a substitute, move another district forward, or document the simpler geometry the available evidence supports. A missing principal shoreline or an unreviewed district keeps that row open. If dense scenes miss the phone target, measure block roofs and landmark meshes separately, simplify the costly distance level, then rerun the same orbit.

### Citywide release checks

- **Coverage and chronology.** All 86 area–edition entries have reviewed geometry, source coverage and documented approximations. Confirm an open-to-filled canal, reclaimed land, a structure that appears, and one whose silhouette persists. The eight sites have approved forms or historically supported absences for each date. Publish the coverage notes for weak areas.
- **Accuracy.** Every feature has source IDs and a grade for each attribute. Every area–edition passed its applicable audit and its independent review. Every cadastral sheet meets the footprint target or states its measured error. No grade D attribute appears in a detailed site, except the height or roof of a feature dated before 900. `test/detailed-site-grades.test.js` checks the eleven sites in all fourteen editions.
- **Before 1500.**
  - The 421 edition shows its legendary label and the legend's first written sources.
  - Every early feature traces to an excavation, core, document or surviving building, or is shown as inferred.
  - Contested readings switch.
  - No anachronism appears: no Venetian well-head at Rialto and no reclaimed Dorsoduro island in c. 840, no Gothic arcade on the Piazzetta in c. 1346, and no plank roof on the campanile before 1489.
- **Appearance.** Every visible surface has a material and colour with a grade and source. From saved cameras, compare Rialto in 1500 with Carpaccio's canvas, the mouth of the Grand Canal in c. 1729 with a dated Canaletto view, a 1913 frontage with one of Léon's autochromes, and Today with current photographs. None of the [dated forms that must not appear early](period-appearance.md#dated-forms-that-must-not-appear-early) appears before its date.
- **Visual continuity.** Follow the Grand Canal from the station to the basin, cross to Giudecca, then inspect the Arsenale. Check for overlapping water, missing banks, double roofs, floating landings and lines that flicker during rotation. Switch editions on the same camera and compare three saved approaches to each detailed landmark.
- **Usability and performance.** On the agreed midrange phone, target at least 30 fps for the repeatable rooftop orbit. Record frame-time distribution, bytes and peak memory for a dense landmark and a two-district boundary, with façades and materials loaded. Set cold-load and date-switch budgets from the pilots, then verify them on the same device and network profile. Exercise sharing, keyboard controls, both languages, the original print, slow or missing assets, and access to the reader when WebGL is unavailable.
- **Publication and corrections.** Run the atlas tests, typecheck, lint, production build and relevant end-to-end journeys on the release candidate. Validate feature dates, manifests, source links and asset references. Restore the preceding manifest once in staging. After launch, a reported historical error should identify the feature and edition so the editor and artist can correct the affected geometry and republish it.
