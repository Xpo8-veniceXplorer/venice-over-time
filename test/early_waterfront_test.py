"""Check the generated early and medieval waterfront against the site geometry."""

import json
import math
from pathlib import Path
import unittest

from shapely import affinity, box, get_parts, union_all
from shapely.geometry import LineString, Point, Polygon, shape

DATA = Path(__file__).resolve().parents[1] / "research" / "data"
METRES_PER_DEGREE = math.pi * 6371008.8 / 180
METRES_PER_LONGITUDE = METRES_PER_DEGREE * math.cos(math.radians(45.445))
SCENARIOS = ("low", "working", "high")
FRONTAGES = {"c1200": "ducal-ziani-basin", "c1346": "ducal-gothic-basin-works"}
CROSSINGS = {"c1200": "medieval-rialto-boats", "c1346": "medieval-rialto-timber-decks"}


def load(path):
    return json.loads((DATA / path).read_text(encoding="utf-8"))


def project(geometry):
    return affinity.scale(geometry, METRES_PER_LONGITUDE, METRES_PER_DEGREE, origin=(12.24, 45.33))


def site_shapes(path):
    return {f["properties"]["id"]: shape(f["geometry"]) for f in load(path)["features"]}


def surfaces(terrain, scenario, kind):
    return union_all([geom for feature, geom in terrain if feature["classes"][scenario] == kind])


class MedievalWaterfrontTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        model = load("early-lagoon/geometry.json")
        cls.extent = project(box(*model["bounds"]))
        cls.terrain = {
            era: [(f, project(shape(f["geometry"]))) for f in edition["features"]]
            for era, edition in model["editions"].items()
        }
        cls.ducal = site_shapes("early-ducal.json")
        cls.medieval = site_shapes("early-medieval.json")
        cls.edges = load("period-city/medieval-edges.json")["edges"]

    def test_terrain_partitions_the_shared_extent(self):
        # The generated partition is shared by the three scenarios of each edition.
        for era, terrain in self.terrain.items():
            with self.subTest(era=era):
                polygons = [geom for _, geom in terrain]
                self.assertTrue(all(geom.is_valid and geom.area > 0 for geom in polygons))
                extent = union_all(polygons)
                self.assertLess(abs(sum(p.area for p in polygons) - extent.area), .01)
                self.assertLess(extent.symmetric_difference(self.extent).area, .01)

    def test_modern_dredged_channels_are_excluded_on_the_natural_archipelago(self):
        # Independent Rivoalto review polygon. Allow one 10 m survey cell at the
        # simplified boundary. The previous terrain included 0.446 km² of this port.
        port = project(Polygon([(12.2985, 45.4335), (12.3030, 45.4440), (12.3110, 45.4445),
                                (12.3185, 45.4395), (12.3150, 45.4330), (12.3100, 45.4316),
                                (12.3040, 45.4316)]))
        removed = [(12.3300, 45.3330), (12.26345, 45.4000), (12.2824, 45.4450),
                   (12.3080, 45.4520), (12.2490, 45.4070)]
        kept = [(12.3270, 45.4280), (12.3020, 45.3530)]
        channels = {"2002": project(shape(load("early-lagoon/bathymetry-2002.json")["channels"]))}
        for era in ("421", "c540", "c700", "c840", "c1000"):
            channels[era] = next(geom for f, geom in self.terrain[era] if f["zone"] == "lagoon-channels")
        for era, geom in channels.items():
            with self.subTest(era=era):
                self.assertLess(geom.intersection(port).area, 100)
                for point in removed:
                    self.assertFalse(geom.covers(project(Point(*point))), point)
                for point in kept:
                    self.assertTrue(geom.contains(project(Point(*point))), point)

    def test_castello_riva_access_follows_the_landward_edge_of_the_1346_basin(self):
        packet = load("early-castello-c1346.json")
        quay = project(shape(packet["overrides"]["medieval-riva-schiavoni-early-quay"]["geometry"]))
        terrain = self.terrain["c1346"]
        basin = union_all([geom for feature, geom in terrain if feature["zone"] == "san-marco-basin"])
        # The 1247 ten-foot public way is schematic, but it belongs beside the basin along its full length.
        self.assertGreater(quay.area, 1000)
        self.assertLess(quay.difference(basin.boundary.buffer(4)).area, 1)
        for scenario, water_level in enumerate(SCENARIOS):
            with self.subTest(water=water_level):
                self.assertLess(quay.intersection(surfaces(terrain, scenario, "channel")).area, 1)

    def test_waterfront_chronology(self):
        for era, terrain in self.terrain.items():
            with self.subTest(era=era):
                zones = {feature["zone"] for feature, _ in terrain}
                for zone in ("san-marco-basin", "medieval-grand-canal", "rialto-west-bank", "rialto-east-bank"):
                    self.assertEqual(zone in zones, era in FRONTAGES)
                self.assertEqual("san-marco-tidal-basin" in zones, era in ("c840", "c1000"))
                # San Geminiano's burials and the San Moisè works put ground at San Marco from c. 700.
                self.assertEqual("san-marco-settlement-ground" in zones, era in ("c700", "c840", "c1000"))
                self.assertEqual("rivoalto-channel" in zones, era in ("421", "c540", "c700", "c840", "c1000"))
                self.assertEqual("grand-canal-1500" in zones, era == "1500")
                self.assertEqual("fusina-embankment" in zones, era == "c1346")
                self.assertEqual("brenta-southern" in zones, era == "c1346")

    def test_sant_erasmo_opens_by_the_southwest_tip_towards_san_nicolo(self):
        # The corrected sand ridge (Veneto littoral sand, feature 4241) extends
        # over the old test point. The Vignole approach shares its western bank.
        bank = project(Point(12.3900, 45.4495))
        for era, approach in (("c1346", "san-nicolo-inlet"), ("1500", "san-nicolo-southern-bend")):
            terrain = self.terrain[era]
            with self.subTest(era=era):
                port = next(g for f, g in terrain if f["zone"] == "sant-erasmo-port")
                nicolo = next(g for f, g in terrain if f["zone"] == approach)
                barrier = next(g for f, g in terrain if f["zone"] == "sant-erasmo")
                self.assertTrue(port.touches(barrier))
                self.assertGreater(port.boundary.intersection(barrier.boundary).length, 1000)
                self.assertLess(port.boundary.distance(bank), 1)
                self.assertTrue(barrier.contains(project(Point(12.393, 45.451))))
                self.assertTrue(port.contains(project(Point(12.388, 45.451))))
                for f, g in terrain:
                    if f["zone"] == "sant-erasmo-inlet":
                        self.assertGreater(port.distance(g), 2000)
                # Before the closure the currents meet. The later Garzina separates them.
                if era == "c1346":
                    self.assertGreater(port.boundary.intersection(nicolo.boundary).length, 0)
                else:
                    self.assertTrue(port.disjoint(nicolo))
                for f, _ in terrain:
                    if f["zone"] in ("sant-erasmo-port", approach):
                        self.assertEqual(f["classes"], ["channel"] * 3)
                # Projecting and unioning shared banks can leave sub-micrometre
                # slivers at a seam. Test the missing area in square metres.
                for scenario in range(3):
                    channels = surfaces(terrain, scenario, "channel")
                    self.assertLess(port.union(nicolo).difference(channels).area, 1e-6)

    def test_brenta_runs_west_of_the_bank_and_reaches_volpego(self):
        terrain = self.terrain["c1346"]
        bank = project(self.medieval["medieval-fusina-embankment"])
        river = project(self.medieval["medieval-brenta-south-course"])
        cut = union_all([g for f, g in terrain if f["zone"] == "brenta-southern"])
        # The 1324 order puts the new cut on the western side. Test the whole regional
        # channel against the plan, then compare their positions down the parallel reach.
        self.assertTrue(cut.disjoint(bank))
        self.assertTrue(cut.covers(river))
        for lat in (45.42, 45.41, 45.404, 45.398):
            section = project(LineString([(12.24, lat), (12.27, lat)]))
            self.assertLess(section.intersection(cut).bounds[2], section.intersection(bank).bounds[0])
        # The mouth is open at the Motte. The intervening flats towards Boccalama
        # change class with the scenario. The plan does not carry the cut to the island.
        mouth = project(Point(12.2633, 45.3892))
        self.assertTrue(cut.contains(mouth))
        self.assertLess(river.distance(mouth), .1)
        for scenario, water_level in enumerate(SCENARIOS):
            with self.subTest(water=water_level):
                self.assertLess(bank.difference(surfaces(terrain, scenario, "land")).area, .01)
                self.assertTrue(surfaces(terrain, scenario, "channel").covers(cut))
                old = project(self.medieval["medieval-brenta-north-course"])
                self.assertTrue(surfaces(self.terrain["c1200"], scenario, "channel").covers(old))

    def test_early_ducal_ground_faces_a_connected_tidal_basin(self):
        terrain1050 = load("early-lagoon/geometry-c1050.json")["editions"]["c1050"]["features"]
        for era, terrain in (
            ("c840", self.terrain["c840"]),
            ("c1000", self.terrain["c1000"]),
            ("c1050", [(f, project(shape(f["geometry"]))) for f in terrain1050]),
        ):
            with self.subTest(era=era):
                self.check_ducal_ground_faces_a_connected_tidal_basin(era, terrain)

    def check_ducal_ground_faces_a_connected_tidal_basin(self, era, terrain):
        ducal_footprints = union_all([
            project(geom) for site, geom in self.ducal.items()
            if site.startswith(("ducal-castrum", "ducal-first-"))
        ])
        molo = project(Point(12.3405, 45.4332))
        rivoalto_channel = project(Point(12.3404, 45.431))
        # Before 900 the open basin is shallow flat; the basin reaches the sea through the channels.
        open_lagoon = project(Point(12.405, 45.438))
        for scenario, water_level in enumerate(SCENARIOS):
            with self.subTest(water=water_level):
                settlement = union_all([
                    geom for feature, geom in terrain
                    if feature["zone"] == "san-marco-settlement-ground" and feature["classes"][scenario] == "land"
                ])
                # From c. 1000 the small square takes over the west end of the earlier
                # ground beneath three church readings. Both cells must remain dry.
                square = union_all([
                    geom for feature, geom in terrain
                    if feature["zone"] == "san-marco-campanile-ground" and feature["classes"][scenario] == "land"
                ])
                if era == "c840":
                    self.assertTrue(square.is_empty)
                else:
                    base = project(site_shapes("early-rivoalto.json")["ducal-campanile-base"])
                    self.assertTrue(square.covers(base))
                    settlement = settlement.union(square)
                water = surfaces(terrain, scenario, "channel")
                basin = next(part for part in get_parts(water) if part.covers(molo))
                self.assertTrue(settlement.covers(ducal_footprints))
                self.assertTrue(basin.covers(rivoalto_channel) and basin.covers(open_lagoon))
                self.assertGreater(settlement.intersection(basin).length, 0)
                self.assertGreater(ducal_footprints.distance(basin), 0)

    def test_early_ducal_island_is_separate_from_northern_rivoalto_and_olivolo(self):
        terrain = self.terrain["c840"]
        # Olivolo is anchored at its episcopal precinct, on the island's firm ground; the marsh round it floods
        # at high water.
        anchors = [project(Point(*point)) for point in (
            (12.34, 45.434), (12.33, 45.443), (12.35986, 45.43454),
        )]
        for scenario, water_level in enumerate(SCENARIOS):
            with self.subTest(water=water_level):
                islands = union_all([
                    geom for feature, geom in terrain
                    if feature["classes"][scenario] in ("land", "marsh")
                ])
                parts = [
                    next(part for part in get_parts(islands) if part.covers(anchor))
                    for anchor in anchors
                ]
                self.assertEqual(len(set(parts)), len(anchors))

    def test_basin_sits_seaward_of_the_palace_and_piazza(self):
        piazza = project(LineString([(12.33792, 45.43413), (12.33943, 45.43442)]))
        molo_water = project(Point(12.3405, 45.43325))
        for era, frontage_id in FRONTAGES.items():
            terrain = self.terrain[era]
            # Both palace footprints start with the lagoon-facing edge.
            front = project(LineString(self.ducal[frontage_id].exterior.coords[:2]))
            # The dated edge of built ground takes the Molo; the basin begins where it ends.
            edge = project(shape(self.edges["san-marco"][era]["geometry"]))
            for scenario, water_level in enumerate(SCENARIOS):
                with self.subTest(era=era, water=water_level):
                    land = surfaces(terrain, scenario, "land")
                    water = surfaces(terrain, scenario, "channel")
                    self.assertTrue(land.covers(front) and land.covers(piazza))
                    self.assertTrue(water.covers(molo_water))
                    self.assertLess(water.intersection(edge).intersection(front.buffer(60)).area, 2)
                    for fraction in (0, .25, .5, .75, 1):
                        distance = front.interpolate(fraction, normalized=True).distance(water)
                        self.assertTrue(5 <= distance <= 35, f"frontage setback {distance:.1f} m")

    def test_grand_canal_and_banks_follow_the_dated_site_packet(self):
        dated_canal = project(self.medieval["medieval-grand-canal"])
        market = project(self.medieval["medieval-rialto-market-open"])
        for era, crossing_id in CROSSINGS.items():
            terrain = self.terrain[era]
            zones = {
                zone: union_all([geom for feature, geom in terrain if feature["zone"] == zone])
                for zone in ("medieval-grand-canal", "san-marco-basin", "lagoon")
            }
            canal = zones["medieval-grand-canal"]
            basin = zones["san-marco-basin"]
            self.assertLess(canal.symmetric_difference(dated_canal).area, .01)
            self.assertGreater(canal.intersection(basin).length, 10)
            self.assertGreater(basin.intersection(zones["lagoon"]).length, 10)
            crossing = project(self.medieval[crossing_id])
            expected_water_share = crossing.intersection(dated_canal).area / crossing.area
            self.assertTrue(.6 < expected_water_share < .9)
            for scenario, water_level in enumerate(SCENARIOS):
                with self.subTest(era=era, water=water_level):
                    land = surfaces(terrain, scenario, "land")
                    water = surfaces(terrain, scenario, "channel")
                    self.assertTrue(land.covers(market) and water.covers(canal))
                    for bank in ("west", "east"):
                        footprint = project(self.medieval[f"medieval-rialto-{bank}-bank"])
                        self.assertGreater(land.intersection(footprint).area / footprint.area, .999)
                        self.assertGreater(land.intersection(footprint).intersection(crossing).area, 0)
                    self.assertAlmostEqual(water.intersection(crossing).area / crossing.area, expected_water_share)

    def test_rendered_waterway_banks_end_at_the_basin(self):
        model = load("early-lagoon/geometry.json")
        banks = load("early-lagoon/waterway-banks.json")
        cannaregio = shape(load("early-medieval.json")["c1200SiteGeometry"]["medieval-cannaregio-channel"])
        self.assertEqual(set(banks), set(CROSSINGS))
        for era, bank_features in banks.items():
            with self.subTest(era=era):
                zones = {
                    zone: union_all([shape(f["geometry"]) for f in model["editions"][era]["features"]
                                     if f["zone"] == zone])
                    for zone in ("medieval-grand-canal", "san-marco-basin", "giudecca-channel")
                }
                canal = zones["medieval-grand-canal"]
                basin = zones["san-marco-basin"]
                strokes = {f["properties"]["kind"]: shape(f["geometry"]) for f in bank_features["features"]}
                giudecca = zones["giudecca-channel"]
                self.assertLess(giudecca.union(basin).symmetric_difference(
                    self.medieval["medieval-giudecca-channel"].union(basin)).area * METRES_PER_DEGREE * METRES_PER_LONGITUDE, 1)
                for waterway in (canal, giudecca):
                    shared = waterway.boundary.intersection(basin.boundary)
                    self.assertGreater(shared.length, 0)
                    self.assertEqual(strokes["channel"].intersection(shared).length, 0)
                joined = union_all([canal, basin, giudecca])
                channel_strokes = joined.boundary
                if era == "c1200":
                    channel_strokes = channel_strokes.difference(cannaregio)
                    self.assertTrue(strokes["water"].equals(cannaregio.boundary.difference(joined)))
                self.assertTrue(strokes["channel"].equals(channel_strokes))

    def test_c1200_cannaregio_opens_into_the_grand_canal(self):
        data = load("early-medieval.json")
        old_cannaregio = project(self.medieval["medieval-cannaregio-channel"])
        cannaregio = project(shape(data["c1200SiteGeometry"]["medieval-cannaregio-channel"]))
        grand_canal = project(self.medieval["medieval-grand-canal"])
        banks = load("early-lagoon/waterway-banks.json")["c1200"]["features"]
        strokes = union_all([project(shape(feature["geometry"])) for feature in banks])
        # Sample a passage from inside Cannaregio across the mouth and into the Grand Canal.
        passage = project(LineString([(12.325995, 45.44290), (12.32641, 45.44234), (12.32662, 45.44222)]))
        self.assertTrue(cannaregio.is_valid)
        self.assertLess(old_cannaregio.intersection(grand_canal).area, 1)
        self.assertGreater(cannaregio.intersection(grand_canal).area, 100)
        self.assertTrue(cannaregio.union(grand_canal).covers(passage.buffer(4)))
        self.assertGreater(strokes.distance(passage), 4)
