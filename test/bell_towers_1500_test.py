"""Unit checks for the carried rule and the closed shafts of the citywide bell-tower rule (research/data/period-city/bell-towers.json).

uv run --with 'shapely==2.2.0' python -m unittest discover -s test -p 'bell_towers_1500_test.py'
"""

from pathlib import Path
import sys
import unittest
from unittest import mock

from shapely.geometry import Polygon

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from period_city import bake  # noqa: E402

SHAFT = 'osm-1625090162-dab9100e2c3cfa51'  # The Madonna dell'Orto shaft, read on the 1500 woodcut.
GRISOSTOMO = 'osm-1629510362-14bba8ce62308626'  # San Giovanni Grisostomo's tower, completed in 1590.


def slots(before):
    """Context.slots for events that each come after the editions in `before`."""
    return lambda event_id, state: set(before.get(event_id, ())) if state == 'before' else set()


class Carried(unittest.TestCase):
    def test_a_tower_with_a_positive_reading_stands_in_the_editions_it_lists(self):
        self.assertTrue(bake.carried_tower(slots({}), SHAFT, 0))
        self.assertTrue(bake.carried_tower(slots({}), SHAFT, 1))
        self.assertFalse(bake.carried_tower(slots({}), SHAFT, 2))
        # The upper volume above the shaft, whose dome the model omits, is carried back to c. 1729 only.
        self.assertFalse(bake.carried_tower(slots({}), 'osm-8159542892-625d829f779bb33b', 0))
        self.assertTrue(bake.carried_tower(slots({}), 'osm-8159542892-625d829f779bb33b', 1))

    def test_a_tower_whose_construction_is_dated_after_the_edition_does_not(self):
        event = bake.TOWER_OUTLINES[GRISOSTOMO]['event']
        self.assertFalse(bake.carried_tower(slots({event: {0}}), GRISOSTOMO, 0))
        # Even listed under carried, its own dated construction keeps it out of the editions before it.
        listed = {**bake.TOWER_OUTLINES[GRISOSTOMO], 'carried': ['1500', 'c1729']}
        with mock.patch.dict(bake.TOWER_OUTLINES, {GRISOSTOMO: listed}):
            self.assertFalse(bake.carried_tower(slots({event: {0}}), GRISOSTOMO, 0))
            self.assertTrue(bake.carried_tower(slots({event: {0}}), GRISOSTOMO, 1))

    def test_an_outline_or_stock_wall_not_in_the_rule_is_never_carried(self):
        self.assertFalse(bake.carried_tower(slots({}), 'osm-8183839752-b69c2c595f5e1506', 0))  # San Trovaso, rebuilt 1690
        self.assertFalse(bake.carried_tower(slots({}), 'osm-1-a', 0))


def square(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


class ClosedShaft(unittest.TestCase):
    def test_the_hole_the_upper_part_fills_closes(self):
        shaft = Polygon(square(0, 0, 10, 10), [square(3, 3, 7, 7)])
        closed = bake.close_shaft(shaft, Polygon(square(3, 3, 7, 7)))
        self.assertEqual((len(closed.interiors), closed.area), (0, 100))

    def test_an_opening_inside_the_upper_part_stays_open(self):
        # An upper footprint with an inner ring, as Santo Stefano's has (review round 2, N1).
        shaft = Polygon(square(0, 0, 10, 10), [square(3, 3, 7, 7)])
        upper = Polygon(square(3, 3, 7, 7), [square(4, 4, 6, 6)])
        closed = bake.close_shaft(shaft, upper)
        self.assertEqual((len(closed.interiors), closed.area), (1, 96))
        self.assertTrue(closed.interiors[0].equals(Polygon(square(4, 4, 6, 6)).exterior))

    def test_a_hole_that_the_upper_part_does_not_fill_stays_open(self):
        shaft = Polygon(square(0, 0, 10, 10), [square(1, 1, 2, 2)])
        closed = bake.close_shaft(shaft, Polygon(square(3, 3, 7, 7)))
        self.assertEqual((len(closed.interiors), closed.area), (1, 99))


if __name__ == '__main__':
    unittest.main()
