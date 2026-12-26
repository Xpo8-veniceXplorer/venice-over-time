"""Draw the Rivoalto islands at c. 1000 on the c. 840 archipelago of archipelago.py.

research/notes/early/pre1000/island-geography.md (sections 4, 6 and 8), land-and-water-use.md and synthesis.md set
what changed by c. 1000. Run from the repository root after archipelago.py:

    uv run --with 'shapely==2.1.2' python -B research/data/early-lagoon/archipelago_c1000.py

1. Natural ground. The firm ground and marsh islands of c. 840, unchanged: the note keeps the natural ground of
   c. 840, and the water rises only 7 cm between the editions. Two marsh islands join them: the palude of San
   Gregorio and the marsh of San Giorgio, which the 982 grant names.
2. Made ground, Ammerman's soil won by fill. A patch round each place the research adds at c. 1000 (the eastern
   reclamations licensed in 864–887, the Rialto Nova island round San Giovanni Elemosinario, the upper bend at
   San Cassiano and Santa Maria Mater Domini, Luprio round San Giacomo dall'Orio, the join from San Marco to the
   Rialto rise, and the churches of San Silvestro and San Samuele), Pietro Tribuno's civitas strip from the ducal
   castle to Santa Maria Zobenigo, and eastern Dorsoduro along the Giudecca canal. Each patch is an ellipse with a
   seeded wobble, as in archipelago.py. The made ground keeps off the firm ground, the lakes, the canal and the
   places where the research puts no houses before 1000 (NEVER).
3. Grand Canal. The centre line of c. 840 at narrower widths, within the note's 50–90 m north of Rialto and
   90–130 m south. The strip each bank gains is made ground where it adjoins the islands.
4. Lakes and ponds. The lakes of c. 840, the Badoer, Luprio and Frari waters grown into the marsh and made ground
   round them, the piscina Poncianica added, and seeded ponds in the marsh, each kept a rim off the firm ground and the
   Olivolo channel. The fill round San Silvestro takes the church out of its piscina.
   The rio Batario runs between San Geminiano and the small square on its reconstructed axis, from the basin into the
   Rio del Cappello (rioBatario). No made ground of c. 1000 to c. 1160 enters it, and the ground on both banks closes the
   wider gap of c. 840. landforms.py must lay rioBatario above the San Geminiano ground, which otherwise covers it.
5. Creeks. Those of c. 840 stay in rivoalto-archipelago.json; the made ground and lakes cover the ones they fill.
6. Closed water (land-and-water-use.md). One salt-pan complex at the edge of the Rialto group, on the Luprio margin,
   three at Murano, and the mill lake of San Giorgio. Each complex is a rectangle of the area of an older, cramped
   complex; its position is a choice among the zones the note gives.

The random wobble comes from SEED, so two runs give the same file. The c. 840 file is not changed.

c. 1100 (builtGround.c1100 in research/data/early-1000-1100.json) keeps all of this and adds, in
rivoalto-archipelago-c1100.json, a disc of made ground round each church the packet marks yes, yes-c or probable at
c. 1100, centred on the parish core of research/data/period-city/medieval-edges.json or on the packet's locator. A
disc fills only the marsh of the archipelago: it keeps off the firm ground, the lakes, the canal, the San Gregorio
marsh and the places where the packet puts no house at either date (ABSENT_AT_BOTH), and it fills no open water, so
a disc at San Giorgio, Murano or the Lido adds nothing. The c. 1000 file is not changed.
The six neighbourhoods on the flats attested with houses in the April 1106 fire are a separate inference for c. 1100.
Their locators lie on tidal flats. Limit their ground to the later town and keep the surveyed and modelled channels open.

c. 1050 (builtGround.c1050 in research/data/early-1050.json) keeps the c. 1000 ground and writes
rivoalto-archipelago-c1050.json: a disc of 60 m round each of the packet's 22 churches, on the centre of its c. 1100 disc,
filling only the archipelago's marsh, clear of the eight zones without houses that hold at c. 1050. The c. 1000 file is
not changed.

c. 1120 (builtGround.c1120 in research/data/early-1120.json) keeps the c. 1100 ground and writes
rivoalto-archipelago-c1120.json: 52 church discs on the packet's locators. Five are new. Together with
15 sites already inferred at c. 1100 they can fill marsh and tidal flats inside the later town (laterTown).
They avoid the survey channels and fill nothing at Murano or San Servolo. The Luprio salt pans are gone, and one complex of 1106 lies between the rio
dell'Arsenal and the canal of San Pietro. The c. 1000 and c. 1100 files are not changed.

c. 1160 (builtGround.c1160 in research/data/early-1160.json) keeps the c. 1120 ground and writes
rivoalto-archipelago-c1160.json: a disc round each of the 61 churches the packet selects, centred on the packet's
locator. The 52 discs of c. 1120 add nothing new; the nine new discs fill as the discs new at c. 1120 do, keeping off the
same ground and the Castello salt pans of 1106. The c. 1000, c. 1100 and c. 1120 files are not changed.
"""

import json
import math
import random
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon, shape
from shapely.ops import unary_union

from archipelago import (
    DATA, LAKE_RIM, MIN_ISLAND_M2, SIMPLIFY_M, WOBBLE, bearing_along, blob, chaikin, clean, draw, grand_canal, later_town, metres,
    multipolygon, parts, point,
)

OUTPUT = Path(__file__).with_name("rivoalto-archipelago-c1000.json")
OUTPUT_C1050 = Path(__file__).with_name("rivoalto-archipelago-c1050.json")
OUTPUT_C1100 = Path(__file__).with_name("rivoalto-archipelago-c1100.json")
OUTPUT_C1120 = Path(__file__).with_name("rivoalto-archipelago-c1120.json")
OUTPUT_C1160 = Path(__file__).with_name("rivoalto-archipelago-c1160.json")
PACKET = DATA / "early-1000-1100.json"
PACKET_C1050 = DATA / "early-1050.json"
PACKET_C1120 = DATA / "early-1120.json"
PACKET_C1160 = DATA / "early-1160.json"
EDGES = DATA / "period-city" / "medieval-edges.json"
# The churches the packet locates only by the 1808 parcel of the demolished church: the parcel's centroid in the EPFL
# land register (commit 15dafe2), San Severo's way/4147 (parcel 3786) and San Boldo's way/16907 (parcel 10740).
PARCEL_LOCATORS = {"san-severo": (12.34358, 45.436197), "sant-agata-san-boldo": (12.328745, 45.439412)}
# The discs of NEVER that name the places the packet puts no house at either date (builtGround.absentAtBoth). The
# other discs of NEVER hold for c. 1000 only: San Stin, for one, had divided house plots by 1038.
ABSENT_AT_BOTH = ["north-cannaregio", "west-dorsoduro", "san-gregorio-marsh", "east-castello", "giudecca"]
BATHYMETRY = Path(__file__).with_name("bathymetry-2002.json")
SEED = 1000

# Grand Canal widths at c. 1000 at the measuring points of archipelago.py: about 10% narrower than c. 840 in the
# northern reach and 15–20% in the southern, where the banks gained most.
GRAND_CANAL_WIDTHS = [
    ("San Marcuola", (12.32868, 45.44293), 58),
    ("San Stae", (12.33064, 45.44132), 78),
    ("Ca' d'Oro", (12.33391, 45.44088), 84),
    ("Rialto bridge", (12.33593, 45.43804), 60),
    ("Sant'Angelo", (12.33239, 45.43566), 118),
    ("Ca' Foscari bend", (12.3266, 45.4345), 116),
    ("Accademia", (12.32891, 45.43166), 122),
]
# Metres. The strip a bank gains from the narrower canal is made ground within this distance of the islands.
BANK_REACH = 20

# Made ground: (place, [lon, lat], hectares, aspect, bearing in degrees east of north, or None to follow the Grand
# Canal). The positions are the parish cores of research/data/period-city/medieval-edges.json, the church locators of
# research/data/early-1000-1100.json, or the places island-geography.md (section 8) names.
MADE = [
    # The reclamations "contra orientem" of 864–887, east of the Rialto rise towards Castello: between Santa Maria
    # Formosa and San Lorenzo, Sant'Antonin between San Lorenzo and the Bragora, and San Martino between the Gemine
    # and the Olivolo channel.
    ("santa-maria-formosa-east", (12.3434, 45.4374), 2.5, 1.4, 90),
    ("san-martino", (12.3482, 45.4345), 3.5, 1.4, 60),
    ("sant-antonin", (12.3463, 45.4358), 2.0, 1.4, 20),
    # The small Rialto Nova island round San Giovanni Elemosinario.
    ("san-giovanni-elemosinario", (12.334528, 45.438694), 3.0, 1.4, None),
    # The upper bend between San Cassiano and Santa Maria Mater Domini.
    ("upper-bend", (12.3312, 45.4400), 3.5, 1.5, None),
    # Luprio's tumbe round San Giacomo dall'Orio.
    ("san-giacomo-dall-orio", (12.3277, 45.4399), 4.0, 1.4, None),
    # From the ducal ground to the San Zulian rise at San Teodoro, and on to the Rialto rise at San Salvador.
    ("san-teodoro", (12.3396, 45.4352), 1.0, 1.3, 0),
    ("san-salvador", (12.33655, 45.43669), 2.0, 1.4, None),
    # The churches of c. 1000 that stood in the water or marsh of c. 840: San Silvestro in its piscina, and San
    # Samuele, whose 9th–11th-century floors were excavated, in the San Samuele marsh.
    ("san-silvestro", (12.3334, 45.43743), 0.4, 1.2, None),
    ("san-samuele", (12.32829, 45.43362), 0.6, 1.3, None),
]
# Pietro Tribuno's civitas strip of c. 900, from the ducal castle west to Santa Maria Zobenigo, 150–250 m deep
# behind the bank (early-1000-1100.json, part tribuno-civitas). The ducal ground of c. 840 holds its eastern end; the
# strip stops at the rio Batario (BATARIO), which crossed the Piazza until the late 12th century.
CIVITAS = [
    (12.33215, 45.43205), (12.3340, 45.4321), (12.3356, 45.43225), (12.3372, 45.4327), (12.3384, 45.4331),
    (12.33855, 45.4352), (12.3362, 45.43475), (12.3340, 45.4342), (12.3322, 45.4339), (12.3318, 45.4330),
]
# The rio Batario, open from c. 1000 to c. 1160, until Ziani's works of 1172–78. The second and third points are its
# axis, measured on di Lenardo et al. (2025, fig. 1) registered on nine control points (RMS 0.61 m). That figure is a
# reconstruction, so the course is no surveyed bank (C). The first point carries the axis into the c. 840 tidal basin at
# the mouth. The last two follow the Rio del Cappello, on its water in the 1808 register (way/5911): carrying that water
# back to c. 1000 is an inference, and it stops short of the San Zulian firm ground.
BATARIO = [(12.3388, 45.4336), (12.338707, 45.4339), (12.338287, 45.434739), (12.33816, 45.434915), (12.33817, 45.43508)]
# Metres. Inferred, within the 8–20 m of a secondary rio (land-and-water-use.md). The 5.10 m section reported by Berchet is undated.
BATARIO_WIDTH = 16
# The ground east of the rio, up to the small square, the ducal ground and the San Teodoro patch. It fills only tidal flats:
# the wider gap that stood for the rio before its axis was measured, up to 37 m further east. Its outline is schematic (D).
BATARIO_EAST = [
    (12.33870, 45.43390), (12.33895, 45.43390), (12.33890, 45.43450), (12.33940, 45.43465), (12.33940, 45.43500),
    (12.33915, 45.43560), (12.33895, 45.43560), (12.33830, 45.43520), (12.33817, 45.43508), (12.33816, 45.434915),
    (12.338287, 45.434739),
]
# The strip of flats left at the mouth between the civitas strip, San Geminiano and the rio's west bank. Schematic (D).
BATARIO_WEST = [(12.33840, 45.43365), (12.33870, 45.43365), (12.338707, 45.4339), (12.33858, 45.43416), (12.33840, 45.43416)]
# Metres. The strips are drawn with straight sides, like later fill, and corners rounded to this radius.
CORNER = 20
# Eastern Dorsoduro, made habitable in 864–887, along the Giudecca canal from Sant'Agnese to San Vio, about 100 m deep
# from the canal's bank in the 2002 survey. The palude of San Gregorio, east of it, stays marsh.
DORSODURO = [
    (12.3262, 45.4285), (12.3332, 45.4278), (12.3332, 45.4296), (12.3300, 45.4298), (12.3262, 45.4306),
]
# Where the research puts no houses at any edition before c. 1000 (island-geography.md, section 8):
# (place, [lon, lat], radius in metres). The made ground stays out of these discs.
NEVER = [
    ("north-cannaregio", (12.3290, 45.4472), 300),
    ("biria", (12.3395, 45.4420), 120),
    ("west-dorsoduro", (12.3110, 45.4330), 300),
    ("san-gregorio-marsh", (12.3346, 45.4301), 50),
    ("luprio-dorsoduro-marsh", (12.32473, 45.43571), 120),
    ("frari-san-toma-ponds", (12.32636, 45.43687), 120),
    ("san-pietro-marsh", (12.3575, 45.4385), 150),
    ("east-castello", (12.3660, 45.4345), 250),
    ("giudecca", (12.32366, 45.42687), 300),
]
# Natural marsh added at c. 1000: (place, [lon, lat], hectares, aspect, bearing).
MARSH = [
    # The palude of San Gregorio, south of the church to the rio terà dei Catecumeni, named until 1263–1292.
    ("san-gregorio", (12.3346, 45.4301), 1.5, 1.5, 80),
    # San Giorgio's marshes in the 982 grant, on the island south of San Marco.
    ("san-giorgio", (12.3441, 45.4285), 4.5, 1.4, 70),
]
# The dry ground of San Giorgio Maggiore in 982: the church, its building and the vineyard beside it.
SAN_GIORGIO_GROUND = ("san-giorgio-maggiore", (12.3435, 45.42915), 1.0, 1.4, 70)
# Lakes at c. 1000 (island-geography.md, section 6): (lake, [lon, lat], hectares). Each joins the lake of c. 840 at
# the same place, if any, and grows into the marsh and made ground round it, a rim off the firm ground.
LAKES = [
    # The Badoer lake, a mill lake by 1038.
    ("lacus-badovariorum", (12.32241, 45.4403), 3.5),
    ("lacus-luprio", (12.3262, 45.4411), 2.5),
    # The lago dei Frari with the ponds at San Tomà, San Stin and San Pantalon.
    ("lago-dei-frari", (12.32636, 45.43687), 3.5),
    # North-west of San Giovanni Elemosinario, by the rio delle Becarie; filled for San Matteo in 1155.
    ("piscina-poncianica", (12.3339, 45.4393), 1.0),
]
# Ponds in the marsh, beyond the named lakes: Dorigo counts about sixty ponds inside the later city in the 12th–13th
# centuries, and the note puts the inner lakes and ponds at 10–20 ha by c. 1000. Their number, places and sizes are
# seeded: PONDS ponds of POND_HECTARES, at least POND_APART metres apart, each a rim inside the marsh.
PONDS = 22
POND_HECTARES = (0.2, 0.3)
POND_APART = 80
# Closed water. Salt-pan complexes of 20–30 pans, about 10–15 ha each (Hocquet): (complex, [lon, lat] of its centre,
# length and width in metres, bearing of its length in degrees east of north).
SALT_PANS = {
    # One complex at the edge of the Rialto group. Hocquet places salt pans on the margins of the Luprio marsh on both
    # banks until about 1107, in west Dorsoduro until 1081 and in Castello from before 1046. The Luprio margin is
    # chosen, on the flats west of the marsh between Luprio and Dorsoduro, beside the Luprio nucleus.
    "rivoalto": [("luprio-margin", (12.3215, 45.4364), 380, 320, 0)],
    # Three of the five complexes Hocquet counts at Murano in 1000–1050, against the edge of the Murano islands. One is
    # De Arcones of 958, between the Murano marsh and the public channel to Torcello; the places of the others are
    # chosen.
    "murano": [
        ("de-arcones", (12.3631, 45.4626), 350, 300, 60),
        ("murano-north", (12.3500, 45.4653), 350, 300, 90),
        ("murano-west", (12.3401, 45.4570), 350, 300, 0),
    ],
}
# c. 1120 (early-1120.json, terrain.changes): the Luprio complex is gone soon after 1107 (Hocquet), and Hocquet has a salt
# pan built in 1106 between the rio dell'Arsenal and the rio di Castello, taken as the canal of San Pietro. One complex on
# the flats between them. At 7.3 ha it is smaller than Hocquet's 10–15 ha: about the largest rectangle that stays 10 m off
# the surveyed channels, the Olivolo channel and the canal of San Pietro, and clear of the San Pietro di Castello and San
# Daniele discs and of the lake of San Daniele drawn at c. 1200. Its place and outline are inferred (D).
SALT_PANS_C1120 = {"castello": [("castello-1106", (12.3540, 45.43685), 280, 260, 92)]}
REMOVED_C1120 = ["luprio-margin"]
# The lake of the ducal mill on San Giorgio, to be rebuilt in 982: (lake, [lon, lat], hectares). A tide-mill lake
# was 1–5 ha (land-and-water-use.md).
MILL_LAKES = [("san-giorgio", (12.3451, 45.4280), 1.5)]


def rectangle(lonlat, length, width, bearing):
    """A rectangle in local metres round a centre, its length `bearing` degrees east of north."""
    centre, turn = point(lonlat), math.radians(bearing)
    along = (math.sin(turn) * length / 2, math.cos(turn) * length / 2)
    across = (math.cos(turn) * width / 2, -math.sin(turn) * width / 2)
    return Polygon([(centre.x + sa * along[0] + sc * across[0], centre.y + sa * along[1] + sc * across[1])
                    for sa, sc in ((-1, -1), (1, -1), (1, 1), (-1, 1))])


def ellipse(rng, axis, entry, wobble=WOBBLE):
    """A seeded patch of a MADE or MARSH entry, laid along the Grand Canal if it gives no bearing."""
    _, lonlat, hectares, aspect, bearing = entry
    centre = point(lonlat)
    angle = bearing_along(axis, centre) if bearing is None else math.radians(90 - bearing)
    return blob(rng, centre, hectares, aspect, angle, wobble)


def strip(points):
    """A straight-sided outline with rounded corners."""
    outline = Polygon([point(lonlat) for lonlat in points])
    return outline.buffer(-CORNER, quad_segs=4).buffer(CORNER, quad_segs=4)


# The 1130 sale places a house and garden at Santa Ternita. Keep the Olivolo channel open
# between that site and the Castello salt pans. The route and widths are schematic (D).
# Keep the same waterway back to c. 1000 without inferring houses before the deed.
OLIVOLO = [
    (12.347,45.450,215), (12.346,45.443,215), (12.349,45.4395,120), (12.35035,45.4375,70),
    (12.3507,45.4365,70), (12.35144,45.43451,215), (12.359,45.43,215), (12.376,45.44,215),
]


def olivolo_channel():
    axis = LineString(chaikin([(lon, lat) for lon, lat, _ in OLIVOLO], rounds=1))
    widths = [("olivolo", (lon, lat), width) for lon, lat, width in OLIVOLO]
    channel, _ = grand_canal(metres(axis), Polygon(), widths)
    return channel.simplify(SIMPLIFY_M)


def rio_batario():
    """The rio Batario at its inferred width, in local metres. No made ground of c. 1000 to c. 1160 enters it."""
    return LineString([point(at) for at in BATARIO]).buffer(BATARIO_WIDTH / 2, quad_segs=4)


def ponds(rng, room):
    """PONDS seeded ponds inside the room, apart from each other."""
    west, south, east, north = room.bounds
    placed = []
    while len(placed) < PONDS:
        hectares = rng.uniform(*POND_HECTARES)
        at = Point(rng.uniform(west, east), rng.uniform(south, north))
        reach = math.sqrt(hectares * 10_000 / math.pi) * 1.3
        if room.buffer(-reach - LAKE_RIM).contains(at) and all(at.distance(other) >= POND_APART for other, _ in placed):
            placed.append((at, blob(rng, at, hectares, 1.3, rng.uniform(0, math.pi))))
    return unary_union([pond for _, pond in placed])


def pieces(geometry):
    """The areas of a geometry, without slivers."""
    return unary_union([part for part in parts(geometry) if part.area >= MIN_ISLAND_M2])


def main():
    rng = random.Random(SEED)
    c840 = draw()
    axis, firm, islands = c840["axis"], c840["firm"], c840["islands"]
    canal, widths = grand_canal(axis, c840["sites"], GRAND_CANAL_WIDTHS)
    survey = metres(shape(json.loads(BATHYMETRY.read_text(encoding="utf-8"))["channels"]))

    gregorio, giorgio = (ellipse(rng, axis, entry) for entry in MARSH)
    church = ellipse(rng, axis, SAN_GIORGIO_GROUND)
    patches = [ellipse(rng, axis, entry) for entry in MADE]
    silvestro = patches[[entry[0] for entry in MADE].index("san-silvestro")]
    never = unary_union([point(lonlat).buffer(radius, quad_segs=16) for _, lonlat, radius in NEVER])
    fill = unary_union([*patches, strip(CIVITAS), strip(DORSODURO).difference(survey)])
    fill = clean(fill.difference(never).difference(firm).difference(gregorio).difference(canal))

    rimmed = firm.buffer(LAKE_RIM, quad_segs=8)
    grown = unary_union([blob(rng, point(lonlat), hectares, 1.2, rng.uniform(0, math.pi)) for _, lonlat, hectares in LAKES])
    lakes = unary_union([c840["lakes"], grown.intersection(unary_union([islands, fill]))]).difference(rimmed)
    marsh = islands.difference(rimmed).difference(lakes.buffer(LAKE_RIM, quad_segs=8)).difference(fill)
    lakes = unary_union([lakes, ponds(rng, marsh)]).difference(silvestro).difference(canal)
    # Cut the banks back after the seeded draw, so that a rim closes each pond off the Olivolo channel and none moves.
    lakes = lakes.difference(olivolo_channel().buffer(LAKE_RIM, quad_segs=8))
    lakes = pieces(lakes).simplify(SIMPLIFY_M)
    # The strip each bank gains where the canal narrows, however thin.
    bank = pieces(c840["canal"].difference(canal).intersection(islands.buffer(BANK_REACH, quad_segs=4)).difference(never))
    made = unary_union([fill, bank]).simplify(SIMPLIFY_M).difference(firm).difference(lakes)
    # Refit both banks of the rio Batario after the seeded ponds, so that they stay where they were.
    batario = rio_batario()
    banks = unary_union([Polygon([point(at) for at in outline]) for outline in (BATARIO_WEST, BATARIO_EAST)])
    banks = banks.difference(unary_union([islands, firm, lakes, canal, gregorio]))
    made = unary_union([made, banks]).difference(batario)

    mill = unary_union([blob(rng, point(lonlat), hectares, 1.3, rng.uniform(0, math.pi)) for _, lonlat, hectares in MILL_LAKES])
    salt = {group: unary_union([rectangle(*entry[1:]) for entry in entries]) for group, entries in SALT_PANS.items()}

    OUTPUT.write_text(json.dumps({
        "method": {
            "inputs": ["research/data/early-lagoon/archipelago.py (the c. 840 archipelago, drawn again in memory)",
                       "research/notes/early/pre1000/island-geography.md (areas, widths, places and the zones without houses)",
                       "research/notes/early/pre1000/land-and-water-use.md (lakes, salt pans and mill lakes)",
                       "research/data/early-1000-1100.json (the civitas strip and church locators)",
                       "research/data/early-lagoon/bathymetry-2002.json channels (kept out of the Dorsoduro strip)"],
            "seed": SEED, "bankReachM": BANK_REACH,
            "made": [[name, list(lonlat), hectares] for name, lonlat, hectares, *_ in MADE],
            "civitas": [list(lonlat) for lonlat in CIVITAS],
            "dorsoduro": [list(lonlat) for lonlat in DORSODURO],
            "batario": {"course": [list(lonlat) for lonlat in BATARIO], "widthM": BATARIO_WIDTH,
                        "westGround": [list(lonlat) for lonlat in BATARIO_WEST],
                        "eastGround": [list(lonlat) for lonlat in BATARIO_EAST]},
            "marsh": [[name, list(lonlat), hectares] for name, lonlat, hectares, *_ in MARSH],
            "sanGiorgioGround": [SAN_GIORGIO_GROUND[0], list(SAN_GIORGIO_GROUND[1]), SAN_GIORGIO_GROUND[2]],
            "lakes": [[name, list(lonlat), hectares] for name, lonlat, hectares in LAKES],
            "saltPans": {group: [[name, list(lonlat), length, width] for name, lonlat, length, width, _ in entries]
                         for group, entries in SALT_PANS.items()},
            "millLakes": [[name, list(lonlat), hectares] for name, lonlat, hectares in MILL_LAKES],
        },
        "neverBefore1000": [[name, list(lonlat), radius] for name, lonlat, radius in NEVER],
        "grandCanalWidths": widths,
        "grandCanal": multipolygon(canal.simplify(SIMPLIFY_M)),
        "made": multipolygon(made),
        "lakes": multipolygon(lakes),
        "rioBatario": multipolygon(batario),
        "olivoloChannel": multipolygon(olivolo_channel()),
        "sanGregorioMarsh": multipolygon(gregorio.simplify(SIMPLIFY_M)),
        "sanGiorgioMarsh": multipolygon(giorgio.difference(church).difference(mill).simplify(SIMPLIFY_M)),
        "sanGiorgioGround": multipolygon(church.difference(mill).simplify(SIMPLIFY_M)),
        "millLakes": multipolygon(mill.simplify(SIMPLIFY_M)),
        "saltPans": {group: multipolygon(pans) for group, pans in salt.items()},
    }, separators=(",", ":")) + "\n")
    main_c1050(made, islands, firm, lakes, canal, gregorio)
    made_c1100 = main_c1100(made, islands, firm, lakes, canal, gregorio, survey, c840["channels"], axis)
    main_c1120(made_c1100, islands, firm, lakes, canal, gregorio, survey, c840["channels"])
    main_c1160(islands, firm, lakes, canal, gregorio, survey, c840["channels"])


def main_c1050(made, islands, firm, lakes, canal, gregorio):
    """c. 1050: the made ground of c. 1000 and a disc of 60 m round each of the 22 churches of builtGround.c1050 in
    early-1050.json, on the centre of its c. 1100 disc, filled where it meets the archipelago's marsh. The discs keep off
    the firm ground, the lakes, the canal, the San Gregorio marsh and the eight zones without houses that hold at c. 1050;
    the Frari–San Tomà ponds lapse, since the Badoer had house plots there by 1038."""
    packet = json.loads(PACKET_C1050.read_text(encoding="utf-8"))
    rule = next(part for part in packet["builtGround"]["c1050"]["parts"] if part["id"] == "church-discs")
    hold = packet["builtGround"]["c1050"]["neverZones"]["hold"]
    centres = {church: (centre, where) for church, centre, _, where in church_discs()}
    discs = [(church, centres[church][0], rule["radiusM"], centres[church][1]) for church in rule["churches"]]
    never = unary_union([point(lonlat).buffer(radius, quad_segs=16) for name, lonlat, radius in NEVER if name in hold])
    round_churches = unary_union([point(lonlat).buffer(radius, quad_segs=16) for _, lonlat, radius, _ in discs])
    fill = round_churches.intersection(islands).difference(firm).difference(lakes).difference(canal).difference(gregorio)
    fill = fill.difference(rio_batario())
    # Every piece of the fill is kept, however small, as at c. 1100.
    added = unary_union([part for part in parts(fill.difference(never).difference(made)) if part.area >= 1])
    OUTPUT_C1050.write_text(json.dumps({
        "method": {
            "inputs": ["research/data/early-lagoon/rivoalto-archipelago-c1000.json (the made ground, lakes and canal of c. 1000)",
                       "research/data/early-1050.json (builtGround.c1050: the 22 church discs of 60 m and the zones without "
                       "houses that hold)",
                       "research/data/early-1000-1100.json and research/data/period-city/medieval-edges.json (the centres "
                       "of the c. 1100 discs, which the c. 1050 discs share)"],
            "discs": [[church, list(centre), radius, where] for church, centre, radius, where in discs],
            "hold": hold,
        },
        "neverAt1050": [[name, list(lonlat), radius] for name, lonlat, radius in NEVER if name in hold],
        "churchDiscs": multipolygon(added),
        "made": multipolygon(unary_union([made, added])),
    }, separators=(",", ":")) + "\n")


def church_discs():
    """The packet's c. 1100 church discs: (church, [lon, lat], radius in metres, where the centre comes from)."""
    packet = json.loads(PACKET.read_text(encoding="utf-8"))
    rule = next(part for part in packet["builtGround"]["c1100"]["parts"] if part["id"] == "church-discs")
    cores = {core["id"]: core["coordinate"] for core in json.loads(EDGES.read_text(encoding="utf-8"))["parishCores"]}
    discs = []
    for parish in packet["parishes"]:
        if parish["c1100"] not in rule["eligibleStatuses"] or parish["id"] in rule["notSelected"]:
            continue
        church = parish["id"]
        if church in cores:
            centre, where = cores[church], "parish core in medieval-edges.json"
        elif "coordinate" in parish.get("locator", {}):
            centre, where = parish["locator"]["coordinate"], "packet locator"
        else:
            centre, where = PARCEL_LOCATORS[church], "centroid of the 1808 parcel " + ", ".join(parish["locator"]["epfl1808Ids"])
        discs.append((church, centre, rule["radiusM"], where))
    return discs


def main_c1100(made, islands, firm, lakes, canal, gregorio, survey, channels, axis):
    """c. 1100: the made ground of c. 1000 and the churches on marsh or, for the pre-fire neighbourhoods, tidal flats."""
    discs = church_discs()
    absent = unary_union([point(lonlat).buffer(radius, quad_segs=16) for name, lonlat, radius in NEVER if name in ABSENT_AT_BOTH])
    # The annals date the fire, not the founding of the neighbourhoods. Keep the inferred ground separate
    # from the church records. Use the same 80 m catchment and proxy for the banks as at c. 1120.
    packet = json.loads(PACKET.read_text(encoding="utf-8"))
    rule = next(part for part in packet["builtGround"]["c1100"]["parts"] if part["id"] == "church-discs")
    before_fire = {name: at for name, at, _, _ in discs if name in rule["preFireGround"]}
    # Use the c. 1000 bank model and the area of an 80 m disc. A search radius is not a shoreline.
    neighbourhoods = unary_union([ellipse(random.Random(name), axis, (name, at, math.pi * rule["radiusM"]**2 / 10_000, 1.5, None))
                                 for name, at in before_fire.items()])
    flats = neighbourhoods.intersection(later_town()).difference(survey).difference(channels)
    flats = flats.difference(firm).difference(lakes).difference(canal).difference(gregorio)

    # The Castello church is inferred before its grant in 1138. The later convent lies on a tidal flat
    # outside later_town(). Give it a small 0.15 ha patch, the upper end for a reclamation patch, not
    # the whole 80 m neighbourhood. No early bank survives here.
    daniele = next(at for name, at, _, _ in discs if name == "san-daniele")
    church_bank = point(daniele).buffer(math.sqrt(1500 / math.pi), quad_segs=16)
    circles = unary_union([point(at).buffer(radius, quad_segs=16) for _, at, radius, _ in discs])
    marsh = circles.intersection(islands).difference(firm).difference(lakes).difference(canal).difference(gregorio)
    # The channel mask cuts the edge of the San Tomà disc. Keep it open in both editions.
    fill = unary_union([marsh, flats, church_bank]).difference(survey).difference(channels)
    fill = fill.difference(absent).difference(rio_batario()).difference(made)
    added = unary_union([part for part in parts(fill) if part.area >= 1])
    OUTPUT_C1100.write_text(json.dumps({
        "method": {
            "inputs": ["research/data/early-lagoon/rivoalto-archipelago-c1000.json (the made ground, lakes and canal of c. 1000)",
                       "research/data/early-1000-1100.json (builtGround.c1100: the church discs and their statuses)",
                       "research/data/period-city/medieval-edges.json (the parish cores)",
                       "research/data/early-lagoon/bathymetry-2002.json (surveyed channels)"],
            "preFireLocators": before_fire,
            "discs": [[church, list(centre), radius, where] for church, centre, radius, where in discs],
            "absentAtBoth": ABSENT_AT_BOTH,
        },
        "neverAt1100": [[name, list(lonlat), radius] for name, lonlat, radius in NEVER if name in ABSENT_AT_BOTH],
        "churchDiscs": multipolygon(added),
        "made": multipolygon(unary_union([made, added])),
    }, separators=(",", ":")) + "\n")
    return unary_union([made, added])


def church_discs_c1120():
    """The packet's c. 1120 church discs by selectedIds: (church, [lon, lat], radius in metres, where the centre comes
    from, whether the disc is new at c. 1120)."""
    packet = json.loads(PACKET_C1120.read_text(encoding="utf-8"))
    rule = next(part for part in packet["builtGround"]["c1120"]["parts"] if part["id"] == "church-discs")
    rows = {parish["id"]: parish for parish in packet["parishes"]}
    return [(church, rows[church]["locator"]["coordinate"], rule["radiusM"], rows[church]["locator"]["method"],
             church in rule["newAtC1120"]) for church in rule["selectedIds"]]


def main_c1120(made_c1100, islands, firm, lakes, canal, gregorio, survey, channels):
    """c. 1120: the ground of c. 1100 and the five new church discs, which fill the archipelago's marsh and, inside the
    later town, its tidal flats; the Luprio salt pans removed and the Castello complex of 1106 added."""
    discs = church_discs_c1120()
    absent = unary_union([point(lonlat).buffer(radius, quad_segs=16) for name, lonlat, radius in NEVER if name in ABSENT_AT_BOTH])
    # Keep the discs carried back to c. 1100 in the c. 1120 union. At c. 1100 only the inferred pre-fire
    # neighbourhoods reach the flats within the later town. The full discs can reach them at c. 1120.
    rule = next(part for part in json.loads(PACKET_C1120.read_text(encoding="utf-8"))["builtGround"]["c1120"]["parts"]
                if part["id"] == "church-discs")
    new = unary_union([point(lonlat).buffer(radius, quad_segs=16) for church, lonlat, radius, _, fresh in discs
                       if fresh or church in rule.get("carriedToC1100", [])])
    # The salt pans of the Luprio margin are gone, and their ground returns to the flats and marsh of c. 840.
    luprio = unary_union([rectangle(*entry[1:]) for entry in SALT_PANS["rivoalto"] if entry[0] in REMOVED_C1120])
    ground = unary_union([islands, later_town()])
    fill = new.intersection(ground).difference(firm).difference(lakes).difference(canal).difference(gregorio)
    fill = fill.difference(survey).difference(channels).difference(luprio).difference(absent).difference(rio_batario())
    # Only the increment over c. 1100 is new. Keep the earlier ground, including San Daniele’s bank.
    added = unary_union([part for part in parts(fill.difference(made_c1100)) if part.area >= 1])
    salt = {group: unary_union([rectangle(*entry[1:]) for entry in entries]) for group, entries in SALT_PANS_C1120.items()}
    made = unary_union([made_c1100, added])
    if made_c1100.difference(made).area >= 1:
        raise ValueError("The c. 1120 fill omits ground of c. 1100")
    for pans in salt.values():
        if pans.intersection(made).area or pans.intersection(firm).area:
            raise ValueError("The c. 1120 salt pans meet the ground")
    OUTPUT_C1120.write_text(json.dumps({
        "method": {
            "inputs": ["research/data/early-lagoon/rivoalto-archipelago-c1100.json (the ground of c. 1100, drawn again in memory)",
                       "research/data/early-1120.json (builtGround.c1120: the selected church discs, the new discs and their "
                       "locators; terrain.changes: the salt pans)",
                       "research/data/early-lagoon/rivoalto-archipelago.json laterTown (the later town, where the new discs "
                       "also fill the tidal flats)",
                       "research/data/early-lagoon/bathymetry-2002.json channels (kept out of the new discs)"],
            "discs": [[church, list(centre), radius, where, fresh] for church, centre, radius, where, fresh in discs],
            "absentAtBoth": ABSENT_AT_BOTH,
            "removedSaltPans": REMOVED_C1120,
            "saltPans": {group: [[name, list(lonlat), length, width] for name, lonlat, length, width, _ in entries]
                         for group, entries in SALT_PANS_C1120.items()},
        },
        "neverAt1120": [[name, list(lonlat), radius] for name, lonlat, radius in NEVER if name in ABSENT_AT_BOTH],
        "churchDiscs": multipolygon(added),
        "made": multipolygon(made),
        "saltPans": {group: multipolygon(pans) for group, pans in salt.items()},
    }, separators=(",", ":")) + "\n")


def church_discs_c1160():
    """The packet's c. 1160 church discs by selectedIds: (church, [lon, lat], radius in metres, where the centre comes
    from, whether the disc is new at c. 1160)."""
    packet = json.loads(PACKET_C1160.read_text(encoding="utf-8"))
    rule = next(part for part in packet["builtGround"]["c1160"]["parts"] if part["id"] == "church-discs")
    rows = {parish["id"]: parish for parish in packet["parishes"]}
    return [(church, rows[church]["locator"]["coordinate"], rule["radiusM"], rows[church]["locator"]["method"],
             church in rule["newAtC1160"]) for church in rule["selectedIds"]]


def main_c1160(islands, firm, lakes, canal, gregorio, survey, channels):
    """c. 1160: the ground of c. 1120, as rivoalto-archipelago-c1120.json holds it, and the nine new church discs, which
    fill as the discs new at c. 1120 do, clear of the Castello salt pans of 1106."""
    c1120 = json.loads(OUTPUT_C1120.read_text(encoding="utf-8"))
    made_c1120 = metres(shape(c1120["made"]))
    pans = unary_union([metres(shape(geometry)) for geometry in c1120["saltPans"].values()])
    discs = church_discs_c1160()
    absent = unary_union([point(lonlat).buffer(radius, quad_segs=16) for name, lonlat, radius in NEVER if name in ABSENT_AT_BOTH])
    new = unary_union([point(lonlat).buffer(radius, quad_segs=16) for _, lonlat, radius, _, fresh in discs if fresh])
    luprio = unary_union([rectangle(*entry[1:]) for entry in SALT_PANS["rivoalto"] if entry[0] in REMOVED_C1120])
    ground = unary_union([islands, later_town()])
    fill = new.intersection(ground).difference(firm).difference(lakes).difference(canal).difference(gregorio)
    fill = fill.difference(survey).difference(channels).difference(luprio).difference(absent).difference(pans)
    fill = fill.difference(rio_batario())
    # A new piece can wrap round the c. 1120 ground and keep a hole that touches its shell; closing the pieces by a
    # centimetre lets them round to the output's micro-degrees.
    added = unary_union([part for part in parts(fill.difference(made_c1120)) if part.area >= 1])
    added = added.buffer(0.01, quad_segs=1).buffer(-0.01, quad_segs=1)
    made = unary_union([made_c1120, added])
    OUTPUT_C1160.write_text(json.dumps({
        "method": {
            "inputs": ["research/data/early-lagoon/rivoalto-archipelago-c1120.json (the ground of c. 1120, drawn again in memory)",
                       "research/data/early-1160.json (builtGround.c1160: the selected church discs, the new discs and their "
                       "locators)",
                       "research/data/early-lagoon/rivoalto-archipelago.json laterTown (the later town, where the new discs "
                       "also fill the tidal flats)",
                       "research/data/early-lagoon/bathymetry-2002.json channels (kept out of the new discs)"],
            "discs": [[church, list(centre), radius, where, fresh] for church, centre, radius, where, fresh in discs],
            "absentAtBoth": ABSENT_AT_BOTH,
        },
        "neverAt1160": [[name, list(lonlat), radius] for name, lonlat, radius in NEVER if name in ABSENT_AT_BOTH],
        "churchDiscs": multipolygon(added),
        "made": multipolygon(made),
    }, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
