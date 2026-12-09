# Settlement at Rivoalto and in the lagoon, c. 700 and c. 840

This note supplies conjectural settlement massing for the c. 700 and c. 840 editions. It extends [c. 700 and c. 840](early-700-840.md), which covers the detailed sites, the excavations and the written record. It does not repeat them. The [settlement packet](../../data/early-settlement.json) holds the nuclei, the house evidence and the modelling parameters below.

The owner has approved a rule for editions before 1500. Conjectural massing may show a documented settlement with its footprint, height and roof at grade D. It is drawn in a distinct conjectural style and can be switched off. Its position stays at grade C or better wherever a document or an excavation locates the nucleus. A place that no source locates is a label, never massing. Detailed sites keep the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard).

## What this changes in the scene

Today the c. 700 scene shows dated patches and grade-D land between them. The c. 840 scene adds the ducal centre, the churches and one timber house locator. With this packet a builder can place small clusters of timber houses at each located nucleus. The clusters stand along creek banks with gardens behind them. They read as hamlets on separate islands, not as a town.

- **c. 700.** Massing is on by default only where an excavation found buildings: Torcello and Olivolo. Clusters at the dated reclamation sites in the future centre are optional and off by default, because no house has been excavated there.
- **c. 840.** Massing is on by default around the ducal centre and at San Zaccaria, San Lorenzo, Olivolo, Sant’Ilario, Torcello and San Lorenzo di Ammiana. The Ca’ Vendramin cluster is optional and off by default, because its house is dated only to the 9th century. Murano and Burano are labels: the 840 pact names their inhabitants but places no settlement within either island group. Unlocated places stay labels.
- **Detailed sites are not massing.** The ducal castrum and palace, the first San Marco and the Torcello church and baptistery keep their own geometry and grades. Conjectural houses stay outside their footprints and those of the other detailed sites, such as the churches of San Zaccaria, San Lorenzo and Olivolo.

## Nuclei

Coordinates are WGS84 `[lng, lat]`. The radius is the uncertainty of the nucleus centre, not its size. Grades are for position and date. Footprint, height and roof of the massing are D by the rule above. A detailed-site row points to its geometry and takes its other grades from there.

| Nucleus | c. 700 | c. 840 | Coordinate and derivation | Radius | First secure date | Grades |
| --- | --- | --- | --- | --- | --- | --- |
| Ducal castrum and palace (detailed site) | Absent | Present, no massing | 12.34034, 45.43421: present Doge’s Palace, OpenStreetMap way 138803915, via `research/data/places.json`. Geometry: `ducal-castrum`, `ducal-castrum-towers` and `ducal-castrum-hall` in `early-ducal.json` | 60 m | Seat moved to Rivoalto c. 811 ([Castagnetti](https://www.treccani.it/enciclopedia/insediamenti-e-populi_(Storia-di-Venezia)/)). No primary record read | Position C, date C. Other grades as in `early-ducal.json` |
| Houses around the ducal centre | Absent | Present | Same anchor. Houses stay outside the castrum and first San Marco footprints | 60 m | The [840 pact](https://fontesistrie.eu/840_PL) names the inhabitants of Rivoalto | Position C, date A |
| First San Marco (detailed site) | Absent | Present, no massing | 12.33984, 45.43456: present basilica, way 138800932. Geometry: the readings `ducal-first-*` in `early-ducal.json` | 40 m | Will of [829], consecration 832 by tradition ([SAAME Venezia 4](https://saame.it/fonte/documenti-veneziani-venezia-4/)) | Position C, date C |
| San Teodoro | Absent | Contested | 12.340367, 45.43495: the present church beside the basilica ([it.wikipedia](https://it.wikipedia.org/wiki/Chiesa_di_San_Teodoro_(Venezia))). The early site is disputed | 80 m | Burned in 976 ([Lorenzoni](https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/)) | Position C, date C |
| San Zaccaria | Absent | Present | 12.34357, 45.43471: parish core of `medieval-edges.json` | 60 m | In the will of [829], whose dating SAAME calls very uncertain | Position C, date C |
| San Lorenzo | Reclamation | Present | 12.345497, 45.437292: present church ([it.wikipedia](https://it.wikipedia.org/wiki/Chiesa_di_San_Lorenzo_(Venezia))) | 50 m | Settlement from the 7th century. Church with house and walled vineyards in Orso’s will, 853 ([SAAME Venezia 5](https://saame.it/fonte/documenti-veneziani-venezia-5/)), which postdates c. 840 | Position C, date C |
| Olivolo (San Pietro di Castello) | Present | Present | 12.35986, 45.43454: present church, way 138800730 | 200 m | Excavated phases from the 4th century. Castle named in the [840 pact](https://fontesistrie.eu/840_PL) | Position C, date C (c. 700), A (c. 840) |
| Ca’ Foscari reclamation | Present (works) | Present (land) | 45.4345 N, 12.3266 E: palace (early-700-840.md) | 40 m | cal AD 610–665 for the first structure | Position C, date A |
| Teatro Malibran, San Giovanni Grisostomo | Present (works) | Present (land) | 45.4390 N, 12.3378 E | 50 m | Mid-7th century, tree rings | Position C, date A |
| San Moisè and ex-Cinema San Marco | Present (works) | Present (land) | 12.33617, 45.43309: San Moisè parish core. The trench position is unverified | 100 m | Activity peaks near AD 670 (plot reading) | Position C, date C |
| Canal fill under San Marco (reference only) | Present (works) | Covered by the church | Drawn as `san-marco-canal-fill` in `early-rivoalto.json`, at core BS4 (45.43468 N, 12.33995 E) | 15 m | AD 650–770 | Not a settlement record. Grades as in `early-rivoalto.json` |
| Ca’ Vendramin Calergi house | Absent | Present (locator), optional cluster | 12.32948, 45.44254: west garden locator | 30 m | Timber house dated only to the 9th century (Gelichi 2015). Occupation around 840 is uncertain | Position C, date C. Cluster off by default |
| San Giorgio Maggiore | Absent | Contested | 12.34331, 45.42937: present church, way 138804537 | 80 m | A *monasterium beati Georgii* in 819, identification contested (Lorenzoni) | Position C, date C |
| Gemine | Absent | Label | Not located. Dorigo places Gemino in Castello. Castagnetti says Rialto absorbed it with Olivolo | — | Tithe payers of Gemine c. 1000 (Castagnetti, n. 168) | Label only |
| Luprio | Absent | Label | Not located. Across the Grand Canal from Rialto in its bend, later Santa Croce | — | Named in the Rialto group (Castagnetti) | Label only |
| Dorsoduro | Absent | Absent | Not reclaimed until c. 850–875 | — | John the Deacon, via Gelichi, Ferri and Moine | — |
| Canaleclo (Cannaregio) | Absent | Label | Not located | — | Dorigo names it among the colonised areas | Label only |
| Spinalunga (Giudecca) | Absent | Absent | No source read places settlement there before the 12th century | — | Santi Biagio e Cataldo, 1188 | — |
| Sant’Ilario | Absent | Present | 12.198, 45.417: `early-sant-ilario` | 300 m | Chapel by 819, in Agnello’s donation as read through Castagnetti | Position C, date C |
| San Servolo | Absent | Label | 12.357473, 45.418516: island ([it.wikipedia](https://it.wikipedia.org/wiki/San_Servolo)) | 150 m | Monks of San Servolo in Agnello’s donation of 819 (Castagnetti) | Label until the 9th-century house is located on the island. Date C |
| Torcello houses | Present | Present | 12.41932, 45.49859: centroid of the Area 5000 housing evidence, `torcello-canal-housing-evidence` in `early-north.json`. The `early-torcello` marker, about 270 m to the south-west, is not used | 50 m | Excavated housing from the early 8th century | Position C, as the referenced feature; date C |
| Torcello church and baptistery (detailed site) | Present (tentative) | Present, no massing | 12.41924, 45.49837: centroid of `torcello-cathedral-first`. Geometry: `torcello-cathedral-first` and `torcello-baptistery-first` in `early-north.json` | 25 m | Late 7th or early 8th century (Calaon) | Position C, date C. Other grades as in `early-north.json` |
| Murano | Unknown | Label | 12.3536, 45.4575: island-group label of `early-pact.json`. Santi Maria e Donato ([it.wikipedia](https://it.wikipedia.org/wiki/Duomo_di_Murano)) is first recorded in 999 and does not locate a c. 840 settlement | 300 m | [840 pact](https://fontesistrie.eu/840_PL) (Amoriani). It places no settlement within the islands | Label only. Position C for the island group, date A |
| Burano | Unknown | Label | 12.4175, 45.4856: island-group label of `early-pact.json` | 300 m | [840 pact](https://fontesistrie.eu/840_PL). It places no settlement within the islands | Label only. Position C for the island group, date A |
| Mazzorbo | Unknown | Unknown | 12.40889, 45.48694: island ([it.wikipedia](https://it.wikipedia.org/wiki/Mazzorbo)) | 300 m | Not in the 840 pact. Castagnetti lists it among the main Torcello islands without a date | Not shown in either edition |
| San Lorenzo di Ammiana | Present | Present | 12.46167, 45.50336: `early-ammiana` | 100 m | Burials after late antique occupation. [840 pact](https://fontesistrie.eu/840_PL) | Position C, date C (c. 700), A (c. 840) |
| Malamocco (Metamauco) | Label | Label | Not located | — | Seat 742–811 by tradition | Label only |
| Poveglia | Absent | Label | 12.33167, 45.38167: island ([it.wikipedia](https://it.wikipedia.org/wiki/Poveglia)) | 200 m | Named by John the Deacon c. 1000. Dorigo cites 9th-century land grants there | Label in c. 840 |
| Equilo, Cittanova (reference only) | Present | Present | The places `early-equilo` and `early-cittanova` in `src/early-editions.js` | 500 m | Excavated (Cadamuro et al. 2015) | Not settlement records. As in early-700-840.md |

The packet holds 27 records for the rows above. The two reference rows (three sites) are listed under `references` and carry no record or massing here.

**Why these positions.** The modern church stands on or beside its predecessor in each case listed above, so the modern site locates the nucleus at grade C. Excavated cores and trenches are grade A only where a plan fixes them. Those keep the positions and grades already published in [c. 700 and c. 840](early-700-840.md#excavations-and-cores-in-the-historic-centre) and its geometry files.

**Castagnetti on the island groups.** The Rialto group was Luprio and Rialto, on either side of the Grand Canal in its two bends. Luprio grew towards Dorsoduro, but a wide marsh still separated them in the 11th century. Rialto grew by joining Gemine and Olivolo. Murano was a separate large group in the diocese of Torcello. Square courts lie mostly in the early settled areas of Rialto, Luprio and Gemine. Long, serial courts in Olivolo, Dorsoduro, Cannaregio and Giudecca mark slower, poorer colonisation. [Castagnetti](https://www.treccani.it/enciclopedia/insediamenti-e-populi_(Storia-di-Venezia)/)

**Dorigo on the 9th century.** Buildings were timber with straw or shingle roofs. Deeds record this, and chronicles say even the churches were once *de parè, zoè de ligname*. Houses stood on large farm plots owned by noble and church families. Private *calles* led from the Canal, the campo or the rio to the main house, a working court with servants’ dwellings, and plots for gardens, vineyards, animals and crafts. [Dorigo](https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/)

## Ordinary houses: the evidence

| Site | Date | What was found | Size | Source |
| --- | --- | --- | --- | --- |
| Torcello, Area 5000 | Early 8th century to late 8th or early 9th century | Post-framed house on a clay floor, with a central hearth of reused stone and brick on burnt clay. Yellow clay make-up alternates with dark occupation layers | Short side a little under 3 m. Hearth 1.1 m a side | [Torcello scavata 2, pp. 59–60](https://iris.unive.it/retrieve/handle/10278/3715411/167068/Torcello%20scavata%202_Cap_2_3_Calaon_Sainati_Granzo.pdf) |
| Torcello, Area 1000, Period VII | 9th or early 10th century to the end of the 11th century | A clay fill raised the ground and pushed the bank at least 2.5 m north. At least five or six houses shared a well-cistern about 25 × 40 m. One house had two rooms of 4.5 × 5 m, linked by a door, with a wall of poles between them. Six corner and mid-side posts 30–40 cm across. Walls of posts with reed matting (*incannucciati*) and plaster. A plank floor over clay. A hearth on the clay. The house faced a canal and could be entered from a moored boat. Small drainage ditches and upright reused stones marked the plots. The yards outside were courtyards | 9 × 5 m. The heavy posts suggest an upper floor, with service rooms below and living rooms above | [Torcello scavata 2, pp. 72–75](https://iris.unive.it/retrieve/handle/10278/3715411/167068/Torcello%20scavata%202_Cap_2_3_Calaon_Sainati_Granzo.pdf) |
| Torcello, Area 6000 | Early 8th century and later | Timber dwelling on compact clay. Hearths moved from phase to phase. The oldest hearth was a reused limestone slab 50 cm a side | Trench 4 × 3 m. The excavators read “highly concentrated, dense habitation” | Same, pp. 87–89 |
| Ca’ Vendramin Calergi | 9th century (plan) | Horizontal timbers and built hearths of a timber house | Plan has a scale bar. No dimension published in the sources read | [Gelichi 2010](https://doi.org/10.6092/1593-2214/53) |
| Olivolo, Period 3 | Early 8th to early 9th century | Replacement building with brick, roof tile and reused stone in its foundations, clay floors and a probable timber superstructure | Not published in the sources read | [Gliozzo, Ferri and Braschi 2025](https://doi.org/10.1007/s12520-025-02317-0) |
| Cittanova | 7th–8th centuries | Timber houses beside the waterway with their entrances on the canal | — | [Gelichi 2008, p. 18](https://iris.unive.it/bitstream/10278/3823/1/Brepols_05_Gelichi1.pdf) |
| Jesolo, Le Mure | 6th–7th centuries | Perishable buildings on raised earth platforms | — | [Cadamuro et al. 2015](http://www.rmoa.unina.it/3167/1/472-1645-2-PB.pdf) |
| Comacchio (comparison) | 8th century | The town stood on sandy dunes split by canals, like islands. The episcopal island had churches of reused brick. Two other islands held open ground used in turn for houses, orchards and vegetable gardens. The houses were entirely timber. The port platforms covered about 75,000 m² | — | [Gelichi, Calaon, Negrelli and Grandi](https://vitaantiqua.org.ua/wp-content/uploads/2017/03/15VABYZGelichi-1.pdf) |

**What is still unknown.** No excavation has found a roof. No wall stands to its full height. The only full plan with dimensions is the Area 1000 house at Torcello, and it is later than c. 840 for most of its life. Its 9 × 5 m plan is therefore the upper end of the range for c. 840 and the type house for c. 1000 ([c. 1000 and c. 1100](early-1000-1100.md)).

**Roofs.** Dorigo cites deeds for straw or shingle roofs on 9th-century timber buildings. Calaon’s drawings show gabled thatch. Tiles appear only on reused material in foundations (Olivolo) and are not attested on a lagoon house roof before the 12th century. Thatch sheds water at 45–60°, with 50° recommended. [Roof coverings for vernacular buildings](https://svbrg.org.uk/roofcoverings.php)

## Density and layout

- **Hamlets on islands.** Each nucleus is a cluster around a church, a castle or a landing, separated from the next by water and marsh. Comacchio shows the same pattern in the 8th century. Dorigo calls the result a parataxis of tiny villages that only later joined up.
- **Houses on the bank.** The Torcello and Cittanova houses face a canal and are entered from the water. Dorigo’s plots have one front on the Canal or a rio, the buildings at the front, a court, gardens behind and a private calle along a long side.
- **Plots marked out.** At Torcello small ditches and upright stones divided the plots from the 9th century. Orso’s will of 853 describes vineyards enclosed by walls at San Lorenzo.
- **Shared water.** One Torcello cistern of about 0.1 ha served at least five or six houses.

## Modelling parameters

All values below are grade D unless marked. The reasoning column says why each value was chosen. Colours use the materials already defined in `research/data/period-appearance.json`.

| Parameter | c. 700 | c. 840 | Grade and reasoning |
| --- | --- | --- | --- |
| House footprint | 3 × 5 m to 5 × 8 m. Type house 4 × 6 m | 3 × 5 m to 5 × 9 m. Type house 4.5 × 7 m | D. The Area 5000 short side under 3 m sets the lower end. The Area 1000 house of 9 × 5 m sets the upper end and belongs mostly to later centuries |
| Elite house | None | One per nucleus at Olivolo and Torcello: 6 × 12 m, two storeys | D. Theophylact of Torcello had a house with stone in 829. The ducal palace, with the upper room of the *Translatio*, is the detailed site, not an elite house |
| Storeys and eaves | One storey. Eaves 2.5–3.0 m | One storey, eaves 2.5–3.0 m. Elite houses two storeys, eaves 5.0–6.0 m | D. No wall height survives. The Torcello posts suggest upper floors from the 9th century on |
| Roof form | Gabled, ridge parallel to the long side | Same | C. Calaon’s reconstruction drawings |
| Roof material | Reed or straw thatch. A minority of shingle roofs | Same | C. Dorigo’s deeds name straw and shingle. No excavated roof |
| Roof pitch | Thatch 50° (45–60°). Shingle 40° | Same | C for thatch, from the vernacular range above. D for shingle |
| Orientation | Gable end to the water, 1–3 m back from the bank, with a timber landing | Same | C. Torcello and Cittanova houses face a canal |
| Houses per nucleus | Torcello 8–15. Olivolo 4–8. Optional reclamation clusters 3–6 each | Around the ducal centre 20–40. Olivolo 10–20. San Zaccaria, San Lorenzo 8–15. Torcello 15–30. Ammiana 10–25. Sant’Ilario 3–8. Optional Ca’ Vendramin cluster 3–6. None at Murano or Burano, which are labels | D. Scaled from the five or six houses around one Torcello cistern. The 840 pact puts Rialto, Olivolo and Murano first |
| Density inside a nucleus | 5–10 houses per ha | 8–15 houses per ha | D. Plots with gardens, courts and vineyards. Compare the c. 1000 core of 20–35 per ha |
| Nucleus extent | 40–80 m radius around the anchor | 60–120 m radius | D. Smaller than the 100 m parish-core rule used for c. 1200 |
| Plot | 8–15 m frontage, 20–60 m deep, garden or vineyard behind | Same | D. Dorigo’s plot type and the Torcello ditches |

| Material | Atlas material id | Colour | Grade and reasoning |
| --- | --- | --- | --- |
| Post-and-reed walls with clay plaster | `wattle-and-daub` or `plastered-timber` | #b99a75 or #b4a28a | C. Reed matting and plaster fragments at Torcello. No colour source |
| Bare timber walls and landings | `timber` | #8a684b | C. Weathered timber, by type |
| Reed thatch | `reed-thatch` | #a28a54 | C. Lagoon reed is the local material. Colour by type |
| Straw thatch | `straw-thatch` | #aa8c57 | C. Dorigo’s *paglia* |
| Shingles | `shingle` | #78634e | C. Dorigo’s *scandole* |
| Clay floors and yards | `compacted-clay` | #a0774e | C. Excavated make-up. Colour by type |
| Reused Roman brick in footings | `reused-roman-brick` | #a1654f | C. Olivolo Period 3 and the Torcello warehouse |

## What must not appear

- No tiled roofscape and no masonry houses in either edition, except reused brick footings and the elite houses named above.
- No continuous street front. No Venetian well-heads in Rialto in c. 840 ([c. 700 and c. 840](early-700-840.md#building-and-structure-types)).
- No massing at Dorsoduro, Spinalunga or north Cannaregio.
- No massing at Gemine, Luprio, Canaleclo or Metamauco. They are labels.
- No massing at Murano or Burano in c. 840. They are labels until a dated excavation or document locates a settlement within them.

## Gaps

- The Ca’ Vendramin plan’s dimensions are in Fozzati (ed.), 2005, p. 44. Its scale bar has not been read, nor the phase date of the house in the same chapter. A date around 840 would switch its cluster on by default.
- Where within Murano and Burano the communities of the 840 pact lived.
- The *Torcello scavata* volumes give no roof evidence. Thatch against shingle stays open.
- Gemine and Luprio are not located closely enough for massing.
- The house counts per nucleus are placeholders. No source gives a population for c. 700 or c. 840.
