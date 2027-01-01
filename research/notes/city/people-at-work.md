# People at work

Each edition from c. 700 draws a sample of outdoor workers, including water carriers at the wellheads, porters on the market banks, sellers in the Rialto markets, masons on dated building sites, street cleaners, and before 1200 the gardeners and herders of the conjectural settlement. The work follows the edition’s dated sources. Pedestrians join them from c. 1100, and from 1500 passers-by walk the streets and quays of the whole city. The people aboard boats belong to the boats of each edition ([boats method](boats-method.md)) and are not drawn here. The records for 421 and c. 540 place nobody, so those maps have no **People** switch. In the other editions the layer is on by default, and the switch in the map's tools hides or shows it. A link with `people=hidden` keeps it off.

The crowd follows the city’s residents at each date, except from c. 700 to c. 1160, when it follows the conjectural houses the map draws ([crowd size](#crowd-size)). The work groups are a sample. Neither shows the footfall at any one place, and the cards say the group sizes are illustrative in both languages. Indoor work is omitted.

## Scale

At Venice’s latitude a metre spans about 4.8 screen pixels at zoom 18. The 3D editions from c. 700 to c. 1346 let readers move in to zoom 21, about 38 pixels per metre at the centre of the map. The [work views](../../../src/early-work-views.js) use that scale for short exchanges and pull back to zoom 20.5–20.75 where people walk farther. The tilt of the camera affects how tall a person looks. The figures show posture, tools and loads. Faces and tailoring are schematic.

Black dots mark people across the 3D view at every distance. From zoom 16.5, figures replace the dots within 600 m of the map’s centre. A walking figure and its dot share the same point on the route when the zoom changes. Inspection colours both by the selected grade.

## Records

Each edition's record is `research/data/people/<edition>.json`. It names:

- **Activities.** Each kind of work with its name and description, the years it is recorded in Venice, its form (pose, height, dress and colours) and a grade with its reason and sources for footprint, height, appearance and date. A person has no roof, so the roof is graded N.
- **Rules.** Where people stand: at the wellheads the edition draws, at the sites it lists, such as the market banks or a building site of its event register, near crossings and public squares, along the public ways of the modern map from 1500, or in the gardens and pens of the conjectural settlement. Each rule gives the number of people at each anchor as a low, working and high value, the mix of activities, and the grade of the position it gives, with the reason.
- **Figures.** People placed one by one, each with a graded reason. Five helpers in the gardens and pens of c. 700 and c. 840 have individual positions inside conjectural plots.
- **Encounters.** A short list of people who share an action. Their entries give the participants by ID and, where needed, a checked position, heading or walk. The participant’s card describes the illustration in both languages. Other workers keep their usual cards.
- **Exclusions.** What the layer leaves out, with the reason.

## Grades

The grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard).

| Attribute | Grade | Reasoning |
| --- | --- | --- |
| Position | B or C | B where a dated view shows the work at that spot; C where a rule places it at an anchor a source dates. The spot and the number at an anchor are a working sample. |
| Footprint | C | The reach of the body and its load: the yoke, the bale, the cart. None is measured. The grade cites the sources that show the work; the load, the carrying pose and their size are illustrative choices. |
| Height | C | Stature by period, from measured series: medieval central Italy (Giannecchini and Moggi-Cecchi 2008), Italian conscripts born from 1854 to 1980 (Arcaleni 2006; A’Hearn, Peracchi and Vecchi 2009) and adult height by cohort (NCD-RisC 2016). No series measures Venetians. Women are drawn 12 cm shorter than men. |
| Roof | N | A person has no roof. |
| Appearance | C or D | Dress from the nearest dated source of working dress: the trades carved on San Marco's main portal for c. 1200 and c. 1346, Vecellio's costume book of 1590 for 1500 and c. 1600, Zompini's etchings of 1753 and Grevembroch's watercolours for c. 1729. None grades colour B: the sculpture, woodcuts and etchings are colourless and the watercolours are 25 years late, so the colours are illustrative. From c. 700 to c. 1050 most ordinary settlement and island figures wear provisional clothes (D). The Torcello carrier around 1000 and the two shop workers at Rialto around 1050 use dated comparisons (C). From c. 1100 to c. 1160 the model infers plain working dress (C) partly from evidence of local wool production. The cut, fabric and colours remain uncertain. From 1846, where no source of the dress at the date has been read, the dress is a placeholder, graded D, and the grade cites the sources that show the work was done. |
| Date | C | The years the work is recorded in Venice, from secondary sources that report its documents, such as the guilds of the porters. No dated view read shows the work in most editions. |

### Stature

| Editions | Men | Women | Basis |
| --- | ---: | ---: | --- |
| 421 to c. 1346 | 1.67 m | 1.55 m | Medieval men of central Italy, 166.9 cm. [Giannecchini and Moggi-Cecchi 2008](https://pubmed.ncbi.nlm.nih.gov/18000888/) |
| 1500 to c. 1729 | 1.66 m | 1.54 m | Between the medieval mean and the conscripts of 1854. |
| 1846 to c. 1886 | 1.63 m | 1.51 m | Italian conscripts born in 1854, 162.4 cm. [Arcaleni 2006](https://www.sciencedirect.com/science/article/abs/pii/S1570677X05000365) |
| 1913 | 1.64 m | 1.52 m | The cohorts of 1855 to 1910 grew taller. [A’Hearn, Peracchi and Vecchi 2009](https://pubmed.ncbi.nlm.nih.gov/19348106/) |
| 1997 | 1.72 m | 1.60 m | Adults born about 1930 to 1979, about a centimetre a decade taller. |
| Today | 1.75 m | 1.63 m | Conscripts born in 1980, 174.6 cm; adult height by cohort to 1996. [NCD-RisC 2016](https://elifesciences.org/articles/13410) |

## Placement

[`scripts/people.mjs`](../../../scripts/people.mjs) places each edition's people and writes `public/city/people/<edition>.json` with the record and the people: each one's id, activity, position, heading, rule, anchor and any move.

- **Open ground.** A person stands where every point of the body and its load, with 0.15 m to spare, lies on the edition's land and outside its walls. From 1500 to Today the land is the edition's water as the boats read it and the walls are the edition's own in the baked z16 tiles. Detailed landmarks replace some walls. Their oriented bounds keep people clear of the model, including columns and bridge ramps. In c. 1200 and c. 1346 they are the early lagoon's working water, the canals and the medieval block groups. Before 1200 they are the lagoon's working water, the dated sites and the houses and landings of the conjectural settlement.
- **Bridges and wellheads.** A person keeps 3 m clear of the line of every bridge of the pinned modern map, so no one stands on a bridge's steps, and stands outside the step of every wellhead.
- **Anchors.** Each anchor takes the working number of people on average: a seeded share of one more person, between the low and high values. Around a wellhead people stand just beyond its step, half facing it and half walking away. At a site each person searches out from a seeded distance within its radius, and then back towards its centre, so a site's people spread over it. In a garden or pen the full reach of the worker and tool stays at least 0.15 m inside every edge of the plot.
- **Pedestrians.** From c. 1100 the market supports an inference of foot traffic. From c. 1200 the model adds the Piazzetta. From 1500 it also uses Piazza San Marco, the campi located by the [fixtures](campo-fixtures-1500.md) even after wells disappear, and nearby ground at the [1500](bridges-1500.md) and [later crossings](bridges-1729-1997.md) that have a mapped outline. For c. 1600 only crossings common to 1500 and c. 1729 are used. Today uses surviving mapped crossings from 1997. The position of a pedestrian within a site is illustrative. From 1846 through 1913 the model avoids the mapped Royal and Papadopoli gardens because it has no public paths inside them. It also omits the Ponte de la Zecca approach in 1846, before the waterfront avenue opened to the public in 1857. A square or crossing can attract people without placing them directly on its steps.
- **Streets.** From 1500 the `ways` rule adds passers-by along the pedestrian streets and footways of the pinned modern map ([OpenStreetMap](https://www.openstreetmap.org/copyright)) in the seven city areas. It takes a point every 10 m, leaves out bridges and covered passages, and keeps a point only where it lies on the edition's own open ground. Where a modern way crosses the edition's water, buildings or closed gardens, its points there drop out. Before the [crowd scale](#crowd-size), each point takes 0.45 people on average. The number rises towards Rialto and San Marco, up to three times the base within 700 m of either, and never exceeds three. From c. 1200 the rule also walks the streets of the medieval city, between its block groups. A passer-by stands within 5 m of the point, on either side of the way and within 1.75 m of its line, and walks a stretch of up to 20 m there and back. Every quarter metre of the walk stays within 1.75 m of the line that supplied the point and inside the city areas, so a walk ends at a bend or at the end of the way. No passer-by of this rule stands or walks with any part of the figure inside the Arsenale precinct of the 1808 register ([district record](../../data/district-work/castello-arsenale-precinct.json)), a closed state yard at every city date. Where a stretch is already full, a passer-by is left out. Each edition places at least 98% of its target.
- **Each other.** Walkers try both directions along a bearing and turn at the ends of a clear path, two to six metres long at a site and up to 20 m on a street. The bake checks the path every quarter metre against the ground and reserves its full length against other paths. Two people keep their reaches and 0.15 m apart. Where there is no clear walk they pause or work in place.

[`test/people.test.js`](../../../test/people.test.js) checks counts, dates, grades and sources. [The ground tests](../../../test/people-ground.test.js) check the shipped positions against the terrain. After ordinary placement, the bake applies the short walks and positions in each encounter. The tests check their full reach, including the turn with a bale, every quarter metre against other people, walls, water, marsh, plot edges and fences. Two people passing one load can touch its handles together while their bodies stay apart. Re-run the bake and these tests whenever an edition’s ground, walls or wellheads change.

## Drawing

[`src/figure-forms.js`](../../../src/figure-forms.js) builds a low figure in metres for each pose. [`src/people.js`](../../../src/people.js) draws one instanced mesh per kind of work or pedestrian outfit, with four illustrative shirt colours per period, on the city's street level from 1500, on the flat ground of c. 1200 and c. 1346, and on the relief before 1200. The participants in an encounter have separate poses on a shared clock. Each load is drawn once. With reduced motion the workers hold a still pose. Before 1500 the people stand at the working water only, as the boats do, and the people of the settlement's gardens and pens go with its houses when they are switched off. In the inspection modes each person takes the colour of its grade for the inspected attribute. Selecting a person opens its record.

## Crowd size

Today draws 13,000 people in the historic city, the owner's choice of 14 December 2026, for 47,625 residents: about one figure for every 3.7. Every other edition draws at that rate. What the rate applies to depends on the date:

- **421, c. 540 and from c. 1200:** the residents in the sourced and graded [population table](../../data/city-population.json). Target = 13,000 × residents ÷ 47,625.
- **c. 700 to c. 1160:** the working number of Rialto households in the edition's conjectural settlement, at five people each. Target = 13,000 × (households × 5) ÷ 47,625, or about 1.36 figures a household.

The historic city is the seven city areas. From c. 700 to c. 1160 it also takes in every house, garden and pen of the Rialto settlements, because the modern outline cuts through Olivolo. Workers and residents elsewhere in the lagoon, including Torcello, are a separate sample. Only the passer-by rules carry `crowd`: the streets, campi, crossings, Rialto market-goers, San Marco and, from c. 700 to c. 1160, the people round the houses. The bake scales their counts in the city together by one factor, so that they and the work groups in the city make up the target. The work groups and the figures placed one by one keep their samples, so a trade does not grow with the city.

- **c. 700 to c. 1160.** The `houses` rule places residents within 8 m of a house in the conjectural settlement. Each household has one house to stand by, separate from its shed. Residents keep off the marsh and outside the fenced plots. Their whole route leaves at least 0.15 m between the figure and the fence. They go with the settlement when it is switched off.
- **c. 1200 and c. 1346.** The `ways` rule walks the medieval streets. No bridge of these dates has been inventoried, and the campi are located from the 1500 view, so neither has crossing or campo groups; the records list both as exclusions.
- **Crowding.** In the busiest editions the passers-by share the same streets four times over, so fewer walks reach their full length: from 1500 to 1913 about two thirds walk, averaging 6.5–7 m, against nine in ten and 11 m today.

### c. 700 to c. 1160: the houses drawn

The crowd of these editions is a visual assumption (D), not an estimate of the city's population. It keeps the number of people in step with the houses on the map.

- **Households.** The bake reads `summary.rivoaltoHouseholds.workingValue` from the edition's generated settlement, `research/data/early-settlement-<edition>.geojson`. This is the working number, which can differ slightly from the number of households that find room. Every household count is conjectural (D).
- **Five people each.** The [written-record model](../early/pre1000/written-record-demography.md#population-and-house-count-model-per-edition) takes 5 people a house, range 4–6. It rests on Buringh's 4–5.5 people a hearth in medieval cities and on the 4.2–5.0 a house implied by Calaon's maximum for Torcello, Mazzorbo and Burano. Neither measures households at Rialto. The range alone moves the target 20% either way, before the wider uncertainty in the number of households.
- **The sampling rate.** One figure for every 3.7 people comes from the owner's choice for Today. No source says what share of early residents was outdoors.

The population table keeps its own estimates for these dates. They were made separately from the houses drawn, though some of the sources overlap, and they do not set the crowd.

| Edition | Working Rialto households | Estimate in the population table (range) | Basis of the estimate | Grade of both |
| --- | --- | ---: | --- | --- |
| c. 700 | 35 (30–40) | 750 (0–1,500) | Middle of the written-record range | D |
| c. 840 | 400 (300–600) | 3,000 (1,500–5,000) | The fleet and pact of 840, and Buringh's rule | D |
| c. 1000 | 1,800 (1,200–2,400) | 12,000 (8,000–20,000) | The fire of 976, parishes, Torcello's houses and tax lists | D |
| c. 1050 | Set in the [c. 1050 data](../../data/early-settlement-1050.json) | 17,100 | Growth curve | D |
| c. 1100 | Set in the [c. 1100 data](../../data/early-settlement-1100.json) | 24,400 (20,000–40,000) | Growth curve; range from the growth of the confinia | D |
| c. 1120 | Set in the [c. 1120 data](../../data/early-settlement-1120.json) | 28,200 | Growth curve | D |
| c. 1160 | Sum of the settlements' targets | 37,500 | Growth curve | D |

The first three household counts are set in the [settlement data](../../data/early-settlement.json), from the [synthesis](../early/pre1000/synthesis.md). The next three are set as `archipelagoHouseholds` in their own data files. For c. 1160 the generator adds up the targets of the Rialto settlements, so the count depends on the ground. A change to any of them reaches the crowd only after the settlement and then the people are regenerated. The target, the number placed and the crowd scale of every edition are under `city` in `public/city/people/<edition>.json`.

**No demographic series exists for these dates.** No text before 1100 gives a population for Venice, and no count has been found for c. 1100, c. 1120 or c. 1160. The four figures on the growth curve are points on one line, from a working value of 12,000 in 1000 to the 133,000 the Enciclopedia Italiana gives for 1338. They are not four observations. The households are no series either: they follow the ground, the churches and the densities the model assumes. Dividing the population estimate by the households does not give a household size, and a change in the crowd between two of these editions does not measure growth.

### c. 1200 and later: the population table

c. 1200 has no generated settlement with numbered households. Its city is drawn as medieval block groups, so there is no household count to multiply, and its crowd uses the table's 49,800 residents (D). That figure is the same growth curve run to 1200. It lies near Buringh's 47,000 and below Chandler's 70,000, two published series that the [written-record note](../early/pre1000/written-record-demography.md) finds weak. The jump in the crowd from c. 1160 to c. 1200 therefore comes mostly from the change of method. It is not evidence of sudden growth. For c. 1346 the table takes the standard estimate for 1338, and from 1500 it rests on counts, or on figures worked out between them.

| Edition | Residents | Grade | Target | Placed | Crowd scale |
| --- | ---: | --- | ---: | ---: | ---: |
| 421 | 0 | D | 0 | 0 | 1 |
| c. 540 | 0 | D | 0 | 0 | 1 |
| c. 1200 | 49,800 | D | 13,594 | 13,594 | 2.2505 |
| c. 1346 | 115,000 | C | 31,391 | 31,391 | 4.8303 |
| 1500 | 115,000 | B | 31,391 | 31,391 | 3.6023 |
| c. 1600 | 146,054 | C | 39,868 | 39,868 | 4.4488 |
| c. 1729 | 143,358 | C | 39,132 | 39,132 | 4.291 |
| 1846 | 128,000 | B | 34,940 | 34,940 | 3.731 |
| c. 1863 | 120,066 | C | 32,774 | 32,774 | 3.4744 |
| c. 1886 | 129,851 | B | 35,445 | 35,445 | 3.5415 |
| 1913 | 154,891 | B | 42,280 | 42,280 | 4.2392 |
| 1997 | 68,600 | A | 18,725 | 18,725 | 1.3882 |
| Today | 47,625 | A | 13,000 | 13,000 | 0.9633 |

For 421 and c. 540 the atlas has no secure evidence of settlement in the future historic centre. The estimate of zero there is a modelling assumption (D). The bake aims 3% above each target and leaves out the surplus passers-by in a seeded order, so that the city holds its target exactly.

## Editions

The totals include the passers-by and the islands. The last column lists the trades. From c. 700 to c. 1160 the total depends on the generated settlement: it is the length of `people` in `public/city/people/<edition>.json`.

| Edition | People | Kinds of work |
| --- | ---: | --- |
| 421 | 0 | No workplace located securely enough for this date |
| c. 540 | 0 | No work placed securely enough at Torcello, Lio Piccolo or Altinum for this date |
| c. 700 | See the baked file | Gardeners and herders of the conjectural settlement and carriers at Torcello |
| c. 840 | See the baked file | Gardeners and herders of the conjectural settlement and carriers at Torcello |
| c. 1000 | See the baked file | Gardeners and herders of the conjectural settlement and carriers at Torcello |
| c. 1050 | See the baked file | Gardeners, herders, carriers at Torcello and a carrier and shopkeeper at the Gradenigo shops |
| c. 1100 | See the baked file | Gardeners, herders, porters at Rialto and carriers at Torcello and San Nicolò |
| c. 1120 | See the baked file | Gardeners, herders, porters at Rialto and carriers at Torcello and San Nicolò |
| c. 1160 | See the baked file | Gardeners, herders, workers at the Rialto market and carriers at San Nicolò |
| c. 1200 | 13606 | Porters at the Rialto market |
| c. 1346 | 31412 | Porters, vegetable sellers and fishmongers at Rialto; masons at the Doge's Palace and the Frari |
| 1500 | 31426 | Water carriers, Rialto porters, vegetable sellers and fishmongers |
| c. 1600 | 39906 | As 1500, with masons at the Prigioni Nuove and the Procuratie Nuove |
| c. 1729 | 39172 | As 1500, with porters at the Dogana da Mar and masons at the Gesuati, San Simeon Piccolo and Campo San Vidal |
| 1846, c. 1863, c. 1886 | 34977, 32812, 35488 | Water carriers, porters at Rialto and the Dogana da Mar, vegetable sellers and fishmongers |
| 1913 | 42324 | Porters at Rialto and the Dogana da Mar, vegetable sellers and fishmongers |
| 1997 | 18761 | Porters with hand carts at Rialto, vegetable sellers and fishmongers |
| Today | 13041 | As 1997, with Veritas street cleaners in six campi |

### 421 and c. 540

The 421 map draws no workers. Neither early edition puts porters at the Roman harbour gate of Altinum. Its channel had filled in the early second century and a kiln replaced the warehouse in the third or fourth. Bank works reported just west of the gate suggest fifth-century activity. Neither the exact work sites nor any sixth-century use of the landing is known ([ArcheoVeneto](https://archeoveneto.beniculturali.unipd.it/stampe/stampa_scheda_estesa.php?recid=144), [Paiano and Delpozzo, § 2.3](https://hdl.handle.net/10278/5118007)). A possible warehouse at [I Portoni](../early/north.md#altinum) may belong to the late Roman period. It gives no firm date for loading at that site either.

The c. 540 map draws no workers either. Evidence that people lived in a place does not show what work they did, or where they did it. A figure at work needs a source that puts that work at that place around that date.

- **Torcello.** Excavators report small sixth-century timber houses north of the basilica ([Housley et al. 2004, pp. 148–150](https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf)). Calaon assigns the earlier reused-brick footings there to the warehouse. That dispute is about the buildings, not about whether the island was inhabited. The excavated warehouse wall dates from the late sixth or early seventh century ([Trombin, pp. 151–152](https://iris.unive.it/retrieve/e4239ddb-a21f-7180-e053-3705fe0a3322/Cap%203%264%20from%20Torcello%20scavata.%20Patrimonio%20Condiviso_2_Calaon_Biscontin_Zendri_reduced%20208_393-2.pdf)). The quay’s date is disputed. Calaon’s 2014 matrix puts it in the first half of the sixth century, inferred from the phase that followed, and Forti puts it in the late sixth or early seventh ([Forti, pp. 96–97](https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf)). The port as a whole is dated from the late fifth century through the sixth ([Calaon et al. 2019](https://iris.unive.it/handle/10278/3725838)). None of this places porters on the bank around 540. East of the cathedral, a timber hut is read as the home of a small fishing community. Its finds begin at the end of the sixth century, and the excavators place the community there from some time before that ([Fozzati 2014, §§ 5.1–5.2](https://repository.regione.veneto.it/public/0cda777720153164734b21c6347cccca.php?dl=true&lang=it)). That is the closest evidence for a trade at Torcello, but it does not reach 540 securely.
- **Lio Piccolo.** Cassiodorus tells the maritime tribunes in 537–538 that their whole effort goes into the salt pans and that they live chiefly on fish ([Variae XII.24](https://fontesistrie.eu/537_CV3)). He names no site, so the letter supports both trades in the region only. Ca’ Foscari places banks for salt and fishing across the Canale Rigà from the villa and suggests use through the sixth century, without a plan or dated sample ([Ca’ Foscari 2024](https://www.unive.it/pag/14024/?tx_news_pi1%5Bnews%5D=15692&cHash=e05a2d0a3abd3035591879556b2bb316)). The salt works and fish pond on the map are conjectural, and they do not place workers there.

The empty layer does not mean that either place was empty. The [Torcello and Lio Piccolo evidence](../early/early-421-540.md#torcello) gives the full sequence.

### c. 700 to c. 1160

The conjectural settlement draws gardens and stock pens beside its houses ([land and water use](../early/pre1000/land-and-water-use.md)). The model aims for a gardener with a hoe in seven gardens out of ten and a herder with a staff in four pens out of five. Gardens and vineyards lay beside the houses of the parishes ([Bortolami](https://www.treccani.it/enciclopedia/l-agricoltura_(Storia-di-Venezia)/)), and sheep and goats were kept by the house for milk and wool ([Fecchio 2023](https://hdl.handle.net/11577/3499594)). These people go with the settlement when it is switched off. By c. 1100 a market of shops stood on the Rialto bank, recorded in 1051 and 1097 ([Agazzi](https://iris.unive.it/retrieve/feb91477-e2c6-42cc-9fa0-cd2145971ba6/AGAZZI_2023_RIALTO_978-88-6969-670-1-ch-02.pdf)), and porters work there.

The gardeners use one model of a hoe from c. 700 to c. 1160. Bortolami describes spades and hoes on Venetian plots in the eleventh and twelfth centuries. For the earlier dates the tool itself is an inference. [La Salvia, pp. 232–236 and fig. 5](https://web.archive.org/web/20240217103922id_/http://www.rmoa.unina.it/3138/1/lasalvia2011.pdf) distinguishes a Lombard-period hoe at Belmonte in Piedmont from the picks and spade. It measures 11.7 cm across and thins towards the edge. The model rounds the width to 12 cm. The length of the blade, the handle and the stroke are illustrative. The hook on the Belmonte tang is left out. No find here establishes that fitting in the lagoon.

At San Zaccaria around 840 the two neighbours wear provisional clothes (D). The August reaper in a [calendar from the Salzburg region, 818, Clm 210, scan 186](https://www.digitale-sammlungen.de/en/view/bsb00047183?page=186) wears a short tunic with covered legs. [Fortunatus of Grado, c. 825](https://saame.it/fonte/documenti-veneziani-venezia-3/) mentions linen made into shirts and breeches, *camisias et bragas*, for clerics. Neither source establishes the working dress of lay people in a lagoon garden.

For the carrier lowering a bale at Torcello around 1000, two contemporary pictures show men carrying loads in short tunics with close leg coverings. Two bearers carry the remains of Dometian of Melitene in the [Menologion of Basil II, late tenth century, p. 306](https://digi.vatlib.it/view/MSS_Vat.gr.1613/0328). Four carry a bier in the [Gospels of Otto III, Reichenau, c. 1000, Clm 4453, scan 66](https://www.digitale-sammlungen.de/en/view/bsb00096593?page=66). A worker carrying a basket in the [Praise of the bees, Bari Exultet 1](https://www.wga.hu/html_m/zgothic/miniatur/0951-000/3italia1.html) wears a tunic and bands around his legs. [Cavallo](https://www.treccani.it/enciclopedia/exultet_(Enciclopedia-dell'-Arte-Medievale)/) suggests that Archbishop Bisanzio commissioned the roll between 1025 and 1036. The three images support the outline of the garments by comparison (C). The funeral scenes and the beekeeper give no evidence for the bale, the fabric, the colours or local working practice. The other island carriers retain their own grades.

The shopkeeper and carrier at Rialto around 1050 wear short tunics with close-fitting leg coverings. In the lower scene of the [Sisinnius fresco in San Clemente, Rome](https://www.basilicasanclemente.com/eng/the-frescos-of-the-lower-basilica/) servants haul a column. The man with the lever and the man pulling at the right both have dark coverings close to the leg. [Hobelleitner 2020, notes 64–67](https://doi.org/10.13138/2039-2362/2238) discusses the disputed date in the last quarter of the eleventh century. This is a comparison across places, occupations and a gap of at least 25 years. The painting cannot tell us whether these Venetians wore hose. The animal bones at Ca’ Vendramin suggest wool production locally but say nothing about the weave or the garments.

In the place search, type **People** in English or **Persone** in Italian to find the scenes for the chosen date. The list also matches the English and Italian scene labels. For example, searching for **San Zaccaria** around 840 points to the garden from the ducal castle card.

From c. 700 to c. 1160 the place cards open ten close views with 21 participants. Four more views with seven participants follow at Rialto and two building sites in [c. 1200 and c. 1346](#c-1200-and-c-1346). **Work scene record** opens the lead participant’s card. With the keyboard, press Tab after the view button and then Enter. In a group, use **Person in this scene** to read each participant’s sources and grades. Each view turns on People and uses the working water level. Visits that depend on the settlement also show its houses and plots. The movements, loads and group sizes illustrate possible work. No source locates any of these exchanges.

| Edition | Where to look | What the illustration adds |
| --- | --- | --- |
| c. 700 | Torcello and Olivolo | A helper gathers cuttings after the gardener hoes. At a separate pen a helper puts down fodder beside a herder. Neither the crop nor the size of a flock is known. |
| c. 840 | Doge’s Palace card for San Zaccaria, and Murano | Two neighbours pass a basket inside a garden. On Murano a helper brings fodder to a pen. The animal bones cited come from Ca’ Vendramin. |
| c. 1000 | Torcello | A single carrier rests a bale on dry ground. The exact landing is unknown. |
| c. 1050 | Rialto | The July 1051 deed records the Gradenigo shops. A carrier and shopkeeper exchange a parcel on their landward side. The contents and the doorway are unknown. |
| c. 1100 | Rialto and San Nicolò al Lido | At the market named in 1097 a porter lowers a bale as a shopper passes. West of the basilica on the Lido two workers pass a bale on dry ground. No path from a boat to the monastery has been established. |
| c. 1120 | Rialto | Two carriers walk separate short lanes. One lifts a bale in front and the other returns empty-handed. |
| c. 1160 | Rialto | Four shoppers form a queue and disperse along separate paths within the existing market. No bridge or extension of the rows is implied. |

The [early settlement sources](../early/settlement-700-840.md) and the [island record](../../data/island-people.json) give the limits on these placements. The [lease of 996](../early/pre1000/land-and-water-use.md) names three brothers from Poveglia and requires payment at San Zaccaria. It identifies no landing. Repairs at the Murano salt works give no secure bank for workers, and the date and position of the shared well at Torcello remain uncertain. These three scenes are held.

### c. 1200 and c. 1346

The Rialto card opens a separate scene on the market bank at each date. Neither edition has a surviving street view.

- **Around 1200**, choose **See the porters on the bank**. One porter lowers a bale and lifts it again. A second carrier keeps his own two-metre walk. The 1182 shops at San Silvestro and the concentration of freight boats at Rialto in the twelfth and thirteenth centuries support carrying goods here ([Agazzi, pp. 4 and 6](https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-670-1/978-88-6969-670-1-ch-02_pS2mLAY.pdf)). Both porters are inferred. Their movements are independent of the crossing and of the separate group at San Giacomo.
- **Around 1346**, choose **See the basket of fish**. A seller and a shopper pass one basket between them. [The oath of 1227](https://archive.org/details/icapitolaridelle01veni/page/60/mode/1up) names Rialto. [The order of 1322](https://archive.org/details/icapitolaridelle01veni/page/209/mode/1up) describes benches along the bank near the loggia. [Cecchetti, p. 48](https://archive.org/details/ArchivioVeneto30/page/48/mode/1up) records permission for a fisherman to keep a basket at the fish market in 1345. The grant gives no dimensions and the passage does not name Rialto explicitly. The figures, exchange and catch are illustrative. The [market history](../early/early-1200-1346.md#rialto-fish-and-meat-markets) dates the move north to 1459–1460.

Vegetable sellers also stand on the bank around 1346. Two further cards open on stonecutters. The 1307 statute of the Venetian stonecutters and its additions in 1311 and 1313 show the trade in the city ([Dorigo, notes 110–113](https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/)). The [list of trades on the main portal of San Marco](https://www.conoscerevenezia.it/?p=49821) names *muratori*. The earlier carvings provide a comparison for working dress only.

- **Santa Maria Gloriosa dei Frari**, choose **See the stonecutters**. One mason strikes a chisel three times, then a second brushes the adjacent block. The [friars](https://www.basilicadeifrari.it/frati-minori-conventuali/) date the start of the Gothic church to around 1330, beginning at the apses. [Corvinus](https://corvinus.nl/2017/09/16/venice-santa-maria-gloriosa-dei-frari/) gives about 1340. The friars describe a halt for lack of funds before work resumed around 1407. The start of the pause is unknown, so the site may have been idle in 1346.
- **Palazzo Ducale**, choose **See the stone delivery**. A carrier walks two metres and sets down a small piece when a kneeling mason pauses. The carrier lifts it again for the return. The [museum](https://palazzoducale.visitmuve.it/en/building-and-history/) dates rebuilding on the basin side to around 1340 and the Piazzetta campaign to 1424. Its [guide, Museo dell’Opera, Room I](https://palazzoducale.visitmuve.it/wp-content/uploads/sites/2/2025/07/Guida-Ducale-ENG.pdf) identifies capitals from the basin wing. [The position of the works in 1346](../early/gaps-lagoon-medieval-monuments.md#early-ziani-palace-1346) remains unknown.

Both scenes reuse two masons from each site. The people, blocks, gestures and timing are illustrative, graded C. With reduced motion the mallet rests on the chisel, the brush touches its block and the smaller piece rests on the ground at the end of the walk.

### 1500

Water carriers stand at the 15 wellheads the woodcut shows ([wellheads](campo-fixtures-1500.md)), porters on the Riva del Vin, where the Dogana da Terra stood, the Riva del Ferro and the Riva de l'Ogio, and sellers in the Erbaria and the Pescaria. The porters' guilds of the Fondaco dei Tedeschi and the Dogana da Terra date from 1413 and 1414 ([Veneziamuseo](https://www.veneziamuseo.it/TERRA/San_Polo/Zuane/zuane_sp_bastazi_tera_arte.htm)), the Erbaria from the thirteenth century and the Pescaria from 1332 ([Venicewiki](https://venicewiki.org/wiki/Rialto_Mercato)). The bigolanti carried water from the public wells ([Manente, after Gentilcore](https://reflectionsofvenice.substack.com/p/venice-in-water-yet-without-water)). Working dress follows Vecellio's Venetian plates of 1590 ([1598 edition](https://archive.org/details/habitiantichietm00vece)), 90 years later.

### c. 1600

As 1500, with masons at the two building sites the event register dates as under way in 1600: the Prigioni Nuove on the Riva, 1589–1614, and the Procuratie Nuove on the Piazza, 1583–1660 ([c. 1600](period-city-1600.md)).

### c. 1729

As 1500, with porters at the Dogana da Mar, whose guild the Senate founded in 1628 ([Veneziamuseo](https://www.veneziamuseo.it/TERRA/San_Polo/Zuane/zuane_sp_bastazi_mar_arte.htm)), and masons at the Gesuati, 1725–1743, and San Simeon Piccolo, 1718–1738. Three masons kneel in Campo San Vidal where Canaletto's *The Stonemason's Yard*, about 1725, shows them ([National Gallery](https://www.nationalgallery.org.uk/paintings/canaletto-the-stonemason-s-yard)). Their position is B, the only one placed from a dated view. The edition's ground leaves open only the approach to the San Vidal ferry beside the rio, so they kneel there. Water carriers and dress follow Zompini's etchings of the street trades of 1753 ([National Gallery of Art](https://www.nga.gov/artworks/76619-le-arti-che-vanno-nella-citta-di-venezia)) and Grevembroch's watercolours ([History Walks in Venice](https://historywalksvenice.com/article/sources-and-publications/gli-abiti-de-veneziani-by-giovanni-grevembroch/)).

### 1846, c. 1863 and c. 1886

Water carriers stand at the fourteen wellheads these editions keep, porters at Rialto and the Dogana da Mar, and sellers in the markets. The city counted about 180 public wells in 1858. In c. 1886 the aqueduct, open from 23 June 1884, had begun to fill the wells, and few houses were yet supplied ([VeneziaToday](https://www.veneziatoday.it/attualita/acquedotto-venezia-140-anni.html)), so water was still carried from them.

### 1913

No water carriers: the aqueduct supplied the city, and the edition draws no wellheads. Porters and sellers work Rialto and the Dogana da Mar.

### 1997 and Today

Porters push hand carts at Rialto, as licensed porters with numbered carts do ([La Nuova Venezia](https://www.nuovavenezia.it/cronaca/guerra-facchini-venezia-regolari-scacciati-nuove-regole-sp4apzx4)), and sellers stand in the Erbaria and the Pescaria. Today adds Veritas street cleaners with their carts in six campi, on the door-to-door rounds extended to the whole historic centre in October 2016 ([VeneziaToday](https://www.veneziatoday.it/cronaca/venezia-stop-spazzatura-fuori-casa.html)).

## Limits

- No series measures the stature of Venetians at any date. The heights come from central Italy before 1500 and from Italian conscripts after 1854.
- Most positions are C. A rule places people at an anchor a source dates, not where any one person stood.
- The work groups are a working sample, not a census. The numbers at each anchor are chosen to read as work in progress, and the reader says so.
- From c. 700 to c. 1160 the crowd follows conjectural households at an assumed five people each (D). It is no evidence of population. From c. 1200 it follows the population table, which rests on counts only from 1509. The table's figure for c. 1200 is an estimate graded D. Where people stand and walk within the city is illustrative.
- Dress colours are illustrative throughout. No source read establishes the colour of early Venetian working clothes. The ordinary settlement and island figures through c. 1050 and the figures from 1846 use provisional dress (D).
- Work done indoors, such as weaving, glassmaking and the Arsenale's yards, and work on the water are left out.
- The streets are today's public ways. A way that crosses the edition's water or buildings drops out, but no stretch is checked against a dated plan. A modern way through a courtyard or garden that the edition does not draw as closed can still carry passers-by.
