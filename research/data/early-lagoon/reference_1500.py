"""Schematic additions and replacements for the 1500 lagoon comparison."""

REFERENCE_REPLACEMENTS = {"san-nicolo-inlet"}

REFERENCE_LANDFORMS = [
    ("woodcut-city", "Venice urban ground", "Suolo urbano di Venezia", "woodcut1500 sabbadino1557", 1.15, [
        (12.309,45.441),(12.317,45.445),(12.328,45.449),(12.338,45.449),(12.346,45.446),
        (12.354,45.442),(12.361,45.441),(12.364,45.437),(12.361,45.434),(12.354,45.432),
        (12.348,45.433),(12.342,45.431),(12.337,45.429),(12.327,45.428),(12.320,45.429),
        (12.314,45.432),(12.310,45.437),
    ]),
    ("woodcut-giudecca", "Giudecca", "Giudecca", "woodcut1500 sabbadino1557", 1.05, [
        (12.313,45.425),(12.318,45.4232),(12.327,45.4217),(12.335,45.4217),(12.340,45.4232),
        (12.339,45.4253),(12.330,45.4262),(12.324,45.4258),(12.318,45.4266),(12.314,45.427),
    ]),
    ("woodcut-san-giorgio", "San Giorgio Maggiore", "San Giorgio Maggiore", "woodcut1500 sabbadino1557", 1.1, [
        (12.3422,45.428),(12.3434,45.4268),(12.3456,45.427),(12.3463,45.4285),
        (12.3449,45.4297),(12.3432,45.4295),
    ]),
    ("woodcut-arsenale", "Arsenale basins", "Darsene dell’Arsenale", "woodcut1500 sabbadino1557", -1.34, [
        (12.3502,45.4344),(12.3536,45.4339),(12.3546,45.4355),(12.3576,45.4351),
        (12.3585,45.4378),(12.3548,45.4389),(12.3516,45.4379),
    ]),
    ("san-nicolo-southern-bend", "San Nicolò southern approach", "Accesso meridionale a San Nicolò",
     "zendrini-ports sabbadino1556 works", -1.28, [
        (12.374,45.441),(12.384,45.4445),(12.399,45.4425),(12.416,45.442),(12.419,45.436),
        (12.412,45.426),(12.400,45.416),(12.392,45.417),(12.404,45.428),(12.407,45.436),
        (12.393,45.439),(12.382,45.438),
    ]),
    # After the reopening the Garzina separated the currents. Show the turn away from
    # San Nicolò without assigning a footprint or a length to the works.
    ("sant-erasmo-port", "Reopened Sant’Erasmo inlet", "Bocca riaperta di Sant’Erasmo",
     "zendrini-ports sabbadino1556 works", -1.2, [
        (12.3805,45.4590),(12.3833,45.4558),(12.38515,45.4533),(12.38855,45.4490),(12.3930,45.44435),
        (12.3990,45.44375),(12.4035,45.4455),(12.4030,45.44665),(12.3985,45.44495),
        (12.3942,45.4452),(12.3900,45.4495),(12.3866,45.4538),(12.3840,45.4570),
    ]),
    # CARG 128, pp. 99 and 103: the north-eastern lagoon drained to the sea by its own mouth until
    # the 16th century. The cell crosses the barrier and overlaps the sea. Line, width and depth are
    # conjectural; the bed only has to stay in the channel class at the low level.
    ("lio-maggiore-inlet-reference", "Lio Maggiore outlet vicinity", "Area della bocca di Lio Maggiore",
     "carg-128 sabbadino1556 works", -0.8, [
        (12.489,45.499),(12.496,45.498),(12.501,45.489),(12.505,45.481),(12.5058,45.4752),
        (12.4998,45.4728),(12.498,45.481),(12.495,45.488),(12.491,45.492),
    ]),
]

REFERENCE_CHANNELS = [
    ("grand-canal-1500", "Grand Canal", "Canal Grande", "woodcut1500 sabbadino1557", "1500", 62, [
        (12.309,45.443),(12.319,45.4413),(12.324,45.441),(12.327,45.442),(12.3311,45.4412),
        (12.33594,45.43805),(12.3341,45.4364),(12.330,45.4359),(12.329,45.4331),
        (12.3332,45.4315),(12.3388,45.4317),(12.343,45.4303),
    ]),
    ("giudecca-channel-1500", "Giudecca Canal", "Canale della Giudecca", "woodcut1500 sabbadino1557", "1500", 180, [
        (12.309,45.428),(12.319,45.4276),(12.332,45.4276),(12.339,45.4274),(12.344,45.4308),
        (12.353,45.4311),(12.363,45.4329),
    ]),
    ("arsenale-entrance-1500", "Arsenale entrance channel", "Canale d’accesso all’Arsenale",
     "woodcut1500 sabbadino1557", "1500", 30, [
        (12.349,45.4313),(12.3499,45.4331),(12.3505,45.4347),(12.352,45.435),
    ]),
    ("brenta-corbola-1500", "Brenta via Corbola toward Malamocco", "Brenta per la Corbola verso Malamocco",
     "rivers sabbadino1546", "1500", 330, [
        (12.24,45.394),(12.249,45.387),(12.26,45.382),(12.276,45.381),(12.298,45.378),
        (12.304,45.366),(12.303,45.350),(12.300,45.336),
    ]),
    ("fossetta-1500", "Fossetta northern connector", "Collegamento settentrionale della Fossetta",
     "rivers", "1500", 105, [
        (12.423,45.542),(12.436,45.552),(12.451,45.554),(12.472,45.557),(12.496,45.559),(12.508,45.56),
    ]),
]
