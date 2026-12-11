"""Unit checks for building c. 1600 back from c. 1729 (scripts/period_city/c1600.py).

uv run --python 3.13 --with 'pyproj==3.8.0' --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'period_city_c1600_test.py'
"""

import copy
import json
from pathlib import Path
import sys
import unittest

from shapely.geometry import Polygon, box

SCRIPTS = Path(__file__).resolve().parents[1] / 'scripts'
sys.path.insert(0, str(SCRIPTS))
from period_city import c1600  # noqa: E402

EVENTS = {event['id']: event for event in json.loads(
    (SCRIPTS.parent / 'research/data/period-city/events.json').read_text(encoding='utf-8'))['events']}
PACKET, BUILD = c1600.load()


def run(first, last):
    return {'first': first, 'last': last}


class Treatments(unittest.TestCase):
    def setUp(self):
        self.plan = c1600.treatments(EVENTS, PACKET, BUILD)

    def test_every_change_between_1500_and_c1729_is_decided(self):
        self.assertEqual(set(self.plan), set(c1600.changing(EVENTS)))

    def test_the_packet_reverts_its_25_later_events_and_keeps_the_ghetto_enclosure(self):
        reverted = {event_id for event_id, treatment in self.plan.items() if treatment == 'revert'}
        self.assertEqual(reverted, set(PACKET['revertFromC1729EventIds']) - {'ghetto-novissimo'})
        self.assertEqual(self.plan['ghetto-novissimo'], 'after')
        for event_id in ('salute-built', 'trinita-cleared-for-salute', 'dogana-da-mar-built', 'san-moise-rebuilt',
                         'ca-pesaro-built', 'teatro-san-moise-built', 'san-giacomo-di-rialto-replanned'):
            self.assertEqual(self.plan[event_id], 'revert', event_id)

    def test_works_under_way_are_sites_and_the_procuratie_nuove_are_partial(self):
        for event_id in ('prigioni-nuove-built', 'san-pietro-di-castello-rebuilt', 'san-lorenzo-rebuilt',
                         *PACKET['underWayEventIds'], 'fondamente-nove-sacche-filled', 'san-francesco-di-paola-rebuilt',
                         'san-giovanni-grisostomo-campanile-built'):
            self.assertEqual(self.plan[event_id], 'site', event_id)
        self.assertEqual(self.plan['procuratie-nuove-built'], 'partial')

    def test_changes_complete_by_1600_keep_the_c1729_state(self):
        for event_id in ('rialto-stone-bridge', 'redentore-built', 'libreria-sansoviniana-built', 'zecca-rebuilt',
                         'loggetta-built', 'fabbriche-vecchie-built', 'fabbriche-nuove-built', 'san-giorgio-maggiore-church',
                         *PACKET['otherCompleteEventIds']):
            # The packet counts San Francesco di Paola and San Giovanni Grisostomo's bell tower complete, but Stringa
            # describes both as just finished in 1604, so the build marks them as works under way (review of 7eb2636d8).
            if event_id not in ('san-francesco-di-paola-rebuilt', 'san-giovanni-grisostomo-campanile-built'):
                self.assertEqual(self.plan[event_id], 'after', event_id)

    def test_a_change_under_way_without_a_treatment_is_refused(self):
        build = copy.deepcopy(BUILD)
        del build['treatments']['san-lorenzo-rebuilt']
        with self.assertRaisesRegex(ValueError, 'san-lorenzo-rebuilt: under way in 1600'):
            c1600.treatments(EVENTS, PACKET, build)

    def test_keeping_a_reverted_change_needs_a_reason(self):
        build = copy.deepcopy(BUILD)
        build['treatments']['salute-built'] = {'treatment': 'after'}
        with self.assertRaisesRegex(ValueError, 'salute-built: the packet reverts it'):
            c1600.treatments(EVENTS, PACKET, build)

    def test_a_treatment_for_an_unchanged_event_is_refused(self):
        build = copy.deepcopy(BUILD)
        build['treatments']['rio-novo-cut'] = {'treatment': 'site', 'note': {}}
        with self.assertRaisesRegex(ValueError, 'rio-novo-cut'):
            c1600.treatments(EVENTS, PACKET, build)


class Runs(unittest.TestCase):
    def test_a_c1729_run_is_built_back_to_slot_half_outside_every_site(self):
        self.assertEqual(c1600.runs_for_c1600([run(1, 5)], None), [run(0.5, 5)])
        self.assertEqual(c1600.runs_for_c1600([run(0, 0), run(1, 1)], None), [run(0, 0), run(0.5, 1)])

    def test_a_run_standing_in_both_editions_already_covers_slot_half(self):
        self.assertEqual(c1600.runs_for_c1600([run(0, 7)], None), [run(0, 7)])
        self.assertEqual(c1600.runs_for_c1600([run(0, 7)], 'revert'), [run(0, 7)])

    def test_a_reverted_site_shows_its_1500_state(self):
        self.assertEqual(c1600.runs_for_c1600([run(0, 0), run(1, 5)], 'revert'), [run(0, 0.5), run(1, 5)])

    def test_a_work_under_way_shows_neither_edition(self):
        self.assertEqual(c1600.runs_for_c1600([run(0, 0), run(1, 5)], 'site'), [run(0, 0), run(1, 5)])
        self.assertEqual(c1600.runs_for_c1600([run(0, 5)], 'site'), [run(0, 0), run(1, 5)])

    def test_later_runs_are_untouched(self):
        self.assertEqual(c1600.runs_for_c1600([run(2, 7)], None), [run(2, 7)])
        self.assertEqual(c1600.runs_for_c1600([run(0, 0)], None), [run(0, 0)])

    def test_a_feature_retired_from_every_edition_stays_retired(self):
        retired = {'first': 1, 'last': 5, 'ordinary_variants': []}
        self.assertEqual(c1600.runs(retired), [])
        self.assertEqual(c1600.runs_for_c1600(c1600.runs(retired), None), [])

    def test_the_outcome_names_the_edition_c1600_takes(self):
        self.assertEqual(c1600.outcome([run(1, 5)], [run(0.5, 5)]), 'from-c1729')
        self.assertEqual(c1600.outcome([run(0, 0)], [run(0, 0.5)]), 'from-1500')
        self.assertEqual(c1600.outcome([run(0, 7)], [run(0, 7)]), 'spans')
        self.assertEqual(c1600.outcome([run(0, 5)], [run(0, 0), run(1, 5)]), 'left-out')


ISLAND_INPUTS = {area: json.loads((SCRIPTS.parent / f'research/data/islands/{area}.json').read_text(encoding='utf-8'))
                 for area in ('murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands')}


class Islands(unittest.TestCase):
    def test_every_island_event_reaching_past_1600_is_decided(self):
        decided = c1600.island_decisions(BUILD, ISLAND_INPUTS)
        self.assertEqual(decided['murano']['palazzo-giustinian-bishops']['treatment'], 'revert')
        self.assertEqual(decided['burano-torcello']['bt-burano-campanile-1703']['treatment'], 'revert')
        self.assertEqual(decided['lido']['san-nicolo-church-1627']['treatment'], 'partial')
        # A change that the input dates but no event row records joins the decisions under its own id.
        self.assertEqual(decided['lido']['malamocco-bell-tower']['treatment'], 'revert')

    def test_an_unlisted_change_that_an_event_row_records_is_refused(self):
        build = copy.deepcopy(BUILD)
        build['islands']['unlisted']['lido']['forte-alberoni'] = build['islands']['unlisted']['lido']['malamocco-bell-tower']
        with self.assertRaisesRegex(ValueError, 'forte-alberoni'):
            c1600.island_decisions(build, ISLAND_INPUTS)

    def test_an_unlisted_change_only_reverts_or_draws_in_part(self):
        build = copy.deepcopy(BUILD)
        build['islands']['unlisted']['lido']['malamocco-bell-tower'] = {'treatment': 'after', 'reason': {'en': 'x', 'it': 'x'}}
        with self.assertRaisesRegex(ValueError, 'malamocco-bell-tower'):
            c1600.island_decisions(build, ISLAND_INPUTS)

    def test_an_undecided_island_event_is_refused(self):
        build = copy.deepcopy(BUILD)
        del build['islands']['events']['minor-islands']['san-lazzaro-1717-mekhitar']
        with self.assertRaisesRegex(ValueError, 'san-lazzaro-1717-mekhitar'):
            c1600.island_decisions(build, ISLAND_INPUTS)

    def test_a_revert_must_name_what_c1729_draws(self):
        build = copy.deepcopy(BUILD)
        build['islands']['events']['murano']['palazzo-giustinian-bishops']['blockGroups'] = ['palazzo-nowhere']
        with self.assertRaisesRegex(ValueError, 'palazzo-nowhere'):
            c1600.island_decisions(build, ISLAND_INPUTS)

    def test_island_dates_are_read_from_numbers_years_and_iso_dates(self):
        self.assertEqual([c1600.year(value) for value in (1689, '1703', '1716-07-11', None)], [1689, 1703, 1716, None])

    def test_c1600_takes_the_c1729_landmarks_but_the_1500_state_where_it_reverts(self):
        states = c1600.island_landmarks(c1600.island_decisions(BUILD, ISLAND_INPUTS), ISLAND_INPUTS)
        self.assertEqual(states['burano-torcello']['san-martino-bell-tower'], 'earlier-tower')
        self.assertEqual(states['burano-torcello']['san-martino-burano'], 'rebuilt')
        self.assertEqual(states['sant-erasmo'], {'forte-sant-andrea': 'visentini-view', 'tezon-grande': 'standing'})
        # A partial decision names the state that neither neighbour draws.
        self.assertEqual(states['murano'], {'murano-donato': 'before-south-range'})
        self.assertEqual(states['lido'], {'san-nicolo': 'romanesque-cloister'})
        # Poveglia's tower, first shown in 1735–1738, is held as in 1500.
        self.assertEqual(states['minor-islands'], {'poveglia-bell-tower': 'held', 'san-lazzaro-degli-armeni': 'held'})

    def test_a_reverted_landmark_with_no_1500_state_is_not_drawn(self):
        decided = {'sant-erasmo': {'x': {'treatment': 'revert', 'landmarks': ['tezon-grande'], 'note': {}}}}
        self.assertEqual(c1600.island_landmarks(decided, ISLAND_INPUTS)['sant-erasmo'], {'forte-sant-andrea': 'visentini-view'})

    def test_a_reverted_block_group_is_its_site(self):
        decided = c1600.island_decisions(BUILD, ISLAND_INPUTS)
        sites = c1600.island_sites(decided, ISLAND_INPUTS, [], lambda geometry: geometry)
        self.assertEqual(set(sites), {'murano/palazzo-giustinian-bishops'})
        self.assertGreater(sites['murano/palazzo-giustinian-bishops'].area, 0)


class GiveWay(unittest.TestCase):
    def test_slot_half_leaves_a_run_and_its_other_editions_stay(self):
        self.assertEqual(c1600.without_c1600(run(0, 5)), [run(0, 0), run(1, 5)])
        self.assertEqual(c1600.without_c1600(run(0.5, 1)), [run(1, 1)])
        self.assertEqual(c1600.without_c1600(run(0, 0.5)), [run(0, 0)])
        self.assertEqual(c1600.without_c1600(run(2, 5)), [run(2, 5)])

    def wall(self, building_id, first, last, polygon, tier='wall'):
        return {'properties': {'tier': tier, 'building_id': building_id, 'first': first, 'last': last, 'height': 9,
                               'tone': 1, 'evidence_id': 'e1', **{f'{a}_grade': 'C' for a in c1600.ATTRIBUTES}},
                'geometry': polygon.__geo_interface__}

    def test_a_wall_in_open_water_leaves_c1600_and_one_reaching_a_cut_is_cut_back(self):
        drawn = []
        buildings = [self.wall('wet', 0, 5, box(0, 0, 10, 10)), self.wall('wet', 0, 5, box(1, 1, 9, 9), tier='roof'),
                     self.wall('reaching', 0.5, 1, box(20, 0, 40, 10)), self.wall('dry', 0.5, 1, box(60, 0, 70, 10))]

        def building(first, last, footprint, height, tone, building_id, anchor, **evidence):
            drawn.append((first, last, building_id, round(footprint.area)))
        result = c1600.give_way(buildings, lambda geometry: geometry, building, box(-5, -5, 15, 15), box(35, -5, 50, 15), 0.5)
        self.assertEqual(result, {'water': ['wet'], 'cut': ['reaching'], 'early': []})
        wet, roof, reaching, dry = (item['properties'] for item in buildings)
        # The wet wall and its roof keep 1500 and 1846–1913 but leave slot 0.5; the reaching wall keeps c. 1729 only.
        self.assertEqual([wet['ordinary_variants'], roof['ordinary_variants']], [[run(0, 0), run(1, 5)]] * 2)
        self.assertEqual((reaching['first'], reaching['last']), (1, 1))
        self.assertEqual((dry['first'], dry['last']), (0.5, 1))
        # Its part outside the cut is drawn for c. 1600 alone.
        self.assertEqual(drawn, [(0.5, 0.5, 'reaching', 150)])


    def test_a_wall_reaching_into_the_band_gives_way_to_its_1500_state_outside_it(self):
        band = box(10, -5, 30, 15)
        buildings = [self.wall('unit', 0.5, 1, box(0, 0, 20, 10)), self.wall('unit', 0, 0, box(0, 0, 8, 10)),
                     self.wall('unit', 0, 0, box(1, 1, 7, 9), tier='roof')]
        result = c1600.give_way(buildings, lambda geometry: geometry, lambda *args, **kwargs: None, Polygon(), band, 0.5, band)
        self.assertEqual(result, {'water': [], 'cut': [], 'early': ['unit']})
        late, early, roof = (item['properties'] for item in buildings)
        self.assertEqual([(late['first'], late['last']), (early['first'], early['last']), (roof['first'], roof['last'])],
                         [(1, 1), (0, 0.5), (0, 0.5)])

    def test_a_1500_state_overlapping_another_wall_is_not_kept(self):
        band = box(10, -5, 30, 15)
        buildings = [self.wall('unit', 0.5, 1, box(0, 0, 20, 10)), self.wall('unit', 0, 0, box(0, 0, 8, 10)),
                     self.wall('church', 0, 5, box(-5, 0, 5, 10))]
        project = lambda geometry: geometry
        index = c1600.standing_index(buildings, project)
        drawn = []
        result = c1600.give_way(buildings, project, lambda *args, **kwargs: drawn.append(args[:3]), Polygon(), band, 0.5, band, index)
        self.assertEqual(result, {'water': [], 'cut': ['unit'], 'early': []})
        self.assertEqual([(first, last, round(footprint.area)) for first, last, footprint in drawn], [(0.5, 0.5, 100)])

    def test_a_c1729_piece_inside_its_1500_state_leaves_c1600(self):
        buildings = [self.wall('unit', 0, 0.5, box(0, 0, 30, 20)), self.wall('unit', 0.5, 1, box(20, 0, 30, 10)),
                     self.wall('other', 0.5, 1, box(25, 0, 40, 10))]
        self.assertEqual(c1600.nested(buildings, lambda geometry: geometry, 0.5), ['unit'])
        early, late, other = (item['properties'] for item in buildings)
        self.assertEqual([(early['first'], early['last']), (late['first'], late['last']), (other['first'], other['last'])],
                         [(0, 0.5), (1, 1), (0.5, 1)])


class Arcades(unittest.TestCase):
    def test_ten_arcades_are_measured_from_the_east_end_along_the_range(self):
        # A range 130 m long and 16 m deep running east–west; ten bays of 3.43 m from its east end.
        main = box(0, 0, 130, 16)
        band = c1600.arcade_band(main, 10, 3.43)
        kept = main.intersection(band)
        self.assertAlmostEqual(kept.area, 34.3 * 16, places=3)
        self.assertAlmostEqual(kept.bounds[0], 130 - 34.3, places=3)

    def test_a_rotated_range_keeps_its_east_end(self):
        main = Polygon([(0, 0), (100, 40), (94, 55), (-6, 15)])
        kept = main.intersection(c1600.arcade_band(main, 10, 3.43))
        self.assertGreater(kept.centroid.x, 70)
        self.assertAlmostEqual(kept.area / main.area, 34.3 / 107.703, places=3)


if __name__ == '__main__':
    unittest.main()
