"""Unit checks for the pipeline integration helpers of the city bake.

uv run --with 'shapely==2.2.0' python -m unittest discover -s test -p 'period_city_bake_test.py'
"""

from importlib.util import module_from_spec, spec_from_file_location
import math
from pathlib import Path
import sys
import unittest

from shapely.geometry import Polygon

SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts'
sys.path.insert(0, str(SCRIPTS))
from period_city.bake import retire, restyle, ridge_bearing  # noqa: E402

spec = spec_from_file_location('roofscape_build', SCRIPTS / 'roofscape-build.py')
roofscape = module_from_spec(spec)
spec.loader.exec_module(roofscape)


def item(tier, first=0, last=7, building_id='osm-1-a'):
    height = 10 if tier == 'wall' else 10.95 if tier == 'roof' else 11.8
    base = 0 if tier == 'wall' else 10 if tier == 'roof' else 10.95
    return {'type': 'Feature', 'geometry': None, 'properties': dict(
        building_id=building_id, tier=tier, first=first, last=last, height=height, base=base, height_grade='D')}


class RidgeBearing(unittest.TestCase):
    def test_grid_bearing_turns_to_true_north_at_venice(self):
        # Grid north lies 1.9° east of true north west of the zone 33 central meridian.
        self.assertAlmostEqual(ridge_bearing(12.335, 45.435, 90), 88.1, places=1)
        self.assertAlmostEqual(ridge_bearing(12.335, 45.435, 1), 179.1, places=1)


class Splitting(unittest.TestCase):
    def test_retire_removes_only_the_named_editions_across_tiers(self):
        buildings = [item('wall'), item('roof'), item('wall', first=6, last=7, building_id='osm-2-b')]
        retire(buildings, {'osm-1-a': {2, 3, 4, 5}})
        for feature in buildings[:2]:
            self.assertEqual(feature['properties']['ordinary_variants'], [{'first': 0, 'last': 1}, {'first': 6, 'last': 7}])
        self.assertNotIn('ordinary_variants', buildings[2]['properties'])

    def test_restyle_moves_roof_tiers_with_the_new_wall_height(self):
        buildings = [item('wall'), item('roof'), item('ridge')]
        restyle(buildings, {'osm-1-a': ({6}, {'height_grade': 'C', 'height_source': 'period-city-1997'}, 14.5)})
        runs = [(p['tier'], p['first'], p['last'], p['base'], p['height'], p['height_grade'])
                for p in (feature['properties'] for feature in buildings)]
        self.assertEqual(runs, [
            ('wall', 0, 5, 0, 10, 'D'), ('wall', 6, 6, 0, 14.5, 'C'), ('wall', 7, 7, 0, 10, 'D'),
            ('roof', 0, 5, 10, 10.95, 'D'), ('roof', 6, 6, 14.5, 15.45, 'C'), ('roof', 7, 7, 10, 10.95, 'D'),
            ('ridge', 0, 5, 10.95, 11.8, 'D'), ('ridge', 6, 6, 15.45, 16.3, 'C'), ('ridge', 7, 7, 10.95, 11.8, 'D'),
        ])
        self.assertEqual(buildings[1]['properties']['height_source'], 'period-city-1997')


class AlignedRidge(unittest.TestCase):
    def test_the_first_rectangle_edge_follows_the_ridge_bearing(self):
        footprint = Polygon([(0, 0), (20, 0), (20, 8), (0, 8)])
        for bearing, direction in ((0, (0, 1)), (90, (1, 0))):
            a, b = list(roofscape.aligned_rectangle(footprint, bearing).exterior.coords)[:2]
            length = math.dist(a, b)
            self.assertAlmostEqual((b[0] - a[0]) / length, direction[0])
            self.assertAlmostEqual((b[1] - a[1]) / length, direction[1])
        # A ridge across the long side still covers the whole footprint.
        self.assertTrue(roofscape.aligned_rectangle(footprint, 0).buffer(1e-9).covers(footprint))


if __name__ == '__main__':
    unittest.main()
