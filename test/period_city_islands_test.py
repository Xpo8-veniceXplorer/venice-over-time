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
        self.assertTrue(islands.restricted_sources())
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

    def scope(self, area='murano'):
        areas = islands.area_polygons()
        restricted = {'https://asve.arianna4.cloud/patrimonio/007ec096-6b9d-43bc-a4a5-301a3a30fa2a'}
        return islands.context(area, areas, {'island-ctrn-a', 'island-ctrn-b'}, restricted)

    def test_validation_accepts_a_complete_entry_on_its_own_area(self):
        murano = mapping(box(12.350, 45.455, 12.355, 45.458))
        valid = dict(area='murano', editions={'1846': entry(builtExtent=murano, keep=['island-ctrn-a'], height={'rule': 'today'},
                                                             surfaces=[dict(id='sacca', kind='water', geometry=murano)],
                                                             landmarks={'murano-donato': 'present'})})
        self.assertIs(islands.validate(valid, 'murano', self.scope()), valid)

    def test_validation_rejects_bad_types_foreign_ground_and_restricted_sources(self):
        murano = mapping(box(12.350, 45.455, 12.355, 45.458))
        rialto = mapping(box(12.334, 45.437, 12.337, 45.439))
        sheet = dict(id='burano-73', title='Austrian sheet', url='https://asve.arianna4.cloud/patrimonio/007ec096-6b9d-43bc-a4a5-301a3a30fa2a')
        for data, message in [
            (dict(area='lido', editions={}), 'area must be murano'),
            (dict(area='murano', editions={'today': entry(keep=['island-ctrn-a'])}), 'not an edition'),
            (dict(area='murano', editions={'1846': entry(keep=['island-ctrn-a'], grades=dict(GRADES, date='E'))}), 'grades'),
            (dict(area='murano', editions={'1846': entry(keep=['island-ctrn-a'], sources=[])}), 'cite its sources'),
            (dict(area='murano', editions={'1846': entry(keep=['island-ctrn-a'], note={'en': 'x'})}), 'Italian note'),
            (dict(area='murano', editions={'1846': entry(height={'rule': 'guess'})}), 'height needs a rule'),
            (dict(area='murano', editions={'1846': entry(height={'rule': 'storey-rule', 'storeyCap': True})}), 'height needs a rule'),
            (dict(area='murano', editions={'1846': entry(surfaces=[dict(id='a', kind='lake', geometry=murano)])}), 'each surface'),
            (dict(area='murano', editions={'1846': entry(towers=[])}), 'unknown keys'),
            # The review's cases: a water polygon over Rialto, a restricted source, a point extent, a string keep list,
            # landmarks as a list and an ID outside the area's stock.
            (dict(area='murano', editions={'1846': entry(surfaces=[dict(id='rialto', kind='water', geometry=rialto)])}),
             'leaves the area'),
            (dict(area='murano', editions={'1846': entry(surfaces=[dict(id='rialto', kind='water', geometry=rialto)])}),
             'reaches the city'),
            (dict(area='murano', editions={'1846': entry(keep=['island-ctrn-a'], sources=[sheet])}), 'restricted'),
            (dict(area='murano', editions={'1846': entry(keep=['island-ctrn-a'], sources=[dict(SOURCE[0], public=False)])}),
             'restricted'),
            (dict(area='murano', editions={'1846': entry(builtExtent=dict(type='Point', coordinates=[12.35, 45.45]))}),
             'builtExtent must be'),
            (dict(area='murano', editions={'1846': entry(keep='island-ctrn-a')}), 'keep must be a list'),
            (dict(area='murano', editions={'1846': entry(landmarks=['murano-donato'])}), 'landmarks must map'),
            (dict(area='murano', editions={'1846': entry(remove=['island-ctrn-elsewhere'])}), 'outside the murano stock'),
            (dict(area='murano', editions={'1846': entry(builtExtent=mapping(box(12.40, 45.48, 12.42, 45.49)))}),
             'reaches the city or another island area'),
        ]:
            with self.assertRaisesRegex(ValueError, message):
                islands.validate(data, 'murano', self.scope())


if __name__ == '__main__':
    unittest.main()
