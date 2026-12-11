"""Unit checks for the island areas' dated input (research/notes/city/islands-bake.md).

uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'period_city_islands_test.py'
"""

from pathlib import Path
import sys
import unittest

from shapely.geometry import Point, box, mapping

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from period_city import islands  # noqa: E402
from period_city.slots import SLOT  # noqa: E402

GRADES = dict(position='C', footprint='C', height='C', roof='C', appearance='D', date='C')
SOURCE = [dict(id='dated-plan', title='A dated plan', url='https://example.org/plan')]
NOTE = dict(en='A dated plan shows the block.', it='Una pianta datata mostra l’isolato.')


def entry(**changes):
    return dict(dict(grades=GRADES, sources=SOURCE, note=NOTE), **changes)


class DatedInput(unittest.TestCase):
    def test_the_checked_in_inputs_are_valid_and_supply_no_edition_yet(self):
        inputs = islands.load_inputs()
        self.assertEqual(sorted(inputs), sorted(islands.AREAS))
        self.assertTrue(all(not data['editions'] for data in inputs.values()))

    def test_without_input_an_outline_stands_only_in_today(self):
        self.assertEqual(islands.standing_slots({}, 'island-ctrn-a', Point(0, 0)), [SLOT['today']])

    def test_the_built_extent_keep_and_remove_lists_place_an_outline(self):
        extent = mapping(box(12.35, 45.45, 12.36, 45.46))
        inside = islands.project(Point(12.355, 45.455))
        outside = islands.project(Point(12.37, 45.455))
        entries = {'1846': entry(builtExtent=extent, remove=['island-ctrn-gone']), '1997': entry(keep=['island-ctrn-kept'])}
        self.assertEqual(islands.standing_slots(entries, 'island-ctrn-a', inside), [SLOT['1846'], SLOT['today']])
        self.assertEqual(islands.standing_slots(entries, 'island-ctrn-a', outside), [SLOT['today']])
        self.assertEqual(islands.standing_slots(entries, 'island-ctrn-gone', inside), [SLOT['today']])
        self.assertEqual(islands.standing_slots(entries, 'island-ctrn-kept', outside), [SLOT['1997'], SLOT['today']])

    def test_the_storey_rule_takes_its_cap(self):
        self.assertEqual(islands.storey_height(box(0, 0, 10, 20), {'rule': 'storey-rule'}), 12.4)
        self.assertEqual(islands.storey_height(box(0, 0, 10, 20), {'rule': 'storey-rule', 'storeyCap': 2}), 6.2)
        self.assertEqual(islands.storey_height(box(0, 0, 5, 5), {'rule': 'storey-rule', 'storeyCap': 3}), 6.2)

    def test_validation_rejects_incomplete_entries(self):
        valid = dict(area='murano', editions={'1846': entry(builtExtent=mapping(box(0, 0, 1, 1)))})
        self.assertIs(islands.validate(valid, 'murano'), valid)
        for data, message in [
            (dict(area='lido', editions={}), 'area must be murano'),
            (dict(area='murano', editions={'today': entry(keep=['x'])}), 'not an edition'),
            (dict(area='murano', editions={'1846': entry(keep=['x'], grades=dict(GRADES, date='E'))}), 'grades'),
            (dict(area='murano', editions={'1846': entry(keep=['x'], sources=[])}), 'cite its sources'),
            (dict(area='murano', editions={'1846': entry(keep=['x'], note={'en': 'x'})}), 'Italian note'),
            (dict(area='murano', editions={'1846': entry(height={'rule': 'guess'})}), 'height needs a rule'),
            (dict(area='murano', editions={'1846': entry(surfaces=[dict(id='a', kind='lake', geometry={})])}), 'each surface'),
            (dict(area='murano', editions={'1846': entry(towers=[])}), 'unknown keys'),
        ]:
            with self.assertRaisesRegex(ValueError, message):
                islands.validate(data, 'murano')


if __name__ == '__main__':
    unittest.main()
