"""Authoring inputs. Coordinates are schematic WGS84 polygon vertices."""

import json
import math
from pathlib import Path

BOUNDS = (12.24, 45.33, 12.52, 45.56)
# scripts/early-sea-levels.mjs derives the seven early editions from the
# index-point ledger. The 1500 reference keeps its back-calculated range.
DERIVED_LEVELS = json.loads(Path(__file__).with_name("sea-levels.json").read_text(encoding="utf-8"))["editions"]
LEVELS = {
    **{era: (level["low"], level["working"], level["high"]) for era, level in DERIVED_LEVELS.items()},
    "1500": (-0.8, -0.65, -0.45),
}

# The natural channels and salt marshes of the 2002 bathymetry (bathymetry.py). The editions before 900
# and from c. 1000 to c. 1160 lay both under their landforms; c. 1200, c. 1346 and 1500 take the channels only (BASIN_FLATS).
BATHYMETRY = json.loads(Path(__file__).with_name("bathymetry-2002.json").read_text(encoding="utf-8"))

# The Rivoalto islands and channels before 900, drawn on the pattern of Ammerman's island map (archipelago.py).
ARCHIPELAGO = json.loads(Path(__file__).with_name("rivoalto-archipelago.json").read_text(encoding="utf-8"))
# What c. 1000 adds to them: made ground, lakes, closed water and a narrower Grand Canal (archipelago_c1000.py).
ARCHIPELAGO_C1000 = json.loads(Path(__file__).with_name("rivoalto-archipelago-c1000.json").read_text(encoding="utf-8"))
# What c. 1100 adds to c. 1000: made ground round the churches of c. 1100 (archipelago_c1000.py).
# What c. 1050 adds to c. 1000: made ground round the 21 churches of c. 1050 (archipelago_c1000.py).
ARCHIPELAGO_C1050 = json.loads(Path(__file__).with_name("rivoalto-archipelago-c1050.json").read_text(encoding="utf-8"))
ARCHIPELAGO_C1100 = json.loads(Path(__file__).with_name("rivoalto-archipelago-c1100.json").read_text(encoding="utf-8"))
# What c. 1120 changes in c. 1100: made ground round the churches new at c. 1120, and the salt pans of 1106 in Castello in
# place of those of the Luprio margin (archipelago_c1000.py).
ARCHIPELAGO_C1120 = json.loads(Path(__file__).with_name("rivoalto-archipelago-c1120.json").read_text(encoding="utf-8"))
# What c. 1160 adds to c. 1120: made ground round the churches new at c. 1160 (archipelago_c1000.py).
ARCHIPELAGO_C1160 = json.loads(Path(__file__).with_name("rivoalto-archipelago-c1160.json").read_text(encoding="utf-8"))

MEDIEVAL_PACKET = json.loads(
    (Path(__file__).resolve().parents[1] / "early-medieval.json").read_text(encoding="utf-8")
)
MEDIEVAL_SURFACES = {
    feature["properties"]["id"]: feature["geometry"]["coordinates"]
    for feature in MEDIEVAL_PACKET["features"]
    if feature["properties"]["kind"] in {"land", "marsh", "water"}
}

TORCELLO_EXCAVATION_VICINITY = [
    (12.4189,45.49842),(12.41922,45.49834),(12.41961,45.49842),
    (12.41969,45.49862),(12.4193,45.49876),(12.41891,45.49865),
]

METRES_PER_DEGREE = math.pi * 6371008.8 / 180
METRES_PER_LONGITUDE = METRES_PER_DEGREE * math.cos(math.radians(45.445))


def patch(centre, hectares, aspect, bearing, count=48):
    """A closed ring round an ellipse of this area, `aspect` times as long as it is wide, its long axis
    `bearing` degrees east of north. The ground patches below are drawn this way: the evidence fixes where
    they lie (C), and their outline and area are schematic (D)."""
    radius = math.sqrt(hectares * 10_000 / math.pi)
    along, across = radius * math.sqrt(aspect), radius / math.sqrt(aspect)
    turn = math.radians(bearing)
    ring = []
    for k in range(count):
        t = 2 * math.pi * k / count
        a, b = along * math.cos(t), across * math.sin(t)
        east, north = a * math.sin(turn) + b * math.cos(turn), a * math.cos(turn) - b * math.sin(turn)
        ring.append((round(centre[0] + east / METRES_PER_LONGITUDE, 6), round(centre[1] + north / METRES_PER_DEGREE, 6)))
    return ring + ring[:1]


# Ground that dated burials, churches and excavations put where the regional proxies leave water before 900.
# A landform whose outline is a dict gives each edition its own list of rings, unioned and not smoothed.
# - The c. 840 palace and first San Marco on the basin, on canals filled in 650–770 (Ammerman et al. 2017).
DUCAL_GROUND = [
    (12.33914,45.43351),(12.34010,45.43328),(12.34113,45.43351),(12.34123,45.43401),
    (12.34069,45.43489),(12.33995,45.43503),(12.33927,45.43481),(12.33917,45.43419),
]
# - San Geminiano: walls and about ten burials of the 7th–8th century on the north side of the later Piazza,
#   round the nucleus locator of early-settlement.json, for its 5–15 households on 1–2 ha. Its long axis
#   follows the edge of the c. 840 tidal basin, which it keeps about 25 m clear of. From c. 1000
#   the inferred course of the rio Batario cuts the eastern edge of this patch.
SAN_GEMINIANO_GROUND = patch((12.3378, 45.4342), 1.4, 1.5, 28)
# - San Moisè: the 7th-century banks and pile foundations at the former Cinema San Marco, the extent the
#   settlement packet gives a reclamation patch (0.03–0.15 ha), on the long axis of its site marker.
SAN_MOISE_WORKS = patch((12.3364, 45.4333), 0.15, 1.5, 72)
# - By c. 840 the San Moisè church, whose plebanus became bishop in the 810s–820s, between the parish core and
#   the works.
SAN_MOISE_GROUND = patch((12.33628, 45.4332), 0.35, 1.5, 38)
# - Ground under the churches of c. 840 the regional proxies leave in water: San Severo (Justinian lodged
#   there before Leo V's death in December 820), at the church parcel of the 1808 cadastre; San Gregorio (two conspirators hanged near
#   it in the 820s), at its parish core; and San Servolo, whose monks lived "in loco angusto … infra
#   paludes" in 819, on the old convent ground north of the later fills. Each holds a church of 13 × 18 m with its yard.
EARLY_CHURCH_GROUND = [
    patch((12.34357, 45.43619), 0.2, 1.5, 75),
    patch((12.33396, 45.43067), 0.2, 1.5, 81),
    patch((12.3563, 45.4199), 0.25, 1.5, 90),
]
# Ground drawn at c. 1000 only.
# - The small open space in front of San Marco, stopping just west of the campanile (Lorenzoni).
#   The rio Batario lies west of it, on the way to San Geminiano. Keep all four corners of the
#   12 m base on the ground and bring the open space east to the church forecourt.
CAMPANILE_GROUND = [
    (12.33891,45.43393),(12.33919,45.43399),(12.33945,45.43424),(12.33972,45.43432),
    (12.33961,45.43469),(12.33879,45.43453),(12.33883,45.43421),
]
# - Palazzo Priuli Manfrin on the Cannaregio canal: by c. 1000 the excavated plot was emerged ground used for gardens
#   or for penning stock, with a reed surface of 893–1155 and a stake pen of 892–1152 (Rossi et al. 2023). A bank of
#   0.25 ha surrounds the pit PT02 (fig. 1). Before the reed mat only the wet brushwood surface of
#   772–977 is shown, with a small allowance for the position of the trench. Neither phase has a house.
PRIULI_MANFRIN = (12.32479, 45.44368)
PRIULI_MANFRIN_BANK = patch(PRIULI_MANFRIN, 0.25, 1.5, 135)

# The editions an elevation tuple gives values for, in its order. c. 1000, c. 1100, c. 1120 and c. 1160 have no place in the
# tuples: they stand on the pre-900 terrain and take c. 840's value. A landform drawn only from c. 1000 gives a dict instead.
TUPLE_EDITIONS = ("421", "c540", "c700", "c840", "c1200", "c1346", "1500")
ON_C840 = ("c1000", "c1050", "c1100", "c1120", "c1160")
# c. 1100 stands on the c. 1000 ground and c. 1120 on the c. 1100 ground: a landform drawn at c. 1000 keeps its height
# and outline in the editions after it unless its dict gives one of them its own, or None to leave it out.
INHERITS = {"c1050": "c1000", "c1100": "c1000", "c1120": "c1100", "c1160": "c1120"}


def edition_entry(entries, era):
    """A dict's entry for an edition, or for the nearest edition it inherits from that has one."""
    while era is not None and era not in entries:
        era = INHERITS.get(era)
    return entries.get(era) if era is not None else None


def elevation_in(elevations, era):
    """A landform's elevation in an edition: a tuple has one per edition of TUPLE_EDITIONS, the last also for any
    edition after it; a dict names its editions; a number holds in every edition. None omits the landform."""
    if isinstance(elevations, dict):
        return edition_entry(elevations, era)
    if not isinstance(elevations, tuple):
        return elevations
    index = TUPLE_EDITIONS.index("c840" if era in ON_C840 else era)
    return elevations[min(index, len(elevations) - 1)]


# Lower-priority zones are clipped where later entries overlap.
# Elevations are proxies above each edition's working water level (see elevation_in above).
# None omits the local landform in that edition.
LAND_FORMS = [
    # Before 900 the open basin between the channels is shallow tidal flat. The lagoon has deepened
    # since the 1920s (Sarretta et al. 2010), so the 2002 depths there are not used.
    # At c. 1200, c. 1346 and 1500 the value is the bed of the channels; BASIN_FLATS raises the ground between them.
    ("lagoon", "Lagoon basin", "Bacino lagunare", "basins", (-.25,-.25,-.25,-.25,-1.6,-1.6,-1.6), [
        (12.24,45.33),(12.52,45.33),(12.52,45.56),(12.24,45.56),
    ]),
    ("adriatic", "Adriatic water", "Mare Adriatico", "basins works", -3, [
        # Extend the sea under the barriers so their outer banks meet water even after smoothing.
        (12.315,45.33),(12.322,45.345),(12.327,45.355),(12.338,45.369),(12.351,45.388),
        (12.360,45.400),(12.376,45.421),(12.386,45.4297),(12.394,45.440),(12.397,45.449),
        (12.410,45.455),(12.425,45.466),(12.432,45.473),(12.457,45.475),(12.478,45.472),(12.498,45.476),
        (12.52,45.486),(12.52,45.33),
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
    ("altinum", "Altinum rise", "Rialzo di Altino", "altinum north2017", 2.45, [
        (12.3862,45.5469),(12.3918,45.5457),(12.3978,45.5453),(12.4013,45.5457),
        (12.4024,45.5484),(12.3994,45.5511),(12.3926,45.5523),(12.3865,45.5509),
    ]),
    # The Sile turned the medieval delta into fresh marsh (research/notes/early/early-lagoon.md, Rivers), so c. 1200
    # and c. 1346 sit in the marsh band at working water. 1500 keeps its earlier dry value.
    ("torcello-delta", "Torcello and Sile delta", "Delta del Sile e di Torcello", "north2017 north1983 rivers", (-.19,-.13,.02,.19,.15,.20,.38), [
        (12.381,45.52),(12.397,45.512),(12.409,45.499),(12.431,45.491),(12.445,45.493),
        (12.445,45.507),(12.438,45.516),(12.416,45.528),(12.403,45.527),
    ]),
    # Santa Cristina and the Motta dei Cunicci. Modern contacts locate the islets,
    # not the early shoreline. San Lorenzo has its own excavated ground below.
    ("ammiana", "Ammiana low islands", "Isole basse di Ammiana", "ammiana north2017 ammiana-silt cunicci",
     (-.25,-.14,.09,.24,.64,.42), {"type": "MultiPolygon", "coordinates": [
        [[(12.4560,45.5101),(12.4591,45.5096),(12.4594,45.5070),(12.4580,45.5060),
          (12.4556,45.5064),(12.4529,45.5080),(12.4493,45.5079),(12.4484,45.5083),
          (12.4485,45.5099),(12.4497,45.5110),(12.4526,45.5119),(12.4538,45.5118),(12.4560,45.5101)]],
        [[(12.4542,45.5127),(12.4549,45.5130),(12.4555,45.5129),(12.4560,45.5131),
          (12.4559,45.5135),(12.4550,45.5133),(12.4542,45.5127)]],
     ]}),
    ("costanziaco", "Sant’Ariano at Costanziaco", "Sant’Ariano a Costanziaco", "costanziaco north1983",
     (.33,.18,.34,.49,.75,.51), [
        (12.4359,45.5024),(12.4372,45.5022),(12.4389,45.5025),(12.4394,45.5034),
        (12.4384,45.5038),(12.4362,45.5036),
    ]),
    ("costanziaco-la-cura", "La Cura at Costanziaco", "La Cura a Costanziaco", "costanziaco north1983",
     (.28,.11,.27,.43,.66,.44), [
        (12.4407,45.5044),(12.4409,45.5043),(12.4422,45.5048),(12.4430,45.5055),(12.4428,45.5062),(12.4432,45.5082),
        (12.4416,45.5084),(12.4407,45.5067),
    ]),
    ("northern-margin", "Lio Piccolo and Lio Maggiore margin", "Margine di Lio Piccolo e Lio Maggiore", "north2025 north2017 north1983", (.37,.04,-.09,.03,.22,.36), [
        (12.457,45.498),(12.463,45.489),(12.485,45.494),(12.499,45.506),(12.52,45.511),
        (12.52,45.535),(12.505,45.533),(12.491,45.522),(12.473,45.522),
    ]),
    # Regione del Veneto, littoral sand (class 4 f, feature 4241). CARG 128 fig. 54 puts the
    # medieval ridge here. Its first medieval panel does not reach back to 421. Keeping one
    # outline across the interval is conjectural, especially at the two earliest dates.
    ("sant-erasmo", "Sant’Erasmo barrier", "Cordone di Sant’Erasmo", "basins north2025 works carg-128 sand-erasmo",
     (.67,.62,.61,.72,.94,.90), [
        (12.3866,45.4538),(12.3957,45.4577),(12.4060,45.4585),(12.4135,45.4632),(12.4237,45.4722),
        (12.4310,45.4726),(12.4285,45.4672),(12.4215,45.4600),(12.4134,45.4539),(12.4026,45.4482),
        (12.3942,45.4452),(12.3900,45.4495),
    ]),
    ("east-barrier", "Eastern barrier", "Cordone litoraneo orientale", "basins north2017", 1.25, [
        (12.469,45.473),(12.480,45.481),(12.501,45.490),(12.52,45.497),(12.52,45.482),
        (12.498,45.474),(12.479,45.468),
    ]),
    ("treporti-flats", "Treporti shoals", "Bassifondi di Treporti", "north2025 north2017", -.30, [
        (12.462,45.485),(12.478,45.478),(12.495,45.482),(12.503,45.490),(12.490,45.500),(12.475,45.502),
    ]),
    # The barrier's lagoon front at the San Nicolò monastery, founded in 1053–1063. It carries the
    # schematic inner shore out to the precinct and basilica ground with a nominal 15 m margin
    # (about 14 m after rounding), between two points on the barrier edge 300 m south-west and
    # 450 m north-east of its bend. The barrier below wins where they overlap, and the cell takes
    # the barrier's height.
    ("san-nicolo-shore", "Lido shore at San Nicolò", "Riva del Lido a San Nicolò",
     "basins san-nicolo-lazzaretto san-nicolo-merlo villehardouin", {"c1100": 1.45, "c1200": 1.45, "c1346": 1.45}, [
        (12.37779,45.42379),(12.37967,45.42813),(12.37977,45.42821),(12.38131,45.42867),
        (12.38414,45.42882),(12.3815,45.4255),
    ]),
    # Regional littoral sand, feature 4988, with an allowance for accretion by the modern
    # jetties. The evidence fixes neither bank. Leave room for the shore at the monastery
    # and for New Malamocco on the lagoon side, without projecting the jetties back in time.
    ("lido-barrier", "Lido barrier", "Cordone litoraneo del Lido", "basins works carg-128 sand-lido lido-growth", 1.45, [
        (12.300,45.330),(12.315,45.346),(12.327,45.358),(12.3355,45.371),(12.3364,45.375),
        (12.345,45.386),(12.360,45.406),(12.380,45.426),(12.38414,45.42882),(12.386,45.4300),
        (12.3884,45.4295),(12.3847,45.4257),(12.3805,45.4211),(12.3758,45.4156),(12.3714,45.4090),
        (12.3638,45.4000),(12.3544,45.3882),(12.3461,45.3759),(12.3410,45.3681),(12.3360,45.3617),
        (12.3307,45.3565),(12.3278,45.3514),(12.3263,45.3468),(12.3257,45.3429),(12.319,45.330),
    ]),
    # The Piovego judges in 1284 recall a port once nearer the village. The drawings
    # either side of that record do not date or measure the shift. The later gap extends
    # beyond the frame, towards San Pietro in Volta (Zendrini I, pp. 193–195).
    ("malamocco-inlet", "Conjectural Malamocco opening", "Bocca ipotetica di Malamocco",
     "basins works piovego-1284", (-1.25,-1.25,-1.25,-1.25,-1.25,None), [
        # Keep the village and the probable site of San Leonardo on the same shore.
        # Earlier editions use the same conjecture in the absence of a dated earlier line.
        (12.3060,45.3492),(12.3140,45.3490),(12.3190,45.3488),(12.3250,45.3483),(12.3320,45.3475),
        (12.3320,45.3445),(12.3240,45.3450),(12.3150,45.3448),(12.3060,45.3458),
    ]),
    ("malamocco-inlet", "Malamocco inlet south of Alberoni", "Bocca di Malamocco a sud degli Alberoni",
     "basins works piovego-1284 zendrini-ports", {"c1346": -1.25, "1500": -1.25}, [
        (12.2880,45.3345),(12.2960,45.3365),(12.3066,45.3370),(12.3100,45.3385),
        (12.3250,45.3365),(12.3340,45.3350),(12.3340,45.3300),(12.2880,45.3300),
    ]),
    # Zendrini I, pp. 32–35 and plate II. The Vignole side of the port approaches San Nicolò
    # at the southwest tip of the barrier. The 1500 comparison has its own later approach.
    ("sant-erasmo-port", "Sant’Erasmo inlet by the Vignole marshes", "Bocca di Sant’Erasmo presso le paludi delle Vignole",
     "zendrini-ports works", {"c1346": -1.2}, [
        (12.3805,45.4590),(12.3833,45.4558),(12.3853,45.4527),(12.3868,45.4495),(12.3890,45.4458),
        (12.3942,45.4452),(12.3900,45.4495),(12.3866,45.4538),(12.3840,45.4570),
    ]),
    ("san-nicolo-inlet", "San Nicolò tidal opening", "Bocca di marea di San Nicolò", "basins works", -1.3, [
        (12.374,45.441),(12.379,45.450),(12.399,45.444),(12.426,45.442),(12.43,45.434),
        (12.405,45.435),(12.389,45.438),
    ]),
    # Retain the reviewed cell ID for the conjectural northeastern break. Its identification is open.
    ("sant-erasmo-inlet", "Conjectural opening northeast of the barrier", "Bocca ipotetica a nord-est del cordone", "basins works", -1.2, [
        (12.421,45.482),(12.437,45.484),(12.462,45.478),(12.482,45.468),(12.475,45.461),
        (12.453,45.471),(12.435,45.477),(12.423,45.476),
    ]),
    ("murano-flats", "Murano low islands", "Isole basse di Murano", "central2017 basins", (-.29,-.14,.16,.33,.67,.81), [
        (12.342,45.452),(12.349,45.447),(12.358,45.449),(12.363,45.456),(12.359,45.462),
        (12.348,45.464),(12.343,45.46),
    ]),
    # Keep the shoals between the c. 840 islands below the low water plane. In c. 1200 and c. 1346
    # the flats stay below working water too: the dated built ground below carries the town.
    # 1500 keeps its earlier dry value.
    ("rivoalto-flats", "Rivoalto tidal flats", "Piane di marea di Rivoalto", "central1999 central2017 cassiodorus", (-.21,-.12,.04,-.26,-.20,-.15,.45), [
        (12.305,45.444),(12.309,45.432),(12.322,45.427),(12.341,45.427),(12.353,45.432),
        (12.366,45.432),(12.37,45.442),(12.357,45.449),(12.338,45.451),(12.321,45.451),
    ]),
    # Before 900 the archipelago's ground outside its firm ground is marsh. build.py gives the firm ground to
    # the drawn northern and southern islands and Olivolo.
    ("rivoalto-marsh-islands", "Rivoalto marsh islands", "Barene di Rivoalto", "central2017 island-map medieval-edges",
     (.12,.12,.12,.12,None,None,None), ARCHIPELAGO["islands"]),
    ("rivoalto-north", "Northern Rivoalto islands", "Isole settentrionali di Rivoalto", "central2017 central1999", (.14,.27,.58,.81,1.05,1.2), [
        (12.314,45.441),(12.325,45.440),(12.3305,45.4384),(12.336,45.439),(12.342,45.441),
        (12.342,45.446),(12.329,45.448),(12.320,45.446),
    ]),
    ("rivoalto-south", "Southern Rivoalto islands", "Isole meridionali di Rivoalto", "central2017 central1999", (.13,.18,.51,.76,1.02,1.15), [
        (12.329,45.435),(12.331,45.431),(12.341,45.431),(12.349,45.434),(12.345,45.438),
        (12.337,45.436),(12.334,45.437),
    ]),
    ("rivoalto-creeks", "Illustrative tidal channels and ponds of the Rivoalto islands", "Canali di marea e chiari schematici delle isole di Rivoalto",
     "central2017 island-map palaeochannels", (-1.35,-1.35,-1.35,-1.35,None,None,None), ARCHIPELAGO["channels"]),
    ("dorsoduro-flats", "Dorsoduro shore", "Riva di Dorsoduro", "central2017 central1999", (-.34,-.28,-.22,-.16,.39,.64), [
        (12.308,45.434),(12.315,45.425),(12.328,45.425),(12.34,45.428),(12.34,45.431),
        (12.322,45.434),
    ]),
    ("olivolo", "Olivolo low island", "Isola bassa di Olivolo", "central2017 central1999", (.19,.28,.75,.87,1.13,1.25), [
        (12.350,45.438),(12.353,45.433),(12.359,45.434),(12.364,45.437),(12.361,45.441),(12.355,45.442),
    ]),
    # At c. 1000 the made ground of 864–1000 joins the natural islands (archipelago_c1000.py), at +0.45 m: at
    # Sant'Agostin the construction surface of about 1000, probably laid for the first church, stood at −0.30 m ZMPS,
    # 0.40 m above the c. 1000 water, and the note gives +0.3 to +0.6 m.
    # It keeps off the firm ground, which stays as at c. 840. At c. 1100 the discs round the churches of c. 1100 join it,
    # and at c. 1120 those round the churches new at c. 1120.
    ("rivoalto-made-ground", "Made ground of the Rivoalto islands", "Terreni di riporto delle isole di Rivoalto",
     "island-map gelichi-2015 bortoletto-2000 bortoletto-2001 crouzet-pavan-1995", {"c1000": .45},
     {"c1000": ARCHIPELAGO_C1000["made"], "c1050": ARCHIPELAGO_C1050["made"], "c1100": ARCHIPELAGO_C1100["made"], "c1120": ARCHIPELAGO_C1120["made"],
      "c1160": ARCHIPELAGO_C1160["made"]}),
    ("rivoalto-lakes", "Lakes and ponds of the Rivoalto islands", "Laghi e stagni delle isole di Rivoalto",
     "island-map bortoletto-2001 crouzet-pavan-1995 bazzani", {"c1000": -1.35}, ARCHIPELAGO_C1000["lakes"]),
    ("san-gregorio-marsh", "San Gregorio marsh", "Palude di San Gregorio",
     "crouzet-pavan-1995 island-map", {"c1000": .12}, ARCHIPELAGO_C1000["sanGregorioMarsh"]),
    # Salt-pan complexes are closed water: diked basins held below the land at every water level. Those of the Luprio
    # margin are gone soon after 1107, and at c. 1120 one complex of 1106 lies in Castello.
    ("rivoalto-salt-pans", "Salt pans on the Luprio marsh", "Saline ai margini della palude di Luprio",
     "hocquet-saline", {"c1000": -.8, "c1120": None}, ARCHIPELAGO_C1000["saltPans"]["rivoalto"]),
    ("murano-salt-pans", "Salt pans of Murano", "Saline di Murano",
     "hocquet-saline saame-venezia-17", {"c1000": -.8}, ARCHIPELAGO_C1000["saltPans"]["murano"]),
    ("castello-salt-pans", "Salt pans between the rio dell’Arsenal and the canal of San Pietro",
     "Saline tra il rio dell’Arsenal e il canale di San Pietro",
     "hocquet-saline", {"c1120": -.8}, ARCHIPELAGO_C1120["saltPans"]["castello"]),
    # A low bank just above the land threshold at working water, marsh at high water, as the plot stood just above the
    # tides; the settlement draws gardens and a pen on it and no house.
    ("priuli-manfrin-marsh", "Brushwood at Palazzo Priuli Manfrin", "Ramaglie a Palazzo Priuli Manfrin",
     "rossi-2023", {"c840": .08}, {"c840": [patch(PRIULI_MANFRIN, 0.025, 1.25, 135)]}),
    ("priuli-manfrin-bank", "Bank at Palazzo Priuli Manfrin", "Riva di Palazzo Priuli Manfrin",
     "rossi-2023", {"c1000": .35}, {"c1000": [PRIULI_MANFRIN_BANK]}),
    # Timber houses on clay make-up of the early 8th century in Area 5000 and Area 6000, about 180 m apart,
    # and a 7th-century quay of 200–300 m put people across the island's core at c. 700 (northern-lagoon.md),
    # so from c. 700 the low island is dry at working water. Its c. 700 height, +0.27 m before, now sits just
    # above the land threshold; src/early-landscape.js adds those excavations to its sources in that edition.
    ("torcello-shore", "Torcello low island", "Isola bassa di Torcello", "north1983 torcello-excavations",
     (.03,.12,.32,.44,.52,.59), [
        (12.4161,45.4958),(12.4177,45.4954),(12.4195,45.4966),(12.4202,45.4983),
        (12.4198,45.4991),(12.4187,45.499),(12.4172,45.4977),
    ]),
    ("torcello-occupation", "Torcello occupation vicinity", "Area della frequentazione a Torcello",
     "torcello-occupation torcello-excavations north1983", (.33,None,None,None,None,None),
     TORCELLO_EXCAVATION_VICINITY),
    ("torcello-port", "Torcello settlement and port shore", "Abitato e riva portuale di Torcello",
     "torcello-excavations north1983", (None,.53,.83,.88,None,None), TORCELLO_EXCAVATION_VICINITY),
    ("torcello-cathedral-ground", "Torcello cathedral ground", "Suolo della cattedrale di Torcello",
     "north1983 torcello-excavations", (None,None,.74,.89,.98,1.05), [
        (12.41850,45.49812),(12.4189,45.49792),(12.4196,45.49798),(12.41983,45.49813),
        (12.41972,45.49841),(12.41952,45.49849),(12.41885,45.49855),(12.41855,45.49837),
    ]),
    ("san-francesco-marsh", "San Francesco del Deserto marsh island", "Isola di barena di San Francesco del Deserto",
     "north2025 sfd-banks", (.16,.17,.10,.14,.34,.48), [
        (12.4164,45.47303),(12.41682,45.47272),(12.41735,45.47307),(12.41765,45.47358),
        (12.41737,45.47399),(12.41691,45.47386),(12.41659,45.47347),
    ]),
    ("san-francesco-bank", "San Francesco del Deserto palisaded bank", "Riva con palificate di San Francesco del Deserto",
     "sfd-banks north2025", (.32,.40,None,None,None,None), [
        (12.4169,45.47373),(12.41722,45.47367),(12.41746,45.47385),(12.41732,45.47395),
        (12.41698,45.47391),
    ]),
    ("san-francesco-monastery-ground", "San Francesco del Deserto monastery ground", "Suolo del convento di San Francesco del Deserto",
     "sfd-medieval sfd-banks", (None,None,None,None,None,.82), [
        (12.41696,45.47352),(12.4172,45.47345),(12.41744,45.47357),(12.41734,45.47374),
        (12.41710,45.47374),
    ]),
    # The boundary of May 1152 names the orti by the San Lorenzo bridge. Their island
    # is Santa Cristina. Only a small dry patch faces the Motta, with no plot or bridge line.
    ("ammiana-gardens", "Garden ground at Ammiana", "Terreno degli orti di Ammiana",
     "ammiana ammiana-orti ammiana-silt", {"c1160": .35}, {"c1160": [patch((12.4580, 45.5067), .25, 1.5, 135)]}),
    ("ammiana-motta", "San Lorenzo di Ammiana", "San Lorenzo di Ammiana", "ammiana north1983",
     (.65,.29,.72,.78,.92,.87), [
        (12.46105,45.50327),(12.46143,45.50298),(12.46193,45.50311),(12.46213,45.50336),
        (12.4619,45.50366),(12.46135,45.50363),
    ]),
    # The 421 Sparesera marker sits over the regional model. The excavated
    # raised ground lacks a registered shoreline and site elevation for 421.
    ("lio-piccolo-bank", "Lio Piccolo site vicinity", "Dintorni del sito di Lio Piccolo",
     "lio-villa north2025", (None,.51,None,None,None,None), [
        (12.48258,45.49296),(12.48277,45.49288),(12.48302,45.49295),
        (12.48298,45.49318),(12.48268,45.49316),
    ]),
    # Local occupied ground and open water for the early ducal centre. The
    # cores and palace interpretation guide the setting, leaving the bank,
    # inlet and heights schematic. San Geminiano and the San Moisè works have
    # ground from c. 700; the palace and the San Moisè church join them in c. 840.
    ("san-marco-settlement-ground", "Early San Marco settlement ground", "Suolo dell’abitato di San Marco",
     "central2017 san-marco-palace-origins san-geminiano-burials ex-cinema-works",
     (None,None,.6,.9,None,None,None), {
        "c700": [SAN_GEMINIANO_GROUND, SAN_MOISE_WORKS],
        "c840": [DUCAL_GROUND, SAN_GEMINIANO_GROUND, SAN_MOISE_WORKS, SAN_MOISE_GROUND],
        "c1000": [DUCAL_GROUND, SAN_GEMINIANO_GROUND, SAN_MOISE_WORKS, SAN_MOISE_GROUND],
    }),
    ("early-church-ground", "Ground of the early churches", "Suolo delle prime chiese",
     "gelichi-ferri-moine-churches john-the-deacon saame-venezia-2 servolo-fills cadastre-1808 medieval-edges",
     (None,None,None,.6,None,None,None), {"c840": EARLY_CHURCH_GROUND, "c1000": EARLY_CHURCH_GROUND}),
    # The 1205 gift and the abbesses of 1324 and 1341 imply continuity on San Servolo.
    # Keep its earlier ground alone. Neither deed specifies the convent plan or the shore.
    ("san-servolo-ground", "Convent island of San Servolo", "Isola del monastero di San Servolo",
     "saame-venezia-2 servolo-grant servolo-gift servolo-abbesses servolo-fills", {"c1200": .60, "c1346": .60},
     {"c1200": [EARLY_CHURCH_GROUND[2]], "c1346": [EARLY_CHURCH_GROUND[2]]}),
    # From c. 1000 the inferred banks follow di Lenardo et al., fig. 1. The depth is schematic.
    ("rio-batario", "Rio Batario", "Rio Batario", "san-marco-phases cadastre-1808",
     {"c1000": -1.35}, ARCHIPELAGO_C1000["rioBatario"]),
    ("san-marco-tidal-basin", "Early San Marco tidal basin", "Bacino di marea di San Marco",
     "central2017 san-marco-palace-origins san-marco-phases", (None,None,None,-1.35,None,None,None), [
        (12.3354,45.4325),(12.3373,45.4330),(12.3383,45.43336),(12.33882,45.43404),
        (12.33922,45.4341),(12.33949,45.43381),(12.33948,45.43349),(12.34007,45.43337),
        (12.34096,45.43355),(12.3421,45.43345),(12.3452,45.43262),(12.3488,45.43232),
        (12.3511,45.43202),(12.3524,45.4295),(12.3485,45.4276),(12.3449,45.4260),
        (12.3417,45.4263),(12.3403,45.4290),(12.3395,45.4307),(12.3367,45.4317),
    ]),
    # Keep the forecourt level with the adjoining ducal ground at +0.9 m.
    ("san-marco-campanile-ground", "Early square and San Marco campanile", "Piazza antica e campanile di San Marco",
     "procuratoria-campanile lorenzoni", {"c1000": .9}, {"c1000": [CAMPANILE_GROUND]}),
    # San Giorgio in the 982 grant: the church with its building and vineyard, marsh, and the lake of a ruined ducal
    # mill (archipelago_c1000.py). The church ground stands at +0.6 m like the early churches.
    ("san-giorgio-marsh", "Marsh of San Giorgio", "Barene di San Giorgio",
     "saame-venezia-25", {"c1000": .12}, ARCHIPELAGO_C1000["sanGiorgioMarsh"]),
    ("san-giorgio-ground", "Ground of San Giorgio Maggiore", "Suolo di San Giorgio Maggiore",
     "saame-venezia-25", {"c1000": .6}, ARCHIPELAGO_C1000["sanGiorgioGround"]),
    ("san-giorgio-mill-lake", "Mill lake of San Giorgio", "Lago del mulino di San Giorgio",
     "saame-venezia-25 bazzani", {"c1000": -.8}, ARCHIPELAGO_C1000["millLakes"]),
    # The bank inspected in 1339. Use the same dry-ground proxy as the Rialto banks. The order to
    # raise it by two and a half feet gives an increment, with no absolute level for the crest.
    ("fusina-embankment", "Mainland embankment at Fusina", "Argine di gronda a Fusina",
     "zendrini-works brenta-atlas works", {"c1346": .8}, MEDIEVAL_SURFACES["medieval-fusina-embankment"][0]),
    # Reuse the principal banks and canal in the dated Rialto packet.
    ("rialto-west-bank", "Rialto market bank", "Riva del mercato di Rialto", "med-dorigo med-paolino",
     (None,None,None,None,.8,.8,None), MEDIEVAL_SURFACES["medieval-rialto-west-bank"][0]),
    ("rialto-east-bank", "Rialto east bank", "Riva orientale di Rialto", "med-dorigo med-paolino",
     (None,None,None,None,.8,.8,None), MEDIEVAL_SURFACES["medieval-rialto-east-bank"][0][0]),
    # The tidal apron replaces the regional Dorsoduro surface where it runs
    # across the west mouth or south of the dated Giudecca channel.
    ("giudecca-shoals", "Giudecca tidal flats", "Velme della Giudecca",
     "giudecca-settlement giudecca-woodcut", (None,None,None,None,-.24,-.26,None), [
        (12.308,45.4325),(12.312,45.43225),(12.317,45.431),(12.321,45.4299),
        (12.324,45.4285),(12.3313,45.427),(12.3381,45.42655),(12.342,45.42735),
        (12.342,45.425),(12.334,45.4241),(12.3282,45.4239),(12.32,45.42465),
        (12.310,45.4248),
    ]),
    ("giudecca-back-marsh", "Marsh behind Spinale", "Barena alle spalle di Spinale",
     "giudecca-settlement giudecca-woodcut", (None,None,None,None,.10,.10,None),
     MEDIEVAL_SURFACES["medieval-giudecca-back-marsh"][0]),
    ("giudecca-settled-core", "Sant’Eufemia settled ground", "Suolo dell’abitato di Sant’Eufemia",
     "giudecca-eufemia med-paolino", (None,None,None,None,.75,.75,None),
     MEDIEVAL_SURFACES["medieval-spinale-settled-core"][0]),
    ("giudecca-west-church", "Ground near Santi Biagio e Cataldo", "Suolo presso i Santi Biagio e Cataldo",
     "giudecca-cataldo giudecca-woodcut", (None,None,None,None,.75,None,None), [
        (12.31897,45.42788),(12.31925,45.42768),(12.31987,45.42769),
        (12.32013,45.42797),(12.31978,45.42816),(12.31916,45.42812),
    ]),
    ("giudecca-west-convent", "Ground of the western convent", "Suolo del convento occidentale",
     "giudecca-cataldo giudecca-woodcut", (None,None,None,None,None,.75,None),
     MEDIEVAL_SURFACES["medieval-giudecca-west-convent-ground"][0]),
    ("giudecca-back-fill", "Possible garden ground behind Spinale", "Possibili orti alle spalle di Spinale",
     "giudecca-settlement giudecca-woodcut", (None,None,None,None,None,.75,None),
     MEDIEVAL_SURFACES["medieval-giudecca-back-fill"][0]),
    ("giudecca-channel", "Giudecca Canal · rivus vicanus", "Canale della Giudecca · rivus vicanus",
     "giudecca-eufemia med-paolino", (None,None,None,None,-1.35,-1.35,None),
     MEDIEVAL_SURFACES["medieval-giudecca-channel"][0]),
    # The post-Ziani basin widens seaward of the Molo and joins the canal mouth. build.py extends it
    # to the dated edges of built ground with SAN_MARCO_BASIN_REACH.
    ("san-marco-basin", "San Marco basin", "Bacino di San Marco", "palazzo-muve san-marco-phases central2017 medieval-edges",
     (None,None,None,None,-1.35,-1.35,None), [
        (12.3387,45.43138),(12.3386,45.43225),(12.33905,45.43320),(12.33972,45.43334),
        (12.34093,45.43358),(12.34165,45.43336),(12.34245,45.43302),(12.3446,45.43279),
        (12.3475,45.43270),(12.3522,45.43190),(12.3535,45.4294),(12.3495,45.4276),
        (12.3430,45.4264),(12.3412,45.4267),(12.3401,45.4287),(12.3407,45.43066),
        (12.34022,45.43125),
    ]),
    ("medieval-grand-canal", "Grand Canal · rivus altus", "Canal Grande · rivus altus", "med-dorigo med-paolino",
     (None,None,None,None,-1.35,-1.35,None), MEDIEVAL_SURFACES["medieval-grand-canal"][0]),
]

# Before 900 the natural channels and salt marshes of the 2002 bathymetry lie beneath every
# drawn landform. They cut through the drawn regional flats and marshes, while dry ground and
# the cells of the sites stay whole. Each is one record per edition. The waterways inside the
# later city come from the dated research instead.
BATHYMETRY_ZONES = [
    ("lagoon-marshes", "Salt marshes", "Barene", "bathymetry2002 north2017", .12, "marshes"),
    ("lagoon-channels", "Lagoon channels inferred from the 2002 survey", "Canali lagunari ipotizzati dal rilievo del 2002", "bathymetry2002 basins", -1.6, "channels"),
]
# From c. 1200 through 1500 build.py splits the finished cells of the lagoon basin along the 2002 channels: the ground between
# them stands at this height, as at c. 1160, and the channels keep the basin's. No other cell moves and no salt marsh is
# added. The survey is an undated template: nothing places these channels, or this depth, in either edition (D).
BASIN_FLATS = {"c1200": -.25, "c1346": -.25, "1500": -.25}
# A piece of the split nowhere wider than this joins the class beside it: bathymetry.py simplifies the channels to 18 m
# (SIMPLIFY_M), so a narrower strip says nothing about the bed.
BASIN_MIN_WIDTH_M = 18
# The footprints of the sites before 900. Channels have moved since, as at Sparesera, where the
# 2002 channel runs over the excavated ground, so the derived channels keep clear of them.
SITES_BEFORE_900 = [
    feature["geometry"]
    for packet in ("early-north", "early-rivoalto", "early-ducal")
    for feature in json.loads((Path(__file__).resolve().parents[1] / f"{packet}.json").read_text(encoding="utf-8"))["features"]
    if feature["properties"]["kind"] != "water" and {"421", "c540", "c700", "c840"} & set(feature["properties"]["eras"])
]
CUT_BY_CHANNELS = {
    "western-flats", "landward-marsh", "torcello-delta", "northern-margin", "treporti-flats", "murano-flats",
    "rivoalto-flats", "dorsoduro-flats",
}

# The basin's reach to the dated edges of built ground, which follow the 1500 waterfront. One ring runs
# from the Molo along the San Marco shore to the Grand Canal mouth, round the Dogana and along the Zattere
# to where the dated Giudecca Canal meets the shore. The other lies off the Riva degli Schiavoni from the
# Ponte della Paglia to Ca' di Dio, east of the palace frontage. On the San Marco shore and the Riva each
# ring reaches about 20 m inland, and build.py removes the edges and the dated Giudecca Canal from it, so
# the edges set the waterfront. On the Dorsoduro side the ring follows the 1500 shore facing the basin and
# the Giudecca Canal about 2 m out, since the c. 1200 edge leaves the Dogana point and the Saloni outside
# the built ground. The Grand Canal side of the Salute and the Dogana keeps its proxy.
SAN_MARCO_BASIN_REACH = [
    [
        (12.33340,45.43125),(12.33720,45.43125),(12.33724,45.43104),(12.33692,45.43101),(12.33712,45.43099),
        (12.33713,45.43097),(12.33713,45.43093),(12.33580,45.43030),(12.33561,45.43004),(12.33452,45.42917),
        (12.33409,45.42894),(12.33299,45.42851),(12.33291,45.42851),(12.33284,45.42847),(12.33253,45.42841),
        (12.33199,45.42835),(12.33163,45.42835),(12.32981,45.42859),(12.32883,45.42883),(12.32875,45.42887),
        (12.32868,45.42886),(12.32767,45.42911),(12.32725,45.42917),(12.32696,45.42924),(12.32689,45.42928),
        (12.32629,45.42941),(12.32620,45.42939),(12.32574,45.42951),(12.32570,45.42963),(12.32562,45.42969),
        (12.32557,45.42968),(12.32540,45.42963),(12.32362,45.43007),(12.32352,45.43004),(12.32230,45.43015),
        (12.32206,45.43021),(12.32203,45.43024),(12.32208,45.43038),(12.32204,45.43047),(12.32168,45.43058),
        (12.32052,45.43078),(12.32044,45.43076),(12.32038,45.43068),(12.32124,45.43046),(12.32152,45.43031),
        (12.32120,45.43040),(12.32120,45.43000),(12.32400,45.42850),(12.33130,45.42700),(12.33810,45.42660),
        (12.34100,45.42720),(12.34010,45.42870),(12.34070,45.43066),(12.34022,45.43125),(12.33870,45.43138),
        (12.33860,45.43225),(12.33905,45.43320),(12.33820,45.43290),(12.33780,45.43270),(12.33620,45.43220),
        (12.33400,45.43190),(12.33340,45.43180),
    ],
    [
        (12.34120,45.43370),(12.34310,45.43395),(12.34450,45.43400),(12.34670,45.43383),(12.34780,45.43360),
        (12.34990,45.43255),(12.35000,45.43200),(12.34750,45.43260),(12.34460,45.43270),(12.34245,45.43295),
        (12.34165,45.43330),
    ],
]

# Ground inside the dated edges of built ground (research/data/period-city/medieval-edges.json)
# that the proxies above leave wet at working water. The edges take precedence, so
# build.py lays this cell over that ground, leaving the dated waterways and marshes
# of the site packet. Its schematic height is land at low and working water and
# marsh at high water.
BUILT_GROUND = ("built-ground", "Built ground of the dated edge", "Suolo edificato del limite datato",
                "medieval-edges central2017 central1999", (None,None,None,None,.38,.45,None))
EDGES = json.loads(
    (Path(__file__).resolve().parents[1] / "period-city" / "medieval-edges.json").read_text(encoding="utf-8")
)
# The site outlines each edition draws where they differ from the packet, as in src/early-sites.js.
CASTELLO_1346 = json.loads(
    (Path(__file__).resolve().parents[1] / "early-castello-c1346.json").read_text(encoding="utf-8")
)
EDITION_SITE_GEOMETRY = {
    "c1200": MEDIEVAL_PACKET["c1200SiteGeometry"],
    "c1346": {key: value["geometry"] for key, value in CASTELLO_1346["overrides"].items() if "geometry" in value},
}

# Uncertainty sector within the broad Olivolo proxy, north of the episcopal
# precinct. The mask sets the scope of this model change, rather than a bank.
CASTELLO_EAST_SECTOR = [
    (12.349,45.438), (12.3552,45.43705), (12.358,45.43645),
    (12.365,45.43635), (12.365,45.443), (12.349,45.443),
]

# The Dolce, or Dossa, between Sant'Ariano and La Cura, south to north.
DOSSA_REACH = [
    (12.43790,45.50080),(12.43834,45.50165),(12.43927,45.50274),(12.44002,45.50353),
    (12.44025,45.50394),(12.44044,45.50560),(12.44048,45.50683),(12.43985,45.50776),(12.43863,45.50907),
]

# Widths are full widths in metres. River paths reflect approximate entry
# directions. The Piave Vecchia course is east of this frame. A direct branch into the lagoon
# is disputed (CARG sheet 128, pp. 88–89, 102–103). The Brenta reaches it after the cut of 1142/43, so
# c. 1160 draws its course to the Sant'Ilario delta as c. 1200 does.
CHANNELS = [
    ("rivoalto-channel", "Rivoalto tidal channel", "Canale di marea di Rivoalto", "central2017 palaeochannels med-dorigo med-paolino", "421 c540 c700 c840 c1000 c1050 c1100 c1120 c1160",
     115, [(12.307,45.443),(12.318,45.439),(12.328,45.44),(12.33594,45.43805),
           (12.331,45.435),(12.334,45.433),(12.344,45.43),(12.359,45.429)]),
    ("olivolo-channel", "Olivolo tidal channel", "Canale di marea di Olivolo", "central2017 palaeochannels", "421 c540 c700 c840 c1000 c1050 c1100 c1120 c1160 c1200 c1346",
     215, [(12.347,45.450),(12.346,45.443),(12.350,45.436),(12.359,45.43),(12.376,45.44)]),
    # The June 1138 grant puts San Daniele across the water from the bishopric. Carry the
    # middle reach of the c. 1200 San Pietro canal back to the editions flanking that deed.
    # The 30 m width and both ends are inferred. The northern end opens onto tidal flats.
    ("san-pietro-canal", "Canal between San Daniele and San Pietro", "Canale fra San Daniele e San Pietro",
     "corner-fruttuaria med-dorigo", "c1120 c1160", 30,
     [(12.35782,45.43222),(12.35791,45.43250),(12.35835,45.43335),
      (12.35851,45.43472),(12.35778,45.43593),(12.35742,45.43618)]),
    # The piles by the Dolce attest an old bank, not its line. Follow the middle of
    # the 2002 channel between the two islands without assigning it to the Sile.
    ("dossa-channel", "Dolce channel (Dossa)", "Canale della Dolce (Dossa)", "dolce-piles north1983 bathymetry2002", "421 c540 c700 c840 c1000 c1050 c1100 c1120 c1160",
     45, DOSSA_REACH),
    # From c. 1200 the delta no longer takes the 2002 channels, so the same cut follows their southern bend to the Sile
    # inflow (D). It stops there, short of the Sant'Antonio canal towards Burano, which seems at least partly artificial
    # (Favero and Serandrei Barbero 1983, p. 96).
    ("dossa-channel", "Dolce channel (Dossa)", "Canale della Dolce (Dossa)", "dolce-piles north1983 bathymetry2002", "c1200 c1346 1500",
     45, [(12.43276,45.49891),(12.43350,45.49871),(12.43593,45.49853),(12.43839,45.49756),(12.43943,45.49790),
          (12.43934,45.49850),(12.43788,45.49977), *DOSSA_REACH]),
    ("sile-inflow", "Sile inflow", "Immissione del Sile", "rivers north2017 carg-128", "421 c540 c700 c840 c1000 c1050 c1100 c1120 c1160 c1200 c1346 1500",
     290, [(12.424,45.545),(12.418,45.531),(12.417,45.520),(12.423,45.512),(12.429,45.503),(12.436,45.491)]),
    ("brenta-sant-ilario", "Brenta at Sant’Ilario and Fusina", "Brenta presso Sant’Ilario e Fusina", "works rivers", "c1160 c1200",
     420, [(12.24,45.435),(12.248,45.426),(12.254,45.417),(12.266,45.413),(12.28,45.418),(12.297,45.419)]),
    # The cut follows the west side of the bank to Volpego, opposite San Marco in Boccalama.
    ("brenta-southern", "Brenta outlet at Volpego", "Foce del Brenta a Volpego", "rivers brenta-atlas zendrini-works works", "c1346",
     400, [(12.24,45.434),(12.249,45.422),(12.25,45.409),(12.247,45.399),(12.249,45.395),(12.254,45.391),(12.2633,45.3892)]),
    ("torcello-channel", "Torcello tidal channel", "Canale di marea di Torcello", "north2017 north1983", "421 c540 c700 c840 c1000 c1050 c1100 c1120 c1160 c1200 c1346 1500",
     190, [(12.445,45.492),(12.44,45.487),(12.435,45.484),(12.424,45.482),(12.414,45.474)]),
]
