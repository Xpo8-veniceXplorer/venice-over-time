# People at work

Each edition draws a sample of people at work in the open: water carriers at the wellheads, porters on the market banks, sellers in the Rialto markets, masons on dated building sites, street cleaners, and before 1200 the gardeners and herders of the conjectural settlement. A person stands only where a dated source places that work, does only work recorded at the edition's date, and is drawn at the stature and in the dress of that date. The people aboard boats belong to the boats of each edition ([boats method](boats-method.md)) and are not drawn here. The layer is on by default, and the **People at work** switch in the map's tools hides or shows it. A link with `people=hidden` keeps it off.

The layer is a sample, not a crowd. It does not count the population or the people in the street, and it leaves out work done indoors and everyone simply passing by. Each person's card says so.

## Scale

At the map's closest zoom, 18, the map draws about 0.21 m per screen pixel at Venice's latitude, so a person of 1.65 m is about eight pixels tall. Faces and the cut of the clothes cannot be read. The pose and the load carry the work, as the small figures of a view do: a yoke and two buckets, a bale on the back, a block of stone, a basket of goods, a hand cart, a long-handled tool. People show from zoom 16.5, within 600 m of the map's centre.

## Records

Each edition's record is `research/data/people/<edition>.json`. It names:

- **Activities.** Each kind of work with its name and description, the years it is recorded in Venice, its form (pose, height, dress and colours) and a grade with its reason and sources for footprint, height, appearance and date. A person has no roof, so the roof is graded N.
- **Rules.** Where people stand: at the wellheads the edition draws, at the sites it lists, such as the market banks or a building site of its event register, or in the gardens and pens of the conjectural settlement. Each rule gives the number of people at each anchor as a low, working and high value, the mix of activities, and the grade of the position it gives, with the reason.
- **Figures.** People placed one by one where a dated view shows them, each with a graded reason.
- **Exclusions.** What the layer leaves out, with the reason.

## Grades

The grades follow the [accuracy standard](../../../docs/citywide-3d-delivery-plan.md#accuracy-standard).

| Attribute | Grade | Reasoning |
| --- | --- | --- |
| Position | B or C | B where a dated view shows the work at that spot; C where a rule places it at an anchor a source dates. The spot and the number at an anchor are a working sample. |
| Footprint | C | The reach of the body and its load: the yoke, the bale, the cart. None is measured. |
| Height | C | Stature by period, from measured series: medieval central Italy (Giannecchini and Moggi-Cecchi 2008), Italian conscripts born from 1854 to 1980 (Arcaleni 2006; A’Hearn, Peracchi and Vecchi 2009) and adult height by cohort (NCD-RisC 2016). No series measures Venetians. Women are drawn 12 cm shorter than men. |
| Roof | N | A person has no roof. |
| Appearance | C | Dress from the nearest dated source of working dress: the trades carved on San Marco's main portal for c. 1200 and c. 1346, Vecellio's costume book of 1590 for 1500 and c. 1600, Zompini's etchings of 1753 and Grevembroch's watercolours for c. 1729. None grades colour B: the sculpture, woodcuts and etchings are colourless and the watercolours are 25 years late, so the colours are illustrative. |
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

- **Open ground.** A person stands where every point of the body and its load, with 0.15 m to spare, lies on the edition's land and outside its walls. From 1500 to Today the land is the edition's water as the boats read it and the walls are the edition's own in the baked z16 tiles. In c. 1200 and c. 1346 they are the early lagoon's working water, the canals and the medieval block groups. Before 1200 they are the lagoon's working water, the dated sites and the houses and landings of the conjectural settlement.
- **Bridges and wellheads.** A person keeps 3 m clear of the line of every bridge of the pinned modern map, so no one stands on a bridge's steps, and stands outside the step of every wellhead.
- **Anchors.** Each anchor takes the working number of people on average: a seeded share of one more person, between the low and high values. Around a wellhead people stand just beyond its step, half facing it and half walking away. At a site they stand within its radius, starting from its centre. In a garden or pen they stand wholly inside the plot.
- **Each other.** Two people keep their reaches and 0.15 m apart.

[`test/people.test.js`](../../../test/people.test.js) re-checks every shipped person against the edition's open ground, every count against the record, every date against the edition's year and every grade against its sources. Re-run the script whenever an edition's ground, walls or wellheads change.

## Drawing

[`src/figure-forms.js`](../../../src/figure-forms.js) builds a low figure in metres for each pose. [`src/people.js`](../../../src/people.js) draws one instanced mesh for each kind of work, on the city's street level from 1500 and on the relief before 1200. Before 1500 the people stand at the working water only, as the boats do, and the people of the settlement's gardens and pens go with its houses when they are switched off. In the inspection modes each person takes the colour of its grade for the inspected attribute. Selecting a person opens its record.

## Editions

### 1500

Water carriers stand at the 15 wellheads the woodcut shows ([wellheads](campo-fixtures-1500.md)), porters on the Riva del Vin, where the Dogana da Terra stood, the Riva del Ferro and the Riva de l'Ogio, and sellers in the Erbaria and the Pescaria. The porters' guilds of the Fondaco dei Tedeschi and the Dogana da Terra date from 1413 and 1414 ([Veneziamuseo](https://www.veneziamuseo.it/TERRA/San_Polo/Zuane/zuane_sp_bastazi_tera_arte.htm)), the Erbaria from the thirteenth century and the Pescaria from 1332 ([Venicewiki](https://venicewiki.org/wiki/Rialto_Mercato)). The bigolanti carried water from the public wells ([Manente, after Gentilcore](https://reflectionsofvenice.substack.com/p/venice-in-water-yet-without-water)). Working dress follows Vecellio's Venetian plates of 1590 ([1598 edition](https://archive.org/details/habitiantichietm00vece)), 90 years later.

## Limits

- No series measures the stature of Venetians at any date. The heights come from central Italy before 1500 and from Italian conscripts after 1854.
- Most positions are C. A rule places people at an anchor a source dates, not where any one person stood.
- The counts are a working sample, not a census. The numbers at each anchor are chosen to read as work in progress, and the reader says so.
- Dress and colours are illustrative everywhere. No colour source of working dress has been read for any edition.
- Work done indoors, such as weaving, glassmaking and the Arsenale's yards, and work on the water are left out.
