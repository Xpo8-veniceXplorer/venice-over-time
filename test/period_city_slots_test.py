"""Unit checks for the city edition slot table and the bake helpers that walk it.

uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'period_city_slots_test.py'
"""

from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts'
sys.path.insert(0, str(SCRIPTS))
from period_city import slots  # noqa: E402
from period_city.bake import drop_caps, restyle, retire  # noqa: E402

spec = spec_from_file_location('roofscape_build', SCRIPTS / 'roofscape-build.py')
roofscape = module_from_spec(spec)
spec.loader.exec_module(roofscape)


def with_slot_half():
    """The table with an edition at slot 0.5, where c. 1600 is to go."""
    return patch.object(slots, 'SLOTS', (0, 0.5, 1, 2, 3, 4, 5, 6, 7))


def item(tier, first, last):
    return {'type': 'Feature', 'geometry': None, 'properties': dict(
        building_id='osm-1-a', tier=tier, first=first, last=last, height=10, base=0, height_grade='D')}


def block(first):
    return {'type': 'Feature', 'geometry': None, 'properties': dict(
        building_id='roof-1-block-1', tier='wall', height_source='period-city-blocks', first=first, last=first,
        height=9, tone=1)}


def runs(buildings):
    return [(props['first'], props['last']) for props in (feature['properties'] for feature in buildings)]


class Table(unittest.TestCase):
    def test_the_editions_run_in_date_and_slot_order_with_a_bit_each(self):
        years = [year for _, year, _, _ in slots.EDITIONS]
        bits = [bit for _, _, _, bit in slots.EDITIONS]
        self.assertEqual(years, sorted(years))
        self.assertEqual(list(slots.SLOTS), sorted(set(slots.SLOTS)))
        self.assertEqual(len(set(bits)), len(bits))
        self.assertEqual([slots.ERA[slot] for slot in slots.SLOTS], list(slots.ERAS))
        self.assertEqual([slots.SLOT[era] for era in slots.ERAS], list(slots.SLOTS))

    def test_the_integer_slots_walk_like_a_range(self):
        self.assertEqual(slots.between(2, 5), [2, 3, 4, 5])
        self.assertEqual([slots.following(slot) for slot in slots.SLOTS], [1, 2, 3, 4, 5, 6, 7, 8])
        self.assertEqual([slots.preceding(slot) for slot in slots.SLOTS], [-1, 0, 1, 2, 3, 4, 5, 6])

    def test_a_fractional_slot_lies_between_its_neighbours(self):
        with with_slot_half():
            self.assertEqual(slots.between(0, 1), [0, 0.5, 1])
            self.assertEqual(slots.following(0), 0.5)
            self.assertEqual(slots.preceding(1), 0.5)


class C1600(unittest.TestCase):
    def test_c1600_takes_slot_half_and_bit_8_between_1500_and_c1729(self):
        self.assertEqual(slots.EDITIONS[1], ('c1600', 1600, 0.5, 8))
        self.assertEqual(slots.SLOT['c1600'], 0.5)
        self.assertEqual(slots.ERA[0.5], 'c1600')
        self.assertEqual(slots.BIT['c1600'], 8)
        self.assertEqual(slots.EVERY_SLOT, (0, 0.5, 1, 2, 3, 4, 5, 6, 7))

    def test_every_edition_mask_holds_bit_8(self):
        # The edition masks are JavaScript numbers read with 1 << bit (src/domestic-facades.js), which hold 31 bits.
        for era, _, _, bit in slots.EDITIONS:
            self.assertLess(bit, 31, era)
            self.assertEqual((1 << bit) & 0xFFFFFFFF, 1 << bit, era)
        self.assertEqual(sum(1 << bit for bit in slots.BIT.values()), 0b111111111)

    def test_the_bake_walks_the_baked_editions_and_c1600_is_derived(self):
        self.assertEqual(slots.DERIVED, frozenset({'c1600'}))
        self.assertNotIn(0.5, slots.SLOTS)
        self.assertNotIn('c1600', slots.ERAS)
        self.assertEqual(slots.between(0, 1), [0, 1])
        self.assertEqual(slots.following(0), 1)

    def test_the_full_walk_includes_slot_half(self):
        self.assertEqual(slots.between(0, 1, slots.EVERY_SLOT), [0, 0.5, 1])
        self.assertEqual(slots.following(0, slots.EVERY_SLOT), 0.5)
        self.assertEqual(slots.preceding(1, slots.EVERY_SLOT), 0.5)
        self.assertEqual(slots.following(0.5, slots.EVERY_SLOT), 1)


class FractionalSlot(unittest.TestCase):
    def test_retiring_slot_half_keeps_1500_and_c1729(self):
        buildings = [item('wall', 0, 7)]
        with with_slot_half():
            retire(buildings, {'osm-1-a': {0.5}})
        self.assertEqual(buildings[0]['properties']['ordinary_variants'],
                         [{'first': 0, 'last': 0}, {'first': 1, 'last': 7}])

    def test_retiring_1500_starts_the_run_at_slot_half(self):
        buildings = [item('wall', 0, 7)]
        with with_slot_half():
            retire(buildings, {'osm-1-a': {0}})
        self.assertEqual(buildings[0]['properties']['ordinary_variants'], [{'first': 0.5, 'last': 7}])

    def test_restyle_gives_slot_half_its_own_run(self):
        buildings = [item('wall', 0, 1)]
        with with_slot_half():
            restyle(buildings, {'osm-1-a': ({0.5}, {'height_grade': 'C'}, 12)})
        self.assertEqual([(*run, feature['properties']['height']) for run, feature in zip(runs(buildings), buildings)],
                         [(0, 0, 10), (0.5, 0.5, 12), (1, 1, 10)])

    def test_dropping_the_cap_in_slot_half_keeps_it_on_either_side(self):
        buildings = [item('roof', 0, 1)]
        with with_slot_half():
            drop_caps(buildings, {'osm-1-a': {0.5}})
        self.assertEqual(runs(buildings), [(0, 0), (1, 1)])


class BlockRoofs(unittest.TestCase):
    def test_a_unit_that_skips_c1600_keeps_a_roof_in_each_edition(self):
        # A unit inside a site of c. 1600 has no run at slot 0.5, so one roof would wrongly stand there.
        self.assertEqual(runs(roofscape.merge_unchanged_blocks([block(0), block(1)])), [(0, 0), (1, 1)])

    def test_units_join_only_across_consecutive_editions(self):
        with with_slot_half():
            apart = roofscape.merge_unchanged_blocks([block(0), block(1)])
            joined = roofscape.merge_unchanged_blocks([block(0), block(0.5), block(1)])
        self.assertEqual(runs(apart), [(0, 0), (1, 1)])
        self.assertEqual(runs(joined), [(0, 1)])

    def test_a_c1729_unit_built_back_to_c1600_joins_its_1500_run(self):
        # c. 1600 extends an unchanged c. 1729 unit to slot 0.5, so its run (0.5, 1) follows the 1500 run (0, 0).
        late = block(1)
        late['properties']['first'] = 0.5
        self.assertEqual(runs(roofscape.merge_unchanged_blocks([block(0), late])), [(0, 1)])
        early = block(0)
        early['properties']['last'] = 0.5
        self.assertEqual(runs(roofscape.merge_unchanged_blocks([early, block(1)])), [(0, 1)])


if __name__ == '__main__':
    unittest.main()
