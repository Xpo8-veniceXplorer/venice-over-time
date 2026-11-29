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
from period_city.bake import (FACADE, Carryback, Evidence, agreeing_estimate, church_remainders,  # noqa: E402
                              follows_pipeline, height_free, kept_reason_1997_today, kept_treatment, retire, restyle,
                              ridge_bearing, ridges_to_rise, roof_only, roof_props, sample_draws, small_structure)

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


    def test_restyle_takes_a_height_per_edition_and_joins_equal_runs(self):
        buildings = [item('wall'), item('roof')]
        changes = {'height_grade': 'C', 'height_source': 'period-city-typology'}
        restyle(buildings, {'osm-1-a': {0: (changes, 9.3), 1: (changes, 12.4), 2: (changes, 12.4), 3: (changes, 12.4)}})
        runs = [(p['tier'], p['first'], p['last'], p['height'], p['height_grade'])
                for p in (feature['properties'] for feature in buildings)]
        self.assertEqual(runs, [
            ('wall', 0, 0, 9.3, 'C'), ('wall', 1, 3, 12.4, 'C'), ('wall', 4, 7, 10, 'D'),
            ('roof', 0, 0, 10.25, 'C'), ('roof', 1, 3, 13.35, 'C'), ('roof', 4, 7, 10.95, 'D'),
        ])


class KeptWalls(unittest.TestCase):
    def test_rialto_finishes_and_dated_stock_follow_the_pipeline_while_cards_keep_their_massing(self):
        today = {'osm-1-a': {}, 'osm-2-b': {}, 'osm-3-c': {}}
        bespoke = {7: {'osm-1-a': ['domestic-facade:rialto'], 'osm-2-b': ['card', 'frontage']},
                   6: {'osm-2-b': ['domestic-facade:giudecca']}}
        special = {6: {'osm-3-c': 'dated-stock'}, 7: {'osm-3-c': 'landmark-silhouette'}}
        reviewed = {(6, 'osm-1-a')}
        self.assertIsNone(kept_reason_1997_today('osm-1-a', 7, bespoke, reviewed, special, today))
        self.assertEqual(kept_reason_1997_today('osm-2-b', 7, bespoke, reviewed, special, today), 'individual:card,frontage')
        self.assertEqual(kept_reason_1997_today('osm-2-b', 6, bespoke, reviewed, special, today),
                         'individual:domestic-facade:giudecca')
        # The 1997 pipeline supersedes the signed reviews' placeholder height.
        self.assertIsNone(kept_reason_1997_today('osm-1-a', 6, bespoke, reviewed, special, today))
        self.assertIsNone(kept_reason_1997_today('osm-3-c', 6, bespoke, reviewed, special, today))
        self.assertEqual(kept_reason_1997_today('osm-3-c', 7, bespoke, reviewed, special, today), 'special:landmark-silhouette')
        self.assertEqual(kept_reason_1997_today('osm-4-d', 7, bespoke, reviewed, special, today), 'no-today-estimate')

    def test_a_kept_height_publishes_only_an_estimate_within_half_a_metre(self):
        row = {'source': 'arpav-ctrn-edifici', 'height': 16.8}
        levels = {'tags': {'building:levels': '3'}}
        self.assertEqual(agreeing_estimate(11, row, levels, 3.7112), 'osm-levels')
        self.assertEqual(agreeing_estimate(16.5, row, levels, 3.7112), 'arpav-ctrn-edifici')
        self.assertEqual(agreeing_estimate(17, None, {'tags': {'height': '17'}}, 3.7112), 'osm-height')
        self.assertIsNone(agreeing_estimate(5, row, levels, 3.7112))
        self.assertIsNone(agreeing_estimate(15, None, {'tags': {'height': 'tall'}}, 3.7112))


class KeptClasses(unittest.TestCase):
    def test_piers_small_structures_and_modern_works_are_not_carried_back_as_housing(self):
        for tags in ({'building': 'yes', 'man_made': 'pier'}, {'building': 'roof'}, {'building': 'boathouse'},
                     {'building': 'yes', 'man_made': 'storage_tank'}):
            self.assertTrue(small_structure({'tags': tags}), tags)
        self.assertTrue(small_structure({'container': {'tags': {'building': 'greenhouse'}}}))
        for row in ({'tags': {'building': 'house'}}, {'tags': {'building': 'church'}}, {}):
            self.assertFalse(small_structure(row), row)

    def test_only_listed_or_pilot_facades_and_dated_stock_follow_the_pipeline_before_1997(self):
        bespoke = {0: {'a': ['domestic-facade:rialto'], 'b': ['domestic-facade:block', 'frontage'], 'c': ['held']}}
        special = {0: {'d': 'dated-stock', 'e': 'dogana-c1729-base'}}
        self.assertEqual([follows_pipeline(i, 0, bespoke, special) for i in 'abcde'], [True, False, False, True, False])

    def test_roof_fittings_and_the_bovolo_record_leave_the_height_free_while_cards_holds_and_frontages_do_not(self):
        bovolo = 'osm-19269730-81d2e2beac69b1ba'
        bespoke = {0: {'a': ['domestic-facade:rialto', 'roof-fitting'], 'b': ['roof-fitting'], 'c': ['held'],
                       'd': ['card', 'frontage'], bovolo: ['frontage'], 'e': ['frontage']}}
        self.assertEqual([height_free(i, 0, bespoke) for i in ['a', 'b', 'c', 'd', bovolo, 'e', 'f']],
                         [True, True, False, False, True, False, False])
        # The phrase each record gives for the treatment, and the façade wording for dated stock.
        self.assertEqual(kept_treatment('a', 0, bespoke, {})[0], 'its listed or pilot façade and the chimney depicted on its roof')
        self.assertEqual(kept_treatment(bovolo, 0, bespoke, {})[0], 'its finish record')
        self.assertEqual(kept_treatment('g', 4, bespoke, {4: {'g': 'ala-napoleonica-relief'}}), ('its relief', 'il suo rilievo'))
        self.assertEqual(kept_treatment('h', 1, bespoke, {1: {'h': 'dated-stock'}}), FACADE)

    def test_an_outline_tagged_as_a_roof_stands_on_open_supports(self):
        self.assertTrue(roof_only({'tags': {'building': 'roof', 'man_made': 'pier'}}))
        self.assertTrue(roof_only({'container': {'tags': {'building': 'roof'}}}))
        self.assertTrue(roof_only({'tags': {'building:part': 'roof'}}))
        self.assertFalse(roof_only({'tags': {'building': 'yes'}, 'container': {'tags': {'building': 'roof'}}}))


def square(side):
    return Polygon([(0, 0), (side, 0), (side, side), (0, side)])


class TaggedRoofs(unittest.TestCase):
    def test_a_tagged_roof_becomes_the_roof_bake_form(self):
        self.assertEqual(roof_props(dict(shape='gabled', rise=6)), dict(roof_rise=6, roof_form='gable'))
        self.assertEqual(roof_props(dict(shape='hipped', rise=0.5)), dict(roof_rise=0.5, roof_form='hip'))
        self.assertEqual(roof_props(dict(shape='pyramidal', rise=3)), dict(taper_rise=3))
        # A skillion facing 245° rises towards 65°, nearest east.
        self.assertEqual(roof_props(dict(shape='skillion', rise=3.4, direction='245')),
                         dict(roof_rise=3.4, roof_form='lean-to', roof_high_side='east'))
        self.assertEqual(roof_props(dict(shape='gabled', rise=1.5, orientation='across')),
                         dict(roof_rise=1.5, roof_form='gable', gable_across_rise=1.5))

    def test_the_overview_caps_reach_the_top_of_a_tagged_roof_and_no_higher(self):
        wall, cap, ridge = item('wall'), item('roof'), item('ridge')
        wall['properties']['roof_rise'] = 6
        tiers = [wall, cap, ridge]
        ridges_to_rise(tiers)
        self.assertEqual([p['properties']['height'] for p in tiers], [10, 10.95, 16])
        # A half-metre roof lowers the cap to its top and leaves no ridge above it.
        wall, cap, ridge = item('wall'), item('roof'), item('ridge')
        wall['properties']['roof_rise'] = 0.5
        tiers = [wall, cap, ridge]
        ridges_to_rise(tiers)
        self.assertEqual([(p['properties']['tier'], p['properties']['height']) for p in tiers], [('wall', 10), ('roof', 10.5)])


class ChurchRemainders(unittest.TestCase):
    def test_a_strip_along_the_church_falls_but_a_compact_remainder_stands(self):
        # An L-shaped strip 2.5 m wide around a 20 m church corner, with one 3.2 m wide arm.
        strip = Polygon([(0, 0), (25, 0), (25, 25), (22.5, 25), (22.5, 2.5), (0, 2.5)]).union(
            Polygon([(0, 0), (3.2, 0), (3.2, 20), (0, 20)]))
        compact = square(8)
        self.assertEqual(church_remainders([strip, compact]), [compact])


class KeptMassing(unittest.TestCase):
    def test_a_kept_wall_takes_the_estimate_height_and_grades_whatever_it_is_kept_for(self):
        carryback = Carryback.__new__(Carryback)
        carryback.evidence = Evidence()
        changes = dict(height_source='period-city-kept', height_method='period-city-blocks', parcel_id='epfl1808-1',
                       position_grade='C', footprint_grade='C', height_grade='C', roof_grade='C', appearance_grade='C',
                       date_grade='C')
        sources = {attribute: ['openstreetmap'] for attribute in ('position', 'footprint', 'height', 'roof', 'appearance', 'date')}
        # A listed façade keeps the record's own prefix; a card, hold, frontage, model, relief or roof fitting takes f.
        values, height = carryback.kept_record('b', 'block', {'en': 'n', 'it': 'n'}, sources, changes, 9.3, FACADE)
        self.assertEqual((height, values['evidence_id'][0], values['height_source']), (9.3, 'b', 'period-city-kept'))
        for kept_for in (('the hold of its district audit', ''), ('its evidence card', ''), ('the chimney depicted on its roof', '')):
            values, height = carryback.kept_record('b', 'block', {'en': kept_for[0], 'it': ''}, sources, changes, 9.3, kept_for)
            self.assertEqual((height, values['evidence_id'][0], values['height_grade'], values['parcel_id']),
                             (9.3, 'f', 'C', 'epfl1808-1'))

    def test_the_santa_croce_1913_audit_draws_keep_their_audit_grades(self):
        draws = sample_draws()
        self.assertEqual(sorted(identifier for _, identifier in draws), [
            'osm-18047380-410130edb3059d4f', 'osm-20804300-5652869f1f7e461d', 'osm-20901570-41c26caf054b131b',
            'osm-8176808360-747f362c1293cebd'])
        self.assertEqual({edition for edition, _ in draws}, {5})
        for values in draws.values():
            self.assertEqual(set(values.values()), {'D'})
            self.assertEqual(len(values), 6)

    def test_the_italian_frontage_phrase_does_not_repeat_facciata(self):
        bespoke = {0: {'a': ['domestic-facade:block', 'frontage']}}
        self.assertEqual(kept_treatment('a', 0, bespoke, {})[1], 'la sua facciata schedata o pilota e il suo fronte')


class StoreyRule(unittest.TestCase):
    def rule(self, today=None):
        carryback = Carryback.__new__(Carryback)
        carryback.today, carryback.evidence = today or {}, Evidence()
        return carryback

    def test_footprint_area_sets_the_storeys_and_1500_lowers_housing_by_one(self):
        carryback = self.rule()
        for side, edition, height in [(6, 2, 6.2), (10, 2, 9.3), (20, 2, 12.4), (6, 0, 6.2), (20, 0, 9.3), (30, 0, 12.4)]:
            changes, value = carryback.storey_estimate('outside-1808-coverage', 'osm-1-a', edition, square(side), 10)
            self.assertEqual(value, height, (side, edition))
            self.assertEqual((changes['height_source'], changes['height_method'], changes['height_grade']),
                             ('period-city-typology', 'footprint-area', 'C'))
            self.assertNotIn('facade_type', changes)

    def test_a_church_or_tall_component_keeps_its_today_height_without_a_house_facade(self):
        carryback = self.rule({'osm-1-a': dict(height=31.2, source='osm-height', type='church'),
                               'osm-2-b': dict(height=8.4, source='ctrn-type-median', type='casa')})
        changes, value = carryback.storey_estimate('post-1808-ground', 'osm-1-a', 0, square(20), 10)
        self.assertEqual((value, changes['facade_type'], changes['height_method']), (31.2, 'none', 'osm-height'))
        changes, value = carryback.storey_estimate('post-1808-ground', 'osm-2-b', 3, square(10), 10)
        self.assertEqual((value, changes['facade_type']), (9.3, 'casa'))
        self.assertEqual(changes['date_grade'], 'D')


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
