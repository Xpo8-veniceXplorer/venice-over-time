"""Unit checks for the Today island stock's grades (research/notes/city/islands-bake.md#grades).

uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'island_stock_test.py'
"""

import importlib.util
from pathlib import Path
import unittest

from shapely.geometry import box

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts' / 'island-stock.py'
spec = importlib.util.spec_from_file_location('island_stock', SCRIPT)
stock = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stock)


def outline(**tags):
    return dict(ref='way/1', version=1, tags=tags)


def mapped(tags):
    """An OpenStreetMap outline that the survey misses, drawn on its own."""
    return dict(geometry=box(0, 0, 10, 10), source='osm', iou=None, match=tags, container=tags, method='storey-rule')


def surveyed(match=None, iou=0.0, container=None):
    return dict(geometry=box(0, 0, 10, 10), source='ctrn', iou=iou, match=match, container=container, method='storey-rule')


class AppearanceGrade(unittest.TestCase):
    """Appearance is C only where OpenStreetMap types the building; a type read from the footprint's size is D."""

    def test_an_outline_tagged_only_building_yes_is_graded_d(self):
        row = mapped(outline(building='yes'))
        self.assertEqual(stock.kind_of(row), 'house')
        self.assertEqual(stock.grades(row)['appearance'], 'D')

    def test_a_typed_outline_is_graded_c(self):
        row = mapped(outline(building='church'))
        self.assertEqual(stock.kind_of(row), 'church')
        self.assertEqual(stock.grades(row)['appearance'], 'C')

    def test_a_survey_footprint_takes_its_container_s_type(self):
        self.assertEqual(stock.grades(surveyed(container=outline(building='yes')))['appearance'], 'D')
        self.assertEqual(stock.grades(surveyed(container=outline(building='house')))['appearance'], 'C')
        self.assertEqual(stock.grades(surveyed())['appearance'], 'D')

    def test_a_typed_match_grades_c_without_a_container(self):
        # A match of IoU 0.4 or more lends its tags even where it covers under half the footprint, so holds no container.
        row = surveyed(match=outline(building='industrial'), iou=0.45)
        self.assertEqual(stock.kind_of(row), 'industrial')
        self.assertEqual(stock.grades(row)['appearance'], 'C')
        # A weaker match lends nothing.
        self.assertEqual(stock.grades(surveyed(match=outline(building='industrial'), iou=0.3))['appearance'], 'D')


if __name__ == '__main__':
    unittest.main()
