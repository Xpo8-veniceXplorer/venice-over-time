# Venice in 3D across eight editions

## What ships

A visitor can orbit Venice above the rooftops, follow the Grand Canal from Santa Lucia to the basin at San Marco, and change the year while keeping the same view. In 1500 the visitor sees a timber Rialto. Around 1729 the stone arch carries shops. At Accademia the visitor can watch a crossing appear where there was once open water. The linework stays attached to roofs and façades as the camera turns. Each edition uses the same engraved style, including Today.

**Allow 6–12 months from the start of Rialto through citywide release. Use nine months to organize the work until the pilots supply measured rates.** The estimate assumes one full-time web-map engineer, one full-time GIS/3D artist and a historical editor available one to one and a half days per week. The dates below are elapsed weeks from kickoff. Proposed landmark choices and numerical targets are planning assumptions that the team can test in the pilots.

| Release commitment | How to tell it is complete |
| --- | --- |
| Seven production areas in eight editions | Cover Cannaregio, Castello, Dorsoduro, San Marco, San Polo, Santa Croce and Giudecca in 1500, c. 1729, 1846, c. 1863, c. 1886, 1913, 1997 and Today. Review all **56 area–edition combinations**. Record boundary islands explicitly, including San Giorgio Maggiore under San Marco and Sacca Fisola with Giudecca. |
| Simplified neighborhoods across the city | Each area has a continuous reviewed land/water outline, principal canals, open squares, roofed block groups and a legible skyline at rooftop-orbit distance. Record where an edge or group is estimated. Period open water counts as a historical result. Unmodeled territory stays visible in the coverage inventory. |
| Eight proposed detailed sites | Give each site a recognizable silhouette from at least three directions, a grounded position, dated forms or absences, and a cited explanation of its approximations. One cross-district bridge counts once. The existing 50-place bilingual reader remains available throughout. |
| A usable atlas | Visitors can select a date and place, orbit with gestures or buttons, return to a flat view, open the original source, compare with Today at the same camera, and share that view. Preserve existing atlas links and the English and Italian entry points. |

The running atlas at revision `3e4052f` supplies the MapLibre geographic viewer, OpenSeadragon print viewer, eight dates, 50 places and 104 dated observations. Build from that application. The two pilots establish the engraving treatment, controls and source handoff to reuse citywide. [Pilot and edition design](historical-3d-plan.md) · [Atlas baseline](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/README.md)

## Where the modeling time goes

Work from water inward. Trace the period shoreline, canal mouths, quays and open squares first. Group ordinary buildings by block with estimated heights and roof directions. At city scale, towers, domes, warehouses and open basins should still read as distinct forms. Spend hand-modeling time on structures whose shape or replacement a visitor can recognize from an elevated camera.

| Detailed site | Production owner | Historical detail to resolve |
| --- | --- | --- |
| Ponte di Rialto | San Polo, with San Marco checking the eastern landing | Timber ramps and lifting leaves in 1500, then the stone arch and shop rows. Complete the five editions beyond the three-date pilot. |
| Ponte dell’Accademia | Dorsoduro, with San Marco checking the opposite landing | Open channel before the 1854 crossing, iron bridge in the later nineteenth-century editions, timber crossing after replacement in 1933. |
| Campanile di San Marco | San Marco | Establish the earlier tower’s silhouette from dated views. The 1913 edition has the successor inaugurated in 1912 after the 1902 collapse. Keep both identities legible in the reader even where they look similar. |
| Santa Maria della Salute | Dorsoduro | Model the site in 1500 and the dome at the mouth of the Grand Canal by c. 1729. The vow dates to 1630 and consecration to 1687. |
| San Stae | Santa Croce | Distinguish the earlier church from the later waterfront façade designed in 1709. Find evidence of the earlier form before detailing it. |
| Ponte delle Guglie | Cannaregio | Establish the crossing and landings for each edition. The characteristic stone pinnacles were added in 1823. |
| Arsenale gateway | Castello | The land entrance and twin water-gate towers can be identified in the 1500 print. Detail that ensemble and treat the surrounding yards, sheds and basins at district scale. |
| Il Redentore | Giudecca | The church built in 1577–1592 changes the skyline facing Venice. Give the 1500 waterfront its own treatment. |

Use the existing observations as leads. A design date, ceremony or first written mention can establish chronology while leaving the shape of the building uncertain. Acquire a dated depiction for distinctive geometry. If review shows a proposed site cannot support close detail, record the gap and substitute an evidenced landmark serving the same area. Frari in San Polo and the Basilica di San Marco are candidates for additional detail if the forecast leaves capacity. [Dated landmark catalogue](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/data/places.json) · [Woodcut identifications](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/docs/woodcut-1500.md)

## Calendar and handoffs

Read each column from the same week-one start. The six-month path assumes a reusable renderer after Rialto, sufficient sources for the eight sites, and district production at the favorable end of the pilot measurements. The twelve-month path allows more research, alignment and revision for the same release. Reserve the closing weeks in every scenario for integrated review, fixes and publication.

| Phase and handoff | Six months | Nine months | Twelve months |
| --- | --- | --- | --- |
| **Rialto.** In the first two weeks, the editor assembles dated references, the artist models both banks and the crossing, and the engineer puts a rotating engraved scene in the actual viewer. Deliver the three-date scene, source handoff and first phone measurements. | W1–4 | W1–6 | W1–7 |
| **Accademia and revised estimate.** Deliver the second area through all eight dates. Check the absent, iron and timber states. During both pilots, inventory remaining work and sample one reclaimed shoreline and one industrial basin. Issue the revised forecast at the end of this phase. | W5–7 | W7–10 | W8–12 |
| **Citywide geography.** Assemble an overview for every date with land, water, major canals and district extents. Fix cross-boundary joins before dividing production into district batches. The editor obtains missing references ahead of the artist. | W8–10 | W11–15 | W13–19 |
| **Neighborhoods and landmarks.** Deliver all four geographic batches below. Publish accepted previews as they become usable. Review each batch against the adjacent district and across all eight dates. | W11–21 | W16–32 | W20–44 |
| **Integrated release.** Follow routes across district boundaries, correct historical and visual exceptions, test both languages and target devices, then publish and exercise rollback. | W22–26 | W33–39 | W45–52 |

### District production on the nine-month schedule

| Window | Area and deliverable | Evidence for acceptance |
| --- | --- | --- |
| **W16–19** | San Polo and San Marco. Complete the Rialto editions, markets, central waterfront, Piazza San Marco and surrounding roof groups. Establish the basin silhouette, including San Giorgio Maggiore. | Orbit the campanile from the basin and follow both Rialto approaches. Cross the district boundary in all eight dates without losing a quay or drawing a bridge twice. |
| **W20–23** | Dorsoduro and Giudecca. Integrate the Accademia pilot with the Salute and Redentore silhouettes, the Giudecca waterfront and Sacca Fisola. | The two shores frame the channel from one saved view. In c. 1886, water separates the two mapped patches at Sacca Fisola. Trace later housing from dated aerials or construction records. The catalogue dates the proposal to 1956. |
| **W24–28** | Cannaregio and Santa Croce. Model the northern canal network, San Stae, Ponte delle Guglie, the station approach and the western transport and reclamation changes. | Rio de San Leonardo is open around 1729 and filled by 1846. Check the railway against dated records where the 1846 sheet omits the causeway. In 1997 the future Ponte della Costituzione landings are separated by water. |
| **W29–32** | Castello. Complete the Arsenale, eastern housing blocks, waterfront, Giardini and Sant’Elena. Integrate with the San Marco edge. | Compare the c. 1886 and 1913 basins with a dated independent reference. Orbit the gate, then pull back far enough to see whether the yards, roofs and basin read together. |

Inventory Castello and Giudecca during the pilots even though most of their assets ship later. A missing nineteenth-century basin reference needs lead time, and the editor can investigate it while modeling proceeds elsewhere.

## Production plan by time period

Each edition delivers a navigable scene for the six sestieri and Giudecca, a dated state for each of the eight selected landmarks, and an English and Italian source note explaining the most consequential estimates. Use the same saved cameras across editions. The strongest comparisons include both visible change and continuity, such as Rialto keeping its stone arch while nearby waterfronts change.

**Work order.** Start modern alignment, 1500 Rialto and c. 1729 Rialto together. Accademia then exercises all eight dates. During district production, trace each area's water and roof groups once for a well-supported edition, check them against the other seven, and author a new form wherever the evidence shows a difference. A form reused across editions still needs a dated reason for being there. The artist owns the models, the editor resolves source conflicts and the engineer integrates all dates into the shared viewer.

### 1500 · Venice in de’ Barbari’s woodcut

- **Establish the geography.** Begin with the print’s seven identified positions. Around Rialto, the Arsenale and the San Marco basin, match recognizable canal bends, squares and waterfronts to local geographic anchors. Inspect the remaining districts individually. The woodcut combines several viewpoints, so fit each neighborhood locally and record where its position is approximate. [Woodcut, source and identified details](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/docs/woodcut-1500.md)
- **Build the skyline from the print.** Model the timber Rialto’s ramps and raised leaves, the period campanile and the Arsenale gateway. Read roof ridges, tower proportions and block gaps from the visible sides. Group obscured buildings and estimate their heights from comparable visible rows. Reconstruct the earlier waterfronts at the future Salute and Redentore sites. The later domes would materially change the view from the basin.
- **Accept the scene.** Orbit the timber bridge from upstream, downstream and one bank. Both ends meet their period quays and the opening reads over water. From the basin, compare the principal silhouettes with their print details. Selecting Rialto opens the matching detail of the woodcut and returning restores the camera.

### c. 1729 · The stone Rialto and the two votive churches

- **Trace the first plan-based city.** Use Ughi’s joined sheets for islands, quays, squares and block outlines. Flag damaged edges and sheet joins in the working layer. The published registration has a 68 m held-out 90th-percentile offset. Refine the fit at bridge landings and use dated elevations or views for heights. [Ughi’s plan](https://www.loc.gov/item/2006629148/)
- **Build the changes since 1500.** Replace the timber bridge with the stone arch, stepped approaches and shop blocks. Add the domes of Santa Maria della Salute and Il Redentore. Check the built form of San Stae’s waterfront façade against a period view following the 1709 design. Keep the future Rio Terà San Leonardo as water with quays and the future Accademia crossing open.
- **Accept the scene.** Switch from 1500 at Rialto and then at the mouth of the Grand Canal. The bridge structure changes in the first view and the skyline in the second. Follow the San Leonardo canal from the Cannaregio Canal to establish the comparison for 1846.

### 1846 · Filled canals and the western approach

- **Resolve what the sheet dates.** The plan inscription records revisions through 1846. Use its district outlines and check the published 37 m registration offset locally. The sheet omits the railway causeway. Obtain dated works or opening records, select the state the scene represents, and explain any discrepancy in the edition note. [1846 plan](https://ark.digitalcommonwealth.org/ark:/50959/ht2509636)
- **Model water becoming streets.** In Cannaregio, turn the former Rio de San Leonardo and its two quays into the pedestrian route after the 1818 infill. In Castello, build the road created by the 1807 canal fill and check its label against the 1846 sheet. The catalogue records Via Eugenia as an earlier name and dates the Via Garibaldi name to 1866. Add the pinnacles fitted to Ponte delle Guglie in 1823. Carry forward the supported stone Rialto and church silhouettes.
- **Accept the scene.** From the same camera, switch between c. 1729 and 1846 at San Leonardo. The canal, both banks and street change together. At Accademia the sightline still crosses open water. At the western approach, a reviewer can trace the chosen causeway state to its dated source.

### c. 1863 · The iron Accademia bridge and the railway

- **Locate two new approaches.** Start from Ettling’s atlas plan. It shows the railway entering western Venice, has an unknown survey year and has the largest published registration offset of the five plans, 92 m. Align the rail corridor and the Accademia landings separately using local reference points. Seek a dated view for the early station frontage. [Ettling’s plan](https://ark.digitalcommonwealth.org/ark:/50959/k643h212m)
- **Build the crossings and terminus.** Introduce the iron Ponte della Carità at Accademia following its 1854 opening. Model the railway yards and the Santa Lucia site after the church demolition in 1861. Use a simplified terminus volume where only its footprint is supported. The design competition for the later station building took place in 1934.
- **Accept the scene.** Toggle from 1846 over Accademia and orbit above the adjoining rooftops. The iron span visibly joins both period banks. From western Cannaregio, follow the track into the city and identify which parts of the terminus are inferred.

### c. 1886 · The islands west of Giudecca and the eastern yards

- **Recover the shoreline.** Use the Wagner & Debes guidebook plan, especially grid B7 at Sacca Fisola. Trace its separate land patches, intervening water and quay edges. Use dated views for warehouse heights and the shape of the Arsenale sheds. Check local alignment against the sheet’s 63 m published offset. [Wagner & Debes plan](https://www.loc.gov/item/2001620482/)
- **Build the city before later reclamation and exhibitions.** Model the separate Sacca Fisola landforms and carry the iron Accademia crossing forward. Establish an 1886 outline for the Arsenale basins, rail yards and Sant’Elena to compare with 1913. At the eastern gardens, derive the grounds from the period sheet. The first Biennale exhibition opened in 1895.
- **Accept the scene.** From west of Giudecca, water is visible between the two mapped patches even at overview scale. Save a second view over the Arsenale where a reviewer can follow a basin edge against the guidebook. Around the Giardini, review any proposed pavilion against its construction date.

### 1913 · A rebuilt campanile and the exhibition gardens

- **Separate map revisions from construction.** Compare Baedeker’s 1913 edition with the c. 1886 plan at the Arsenale, the western railway yards and Sant’Elena. The underlying survey date is unknown and its published registration offset is 71 m. Confirm each apparent shoreline or basin change with a dated plan, photograph or works record before moving it in 3D. [1913 plan](https://maps.lib.utexas.edu/maps/historical/venezia_italy_1913.jpg)
- **Build what the date supports.** Use the replacement San Marco campanile inaugurated in 1912 after the 1902 collapse. Add the evidenced footprints and roof volumes of the early exhibition buildings in the Giardini. The first national pavilion opened in 1907. Keep the iron Accademia bridge, whose timber replacement followed in 1933.
- **Accept the scene.** Compare the tower from the basin with c. 1886. The reader identifies the predecessor and successor even where their silhouettes look similar. At the Giardini, account for each visible pavilion by 1913. At Castello, show the reviewer which basin changes are corroborated and which outlines are approximate.

### 17 September 1997 · Reclaimed neighborhoods and late-century Venice

- **Use the right scale of evidence.** Trace the broad lagoon edge and built-up land from the dated Landsat 5 capture. Its 30 m pixels can combine a narrow canal, a quay and roofs in one pixel. Obtain dated aerials, photographs or municipal records for individual blocks, small waterways and bridges. Record the year of any supplementary image in the source note. [USGS scene record](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LT05_L2SP_191029_19970917_02_T1)
- **Build the late-century changes.** Replace the iron Accademia crossing with its timber form. Trace the developed Sacca Fisola shoreline and use near-date imagery to group its apartment blocks. The 1956 housing proposal dates a planning decision. At Santa Lucia, establish the postwar terminus frontage and leave the channel open between the future Ponte della Costituzione landings.
- **Accept the scene.** Switch from 1913 at Accademia and from c. 1886 at Sacca Fisola. A visitor should see a change of bridge material and a change in the extent of land. At the station, confirm that the 2008 crossing is absent. A close landmark view identifies its architectural source separately from the satellite capture.

### Today · The modern comparison, November 2026

- **Build the geographic reference.** Inventory water, buildings and height attributes in the atlas’s 15 November 2026 OpenFreeMap extract. Use consistently positioned modern landmarks and quays for saved cameras. Supplement missing heights or unusual roof shapes from suitable modern surveys or elevations. Label the extract date and credit the data providers. [Modern extract and credits](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/public/modern/CREDITS.txt)
- **Finish the recognizable modern forms.** Model the present stone Rialto and timber Accademia, and include Ponte della Costituzione as a district-scale crossing following its 2008 opening. Fit the eight detailed landmarks into the surrounding roof groups and remove overlapping generic building volumes. Give today’s scene the same ink, light and camera settings as the historical editions.
- **Accept the scene.** From the station, toggle 1997 to Today and see the fourth Grand Canal crossing appear between the same banks. At Rialto, compare Today with both c. 1729 and 1500. The stone arch persists in one comparison and gives way to timber in the other. Reopen a shared 3D view in both languages and verify the same place, date and camera.

### Effort by edition

Use the following **provisional GIS/3D artist-day allowances** for the nine-month schedule. Weeks 11–32 provide 110 gross artist-days after the two pilots. The split gives more time to reconstructing the oblique woodcut and tracing Ughi’s city, and reserves time for shared work. Source research and bilingual review use the historical editor's separate allocation. The engineer develops the viewer and export pipeline across all dates.

| Work during weeks 11–32 | Artist-days | What drives the allowance |
| --- | ---: | --- |
| 1500 | 22 | Local fits, obscured blocks and early landmark forms |
| c. 1729 | 15 | First plan-based city footprint, canal network and later skyline |
| 1846 | 9 | Canal fills, quays and causeway evidence |
| c. 1863 | 9 | Local registration, iron bridge landings and early terminus |
| c. 1886 | 8 | Giudecca shoreline and industrial basin tracing |
| 1913 | 10 | Verified yard changes, tower and early pavilions |
| 1997 | 11 | Matching coarse imagery to dated building and shoreline evidence |
| Today | 8 | Vector-data cleanup, heights and modern comparison landmarks |
| Shared across dates | 18 | District joins, reusable roof forms, exports and integration fixes |
| **Total** | **110** | **22 production weeks at five artist-days per week** |

After Accademia, replace these allowances with the remaining counts and measured hours for each edition. Credit accepted pilot models once, charge reused forms only for their edition checks, and add archive waits only where they delay a dependent task. The two pilot phases occupy weeks 1–10 and integrated release occupies weeks 33–39 in this scenario. [Dated observations for the edition checks](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/data/places.json) · [Registration measurements and source footprints](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/scripts/surveys/README.md)

## How a district is produced

1. **Define the extent and count the work.** The GIS artist draws adjoining district boundaries and assigns each shared canal edge, island and crossing one owner. The editor records the usable source footprint by edition, then identifies known construction, demolition, infill and reclamation. List the ordinary block groups, dated changes, unique landmark forms and difficult source gaps.
2. **Build the dated geography.** Give each land edge, waterway, block and detailed site a stable identifier. Store reusable geometry once and attach dated replacements or absences. Closing a canal changes its water, quays and adjoining street together. For a complex source, fit local control points and reserve separate points to measure error. The five existing plan registrations have district-scale 90th-percentile offsets of 37–92 m.
3. **Choose the detail the evidence supports.** Use the 1500 composite woodcut for silhouettes, relative heights and adjacency. It has seven identified print positions and varying perspective. Use the five plans for district shapes, checking the survey or depiction date against publication. Use the 1997 Landsat image for broad shoreline because its pixels are 30 m across. Seek dated photographs or aerials for close forms. Audit heights in the modern vector extract before deriving roofs. Record position, footprint, height and appearance evidence separately, including rights, source location and a short reason for each estimated form. [Survey sources and accuracy](https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/3e4052f/scripts/surveys/README.md)
4. **Build and publish the scene.** The artist delivers simplified block roofs and district silhouettes, plus locally positioned meshes for the eight sites. The engineer loads the visible area and edition in MapLibre, reuses unchanged geometry, and swaps distant geometry for close detail as the camera approaches. Keep a shared water level, coordinate frame and ink treatment across district exports. Version each release manifest and its referenced assets together so the previous release can be restored.
5. **Review one batch as a visitor.** From fixed cameras, examine a district overview, a boundary crossing and a close landmark orbit. Switch dates, inspect source notes and repeat against the adjacent district. The editor reviews forms and rights, the artist fixes gaps or floating geometry, and the engineer checks interaction, asset loading and frame times. Record corrections and accepted approximations alongside the relevant feature and edition.

## Recalculate the finish date after Accademia

Start timing work on day one. A **block group** is a contiguous group delivered with one modeling rule. A **dated change** is one coherent revision such as a canal fill and its two banks. A **landmark form** is a separately authored shape such as the timber Rialto. Reusing the same approved form in four editions counts once for modeling and four times for edition review. Count shared bridges once across district boundaries.

| Measure during the pilots | What the forecast uses |
| --- | --- |
| Inventory by area and edition | Remaining counts of block groups, dated changes, unique landmark forms and area–edition reviews. Mark a reviewed reuse, confirmed absence, unresolved source and unstarted item separately. Subtract approved pilot output. |
| Hours per accepted unit | Separate research and rights, tracing/alignment, 3D modeling, engineering integration and review. Include corrections through acceptance. Record one-off renderer/tooling costs separately and add only unfinished one-off work to the remaining estimate. |
| Representative difficult work | In parallel with Accademia, time one Sacca Fisola shoreline change and one Arsenale basin change through research, digitization and review. If a class of work still lacks a sample, carry a wider explicit range and schedule it early in production. |
| Real weekly capacity and waiting | Record each role’s available production hours and actual elapsed external waits. Parallel research performed while another area is in production need not extend the finish date. Identify the specific batch that each outstanding source blocks. |

For each role, multiply remaining counts by measured hours per unit, then add its remaining one-off tasks. Divide by available weekly hours for that role. Lay those workloads against the actual handoffs. Work can overlap once an area's references or geometry are ready. Count sequential dependencies and unavoidable source waits on the critical path, then add the final citywide release period. Use the observed easier and harder cases to produce a range. Two bridge pilots alone cannot establish a reliable citywide average.

**Illustrative arithmetic only.** Suppose the pilots end in week 10. The remaining artist inventory includes 60 block groups at four hours, 24 dated changes at three hours, six landmark forms at 12 hours and 48 hours to set up the cross-district exports. That gives 432 hours, or 18 weeks at 24 available production hours per week. If editorial work requires 160 hours at eight hours per week, it takes 20 weeks. If engineering fits within those windows, handoffs permit the overlap, and two weeks of archive delay are unavoidable, the forecast with four additional weeks of release work is **week 36**. Use actual counts, rates, handoffs and release-work estimates in the decision.

At the pilot review, publish one page with the remaining inventory, hours by role, best-supported finish window, critical dependency and proposed eight-site list. Recalculate at each completed district batch. If the estimate passes week 52, show the cost of the bottleneck and the effect of a specific remedy, such as adding GIS capacity for tracing or simplifying repeated background roofs. A smaller public preview should name its completed districts and dates. Keep the agreed citywide release definition visible when deciding scope or funding.

## Staffing, cost and release decisions

| Owner | Responsibility through release |
| --- | --- |
| Web-map engineer | Own the viewer, dated asset loading, camera continuity, source switching, accessible controls, repeatable performance tests, deployment and rollback. Reduce repeated manual export work where the pilots demonstrate a measurable cost. |
| GIS/3D artist | Own the inventory, local alignment, shared boundaries, roof library, landmark forms, levels of detail, dated exports and visual corrections. Track time through acceptance. |
| Historical editor | Own the chronology, reference acquisition, reuse terms, independent historical checks and public uncertainty notes. Arrange English and Italian proofing and identify its availability at kickoff. |
| Project owner | Confirm the eight sites and target phone at the pilot review, resolve scope or staffing tradeoffs using the revised forecast, and accept the release against the coverage inventory. |

For a **39-week staffing envelope**, allow about 195 engineer-days, 195 GIS/artist-days and 39–59 editor-days before holidays or other commitments. Budget labor at actual day rates. Quote archive reproductions, any additional language review and device testing separately. Estimate hosting from measured bytes per visit and expected traffic. A scarce specialist can set the finish date even when another team member has spare capacity.

Keep one coverage inventory from kickoff to release. Each row names the area, edition, usable extent, source IDs and rights, completed geometry, outstanding questions, owner and review date. Distinguish a reviewed approximation from an area still awaiting evidence. If a source is unavailable, the editor can seek a substitute, move another district forward, or document the simpler geometry the available evidence supports. A missing principal shoreline or an unreviewed district keeps that row open. If dense scenes miss the phone target, measure block roofs and landmark meshes separately, simplify the costly distance level, then rerun the same orbit.

### Citywide release checks

- **Coverage and chronology.** All 56 area–edition entries have reviewed geometry, source coverage and documented approximations. Confirm an open-to-filled canal, reclaimed land, a structure that appears, and one whose silhouette persists. The eight sites have approved forms or historically supported absences for each date. Publish the coverage notes for weak areas.
- **Visual continuity.** Follow the Grand Canal from the station to the basin, cross to Giudecca, then inspect the Arsenale. Check for overlapping water, missing banks, double roofs, floating landings and lines that flicker during rotation. Switch editions on the same camera and compare three saved approaches to each detailed landmark.
- **Usability and performance.** On the agreed midrange phone, target at least 30 fps for the repeatable rooftop orbit. Record frame-time distribution, bytes and peak memory for a dense landmark and a two-district boundary. Set cold-load and date-switch budgets from the pilots, then verify them on the same device and network profile. Exercise sharing, keyboard controls, both languages, the original print, slow or missing assets, and access to the reader when WebGL is unavailable.
- **Publication and corrections.** Run the atlas tests, typecheck, lint, production build and relevant end-to-end journeys on the release candidate. Validate feature dates, manifests, source links and asset references. Restore the preceding manifest once in staging. After launch, a reported historical error should identify the feature and edition so the editor and artist can correct the affected geometry and republish it.
