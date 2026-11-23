"""Authoring inputs. Coordinates are schematic WGS84 polygon vertices."""

BOUNDS = (12.24, 45.33, 12.52, 45.56)
LEVELS = {
    "421": (-2.2, -1.8, -1.3),
    "c540": (-2.0, -1.7, -1.1),
    "c700": (-1.7, -1.5, -0.9),
    "c840": (-1.6, -1.35, -0.8),
    "c1200": (-1.1, -0.95, -0.6),
    "c1346": (-1.1, -0.8, -0.5),
}

# Lower-priority zones are clipped where later entries overlap.
# Elevations are proxies above each edition's working water level.
# A tuple gives one elevation per edition, in chronological order.
LAND_FORMS = [
    ("lagoon", "Lagoon basin", "Bacino lagunare", "basins", -1.6, [
        (12.24,45.33),(12.52,45.33),(12.52,45.56),(12.24,45.56),
    ]),
    ("western-flats", "Western tidal flats", "Piane di marea occidentali", "basins rivers", (-.22,-.35,-.43,-.39,-.24,-.26), [
        (12.24,45.36),(12.266,45.372),(12.296,45.404),(12.32,45.42),(12.34,45.416),
        (12.36,45.445),(12.375,45.47),(12.411,45.481),(12.454,45.472),(12.475,45.47),
        (12.506,45.475),(12.52,45.51),(12.52,45.56),(12.24,45.56),
    ]),
    ("landward-marsh", "Landward wetland margin", "Margine umido di gronda", "north2017 north1983 rivers",
     (.42,.04,-.16,-.04,.13,.20), [
        (12.24,45.40),(12.265,45.416),(12.281,45.435),(12.301,45.456),(12.329,45.471),
        (12.354,45.475),(12.375,45.492),(12.399,45.502),(12.424,45.505),(12.457,45.514),
        (12.487,45.51),(12.52,45.516),(12.52,45.56),(12.24,45.56),
    ]),
    ("mainland", "Mainland rise", "Rialzo di terraferma", "rivers altinum", 1.8, [
        (12.24,45.437),(12.255,45.449),(12.272,45.466),(12.296,45.47),(12.329,45.485),
        (12.353,45.487),(12.38,45.507),(12.407,45.516),(12.403,45.528),(12.422,45.537),
        (12.461,45.535),(12.483,45.542),(12.52,45.544),(12.52,45.56),(12.24,45.56),
    ]),
    ("altinum", "Altinum rise", "Rialzo di Altino", "altinum north2017", 1.5, [
        (12.381,45.538),(12.382,45.528),(12.395,45.526),(12.405,45.533),(12.407,45.544),
        (12.393,45.547),
    ]),
    ("torcello-delta", "Torcello and Sile delta", "Delta del Sile e di Torcello", "north2017 north1983 rivers", (-.19,-.13,.02,.19,.32,.38), [
        (12.381,45.52),(12.397,45.512),(12.409,45.499),(12.431,45.491),(12.445,45.493),
        (12.445,45.507),(12.438,45.516),(12.416,45.528),(12.403,45.527),
    ]),
    ("ammiana", "Ammiana low islands", "Isole basse di Ammiana", "ammiana north2017", (-.25,-.14,.09,.24,.64,.42), [
        (12.426,45.513),(12.434,45.506),(12.443,45.507),(12.452,45.512),(12.447,45.518),(12.436,45.519),
    ]),
    ("costanziaco", "Costanziaco low islands", "Isole basse di Costanziaco", "costanziaco north2017", (-.32,-.22,.12,.27,.62,.36), [
        (12.416,45.509),(12.421,45.504),(12.430,45.505),(12.432,45.512),(12.424,45.515),
    ]),
    ("northern-margin", "Lio Piccolo and Lio Maggiore margin", "Margine di Lio Piccolo e Lio Maggiore", "north2025 north2017 north1983", (.37,.04,-.09,.03,.22,.36), [
        (12.457,45.498),(12.463,45.489),(12.485,45.494),(12.499,45.506),(12.52,45.511),
        (12.52,45.535),(12.505,45.533),(12.491,45.522),(12.473,45.522),
    ]),
    ("sant-erasmo", "Sant’Erasmo barrier", "Cordone di Sant’Erasmo", "basins north2025 works", (.67,.62,.61,.72,.94,.90), [
        (12.395,45.448),(12.410,45.453),(12.422,45.462),(12.441,45.475),(12.460,45.484),
        (12.466,45.477),(12.446,45.466),(12.424,45.454),(12.409,45.445),
    ]),
    ("east-barrier", "Eastern barrier", "Cordone litoraneo orientale", "basins north2017", 1.25, [
        (12.469,45.473),(12.480,45.481),(12.501,45.490),(12.52,45.497),(12.52,45.482),
        (12.498,45.474),(12.479,45.468),
    ]),
    ("treporti-flats", "Treporti shoals", "Bassifondi di Treporti", "north2025 north2017", -.30, [
        (12.462,45.485),(12.478,45.478),(12.495,45.482),(12.503,45.490),(12.490,45.500),(12.475,45.502),
    ]),
    ("lido-barrier", "Lido barrier", "Cordone litoraneo del Lido", "basins works", 1.45, [
        (12.30,45.33),(12.327,45.358),(12.345,45.386),(12.360,45.406),(12.380,45.426),
        (12.405,45.443),(12.418,45.436),(12.391,45.419),(12.372,45.4),(12.356,45.38),
        (12.341,45.354),(12.319,45.33),
    ]),
    ("malamocco-inlet", "Malamocco tidal opening", "Bocca di marea di Malamocco", "basins works", -1.25, [
        (12.318,45.367),(12.332,45.372),(12.352,45.365),(12.355,45.359),(12.335,45.364),(12.322,45.361),
    ]),
    ("san-nicolo-inlet", "San Nicolò tidal opening", "Bocca di marea di San Nicolò", "basins works", -1.3, [
        (12.374,45.441),(12.379,45.450),(12.399,45.444),(12.426,45.442),(12.43,45.434),
        (12.405,45.435),(12.389,45.438),
    ]),
    ("sant-erasmo-inlet", "Sant’Erasmo tidal opening", "Bocca di marea di Sant’Erasmo", "basins works", -1.2, [
        (12.421,45.482),(12.437,45.484),(12.462,45.478),(12.482,45.468),(12.475,45.461),
        (12.453,45.471),(12.435,45.477),(12.423,45.476),
    ]),
    ("murano-flats", "Murano low islands", "Isole basse di Murano", "central2017 basins", (-.29,-.14,.16,.33,.67,.81), [
        (12.342,45.452),(12.349,45.447),(12.358,45.449),(12.363,45.456),(12.359,45.462),
        (12.348,45.464),(12.343,45.46),
    ]),
    ("rivoalto-flats", "Rivoalto tidal flats", "Piane di marea di Rivoalto", "central1999 central2017 cassiodorus", (-.21,-.12,.04,.13,.38,.45), [
        (12.305,45.444),(12.309,45.432),(12.322,45.427),(12.341,45.427),(12.353,45.432),
        (12.366,45.432),(12.37,45.442),(12.357,45.449),(12.338,45.451),(12.321,45.451),
    ]),
    ("rivoalto-north", "Northern Rivoalto islands", "Isole settentrionali di Rivoalto", "central2017 central1999", (.14,.27,.58,.81,1.05,1.2), [
        (12.314,45.441),(12.325,45.440),(12.3305,45.4384),(12.336,45.439),(12.342,45.441),
        (12.342,45.446),(12.329,45.448),(12.320,45.446),
    ]),
    ("rivoalto-south", "Southern Rivoalto islands", "Isole meridionali di Rivoalto", "central2017 central1999", (.13,.18,.51,.76,1.02,1.15), [
        (12.329,45.435),(12.331,45.431),(12.341,45.431),(12.349,45.434),(12.345,45.438),
        (12.337,45.436),(12.334,45.437),
    ]),
    ("dorsoduro-flats", "Dorsoduro shore", "Riva di Dorsoduro", "central2017 central1999", (-.34,-.28,-.22,-.16,.39,.64), [
        (12.308,45.434),(12.315,45.425),(12.328,45.425),(12.34,45.428),(12.34,45.431),
        (12.322,45.434),
    ]),
    ("olivolo", "Olivolo low island", "Isola bassa di Olivolo", "central2017 central1999", (.19,.28,.75,.87,1.13,1.25), [
        (12.350,45.438),(12.353,45.433),(12.359,45.434),(12.364,45.437),(12.361,45.441),(12.355,45.442),
    ]),
]

# Widths are full widths in metres. River paths reflect approximate entry
# directions rather than surveyed historical courses.
CHANNELS = [
    ("rivoalto-channel", "Rivoalto tidal channel", "Canale di marea di Rivoalto", "central2017 palaeochannels", "421 c540 c700 c840 c1200 c1346",
     115, [(12.307,45.443),(12.318,45.439),(12.328,45.44),(12.33594,45.43805),
           (12.331,45.435),(12.334,45.433),(12.344,45.43),(12.359,45.429)]),
    ("olivolo-channel", "Olivolo tidal channel", "Canale di marea di Olivolo", "central2017 palaeochannels", "421 c540 c700 c840 c1200 c1346",
     215, [(12.347,45.450),(12.346,45.443),(12.350,45.436),(12.359,45.43),(12.376,45.44)]),
    ("piave-vecchia", "Piave Vecchia inflow", "Immissione della Piave Vecchia", "rivers north2017", "c540 c700 c840",
     370, [(12.508,45.56),(12.504,45.545),(12.494,45.534),(12.489,45.515),(12.474,45.507),(12.454,45.50)]),
    ("sile-inflow", "Sile inflow", "Immissione del Sile", "rivers north2017", "421 c540 c700 c840 c1200 c1346",
     290, [(12.424,45.545),(12.418,45.531),(12.417,45.520),(12.423,45.512),(12.429,45.503),(12.436,45.491)]),
    ("brenta-sant-ilario", "Brenta at Sant’Ilario and Fusina", "Brenta presso Sant’Ilario e Fusina", "works rivers", "c1200",
     420, [(12.24,45.435),(12.248,45.426),(12.254,45.417),(12.266,45.413),(12.28,45.418),(12.297,45.419)]),
    ("brenta-southern", "Redirected Brenta inflow", "Immissione della Brenta deviata", "works rivers", "c1346",
     400, [(12.24,45.434),(12.249,45.422),(12.25,45.409),(12.247,45.394),(12.253,45.38),(12.265,45.37)]),
    ("torcello-channel", "Torcello tidal channel", "Canale di marea di Torcello", "north2017 north1983", "421 c540 c700 c840 c1200 c1346",
     190, [(12.445,45.492),(12.44,45.487),(12.435,45.484),(12.424,45.482),(12.414,45.474)]),
]
