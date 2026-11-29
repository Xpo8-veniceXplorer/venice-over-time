"""Run with uv run --with 'shapely==2.2.0' --with 'pyproj==3.8.0' --with numpy python -m unittest discover -s test -p 'measure_1808_residuals_test.py'."""

from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import unittest

from shapely.affinity import translate
from shapely.geometry import box

spec = spec_from_file_location('measure', Path(__file__).resolve().parents[1] / 'scripts/measure-1808-residuals.py')
measure = module_from_spec(spec)
spec.loader.exec_module(measure)

# A small 1808 house between two larger neighbours with different shapes.
HOUSE = box(0, 0, 10, 14)
WEST = box(-25, -5, -5, 15)
EAST = box(18, -10, 33, 20)
BUILDINGS = measure.Buildings([('house', HOUSE), ('west', WEST), ('east', EAST)])


def units(house_shift, neighbour_shift):
    return {1: translate(HOUSE, *house_shift), 2: translate(WEST, *neighbour_shift), 3: translate(EAST, *neighbour_shift)}


class MeasureTest(unittest.TestCase):
    def test_a_house_moving_with_its_neighbours_is_measured(self):
        result = measure.measure('house', HOUSE, units((2, -1), (2, -1)), BUILDINGS, fabric=True)
        self.assertEqual(result['ctrnUnits'], [1])
        self.assertAlmostEqual(result['eastMeters'], -2, delta=0.1)
        self.assertAlmostEqual(result['northMeters'], 1, delta=0.1)

    def test_neighbours_that_disagree_with_the_house_reject_it(self):
        moved = units((6, 0), (0, 0))
        self.assertIsNotNone(measure.measure('house', HOUSE, moved, BUILDINGS))
        self.assertIsNone(measure.measure('house', HOUSE, moved, BUILDINGS, fabric=True))

    def test_a_house_without_surrounding_fabric_is_not_held_out(self):
        alone = measure.Buildings([('house', HOUSE)])
        self.assertIsNone(measure.measure('house', HOUSE, {1: translate(HOUSE, 2, -1)}, alone, fabric=True))

    def test_arpav_buildings_outside_the_chosen_window_do_not_count_as_surroundings(self):
        # Only a small shed corroborates the shift; the large ARPAV block lies in the search margin.
        shed = box(12, 2, 13.5, 3.5)
        buildings = measure.Buildings([('house', HOUSE), ('north', box(-1, 16, 15, 22)), ('shed', shed),
                                       ('west', box(-10, -8, -1, 22)), ('east', box(15, -8, 20, 22))])
        moved = {1: translate(HOUSE, 2, -1), 2: translate(shed, 2, -1), 3: box(-30, -28, -20, 42)}
        self.assertIsNotNone(measure.measure('house', HOUSE, moved, buildings))
        self.assertIsNone(measure.measure('house', HOUSE, moved, buildings, fabric=True))


if __name__ == '__main__':
    unittest.main()
