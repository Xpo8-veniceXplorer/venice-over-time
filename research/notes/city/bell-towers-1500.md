# Bell towers on the 1500 woodcut

The 1500 edition draws a bell tower from the 1808 register’s tower parcels, from the modern tower outlines in [`bell-towers.json`](../../data/period-city/bell-towers.json) and from the landmark models. Jacopo de’ Barbari’s woodcut shows many more. This note reads every tower that the Venice Project Center (VPC) traced on the woodcut, records which ones the 1500 edition can draw, carries three standing towers back on that reading, and holds the rest with a reason. [Readings](../../data/period-city/bell-tower-readings-1500.json) · [Tower rule](../../data/period-city/bell-towers.json) · [The woodcut](woodcut-1500.md)

## Method

VPC traced 111 towers on its scan of the woodcut: 100 in the layer `bell-tower` and 11 in `demolished-tower` of map `debarbari`. Their data is CC0. The readings use it as a reading list only. VPC’s names are present-day names, two are placeholders and some are wrong. [Items](https://raw.githubusercontent.com/veniceprojectcenter/VPC_Cartography/319cba7b883454ee3f07c32db59cd1264f27d479/data/items.csv) · [Placements](https://raw.githubusercontent.com/veniceprojectcenter/VPC_Cartography/319cba7b883454ee3f07c32db59cd1264f27d479/data/placements.csv)

1. A scratch affine fit moved each VPC placement onto the atlas proof (3,400 × 1,637 pixels). It used the centroids of the `debarbari` placements of eleven landmarks shared with [`woodcut-controls.json`](../../data/woodcut-controls.json), with a median residual of about 17 proof pixels. VPC’s scan joins the woodcut’s sheets differently from ours, so the transferred position served only as a search area. The fit is not committed.
2. Each tower was found on the level-13 tiles of `public/prints/1500-v1` and read by eye at 5 to 8 screen pixels per proof pixel. The record gives the tower’s own proof pixel, about mid-shaft, its form (spire, pyramid, flat, dome, turret or bell-cot), the nearest inscription on the print and a confidence. The uncertain readings and the three additions were read again on tiles cut from the museum’s full-resolution scan, about four times sharper, and are marked `fullResolution`. That pass found towers at San Vio, Santo Stefano and Santa Caterina that level 13 had missed.
3. Each identification was checked against the inscriptions on the print and against Levi (1890), who names several towers that “can be seen in the Venetia of 1500”, which he attributes to Dürer. [Levi](https://archive.org/details/icampanilidivene00levi)
4. Each reading names the present-day outline it corresponds to: an outline in `bell-towers.json`, `none` where the modern extract has no separate outline for the tower, `lost` where the tower or its church was demolished, or `not a tower`. Woodcut positions never place anything in the model: they are 120 to 470 m out.

## Counts

| | Towers |
| --- | ---: |
| Traced by VPC | 111 |
| Outside the city model (Murano, Burano, Mazzorbo, Torcello, San Secondo) | 19 |
| Read inside the city model | 92 |
| Shown on the print as a tower | 87 |
| No tower at VPC’s position, or none found | 5 |
| Already drawn in 1500 | 32 |
| Added to 1500 by this rule | 3 |
| Held, with a reason | 53 |
| Nothing to draw | 4 |

VPC’s identification is confirmed by an inscription or by Levi for 58 towers and supported only by position for 27. The reading names two placeholders, disputes two and finds no tower at three positions (see below).

## The rule

An outline in `bell-towers.json` may list editions before 1846 under `carried`. In those editions the bake draws it as the tower even where the edition’s 1808 roof units leave its ground open, or where its church was rebuilt after the edition. Without that list such a tower is retired, as the roof units decide. 1500 needs a positive reading in the record, c. 1729 needs a dated source, and neither applies before a dated construction of the tower itself (`carried_tower` in [`bake.py`](../../../scripts/period_city/bake.py)). Grades follow the citywide tower rule, and each edition’s note gives the reasoning in English and Italian. The date of a carried tower cites the woodcut in 1500, Levi’s page in every edition it lists and any dated view under the edition’s `dated`, besides the 1808 register. [Carlevarijs’s views](carlevarijs-1703-views.md) date three towers of c. 1729 in this way. The rule reads a tower’s own dated construction only from its outline’s `event`, so a carried outline must link there any dated construction or completion of the tower, even one that `church-rebuilds.json` applies to its church.

OpenStreetMap cuts a shaft outline around the upper part mapped above it. Where an edition draws the shaft but not that part, the bake closes the hole, in the shaft’s walls and before the roof units are cut (`fill_shafts`), so the shaft stands whole under a flat top. This applies to the Madonna dell’Orto shaft in 1500, and to San Geremia’s shaft in 1500, which already stood there with the hole open. From c. 1600 the upper part fills San Geremia’s.

| Tower | Outline | 1500 | c. 1729 | Height | Grades (position, footprint, height, roof, appearance, date) | Basis |
| --- | --- | --- | --- | ---: | --- | --- |
| Madonna dell’Orto, shaft | `osm-1625090162-dab9100e2c3cfa51` | Added | Added | 45.33 m, CTRN 2832774 | C C C D C C | The woodcut shows an open arched belfry with a flat top and no cupola. Levi (pp. 27–28): the largest bell is dated 1424, and the cupola probably 1503 |
| Madonna dell’Orto, upper volume | `osm-8159542892-625d829f779bb33b` | No | Added | 53.92 m, CTRN 2832593, flat at the eaves | C C C D C C | Levi’s cupola of about 1503; the dome itself is not drawn |
| Santi Apostoli | `osm-8194664252-4d567bdc86541b55` | Added | Added | 31.96 m, CTRN 2851222 shaft eaves | C D D D C C | The woodcut shows a tall flat-topped shaft. Levi (p. 19): the bell chamber was raised in 1672. The upper part stands in for the shaft, as from 1846 |
| San Pietro di Castello, shaft | `osm-1388025222-2cfa74b0165dd266` | Added | Added | 40 m, the tagged base of the upper part | C C D D C C | Levi (pp. 94–95): built 1463–1473 and visible in the 1500 view |
| San Trovaso | `osm-8183839752-b69c2c595f5e1506` | No | Added | 34 m, the tagged height less the roof | C C D D C C | Carlevarijs, plate 27 (1703). Levi (p. 39): rebuilt in 1690 |
| San Vidal | `osm-8134783002-d09649f52c7fdf02` | No | Added | 24 m and a spire of 8 m, both tagged | C C C C C C | Carlevarijs, plate 66 (1703). Levi (p. 108): standing by the 16th century, about 30 m |
| San Geremia, upper part | `osm-8158546582-c18749b537517295` | No | Added | 46 m and a roof of 2 m, both tagged | C C C C C C | Carlevarijs, plate 90 (1703) |

Other effects: San Pietro’s upper part now names the shaft beside it in 1500 and c. 1729, San Geremia’s shaft is closed in 1500 as above, and the 1500 and c. 1729 roof unit `roof-epfl1808-15843-block-69ed67561dbe8503` is cut around the Madonna dell’Orto shaft. In 1846 to Today no feature changes content. Their tiles differ only because the evidence keys are renumbered. Ten hidden 1500 roof units near the Fondamente Nove, which a mask and the dated water cover equally, change their summary category from `masks` to `water`. One c. 1729 unit does the same.

## Holds

`holds` in `bell-towers.json` lists the 53 towers that the woodcut shows but the 1500 edition does not draw.

- **Built or rebuilt after 1500 (3).** San Trovaso: Levi (pp. 39–40) records an inscription of 1690 on the base, saying the tower was rebuilt from ruin. San Giovanni Grisostomo: the Senate pulled the old tower down in 1531 to widen the street (Levi, p. 47), and the present one was completed in 1590. Santa Margherita: the tower of 1305 was renewed and completed in 1647, then partly demolished in 1808 (Levi, p. 70).
- **Identity (1).** The only spired tower on the east bank opposite the Carità has the inscription *s. samuel* just north of it and one beginning *ca ba* on the house just west of it. The reading does not settle whether it is San Vidal’s or San Samuele’s, so San Vidal’s outline is not carried back.
- **Under the 1500 lagoon band (1).** The woodcut shows the church of the Crociferi (the Gesuiti) on the shore with a short tower. The 1500 edition draws the 100 m band behind today’s Fondamente Nove as lagoon, and the present tower lies in it.
- **Lost (24).** Santa Marta, Santa Chiara, Corpus Domini, Santa Croce, Santa Lucia, San Vio, the Carità, San Stin, Sant’Angelo, Santa Croce della Giudecca, Sant’Agostin, San Boldo, San Giovanni Battista della Giudecca, Santa Marina, San Provolo, San Severo, the Celestia, San Martin, the tower VPC calls San Nicolò di Castello, San Daniele, San Domenico, Le Vergini, Sant’Antonio di Castello and Sant’Anna. No dated source gives their footprints. Levi places the Carità, Santa Croce and San Domenico only in words. The 1808 register maps San Stin’s and Sant’Agostin’s towers on parcels that it also lists as sacristy or cemetery, which 1500 draws as ordinary roof units. San Boldo’s tower parcel, 827, is mostly covered in 1500 by the carried-back modern outline `osm-19269730-119dc34f8d71f249` (23 m), whose identity is not checked.
- **No separate outline (24).** Sant’Andrea della Zirada, San Sebastiano, San Simeon Piccolo, San Pantalon, San Maurizio, San Giovanni Evangelista, San Leonardo, San Girolamo, San Zan Degolà, San Marcuola, San Beneto, San Fantin, the Maddalena, Mater Domini, Sant’Alvise, San Luca, San Cassiano, San Felice, Santa Caterina, San Zulian, San Lio, San Zan Novo, San Michele and San Giovanni in Bragora. The modern extract draws no separate tower at these churches, so the bake has no footprint to carry back. This note does not check whether each tower still stands.

## VPC identifications the reading corrects

- **No tower at VPC’s position (3).** San Samuele: the position falls on the roofs that carry the inscription. San Giacomo di Rialto: a bell-cot on the church roof. San Lorenzo: only small belfries on the roofs near the church and its inscription.
- **Disputed (2).** San Vidal, as above. San Nicolò di Castello: Levi (p. 88) says its tower is not seen in the 1500 view, while those of Sant’Antonio and San Domenico are. The tower VPC names stands west of the one inscribed *s. domenego*.
- **Placeholders named (2).** “Belltower 75” is Santa Croce della Giudecca, under a large *S* and cross, whose pointed tower Levi (p. 28) says can be seen in the 1500 view. “Unknown belltower 1” is Sant’Antonio di Castello, beside the inscription *hospitale s. antonius*. Levi (p. 18) records its tower near the choir in the 1500 view.
- **Outside the model.** “San Giuseppe” stands on Murano’s eastern shore beside an inscription beginning *s. iaco*, not at San Giuseppe di Castello.

No tower was found at VPC’s Templari. The nearest tower to VPC’s Santa Maria Nova carries the inscription *s. cancian*. The 1500 edition draws Santa Maria Nova’s tower on its 1808 parcel by Campo San Canzian.

## Open questions

The gaps are listed in [`research/directory/gaps/bell-towers-1500.json`](../../directory/gaps/bell-towers-1500.json): the Crociferi shore against the 1500 lagoon band, the lost towers that Levi places only in words, the towers without a separate outline, the tower opposite the Carità, and San Boldo’s 1808 parcel.
