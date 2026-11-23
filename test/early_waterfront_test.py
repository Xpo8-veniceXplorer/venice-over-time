"""Check the generated medieval waterfront with the site geometries it serves."""

import json
import math
from pathlib import Path
import unittest

from shapely import affinity, box, union_all
from shapely.geometry import LineString, Point, shape

DATA = Path(__file__).resolve().parents[1] / "data"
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

    def test_terrain_partitions_the_shared_extent(self):
        # The generated partition is shared by the three scenarios of each edition.
        for era, terrain in self.terrain.items():
            with self.subTest(era=era):
                polygons = [geom for _, geom in terrain]
                self.assertTrue(all(geom.is_valid and geom.area > 0 for geom in polygons))
                extent = union_all(polygons)
                self.assertLess(abs(sum(p.area for p in polygons) - extent.area), .01)
                self.assertLess(extent.symmetric_difference(self.extent).area, .01)

    def test_waterfront_chronology(self):
        for era, terrain in self.terrain.items():
            with self.subTest(era=era):
                zones = {feature["zone"] for feature, _ in terrain}
                for zone in ("san-marco-basin", "medieval-grand-canal", "rialto-west-bank", "rialto-east-bank"):
                    self.assertEqual(zone in zones, era in FRONTAGES)
                self.assertEqual("rivoalto-channel" in zones, era in ("421", "c540", "c700", "c840"))
                self.assertEqual("grand-canal-1500" in zones, era == "1500")

    def test_basin_sits_seaward_of_the_palace_and_piazza(self):
        piazza = project(LineString([(12.33792, 45.43413), (12.33943, 45.43442)]))
        molo_water = project(Point(12.3405, 45.43325))
        for era, frontage_id in FRONTAGES.items():
            terrain = self.terrain[era]
            # Both palace footprints start with the lagoon-facing edge.
            front = project(LineString(self.ducal[frontage_id].exterior.coords[:2]))
            for scenario, water_level in enumerate(SCENARIOS):
                with self.subTest(era=era, water=water_level):
                    land = surfaces(terrain, scenario, "land")
                    water = surfaces(terrain, scenario, "channel")
                    self.assertTrue(land.covers(front) and land.covers(piazza))
                    self.assertTrue(water.covers(molo_water))
                    for fraction in (0, .25, .5, .75, 1):
                        distance = front.interpolate(fraction, normalized=True).distance(water)
                        self.assertTrue(5 <= distance <= 25, f"frontage setback {distance:.1f} m")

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
