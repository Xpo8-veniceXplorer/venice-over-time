# Dorsoduro period GIS candidates

[The district dataset](../../data/district-work/dorsoduro.json) contains 45 single-edition candidates covering the Dorsoduro bank at Accademia and the Grand Canal entrance from San Gregorio to Punta della Dogana. It includes the Carità precinct, its surroundings, the Santissima Trinità predecessor and successive forms of the Salute waterfront. The Accademia crossing has its own landmark model. [Citywide delivery plan](../citywide-3d-delivery-plan.md)

## Edition evidence

| Atlas edition | Candidates | Outline source and reading |
| --- | ---: | --- |
| 0 · 1500 | 5 | De’ Barbari’s *View of Venice* shows `CARITA` on the church precinct and low roofs behind it. At the mouth, the `TRINITAS` precinct and warehouse rows beside the `DVANA DEM` tower give distinct massing groups. Wall bases, shore segments and their hidden edges are approximate in the bird’s-eye perspective. The 1763 history reproduced by Conoscere Venezia dates the clearance of the Trinità church, monastery and scuola for the Salute to 1631. [Cleveland Museum of Art 1949.565](https://www.clevelandart.org/art/1949.565) · [Trinità history](https://www.conoscerevenezia.it/?p=24289) · [Dogana history](https://www.pinaultcollection.com/palazzograssi/en/punta-della-dogana) |
| 1 · c. 1729 | 7 | Ughi gives the Carità compound and adjacent blocks and the new church symbol, San Gregorio and Dogana wedge. The sheet join crosses the Punta trace. Interior lines and the church symbol are interpreted at plan scale. [Ughi, Library of Congress 2006629148](https://www.loc.gov/item/2006629148/) |
| 2 · 1846 | 7 | The printed plan revised through 1846 shows the Carità plot and hatched flanking blocks. It distinguishes the church symbol, the west bank of the Rio della Salute and the hatched customs wedge at the entrance to the Grand Canal. The plan resolves block-scale lines and a few separate forms. Austrian sheets supply contextual observations below. [Boston Public Library plan](https://ark.digitalcommonwealth.org/ark:/50959/ht2509636) |
| 3 · c. 1863 | 7 | Ettling’s hatch resolves the Carità courtyard group numbered 92, flanking blocks, San Gregorio, the church body and the maritime customs range numbered 108. Canal-facing offsets at the Salute are visible. The catalogue gives an approximate publication date and the underlying survey date is unknown. [Ettling, Digital Commonwealth k643h212m](https://ark.digitalcommonwealth.org/ark:/50959/k643h212m) |
| 4 · c. 1886 | 5 | The Wagner & Debes plan shows the Carità banks and flanking blocks, the Salute peninsula and an open area behind the seminary. Printing and labels obscure individual building divisions. Publication dates the depiction. [Wagner & Debes, Library of Congress 2001620482](https://www.loc.gov/item/2001620482/) |
| 5 · 1913 | 5 | The Baedeker plan depicts the same groups. Its common cartographic origin with the c. 1886 plan limits independent confirmation. Small outline differences carry no dated change claim. [Baedeker, University of Texas Libraries scan](https://commons.wikimedia.org/wiki/File:Venice_center_1913_map.jpg) |
| 6 · 1997 | 1 | The 17 September Landsat raster supplies the broad land and water boundary from Accademia toward Salute. The 30 m pixels merge the smaller canals and building lines. The August 1996 AIMA observations give building context. [USGS Landsat 5 TM scene](https://planetarycomputer.microsoft.com/api/stac/v1/collections/landsat-c2-l2/items/LT05_L2SP_191029_19970917_02_T1) |
| 7 · Today | 8 | Selected ARPAV CTRN records supply surveyed outlines and relative eaves heights for individual building components. The 2012 AGEA orthophoto supplies contextual evidence of roof form from above. The individual survey acquisition dates are unresolved. Persistence to Today is inferred. [ARPAV CTRN](https://gaia.arpa.veneto.it/layers/geonode:v_edifici) · [AGEA orthophoto service](https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map&service=WMS&request=GetCapabilities) |

## Context from additional images

- The Austrian cadastral cover describes revisions from the 1839 and 1840 inspections. Sheet VI shows distinct shaded buildings on the canal front west of Campo della Carità. Sheet IX shows the southern Accademia court range at the sheet edge, Sant’Agnese, Santa Maria del Rosario and separate San Vio frontage. Sheet X shows the articulated Salute church body, seminary court, customs warehouse and adjoining quays. The study identified ten trace candidates across the three sheets. A local check on sheet X yielded 10.2 m at one check point. Sheets VI and IX have no independent check result in this study. Publication of the resulting cadastral geometry awaits reuse terms and sheet-level reconciliation. [Cover F.U.](https://asve.arianna4.cloud/patrimonio/f1040904-f0f2-432a-b4fb-2eaa935cc601) · [Sheet VI](https://asve.arianna4.cloud/patrimonio/431c6268-a0f1-40a1-8b1a-2d690bab8100) · [Sheet IX](https://asve.arianna4.cloud/patrimonio/be4f7c40-1b25-474e-b4da-8732dd5039b4) · [Sheet X](https://asve.arianna4.cloud/patrimonio/06370206-e4c6-42a5-b12c-958d145c43da)
- AIMA’s August 1996 images show the Carità church and court ranges, two adjoining canal-front roofs, the Salute bank and dome group, the customs warehouse, the seminary court and San Gregorio. The flight index gave frame `127160w` at Accademia and `128130w` near the Salute. Nine study outlines await reuse terms. Roof projection and shadow limit wall accuracy. [AIMA orthophoto service](https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities) · [Flight observations](../../data/venice-aerial-dates.json)
- The 30 May 2012 AGEA image shows stone edges near the Accademia landing, the Dogana roof distinct from the public path, and the Salute bank. The flight index gave `127160w` at Accademia and `127160w` and `128130w` near the Salute. Three outlines from the AGEA image await reuse terms. [AGEA orthophoto service](https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map&service=WMS&request=GetCapabilities)
- The initial orthophoto-referenced fit yielded single-point residuals at Accademia of 30.4 m for Ughi, 17.5 m for the 1846 plan, 9.5 m for Ettling, 6.3 m for Wagner & Debes and 4.6 m for Baedeker. The Salute checks yielded 12.5 m, 24.7 m, 18.0 m and 14.3 m for Ughi, Ettling, Wagner & Debes and Baedeker respectively. The released traces use the cleared controls below.

## Trace and registration

Rings picked on the cleared sources are stored as WGS84 longitude and latitude. Back edges crossing a crop close the selected area. Open areas and the Salute peninsula are zero-height polygons. The primary geometry and registration sources are listed in each feature’s `geometrySourceIds`. Other `sourceIds` supply identification, chronology or roof observations.

- For 1500, the Carità view starts at full-image pixel `(500,1830)` and the Salute view at `(1120,2180)` in the 8,192 × 3,943 atlas derivative from the Cleveland original. Two local affine fits use the assumed surviving wall and shoreline correspondences below. Ship outlines interrupt the old quay. There are no held-out controls for the woodcut. [Woodcut image and tile layout](../woodcut-1500.md)
- The c. 1729 and c. 1886 tracings use zoom-16 registered atlas derivatives. The 1846, Ettling and Baedeker scans were verified against the source checksums and rendered from the atlas fit rows in Web Mercator. The local working images were 1,000 × 750 pixels. The Accademia-wide frame uses west, south, east and north bounds `12.32655, 45.43020, 12.33175, 45.43340`. The Salute frame uses `12.33255, 45.42938, 12.33840, 45.43191`. [Atlas source details and registration](../../scripts/surveys/README.md)
- The local working image for Landsat uses the zoom-13 atlas derivative and bounds `12.32550, 45.42870, 12.33850, 45.43420`. The rendering frame follows the USGS registration through the atlas tile layout. The polygon follows the broad colour break on that raster. [Landsat crop and source resolution](../../scripts/surveys/README.md)
- The eight Today components preserve individual coordinates from the ARPAV CTRN Venice extract and use its `altezza` values. Their record IDs are in the feature notes. [CTRN extract and measurement limits](../city-survey-evidence.md) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

### Control points

For the city plans, the Accademia fit uses the two bank vertices below and a similarity in display pixels. The Salute fit uses three bankside vertices and an affine. Reference points come from the EPFL 1808 water boundary `relation/1098`, released CC BY 4.0. The held-out Accademia point uses a rear range vertex in the CTRN extract. Visual identification of corresponding ground points is approximate. [EPFL source and attribution](../../public/cadastre/source.json) · [ARPAV CTRN](https://gaia.arpa.veneto.it/layers/geonode:v_edifici)

| Figure used | WGS84 reference longitude, latitude |
| --- | --- |
| San Trovaso east lip | `12.32745320, 45.43232400` |
| San Vio west lip | `12.33006560, 45.43106550` |
| Carità rear range check | `12.32817862, 45.43055436` |
| Rio della Salute east lip | `12.33420190, 45.43107620` |
| Dogana tip | `12.33706660, 45.43099840` |
| Quay bend on the basin side | `12.33573960, 45.43035290` |
| Eastern Salute footbridge approach check | `12.33443460, 45.43025750` |

The source pixels are in the local images and follow the order of the named fit vertices above. Ground distances come from a single held-out correspondence per plan and area. Each is a comparison with an earlier or later approximate reference, with no site-wide error percentile.

| Map | Accademia fit pixels and held-out point | Salute fit pixels and held-out point |
| --- | --- | --- |
| c. 1729 | `219,277` · `707,539` · check `381,597`, 34.9 m | `272,286` · `770,302` · `554,551` · check `328,554`, 11.5 m |
| 1846 | `204,273` · `683,522` · check `327,620`, 19.3 m | `238,303` · `805,326` · `546,590` · check `299,553`, 22.3 m |
| c. 1863 | `265,230` · `794,533` · check `445,651`, 12.5 m | `314,244` · `771,266` · `554,418` · check `377,483`, 26.2 m |
| c. 1886 | `278,303` · `744,574` · check `414,665`, 11.1 m | `313,302` · `772,298` · `580,499` · check `358,516`, 11.5 m |
| 1913 | `279,311` · `749,583` · check `422,680`, 9.7 m | `313,302` · `773,299` · `580,499` · check `365,519`, 8.4 m |

For the 1500 Carità fit, source pixels `742,164`, `629,180` and `625,232` pair with CTRN range vertices `12.32873670,45.43134820`, `12.32823149,45.43145295` and `12.32821034,45.43109351`. The Salute fit pairs old tip `1328,419`, canal-side edge `682,244` and lagoon-quay bend `935,530` with the corresponding EPFL references in the table. Their historical correspondence is estimated.

## Attribute grades

- **Position** is C for visually fitted period traces and the coarse Landsat bank. Survey coordinates support A for the CTRN components, with separate date uncertainty.
- **Footprint** is B for clear block or shoreline lines depicted in plan. C applies to perspective outlines, obscured or generalized boundaries, the Landsat land outline and selected modern building components.
- **Height** is C for volumes. Historical heights are massing estimates from building type or relative silhouette. Modern heights are the relative eaves field `gronda − piede` for the related survey component, carried to Today. Salute height describes the church body below the domes. Surface features use zero metres and D for the inapplicable height field.
- **Roof** is B for roof form visible from the woodcut or from above in the AGEA reference. Plan-only outlines and surfaces use D.
- **Appearance** is B where the feature’s depicted form, quay line or roof pattern is legible. Coarse outline interpretation can carry C. Plan-only volumes use D.
- **Date** is A for the exact 1997 Landsat acquisition and B for the woodcut, Ughi and the plan revised through 1846. It is C for editions with unknown survey dates and for surveyed components carried to Today.

Publication geometry uses the Cleveland CC0 image, the Library of Congress and Boston Public Library plans with no known restrictions, the public-domain Baedeker scan and USGS Landsat scene, the EPFL CC BY 4.0 control data and the ARPAV CC BY 3.0 survey coordinates. They include period bank and block geometry with an 1846 church symbol and the Today survey components. Building-scale Austrian and 1997 outlines, rights for their geometry, independent registration checks, facade and roof measurements, and specialist, editorial and Italian historical review remain open.

## Five roof groups in 1997

The August 1996 and May 2012 orthophotos show the Carità church and its eastern canal-front range, San Gregorio, the courtyard ranges east of the Salute and the Dogana warehouse group. The packet takes the corresponding building components 879, 876, 1063, 1067 and 1066 from feature 12 of the local OpenFreeMap building tile 14/8753/5865. The Dogana and seminary groups retain their mapped holes. The images support roof-group correspondence across the edition. Shadows, roof projection and later conversion work leave exact 1997 wall lines and heights open. The vectors use OpenStreetMap geometry under ODbL 1.0. [Feature records and source links](../../data/district-work/dorsoduro-1997.json) · [Survey dates and rights](../city-survey-evidence.md#1997)

## Formenti–Riosa east façade in 1997

The ordinary scene wall `osm-20804300-16cd6fba9e7834f1` matches OSM way `138842565` v3. The east edge along Calle Larga Riosa runs from `12.3129417, 45.4323602` to `12.3129322, 45.4325592` on the OSM plan proxy. In figure 3 of the study published by Dalla Mora et al. in 2021, the corresponding building is **35**. It is the detached rectangle between 32 and the courtyard building 3314, with the row of six detached bars to the south. Section 4.2 describes a survey of the contemporary building stock. The plan supports the location match at grade C. The district-wide construction descriptions in section 3 supply no dated elevation for this wall. [Ordinary review packet](../../data/district-work/dorsoduro-1997-ordinary-review.json) · [OSM way v3](https://www.openstreetmap.org/way/138842565/history/3) · [Dalla Mora et al., 2021, fig. 3](https://mdpi-res.com/d_attachment/energies/energies-14-05164/article_deploy/energies-14-05164-v2.pdf#page=11)

IUAV CIRCE’s `h2` oblique photograph shows the housing rows beside the port sheds, with openings visible on some walls. The east face of building 35 cannot be isolated. Street views `h3` and `h4` show arched and rectangular openings, balconies and masonry banding. Their capture dates and addresses are unconfirmed. The 2017 view `DSC_5897` chiefly shows the banded block across Riosa. Openings, materials, colours, storey count and eaves height for the east face on 17 September 1997 remain at grade D. [IUAV CIRCE, Santa Marta](https://circe.iuav.it/Venetotra2guerre/02/marghera04.html) · [Oblique view](https://circe.iuav.it/Venetotra2guerre/02/image/h2.jpg) · [Street view h3](https://circe.iuav.it/Venetotra2guerre/02/image/h3.jpg) · [Street view h4](https://circe.iuav.it/Venetotra2guerre/02/image/h4.jpg) · [2017 photograph](https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/CSDD1983/DSC_5897.JPG)

## Ordinary blocks in the 1500 tracing view

Ten flat outlines cover 19,730 m² of roof groups and buildings visible in the woodcut. Four local fits used identifiable sites and banks from the 1808 cadastre. Held-out control distances range from 21.9 to 74.4 m. Four outlines fall wholly beyond their control points and five cross a combined 425 m² of water on the later cadastre. The atlas displays these as block-scale evidence with grade C position and footprint. Their heights remain unknown. [Bilingual tracing records](../../data/district-work/dorsoduro-1500-ordinary.json) · [Cleveland woodcut, CC0](https://www.clevelandart.org/art/1949.565) · [EPFL control geometry and attribution](https://doi.org/10.5281/zenodo.16761169) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
