# Settlement at Rivoalto and in the lagoon, c. 700 and c. 840

This note supplies conjectural settlement massing for the c. 700 and c. 840 editions. It extends [c. 700 and c. 840](early-700-840.md), which covers the detailed sites, the excavations and the written record. It does not repeat them. The [settlement packet](../../data/early-settlement.json) holds the nuclei, the house evidence and the modelling parameters below. Its counts, extents, densities and house types are the working values of the [pre-1000 synthesis](pre1000/synthesis.md#recommended-working-values), which replaced the first placeholders on 10 December 2026.

The owner has approved a rule for editions before 1500. Conjectural massing may show a documented settlement with its footprint, height and roof at grade D. It is drawn in a distinct conjectural style and can be switched off. Its position stays at grade C or better wherever a document or an excavation locates the nucleus. A place that no source locates is a label, never massing. Detailed sites keep the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard).

## What this changes in the scene

[scripts/early-settlement.mjs](../../../scripts/early-settlement.mjs) draws the houses from this packet, one map for each edition at the working values, with no density selector. They are on by default and the reader can switch them off under Evidence and readings. They stand in rows along the banks of the firm ground near the church or excavation that locates each nucleus, with sheds and dependants’ houses behind and gardens and open ground beyond. They read as clusters on separate islands, not as a town. Footprint, height and roof are grade D; the walls and roofs keep their material hues in a paler tone, and the roofs are outlined in ink, so the conjecture shows.

- **c. 700.** About 35 households in the Rialto archipelago (30–40), the largest groups at Olivolo and San Geminiano, with 0–3 work huts at each dated reclamation patch. Torcello has 45 houses (30–60).
- **c. 840.** About 400 households in the Rialto archipelago (300–600): the ducal core 90, Olivolo 60, San Zaccaria, San Lorenzo, the Rialto rise and the bend at San Polo and Sant’Agostin 45 each, and Ca’ Vendramin, Santi Apostoli, Ca’ Foscari and Malibran 17 each. Torcello has 140 houses (80–200), Murano 40 (20–60, now drawn instead of a label). No houses are drawn at San Lorenzo di Ammiana: the 840 pact names the community of the island group, not a settlement on this islet. Burano and the other optional clusters are not drawn, and Sant’Ilario, west of the terrain, is an edge label.
- **Detailed sites are not massing.** The ducal castrum and palace, the first San Marco and the Torcello church and baptistery keep their own geometry and grades. Conjectural houses stay at least 2 m outside every site the edition draws, in all four readings of the first San Marco, and outside the Torcello church precinct.

## Nuclei

Coordinates are WGS84 `[lng, lat]`. The radius is the uncertainty of the nucleus centre, not its size. Grades are for position and date. Footprint, height and roof of the massing are D by the rule above. A detailed-site row points to its geometry and takes its other grades from there.

| Nucleus | c. 700 | c. 840 | Coordinate and derivation | Radius | First secure date | Grades |
| --- | --- | --- | --- | --- | --- | --- |
| Ducal castrum and palace (detailed site) | Absent | Present, no massing | 12.34034, 45.43421: present Doge’s Palace, OpenStreetMap way 138803915, via `research/data/places.json`. Geometry: `ducal-castrum`, `ducal-castrum-towers` and `ducal-castrum-hall` in `early-ducal.json` | 60 m | Seat moved to Rivoalto c. 811 ([Castagnetti](https://www.treccani.it/enciclopedia/insediamenti-e-populi_(Storia-di-Venezia)/)). No primary record read | Position C, date C. Other grades as in `early-ducal.json` |
| Houses of the ducal core | Absent | Present, 90 households | Same label anchor. Houses are placed from the palace, the first San Marco, San Geminiano and the San Moisè parish core, outside the castrum and every reading of the first San Marco | 60 m | The [840 pact](https://fontesistrie.eu/840_PL) names the inhabitants of Rivoalto | Position C, date A |
| First San Marco (detailed site) | Absent | Present, no massing | 12.33984, 45.43456: present basilica, way 138800932. Geometry: the readings `ducal-first-*` in `early-ducal.json` | 40 m | Will of [829], consecration 832 by tradition ([SAAME Venezia 4](https://saame.it/fonte/documenti-veneziani-venezia-4/)) | Position C, date C |
| San Geminiano | Present, 10 households | Counted in the ducal core | 12.3378, 45.4342: Procuratie Vecchie, OpenStreetMap way 410344923, moved about 20 m into the Piazza ([Rialto archaeology](pre1000/rialto-archaeology.md)) | 50 m | Burials reported as 7th–8th century, radiocarbon pending ([Percivaldi 2024](https://storiearcheostorie.com/2024/02/21/archeologia-venezia-in-piazza-san-marco-scheletri-altomedievali-sepolti-nella-perduta-chiesa-di-san-geminiano/)) | Position C, date C |
| San Teodoro | Absent | Contested | 12.340367, 45.43495: the present church beside the basilica ([it.wikipedia](https://it.wikipedia.org/wiki/Chiesa_di_San_Teodoro_(Venezia))). The early site is disputed | 80 m | Burned in 976 ([Lorenzoni](https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/)) | Position C, date C |
| San Zaccaria | Absent | Present, 45 households | 12.34357, 45.43471: parish core of `medieval-edges.json` | 60 m | In the will of [829], whose dating SAAME calls very uncertain | Position C, date C |
| San Lorenzo | Reclamation, 1 work hut | Present, 45 households | 12.345497, 45.437292: present church ([it.wikipedia](https://it.wikipedia.org/wiki/Chiesa_di_San_Lorenzo_(Venezia))) | 50 m | Settlement from the 7th century. Church with house and walled vineyards in Orso’s will, 853 ([SAAME Venezia 5](https://saame.it/fonte/documenti-veneziani-venezia-5/)), which postdates c. 840 | Position C, date C |
| Olivolo (San Pietro di Castello) | Present, 25 households | Present, 60 households | 12.35986, 45.43454: present church, way 138800730 | 200 m | Excavated phases from the 4th century. Castle named in the [840 pact](https://fontesistrie.eu/840_PL) | Position C, date C (c. 700), A (c. 840) |
| Ca’ Foscari reclamation | Present (works), 2 work huts | Present, 17 households | 45.43455 N, 12.32641 E, [courtyard excavation](rivoalto.md) | 40 m | cal AD 610–665 for the first structure | Position C, date A |
| Teatro Malibran, San Giovanni Grisostomo | Present (works), 1 work hut | Present, 17 households | 45.4390 N, 12.3378 E | 50 m | Mid-7th century, tree rings | Position C, date A |
| San Moisè and ex-Cinema San Marco | Present (works), 2 work huts | Present (land); its houses are counted in the ducal core | 12.33617, 45.43309: San Moisè parish core. The trench position is unverified | 100 m | Activity peaks near AD 670 (plot reading) | Position C, date C |
| Canal fill under San Marco (reference only) | Present (works) | Covered by the church | Drawn as `san-marco-canal-fill` in `early-rivoalto.json`, at core BS4 (45.43468 N, 12.33995 E) | 15 m | AD 650–770 | Not a settlement record. Grades as in `early-rivoalto.json` |
| Ca’ Vendramin Calergi house | Absent | Present (locator), 17 households | 12.32948, 45.44254: west garden locator | 30 m | Timber house dated only to the 9th century (Gelichi 2015). Occupation around 840 is uncertain | Position C, date C |
| San Giorgio Maggiore | Absent | Contested | 12.34331, 45.42937: present church, way 138804537 | 80 m | A *monasterium beati Georgii* in 819, identification contested (Lorenzoni) | Position C, date C |
| The Rialto rise | Absent | Present, 45 households | 12.33646, 45.43755: San Bartolomeo parish core, with San Salvador and San Giuliano (`medieval-edges.json`), the left-bank rise of [island geography](pre1000/island-geography.md) | 100 m | Acts dated at Rivoalto in 819 ([SAAME Venezia 2](https://saame.it/fonte/documenti-veneziani-venezia-2/)); no record places a house on the rise | Position C, date C |
| The bend at San Polo and Sant’Agostin | Absent | Present, 45 households | 12.32913, 45.4379: between the San Polo and Sant’Agostin parish cores, the largest firm patches of Ammerman’s map | 150 m | Inferred from the 9th-century island pattern | Position C, date C |
| Santi Apostoli | Absent | Present, 17 households | 12.33675, 45.44049: parish core | 100 m | Inferred from the 9th-century island pattern | Position C, date C |
| Gemine | Absent | Label | Not located. Dorigo places Gemino in Castello. Castagnetti says Rialto absorbed it with Olivolo | — | Tithe payers of Gemine c. 1000 (Castagnetti, n. 168) | Label only |
| Luprio | Absent | Label | Not located. Across the Grand Canal from Rialto in its bend, later Santa Croce | — | Named in the Rialto group (Castagnetti) | Label only |
| Dorsoduro | Absent | Absent | Not reclaimed until c. 850–875 | — | John the Deacon, via Gelichi, Ferri and Moine | — |
| Canaleclo (Cannaregio) | Absent | Label | Not located | — | Dorigo names it among the colonised areas | Label only |
| Spinalunga (Giudecca) | Absent | Absent | No source read places settlement there before the 12th century | — | Santi Biagio e Cataldo, 1188 | — |
| Sant’Ilario | Absent | Edge label | 12.2013, 45.4178 from the [municipal marker at Dogaletto](https://www.comune.mira.ve.it/vivere-il-comune/luoghi/sito-archeologico-abbazia-dei-ss-ilario-e-benedetto/) | 300 m | The [May 819 donation](https://saame.it/fonte/documenti-veneziani-venezia-2/) establishes the chapel. Giustiniano’s will and Orso’s bequest support continuity around 840. The marker directs the reader west of the terrain. The location of the chapel remains uncertain ([southern lagoon](pre1000/southern-lagoon.md)) | Position C, date C |
| San Servolo | Absent | Island label and generic church | Current position 12.3563, 45.4199: inside the convent ground that the [island model](../../data/islands/minor-islands.json) draws before the fills of 1822. First recorded at 12.357473, 45.418516, the centre of the modern island ([it.wikipedia](https://it.wikipedia.org/wiki/San_Servolo)), which lies on later fill ([Fatuzzo and Panarotto 2025](https://www.research.unipd.it/retrieve/5ced9ac4-d0ec-4a4f-b541-5a7f9c59140c/1061_1080_Fatuzzo_Panarotto.pdf); [Città metropolitana](https://patrimonio.cittametropolitana.ve.it/immobile/isola-di-san-servolo)) | 150 m | The [819 grant](https://saame.it/fonte/documenti-veneziani-venezia-2/) requires monks or clerics to continue services | No houses until the 9th-century house is located on the island; the c. 840 scene draws the monastery church as a generic church at the current position (`san-servolo-early-church` in `early-rivoalto.json`). The charter does not locate the church, so its original site is uncertain ([reasons](pre1000/southern-lagoon.md#san-servolo-and-san-cipriano)). Position C, outline of the bank D, date C |
| Torcello houses | Present, 45 houses | Present, 140 houses | 12.41935, 45.49858: centroid of the Area 5000 housing evidence, `torcello-canal-housing-evidence` in `early-north.json`, and 12.41772, 45.49744: the Area 6000 dwelling, about 180 m south-west by the printed scale of the location plan. The `early-torcello` marker, about 270 m to the south-west, is not used | 50 m | Excavated housing from the early 8th century | Position C, as the referenced feature; date C |
| Torcello church and baptistery (detailed site) | Present (tentative) | Present, no massing | 12.41927, 45.49834: centroid of `torcello-cathedral-first`. Geometry: `torcello-cathedral-first` and `torcello-baptistery-first` in `early-north.json` | 25 m | Late 7th or early 8th century (Calaon) | Position C, date C. Other grades as in `early-north.json` |
| Murano | Unknown | Present, 40 houses | 12.3536, 45.4575: island-group label of `early-pact.json`. Houses are placed from Santi Maria e Donato ([it.wikipedia](https://it.wikipedia.org/wiki/Duomo_di_Murano)), first recorded in 999, and the ex Conterie reclamation, dated 550–780 ([Calvelli 2016](https://iris.unive.it/retrieve/e4239ddc-1ef0-7180-e053-3705fe0a3322/Calvelli_2016_AV.pdf)) | 300 m | [840 pact](https://fontesistrie.eu/840_PL) (Amoriani) | Position C, date A. Drawn instead of a label, as [northern lagoon](pre1000/northern-lagoon.md) recommends |
| Burano | Unknown | Label | 12.4175, 45.4856: island-group label of `early-pact.json` | 300 m | [840 pact](https://fontesistrie.eu/840_PL). It places no settlement within the islands | Label only. Position C for the island group, date A |
| Mazzorbo | Unknown | Unknown | 12.40889, 45.48694: island ([it.wikipedia](https://it.wikipedia.org/wiki/Mazzorbo)) | 300 m | Not in the 840 pact. Castagnetti lists it among the main Torcello islands without a date | Not shown in either edition |
| San Lorenzo di Ammiana | Present, optional cluster not drawn | Community named, no houses drawn | 12.46167, 45.50336: `early-ammiana` | 100 m | Burials after late antique occupation. The [840 pact](https://fontesistrie.eu/840_PL) names the inhabitants of the island group and does not place their homes on San Lorenzo | Position C, date C (c. 700), A (c. 840, for the community) |
| Malamocco (Metamauco) | Label | Label | Not located | — | Seat 742–811 by tradition | Label only |
| Poveglia | Absent | Absent | 12.33167, 45.38167: island ([it.wikipedia](https://it.wikipedia.org/wiki/Poveglia)) | 200 m | The [lease of 996](https://saame.it/fonte/documenti-veneziani-venezia-30/) names three brothers *de Pupilia*. No grant checked places inhabitants here by 840 | Label from c. 1000 |
| Equilo, Cittanova (reference only) | Present | Present | The places `early-equilo` and `early-cittanova` in `src/early-editions.js` | 500 m | Excavated (Cadamuro et al. 2015) | Not settlement records. As in early-700-840.md |

[Dorigo](https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/) mentions ninth-century grants at Poveglia. His n. 7 accompanies the permission to build in Rivoalto. [John the Deacon, ed. Monticolo, p. 126](https://archive.org/details/cronachevenezian00mont/page/n169/mode/1up), lines 19–22, names Cittanova, Rivoalto and Dorsoduro. It gives no grant at Poveglia or evidence of settlement there by 840.

The packet holds 31 records for the rows above. The two reference rows (three sites) are listed under `references` and carry no record or massing here.

**Why these positions.** The modern church stands on or beside its predecessor in each case listed above, so the modern site locates the nucleus at grade C. Excavated cores and trenches are grade A only where a plan fixes them. Those keep the positions and grades already published in [c. 700 and c. 840](early-700-840.md#excavations-and-cores-in-the-historic-centre) and its geometry files.

**Castagnetti on the island groups.** The Rialto group was Luprio and Rialto, on either side of the Grand Canal in its two bends. Luprio grew towards Dorsoduro, but a wide marsh still separated them in the 11th century. Rialto grew by joining Gemine and Olivolo. Murano was a separate large group in the diocese of Torcello. Square courts lie mostly in the early settled areas of Rialto, Luprio and Gemine. Long, serial courts in Olivolo, Dorsoduro, Cannaregio and Giudecca mark slower, poorer colonisation. [Castagnetti](https://www.treccani.it/enciclopedia/insediamenti-e-populi_(Storia-di-Venezia)/)

**Dorigo on the 9th century.** Buildings were timber with straw or shingle roofs. Deeds record this, and chronicles say even the churches were once *de parè, zoè de ligname*. Houses stood on large farm plots owned by noble and church families. Private *calles* led from the Canal, the campo or the rio to the main house, a working court with servants’ dwellings, and plots for gardens, vineyards, animals and crafts. [Dorigo](https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/)

## Ordinary houses: the evidence

| Site | Date | What was found | Size | Source |
| --- | --- | --- | --- | --- |
| Torcello, Area 5000 | Early 8th to late 8th or early 9th century (2014 matrix), or mid-8th to end of the 9th ([Forti thesis, § 4.11.1.2, pp. 96–97](https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf)) | Post-framed house over the stripped port warehouse, on a clay floor, with a central hearth of reused stone and brick on burnt clay. Yellow clay make-up alternates with dark occupation layers | Short side a little under 3 m. Hearth 1.1 m a side | [Torcello scavata 2, pp. 59–60](https://iris.unive.it/retrieve/handle/10278/3715411/167068/Torcello%20scavata%202_Cap_2_3_Calaon_Sainati_Granzo.pdf) |
| Torcello, Area 1000, Period VII | Later than c. 840 on every reading: late 9th or early 10th to the end of the 11th century (2014), 10th–11th ([Calaon 2013, pp. 61–66](https://www.museoditorcello.cittametropolitana.ve.it/sites/default/files/pagina_base/LIBRO_Torcello_abitata_ITA-ING_LR%20CALAON.pdf)) or 11th–13th ([Forti thesis, § 4.11.1.5](https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf)) | A clay fill raised the ground and pushed the bank at least 2.5 m north. At least five or six houses shared a well-cistern about 25 × 40 m. One house had two rooms of 4.5 × 5 m, linked by a door, with a wall of poles between them. Six corner and mid-side posts 30–40 cm across. Walls of posts with reed matting (*incannucciati*) and plaster. A plank floor over clay. A hearth on the clay. The house faced a canal and could be entered from a moored boat. Small drainage ditches and upright reused stones marked the plots. The yards outside were courtyards | 9 × 5 m. The heavy posts suggest an upper floor, with service rooms below and living rooms above | [Torcello scavata 2, pp. 72–75](https://iris.unive.it/retrieve/handle/10278/3715411/167068/Torcello%20scavata%202_Cap_2_3_Calaon_Sainati_Granzo.pdf) |
| Torcello, Area 6000 | Early 8th century and later | Timber dwelling on compact clay. Hearths moved from phase to phase. The oldest hearth was a reused limestone slab 50 cm a side | Trench 4 × 3 m. The excavators read “highly concentrated, dense habitation” | Same, pp. 87–89 |
| Ca’ Vendramin Calergi | 9th century (plan) | Horizontal timbers and built hearths of a timber house | Plan has a scale bar. No dimension published in the sources read | [Gelichi 2010](https://doi.org/10.6092/1593-2214/53) |
| Olivolo, Period 3 | Early 8th to early 9th century | Replacement building with brick, roof tile and reused stone in its foundations, clay floors and a probable timber superstructure | Not published in the sources read | [Gliozzo, Ferri and Braschi 2025](https://doi.org/10.1007/s12520-025-02317-0) |
| Cittanova | 7th–8th centuries | Timber houses beside the waterway with their entrances on the canal | — | [Gelichi 2008, p. 18](https://iris.unive.it/bitstream/10278/3823/1/Brepols_05_Gelichi1.pdf) |
| Jesolo, Le Mure | 6th–7th centuries | Perishable buildings on raised earth platforms | — | [Cadamuro et al. 2015](http://www.rmoa.unina.it/3167/1/472-1645-2-PB.pdf) |
| Comacchio (comparison) | 8th century | The town stood on sandy dunes split by canals, like islands. The episcopal island had churches of reused brick. Two other islands held open ground used in turn for houses, orchards and vegetable gardens. The houses were entirely timber. The port platforms covered about 75,000 m² | — | [Gelichi, Calaon, Negrelli and Grandi](https://vitaantiqua.org.ua/wp-content/uploads/2017/03/15VABYZGelichi-1.pdf) |

**What is still unknown.** No excavation has found a roof. No wall stands to its full height. The only full plan with dimensions is the Area 1000 house at Torcello, and it is later than c. 840. The 5 × 9 m type for c. 700 and c. 840 does not depend on it. It rests on the plans of the 7th–9th century in [Houses and building](pre1000/houses-and-building.md), among them a house of about 9 × 4.5 m near the Torcello cathedral, dated late 6th to late 9th century (C).

**No upper floor before 900.** The model drew one two-level house of 9 × 5 m, eaves 5.0 m, in each of seven nuclei at c. 840: the ducal core, San Zaccaria, San Lorenzo, Olivolo, the Rialto rise, the bend and Torcello. Its form came from the Area 1000 house, whose upper floor is itself inferred from thick posts and stair sockets ([Calaon 2021](https://ateneoveneto.org/wp-content/uploads/2022/01/TRASCRIZIONE-LEZIONE-CALAON.pdf)). No dating of that house reaches back to 840. No excavation or deed read shows an upper floor on an ordinary lagoon house by then: Dorigo’s first deed with one is of 1013. Theophylact of Torcello’s house of [829] had stone, but the will gives no storeys. All seven are now ordinary one-storey houses, and the household counts are unchanged. Two-level houses begin with c. 1000.

**Warehouse, then houses, in Area 5000.** The timber houses cut the stripped port warehouse, so the two were successive. The 2014 matrix starts the houses at the beginning of the 8th century and ends them in the late 8th or early 9th. The revised sequence keeps the port in use at least to the mid-8th century and runs the houses from then to the end of the 9th. At c. 700 the scene therefore draws the warehouse, with the first house as an alternative. By c. 840 the warehouse had gone on both datings. Whether the excavated house still stood depends on which is right, so it is not drawn as a detailed site. The conjectural houses round it do not claim its plan. [c. 700 and c. 840](early-700-840.md)

**Roofs.** Dorigo cites deeds for straw or shingle roofs on 9th-century timber buildings. Calaon’s drawings show gabled thatch. Tiles appear only on reused material in foundations (Olivolo) and are not attested on a lagoon house roof before the 12th century. Thatch sheds water at 45–60°, with 50° recommended. [Roof coverings for vernacular buildings](https://svbrg.org.uk/roofcoverings.php)

## Density and layout

- **Hamlets on islands.** Each nucleus is a cluster around a church, a castle or a landing, separated from the next by water and marsh. Comacchio shows the same pattern in the 8th century. Dorigo calls the result a parataxis of tiny villages that only later joined up.
- **Houses on the bank.** The Area 5000 houses at Torcello, mid-8th to end of the 9th century, faced the canal round a central court ([Forti, § 4.11.1.2, p. 97](https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf)). The Cittanova houses had their entrances on the canal. The house entered from a moored boat, in Area 1000 at Torcello, is later than c. 840. Dorigo’s plots have one front on the Canal or a rio, the buildings at the front, a court, gardens behind and a private calle along a long side.
- **Plots marked out.** In Area 1000 at Torcello small ditches and upright stones divided the plots, after c. 840 (late 9th or early 10th century at the earliest). Orso’s will of 853 describes vineyards enclosed by walls at San Lorenzo.
- **Shared water.** One cistern of about 0.1 ha in Area 1000 served at least five or six houses, also after c. 840.

## Modelling parameters

All values below are grade D unless marked; the packet records each with its grade, reasoning and sources. They are the working values of the [synthesis](pre1000/synthesis.md#what-the-buildings-and-the-water-look-like), drawn from the [houses and building](pre1000/houses-and-building.md) theme. Colours use the materials already defined in `research/data/period-appearance.json`.

| Parameter | c. 700 | c. 840 | Grade and reasoning |
| --- | --- | --- | --- |
| Ordinary house | 5 × 9 m (4.5 × 8 to 6 × 12 m); each drawn house 4.5–5.5 m by 8–10 m | Same | C for the type, from the plans of the 7th–9th century; D for each drawn house |
| Storeys and eaves | One storey, eaves 2.0–2.8 m (drawn at 2.2, 2.4 or 2.6 m) | Same | D. Hedeby’s wall of about 2 m |
| Large building | Olivolo: 7 × 7 m, eaves 2.8 m, the excavated building, drawn at the trench | None | Position, footprint and date C, height and roof D. [Below](#how-the-houses-are-placed) |
| Sheds and dependants’ huts | 3.5 × 6 m, eaves 2.2 m, plank walls | Same | D. The open work shed T7 |
| Buildings per household | 1.25 (1–1.5): a shed for every fourth household | 2 (1.5–2.5): a shed or dependant’s house for each | D. Synthesis |
| Roof | Gabled reed thatch at 50° (45–60°) on about 90%; shingle at 40° on the rest; eaves overhang 0.4 m; no clay tile | Same | C for thatch, D for the shares and the shingle pitch |
| Walls | Posts with reed matting and clay plaster, ochre to grey-brown; sheds and landings bare timber | Same | C for material, D for colour |
| Orientation | Gable end to the water, the front 2 m (1–3 m) behind the bank | Same | C. Torcello and Cittanova houses face their canals |
| Landings | A plank landing on posts in front of each house on the water, 2.2 m wide (1.5–3 m), 4 m out | Same | C for presence, inferred from houses that face a canal; D for size. No landing of an ordinary house is published with dimensions in the [sources read](#excavated-landings-and-boats) |
| Frontage | 11 m a house (8–15 m) | 9 m a house (8–10 m) | D. Dorigo’s later plot type for c. 700. Dorestad’s riverbank parcels of 9.2–9.4 m for c. 840. The 8–10 m plots at Torcello are of the 10th–11th century or later |
| Rows | Up to three rows behind a bank, 11 m apart, within about 30 m of the water | Same | D. The estate cluster (Module B) |
| Density across a nucleus | 7.5 households per ha (5–10); Torcello 10–20 | 15 per ha (10–20); up to 30 at the ducal core; Torcello 15–25 | D |
| Nucleus extent | Reclamation patches 0.03–0.15 ha; natural ground at the working density | Main nuclei 3–6 ha; small ones at the working density | D |
| Roofed share of a nucleus | 2–7% | 7–23% | D, derived from the densities |

### Working values by nucleus

| Nucleus | c. 700 households | c. 840 households | Extent (working, range) | Basis |
| --- | ---: | ---: | --- | --- |
| Ducal core | — | 90 (60–120) | 5 ha (4–6) | Synthesis estimate |
| San Geminiano | 10 (5–15) | In the ducal core | 1.3 ha (1–2) | Synthesis; the church and its burials |
| Olivolo | 25 (15–35) | 60 (40–80) | 3.3 ha (2.5–5); 4 ha (3–6) | The balance of the c. 700 archipelago value after San Geminiano; synthesis estimate at c. 840 |
| San Zaccaria, San Lorenzo, the Rialto rise, the bend | — | 45 each (30–60) | 3 ha (3–4.5) | Synthesis estimate |
| Ca’ Vendramin, Santi Apostoli, Ca’ Foscari, Malibran | — | 17 each (10–25) | 1.1 ha (0.85–1.7) | Synthesis estimate |
| Ca’ Foscari, Malibran, San Moisè, San Lorenzo patches | 2, 1, 2 and 1 work huts (0–3) | — | 0.09 ha (0.03–0.15) | Synthesis: the middle of the range on average |
| Torcello | 45 (30–60) | 140 (80–200) | 3 ha (2–4); 7.5 ha (5–10) | [Northern lagoon](pre1000/northern-lagoon.md) |
| Murano | — | 40 (20–60) | 2.7 ha (2–4) | Northern lagoon |
| San Lorenzo di Ammiana | — | None drawn | — | The northern-lagoon note’s 10–25 houses (D) estimate the whole Ammiana island group. No source read places any of them on this islet |

The Rialto archipelago totals 35 households at c. 700 and 398 at c. 840.

### How the houses are placed

Houses stand only on ground that the edition’s terrain ([geometry.json](../../data/early-lagoon/geometry.json)) classes as land at the working water: never on water, mudflat or marsh. A house whose ground is marsh at high water is hidden in the high-water scenario. Where the model samples the ground at metre intervals it also checks cell edges for narrow strips of marsh or flat between sample points. The check covers houses, sheds, gardens and pens. Each nucleus fills the slots on the banks nearest its anchors, a row further back counting as 15 m further away. The first rows on water banks come first, then those on marsh edges. Deeper rows, still facing the bank, serve a nucleus only when those are full, as at Murano, where the terrain draws no creek within 400 m of the church. A nucleus reaches no further than the uncertainty of its position plus the radius of its largest extent, and never beyond 300 m. The generator checks each building’s actual centre against that limit after choosing its length. A settlement holds no more households than its firm ground carries at the highest density of its range. Where the ground runs out, it places fewer houses, and the generator prints the shortfall. Buildings keep 1 m apart and 2 m from every detailed site and never-before-1000 zone. A site’s court counts as part of the site, so nothing stands in the court of the ducal castrum. Each slot goes to the nearest eligible anchor on the same bank of the Grand Canal.

**The excavated building at Olivolo.** At c. 700 the square building south of the apse of San Pietro di Castello stands at the trench, not at a slot on the bank. The point is good to about 30 m (C), and its sides run north–south and east–west by assumption. Ardizzon gives 5.70 × 5.70 m inside. The model reads the sides of about 7 m in Tuzzato, as Mombelli reports them, as the outside (C). The room added later on the west has no published size and is left out. The building takes the first of Olivolo’s 25 households and claims its ground before the other houses are placed, which keep 2 m from it.

**The garden soils at Olivolo.** From c. 840 to c. 1160 no conjectural house, shed or landing stands within 20 m of the same point. The trench found no building after the 8th century, only soils read as garden or orchard from the 9th to the 14th century (C). The circle is the model’s own (D). The houses beyond it remain estimates.

**The two banks.** The model uses the centre line of the Grand Canal from [the archipelago](../../data/early-lagoon/rivoalto-archipelago.json) at all seven dates from c. 700 to c. 1160. It ignores an anchor if the straight line to it crosses that course. A settlement with several anchors can still claim a plot from any one on its bank. Smaller channels can divide parts of one settlement. The same rule allocates ground, house sites, gardens, pens and fishing fences. Boats can cross the canal. This is a placement rule (D). No source fixes the boundaries of individual holdings. At Ca’ Foscari the model uses the courtyard excavation about 16 m from the palace locator, within its 40 m uncertainty. The earlier locator fell in the modelled channel.

At all seven dates from c. 700 through c. 1160, a household’s shed stands behind its house on the same ground. The building centres must be within 25 m of each other. This is an illustrative limit (D) within the 20–30 m depth of the court group in [Houses and building](pre1000/houses-and-building.md). A shared bank sample can put two buildings far apart or across a channel. The generator splits the line between their centres at every land polygon edge. It checks each interval for water or marsh, even where a gap is narrower than half a metre. It omits a shed when it finds no suitable space.

The never-before-1000 zones of [island geography](pre1000/island-geography.md#where-house-clusters-may-be-drawn) are drawn as polygons in the packet: north Cannaregio beyond the Misericordia, the Giudecca, west Dorsoduro, the San Gregorio marsh interior, the Luprio–Dorsoduro marsh, the Frari–San Tomà ponds and east Castello beyond Olivolo. Their presence is C and their outlines D.

**Later land at c. 840 (corrections B).** c. 840 also keeps its houses, landings, plots, boats and ships off the later land of [medieval-edges.json](../../data/period-city/medieval-edges.json), ground that is water or marsh at c. 1200 and c. 1346: `bake-arsenale-before-dry-docks` east of Olivolo is water in the city bake’s 1500 edition, traced on Ughi’s bank (position B, date C). Before the correction c. 840 drew 4 buildings, 5 landings, a plot, 5 boats and 2 ships there. The rule comes from [early-settlement-corrections.json](../../data/early-settlement-corrections.json), so the shared packet, which every output hashes, stays as it was. Olivolo keeps its 60 households, 120 buildings, 40 boats and 2 ships, on 39 landings instead of 41. c. 700 draws nothing on later land and is unchanged.

**The Torcello cathedral ground at c. 840 (corrections B).** The terrain cell under the episcopal church, a detailed site, takes C for footprint, height, appearance and date with its own note: the church and baptistery excavated there and dated to the late seventh or early eighth century (Calaon), the mosaic floor of 864–867 after this edition (Venturi), the fifth-century walls under the later portico and the rule that floors stood at least 1 m above the mean sea (Housley, Ammerman and McClennen), and the outline of the later complex, within about 15 m of a line round it. Its level, +0.08 m ZMPS (relative to 1897 mean sea level at Punta della Salute) or 0.89 m above the working water, is the model’s schematic setting of that raised ground. The geometry is unchanged. c. 700 keeps D there, a recorded gap.

The 3D view draws land and buildings at the same vertical scale. Each house stands level at the ground under its middle, raised only as far as keeps its eaves clear of the bank, and a timber skirt reaches from its floor down to the ground on the downhill side. The skirt closes the gap on a slope. The foundations remain unknown. The flat map and the evidence views draw the houses without it.

Regenerate the houses after any change to the packet, the terrain or the site footprints, and commit the two outputs with the change:

```sh
node scripts/early-settlement.mjs
```

It writes [early-settlement-c700.geojson](../../data/early-settlement-c700.geojson) and [early-settlement-c840.geojson](../../data/early-settlement-c840.geojson), one feature a line, and prints the placed count against the target for each nucleus, with its boats, fences, gardens and pens on the line below. Each output records the hashes of its inputs and a summary of the counts. `npm test` checks that the outputs are what the generator writes, that no house stands in water or marsh or inside a detailed site or never-before-1000 zone, and that each nucleus draws its working value or reports its shortfall.

| Material | Atlas material id | Colour | Grade and reasoning |
| --- | --- | --- | --- |
| Post-and-reed walls with clay plaster | `wattle-and-daub` or `plastered-timber` | #b99a75 or #b4a28a | C. Reed matting and plaster fragments at Torcello. No colour source |
| Bare timber walls and landings | `timber` | #8a684b | C. Weathered timber, by type |
| Reed thatch | `reed-thatch` | #a28a54 | C. Lagoon reed is the local material. Colour by type |
| Straw thatch | `straw-thatch` | #aa8c57 | C. Dorigo’s *paglia* |
| Shingles | `shingle` | #78634e | C. Dorigo’s *scandole* |
| Clay floors and yards | `compacted-clay` | #a0774e | C. Excavated make-up. Colour by type |
| Reused Roman brick in footings | `reused-roman-brick` | #a1654f | C. Olivolo Period 3 and the Torcello warehouse |

## Water and yards

The generator also draws what the [land and water](pre1000/land-and-water-use.md), [visual references](pre1000/visual-references.md) and [houses](pre1000/houses-and-building.md) themes put round the houses, from the `waterAndYards` block of the packet. All of it is conjectural and switches on and off with the houses. Moored boats, fences, gardens and pens are counted from the households drawn at each nucleus. Boats under way and ships follow the land-and-water theme’s estimates for each place. Counts, sizes and positions are D unless marked; the packet records each value with its grade, reasoning and sources.

| Feature | Rule | Size | Grades |
| --- | --- | --- | --- |
| Moored boats | One for every 1.5 households drawn (one for every 1–2), alongside the landing of a house or across its head, wholly on open water or tidal flat at the working level. A landing takes a second boat only while its nucleus needs more | An assumed even split (D): half logboats of 6.4 × 0.7 m with 0.3 m of freeboard, after the Piave logboat of the first half of the 9th century; half flat-bottomed plank boats of 7 × 1.4 m with 0.4 m of freeboard | Logboat size C, plank boat size D; position and height D; date C |
| Boats under way | 10 (5–15) round Rialto and the basin at c. 840 and round Torcello at c. 700, on channels and flats within 400 m of the nuclei, 8–20 m off a bank, on water [open to them](#access-by-water) | As the moored boats | D; date C |
| Ships | 4 (2–6): at c. 840 two at Olivolo and two at the ducal centre, at c. 700 four in the deep channels off the Torcello port, 70–80 m from the centre of the quay, as conjectural traffic. Along a deep channel, never in a creek; no galleys | A coaster of 11 × 3.6 m and a merchant ship of 15 × 5 m, after wrecks of the 7th–9th century; one mast with a lateen yard, two quarter rudders and no sail ([hulls, rig and steering](#ships-hulls-rig-and-steering)) | Size, rig type and paired rudders C by comparison; position, height and the drawn details D; date C |
| Reed fish fences | One for every 15 households drawn (10–30), on the tidal flat 4–8 m off a marsh or island edge, at least 6 m from any landing or boat, never in a channel or across one | Straight runs of 30, 45 or 60 m, about 1.2 m above the bed and 0.9 m above the working water | Material C; position, length, height and date D |
| Gardens | One behind each household drawn, beyond its sheds, on firm ground of its nucleus, with no water or marsh between house and garden | 8–12 m wide and 10–14 m deep (5–15 m a side), in a wattle fence 1 m high | Date C; position, size and height D |
| Walled vineyard | One at San Lorenzo at c. 840, for the vineyards inside walls of Orso’s will of 853 | 20 × 30 m, inside a wall 1.2 m high | Date C; the rest D |
| Animal pens | One for every 8 households drawn (5–15), behind its house on the same ground, for the sheep and goats kept by the house at Ca’ Vendramin | 6 × 8 m, in a fence of stakes 1.1 m high without ties, the form of the later Palazzo Priuli Manfrin pen (892–1152) | Date C; the rest D |

In the seven editions from c. 700 to c. 1160, short beds, vine rows and patches of worn ground distinguish the three uses. They identify no crop variety, planting plan or number of animals. The garden weave, the spacing of the upright stakes and the six boards of each landing are drawing conventions (D). The excavated stakes at [Priuli Manfrin](pre1000/land-and-water-use.md#where-the-priuli-manfrin-pit-lies) give a later comparison for the earlier pens. They supply no measured plan for those plots.

The scene draws this traffic at Torcello in c. 700 and around Rialto and the basin in c. 840. Research also provides conditional ranges for Rialto c. 700 and Torcello c. 840. Their placement depends on navigable channels and landings. [How many on the water](pre1000/land-and-water-use.md#how-many-on-the-water) No salt pan is drawn: none is documented in the lagoon before De Arcones in 958 ([Hocquet](https://www.treccani.it/enciclopedia/le-saline_(Storia-di-Venezia)/)). No well is drawn with the houses: there is none in the c. 700 clusters, and at c. 840 at most one or two carved well-heads, at the palace and San Zaccaria. The scene also leaves out two Venetian-type wells excavated with the Area 5000 houses at Torcello, mid-8th to end of the 9th century ([Forti, § 4.11.1.2, p. 97](https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf)).

**Palazzo Priuli Manfrin at c. 840.** The terrain draws a wet brushwood surface of 0.025 ha round the excavated pit, centred on [12.32479, 45.44368] ±3 m, after the surface dated 772–977 ([Rialto archaeology](pre1000/rialto-archaeology.md)). It stands 0.08 m above the working water, so it reads as marsh then and lies under water at the high level. Its outline and height are schematic (D). It has no house, garden, fence or pen. The [0.25 ha bank](settlement-1000.md#water-and-yards) begins at c. 1000.

### Access by water

These placement rules (D) hold at all seven dates from c. 700 to c. 1160.

**Three mean levels, not three tides.** Low, working and high are three estimates of the mean sea level in the edition’s year. Working is the fitted mean. Low and high are its uncertainty limits, the wider of ±1σ and the spread of the sensitivity cases ([method](../../data/early-lagoon/README.md)). At c. 840 they are −1.04, −0.81 and −0.60 m ZMPS. They are not low and high tide, which would rise and fall around whichever mean is right. No source gives the tidal range at these dates, so the model tests no landing, mooring or berth against a tide.


- **Landings.** The outer half of a landing, across its full width, and the metre beyond its end keep off the land, so that a boat can come up to it. A house whose landing fails this test has none.
- **Moored boats.** The near end of a boat beside a landing lies 2.8 m out from the bank, where it was 0.8 m before. A boat across the head of a landing lies beyond its end, as before. A landing is 4 m long, so only about 1.2 m of the boat lies beside it. A moored or drawn-up boat does not show that its landing could be reached at every tide. The model [does not test that](#low-water-at-the-landings).
- **Boats under way.** They lie only on channels and flats that the terrain joins to the open sea at the working level and that keep at least 10 cm of water at the low mean level. The hull also needs a margin of 3.4 m of clear water to keep it off the bank slopes on the relief grid. The 10 cm is inferred from the hulls as drawn. No source gives their draught. A boat that passes this test could still ground at low tide.
- **Ships.** They lie only in channels joined to the Adriatic through other channels at the working level. A route across a flat does not count. The channel must also extend at least 3.4 m beyond the hull on every side. That margin comes from the terrain drawing, whose ground grid is about 3.35 m and would otherwise lift a bank under the hull. It is not a historical berth width or a depth. The rule does not compare a ship’s draught with the channel. Neither ships nor boats under way enter the diked salt pans or the mill lake.

Where a landing has no free place on water but has one on marsh, its boat is drawn up on the marsh. Where the firm ground of a nucleus runs out, its gardens and pens are fewer. The generator prints what it could not place on the line below each nucleus. The houses at Murano have no landing, so Murano has no moored boats.

### What the texts count

These passages count one boat, one group of ships or one fleet. None counts the boats in view on an ordinary day.

| Date | Count | What it is | Source |
| --- | --- | --- | --- |
| c. 840 | 60 warships | A fleet sent to Taranto | [John the Deacon, ed. Monticolo, p. 114](https://archive.org/details/cronachevenezian00mont) |
| May 872 | One small boat, “parvam naviculam cum quattuordecim hominibus” | One scouting voyage to Istria with 14 men. Slavs captured it and killed everyone aboard. The text gives no size and does not say how it was moved | [pp. 119–120](https://archive.org/details/cronachevenezian00mont); the month is in the text and the year is Monticolo’s |

The 14 men are the load of one boat on one mission, not a usual crew, and the event is later than c. 840. The scene’s numbers are local assumptions (D): one boat for every 1.5 households, ten boats under way and four ships. The passages show that Venetians used small boats and could raise a fleet. They do not set those numbers. The [c. 1000 note](settlement-1000.md#boats-and-ships-in-the-texts) covers the 10th century.

### Ships: hulls, rig and steering

These are drawing choices for all seven editions from c. 700 to c. 1160. No ship of these dates is known from the lagoon, so each rests on ships or pictures from elsewhere. The [review of ships by date](gaps-lagoon-medieval-sites.md) covers the later wrecks and the Venetian records.

| Hull drawn | Comparison | Published size | Date and limits |
| --- | --- | --- | --- |
| Merchant ship, 15 × 5 m | Tantura F, Dor lagoon | About 15 × 5 m; the remains covered 12 × 3.5 m | Beginning of the 8th century. The excavators allow that it may have been a fishing vessel. [Barkai and Kahanov 2007, pp. 21, 28 and 30](https://dor.huji.ac.il/Download/Article/Tantura_F_Shipwreck_IJNA36-1.pdf) |
| Merchant ship, 15 × 5 m | Yenikapı YK 23 | About 15 × 5 m, from a preliminary study | Late 8th or early 9th century. Built to carry cargo on the open sea. [Pulak and others 2015, Table 1, p. 43, and pp. 51–52](https://doi.org/10.1111/1095-9270.12083) |
| Coaster, 11 × 3.6 m | Yenikapı YK 11 | Reconstructed at 11.23 × 3.76 m, about 8 tonnes of cargo | Early 7th century. The drawn hull is slightly smaller. [Pulak and others 2015, Table 1, p. 43, and p. 50](https://doi.org/10.1111/1095-9270.12083) |

- **Hull size (C by comparison).** The published figures estimate whole ships from partial remains. YK 14, of the early 9th century, is a narrower alternative at 14.7 × 3.4 m ([Table 1, p. 43](https://doi.org/10.1111/1095-9270.12083)). The 4.4 m beam used before matches none of these wrecks.
- **Lateen yard (C by comparison).** Whitewright lists a long yard, “roughly the same length (or slightly longer)” than the vessel, among the features that lateen and settee ships share in late-antique pictures. He finds the rig’s features little changed until at least the 12th century. [Whitewright 2009, pp. 100–101 and 103](https://doi.org/10.1111/j.1095-9270.2008.00213.x) This describes pictures, not a measured yard. The scene makes the yard exactly as long as the hull, 11 or 15 m. That exact length, its height on the mast, its 45° slope and its thickness are D.
- **Two quarter rudders (C by comparison).** The steering gear of Yenikapı 12, a 9th-century merchant ship of about 9.24 × 2.64 m, was not found. Its reconstruction takes a lateen sail and two quarter rudders from Byzantine pictures and from the reconstructions of Yassıada 1, Bozburun and Serçe Limanı. The size and support of the rudders were hypotheses, tested under sail in 2017. [Özsait-Kocabaş 2021, pp. 284–286](https://doi.org/10.4000/archaeonautica.2469) Pulak’s team also gives its Yenikapı round ships a pair ([p. 45](https://doi.org/10.1111/1095-9270.12083)). Pryor and Jeffreys say that medieval Mediterranean ships, sailing ships and galleys alike, “always had two quarter rudders, one on each side” ([p. 275](https://archive.org/details/john-h-pryor-elizabeth-m-jeffreys-the-age-of-the-dromon-the-byzantine-navy-ca-500-1204)). That is a general statement, not evidence from a Venetian ship. Their size, place and rake in the scene are D. Their mounting, the tillers and the blades under water are not drawn.
- **Hull shape (D).** The outline is pointed at both ends and fuller at the bow than at the stern. The hull keeps its full beam from 40% of the way from the middle to the stern to 50% of the way to the bow. These are drawing values. The published lengths and beams above do not fix the outline, and no Venetian wreck of these dates records it.
- **Other details (D).** The freeboard, the mast’s height and place, and the bare yard with no sail set.
- **Alternatives not drawn.** A settee, the four-sided form of the lateen, is equally possible: Pulak’s team leaves the choice open for its round ships, and with no sail set the scene does not decide it. A second mast is possible from c. 1000, since Serçe Limanı has been reconstructed with one and with two. A level square yard, drawn before, has weaker support after the 6th century.
- **By date.** The three hulls compared here date from the 7th to the early 9th century, so they are closest to c. 700 and c. 840. For c. 1000 to c. 1160 the choice also rests on later wrecks and pictures. The hull comparison is weakest at c. 1120 and c. 1160, about a century or more after Serçe Limanı (1025).

### Excavated landings and boats

None of these finds gives the size of a landing at an ordinary house. The model’s 2.2 × 4 m deck is an assumption (D).

| Place | Excavated record | Published size | Use here |
| --- | --- | --- | --- |
| Torcello, Area 5000 | A timber mole from the end of the 6th century, then a stone quay beside the warehouse, in use at least to the mid-8th | None in the thesis. The 200–300 m waterfront is [Calaon’s estimate](https://ateneoveneto.org/wp-content/uploads/2022/01/TRASCRIZIONE-LEZIONE-CALAON.pdf) | A port quay, not a house landing. [Forti, § 4.11.1.2, pp. 96–97](https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf) |
| Torcello, Area 8000 | A wattle-and-post bank carrying a timber quay, second half of the 8th century, extended in the 9th. A sheltered dock is the excavators’ hypothesis | None in the thesis | The nearest Torcello waterfront to c. 840. [Forti, § 4.11.1.3, pp. 97–98](https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf) |
| Rivoalto, Olivolo | Parallel and perpendicular runs of beams, trunks and planks, ending in a timber quay or jetty towards the lagoon, late 6th to first half of the 7th century. It went out of use before a wall of the second half of the 7th | None in the thesis | Shows the type before c. 700, not a jetty standing at either date. [Forti, p. 89](https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf) |
| Rivoalto, Ca’ Foscari | A “probably temporary plank walkway” in the third phase of the wattle banks | No width or length in the text. The trench was 22 × 5.5 m | A walkway on reclaimed ground, not a landing. [Meadows et al. 2012, pp. 568–569](https://doi.org/10.1017/S0033822200047251) |
| Cittanova | Alder piles on the east bank and a double row of upright planks on the west, probably 5th–6th century | None in the text | Bank works. [Cadamuro et al. 2015, pp. 175–177](http://www.rmoa.unina.it/3167/1/472-1645-2-PB.pdf) |
| Equilo | No quay, walkway or logboat with dimensions in the sources read | — | No basis for a landing |
| Comacchio (regional comparison) | Plank walkways on posts, extending dry ground towards the lagoon | Posts 20–30 cm thick. Deck 20–30 cm above the reconstructed water level | Supports the type, not the size of a house landing. The model’s 0.4 m deck is higher. [Rucco et al. 2017, pp. 248–249](https://doi.org/10.19282/ac.28.1.2017.14) |
| Ponte di Piave (regional comparison) | Oak logboat, first half of the 9th century, from the river Piave | 6.40 m long, 0.62 m wide at the bow section and 0.70 m at the stern, sides up to 0.46 m, bottom 7.5–9 cm thick. About half the sides survive | C for c. 840 in the lagoon. At c. 700 it stands in for an earlier boat. [Pezzo et al. 2010, pp. 92–93](http://www.museocivico.rovereto.tn.it/UploadDocs/3287_art04_pezzo.pdf) |

### Low water at the landings

The model assumes draughts of 0.09 m for the logboat and 0.12 m for the plank boat (D). Each count uses the terrain class at the centre of the hull. The [low mean level](#access-by-water) represents uncertainty in mean sea level. Tides vary around that mean.

- **c. 700.** All 54 household boats lie drawn up on marsh: 7 at San Geminiano, 17 at Olivolo and 30 at Torcello. None is afloat at the working level.
- **c. 840.** Of 346 household boats, 219 lie drawn up on marsh and 127 float at the working level. Of those 127, 79 lie on flats. At the working level of −0.81 m, the flats have 25 cm of water. At the low mean level of −1.04 m, they keep only 2 cm, so the boats would ground there. The other 48 lie in channels and stay afloat at that level.
- **Moored and under way.** Only boats under way must clear 10 cm of water at the low mean level. At c. 700 five run along channels and five over flats. At c. 840 all ten run along channels.
- **Ships.** They lie along the channels, not at an excavated berth.

## What must not appear

- No tiled roofscape and no masonry houses in either edition, except reused brick footings. No two-level conjectural house.
- No continuous street front. No Venetian well-heads in Rialto in c. 840 ([c. 700 and c. 840](early-700-840.md#building-and-structure-types)).
- No houses in the never-before-1000 zones above, among them Dorsoduro’s west, the Giudecca (Spinalunga) and north Cannaregio.
- No massing at Gemine, Luprio, Canaleclo or Metamauco. They are labels.
- No massing at Burano in c. 840, an optional cluster that is not drawn.
- No houses at San Lorenzo di Ammiana in c. 840. No houses of this date have been identified there.
- No salt pans before 958, no galleys before about 852 and no gondola-shaped boats.

## Gaps

- The counts of landings, boats, gardens and pens in this note come from the output before the Olivolo and [water access](#access-by-water) rules. They need checking once the houses are regenerated.
- The Ca’ Vendramin plan’s dimensions are in Fozzati (ed.), 2005, p. 44. Its scale bar has not been read, nor the phase date of the house in the same chapter. Its cluster is now drawn at the working value; a date away from 840 would remove it.
- Where within Burano and the Ammiana island group the communities of the 840 pact lived, and where exactly on Murano.
- The *Torcello scavata* volumes give no roof evidence. Thatch against shingle stays open.
- Gemine and Luprio are not located closely enough for massing.
- The house counts per nucleus are the synthesis working values, grade D. No source gives a population for c. 700 or c. 840.
- Since the terrain gained ground at San Geminiano, San Moisè and Torcello in c. 700 and round the ducal seat in c. 840 ([method](../../data/early-lagoon/README.md#before-900-rounded-outlines-the-2002-channels-and-the-rivoalto-archipelago)), every nucleus with houses places its working value of households. At c. 840 there is no room for 16 sheds in the ducal core, four at San Zaccaria, one at the Rialto rise and two at Torcello. The generator prints each shortfall.
- The terrain model draws marsh, not water, in front of most landings at Olivolo, Torcello, Malibran and Santi Apostoli, so their boats lie drawn up on the marsh. It draws no bank near the houses at Murano, so Murano has no moored boats. Creeks through that marsh would float them.
