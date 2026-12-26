"""Unit checks for the island areas' dated input (research/notes/city/islands-bake.md).

uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'period_city_islands_test.py'
"""

import ast
import gzip
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from shapely import transform, union_all
from shapely.geometry import MultiLineString, MultiPolygon, Point, Polygon, box, mapping, shape

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from period_city import islands  # noqa: E402
from period_city.slots import SLOT, SLOTS  # noqa: E402

GRADES = dict(position='C', footprint='C', height='C', roof='C', appearance='D', date='C')
SOURCE = [dict(id='dated-plan', title='A dated plan', url='https://example.org/plan')]
NOTE = dict(en='A dated plan shows the block.', it='Una pianta datata mostra l’isolato.')
# A building's own height, given by a source of its entry.
HEIGHT = dict(metres=20.0, grade='C', note=NOTE, sources=['dated-plan'])


def entry(**changes):
    return dict(dict(grades=GRADES, sources=SOURCE, note=NOTE), **changes)


class DatedInput(unittest.TestCase):
    def test_the_checked_in_inputs_are_valid(self):
        inputs = islands.load_inputs()
        self.assertEqual(sorted(inputs), sorted(islands.AREAS))
        self.assertTrue(islands.restricted_sources())
        self.assertTrue(all(set(data['editions']) <= set(islands.INPUT_EDITIONS) for data in inputs.values()))
        self.assertEqual(sorted(inputs['murano']['editions']), sorted(islands.INPUT_EDITIONS))
        # The reader's copy without geometry is the bake's own (src/island-evidence.js), and expanding it gives back each
        # edition's note, grades, sources and surfaces, each surface with its own label, note and grades.
        self.assertEqual((islands.INPUTS / 'reader-inputs.json').read_text(), islands.reader_inputs(inputs, path=None))
        reader = json.loads((islands.INPUTS / 'reader-inputs.json').read_text())
        for area, data in inputs.items():
            for era, entry in data['editions'].items():
                slim = reader[area]['editions'][era]
                self.assertEqual([reader[area]['sources'][i] for i in slim['sources']], entry['sources'], f'{area}/{era}')
                self.assertEqual([reader[area]['surfaces'][i] for i in slim.get('surfaces', [])],
                                 [{key: value for key, value in item.items() if key != 'geometry'} for item in entry.get('surfaces', [])],
                                 f'{area}/{era}')

    def test_burano_torcello_estimates_ordinary_rows_before_1997_and_dates_its_land(self):
        # Only named buildings keep surveyed outlines. From c. 1729 to 1913 Burano's houses are the blocks Denaix's survey
        # of 1809–1811 draws built (scripts/island-burano-denaix.py); every other example of ordinary fabric, and Burano in
        # 1500, has a conjectural plan.
        entries = islands.load_inputs()['burano-torcello']['editions']
        self.assertEqual(sorted(entries), sorted(islands.INPUT_EDITIONS))
        for era in ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'):
            self.assertNotIn('builtExtent', entries[era], era)
            groups = entries[era]['blockGroups']
            burano = 'parish-rows' if era == '1500' else 'denaix-blocks'
            self.assertIn(burano, [g['id'] for g in groups])
            self.assertNotIn('canal-rows', [g['id'] for g in groups])
            for group in groups:
                self.assertEqual(group['grades']['footprint'], 'C' if group['id'] in ('denaix-blocks', 'corte-dei-vigneri') else 'D', (era, group['id']))
            self.assertTrue(1 <= len(entries[era]['keep']) <= 4, era)
            # The canal dug through Santa Caterina's island in 1927 is land until then; in 1500 a locator marks San
            # Martino's undescribed church; the base map's pond on Torcello's baptistery site is ground before 1997.
            self.assertEqual([(item['id'], item['kind']) for item in entries[era]['surfaces']],
                             [('mazzorbo-canal-before-1927', 'land')] + ([('san-martino-before-rebuilding', 'site-locator')] if era == '1500' else [])
                             + [('torcello-baptistery-site', 'land')]
                             + ([] if era in ('1500', 'c1729') else [('orchard-ground', 'garden')]))
        self.assertNotIn('surfaces', entries['1997'])
        # De Carlo's housing on Mazzorbo, built 1986–1995, stands in 1997 and in no earlier edition.
        housing = islands.project(Point(12.4106, 45.4869)).buffer(40)
        with gzip.open(islands.STOCK, 'rt') as source:
            stock = [item for item in json.load(source)['features'] if item['properties']['area'] == 'burano-torcello']
        anchors = [(item['properties']['id'], islands.project(shape(item['geometry'])).representative_point()) for item in stock]
        houses = [(identifier, anchor) for identifier, anchor in anchors if housing.covers(anchor)]
        self.assertTrue(len(houses) > 10)
        for identifier, anchor in houses:
            self.assertEqual(islands.standing_slots(entries, identifier, anchor)[0], SLOT['1997'], identifier)

    def test_burano_from_c1729_to_1913_is_the_blocks_denaix_draws_built(self):
        # The reading of each of today's blocks on Denaix's sheet 13 (scripts/island-burano-denaix.py): one group, the same
        # in every edition it reaches, covers every block read as built and no block read as garden, open ground or San
        # Martino's site.
        script = ast.parse((Path(__file__).resolve().parents[1] / 'scripts' / 'island-burano-denaix.py').read_text())
        reading = next(ast.literal_eval(node.value) for node in script.body if isinstance(node, ast.Assign)
                       and isinstance(node.targets[0], ast.Name) and node.targets[0].id == 'READING')
        entries = islands.load_inputs()['burano-torcello']['editions']
        groups = [next(g for g in entries[era]['blockGroups'] if g['id'] == 'denaix-blocks') for era in ('c1729', '1846', 'c1863', 'c1886')]
        self.assertTrue(all(group['geometry'] == groups[0]['geometry'] for group in groups))
        built = islands.project(shape(groups[0]['geometry']))
        # In 1913 the block at the canal end of the Corte dei Vigneri, photographed in 1904, is a group of its own at three
        # storeys, so no unit there has one; together the two groups hold the same blocks.
        late = {g['id']: g for g in entries['1913']['blockGroups'] if g['id'] in ('denaix-blocks', 'corte-dei-vigneri')}
        vigneri = islands.project(shape(late['corte-dei-vigneri']['geometry']))
        self.assertEqual((late['corte-dei-vigneri']['storeys'], late['corte-dei-vigneri']['grades']['height']), (3, 'C'))
        self.assertTrue(vigneri.covers(Point(6722.3, 6197.6)))
        # The two 1913 groups are simplified apart at 0.3 m, so their union may differ from c. 1729's by a few square metres.
        self.assertLess(union_all([islands.project(shape(late['denaix-blocks']['geometry'])), vigneri]).symmetric_difference(built).area, 50)
        for kind, points in reading.items():
            for point in points:
                self.assertEqual(built.covers(Point(point)), kind == 'built', (kind, point))

    def test_estimated_planted_ground_keeps_clear_of_water_and_buildings(self):
        inputs = islands.load_inputs()
        for area, start in [('murano', '1500'), ('sant-erasmo', 'c1729'), ('burano-torcello', '1846')]:
            data = inputs[area]
            for era, row in data['editions'].items():
                gardens = [item for item in row.get('surfaces', []) if item['kind'] == 'garden']
                self.assertEqual(len(gardens), int(SLOT[start] <= SLOT[era] <= SLOT['1913']), (area, era))
                for garden in gardens:
                    self.assertEqual(garden['grades']['footprint'], 'D')
                    planted = shape(garden['geometry'])
                    for item in row['blockGroups'] + [s for s in row['surfaces'] if s['kind'] in ('water', 'site-locator')]:
                        self.assertTrue(planted.disjoint(shape(item['geometry'])), (area, era, item['id']))
                    for site in data['sites'].values():
                        self.assertTrue(planted.disjoint(shape(site['clearance'])), (area, era))

    def test_paved_ground_and_site_locators_validate_and_every_island_surface_names_its_area(self):
        burano = mapping(box(12.4160, 45.4845, 12.4165, 45.4850))
        scope = islands.context('burano-torcello', islands.area_polygons(), set(), set())
        graded = dict(position='C', footprint='C', height='N', roof='N', appearance='C', date='C')
        paved = dict(area='burano-torcello', editions={'1846': entry(surfaces=[
            dict(id='campo', kind='paved', geometry=burano, grades=graded, label=dict(en='Campo', it='Campo')),
            dict(id='church', kind='site-locator', geometry=burano)])})
        self.assertIs(islands.validate(paved, 'burano-torcello', scope), paved)
        for bad, message in ((dict(graded, height='E'), 'grades must give'), ({'height': 'N'}, 'grades must give')):
            data = dict(area='burano-torcello', editions={'1846': entry(surfaces=[dict(id='campo', kind='paved', geometry=burano, grades=bad)])})
            with self.assertRaisesRegex(ValueError, message):
                islands.validate(data, 'burano-torcello', scope)
        drawn = []
        inputs = {area: {'editions': {}} for area in islands.AREAS}
        inputs['burano-torcello'] = paved
        islands.surfaces(lambda name, kind, first, last, geometry, **properties: drawn.append((name, kind, properties)), inputs)
        self.assertEqual(drawn, [('burano-torcello-campo', 'paved', dict(exclude_buildings=False, area='burano-torcello')),
                                 ('burano-torcello-church', 'site-locator', dict(exclude_buildings=False, area='burano-torcello'))])

    def test_a_site_clearance_keeps_island_walls_off_the_model_in_every_edition(self):
        burano = max(islands.area_polygons()['burano-torcello'], key=lambda polygon: polygon.area)
        centre = burano.representative_point()
        house = box(centre.x - 10, centre.y - 10, centre.x + 10, centre.y + 10)
        tower = box(centre.x - 3, centre.y - 3, centre.x + 3, centre.y + 3)
        props = dict(id='island-osm-way-1', area='burano-torcello', source='osm', height=6.2, method='storey-rule',
                     kind='house', facade='casa', grades=dict(GRADES, appearance='C'))
        feature = dict(type='Feature', properties=props, geometry=mapping(transform(house, islands.geographic, interleaved=False)))
        site = {'tower': {'clearance': mapping(transform(tower, islands.geographic, interleaved=False))}}
        inputs = {area: {'editions': {}} for area in islands.AREAS}
        inputs['burano-torcello'] = {'sites': site, 'editions': {'1846': entry(keep=['island-osm-way-1'])}}
        drawn = []

        class Evidence:
            def cite(self, *args):
                pass

            def key(self, *args, **kwargs):
                return 'i0'

        with TemporaryDirectory() as folder:
            path = Path(folder) / 'stock.geojson.gz'
            with gzip.open(path, 'wt') as target:
                json.dump(dict(type='FeatureCollection', features=[feature]), target)
            with patch.object(islands, 'STOCK', path):
                islands.stock(lambda first, last, footprint, *args, **kwargs: drawn.append((first, footprint)), Evidence(),
                              {slot: Polygon() for slot in SLOTS}, inputs, {area: {} for area in islands.AREAS})
        self.assertEqual(sorted(slot for slot, _ in drawn), [SLOT['1846'], SLOT['today']])
        for _, part in drawn:
            self.assertAlmostEqual(part.intersection(tower).area, 0, delta=1)
            self.assertGreater(part.area, 300)
        bad = dict(area='burano-torcello', sites={'tower': {'clearance': mapping(box(12.34, 45.44, 12.35, 45.45))}}, editions={})
        with self.assertRaisesRegex(ValueError, 'clearance tower'):
            islands.validate(bad, 'burano-torcello', islands.context('burano-torcello', islands.area_polygons(), set(), set()))
        with self.assertRaisesRegex(ValueError, 'only a valid polygonal clearance'):
            islands.validate(dict(bad, sites={'tower': {'clearance': site['tower']['clearance'], 'height': 53}}), 'burano-torcello',
                             islands.context('burano-torcello', islands.area_polygons(), set(), set()))

    def sant_erasmo(self):
        """The sant-erasmo input's editions and its stock outlines in the metric frame."""
        with gzip.open(islands.STOCK, 'rt') as source:
            stock = [item for item in json.load(source)['features'] if item['properties']['area'] == 'sant-erasmo']
        return islands.load_inputs()['sant-erasmo'], {item['properties']['id']: islands.project(shape(item['geometry'])) for item in stock}

    def test_the_certosa_has_dated_ground_and_no_modern_outline_before_1997(self):
        # Before PR #392 the bake drew six modern outlines on the west of the Certosa from 1500 to 1913. The cells at
        # the east end are a conjectural group, separate from the stock selected on the orthophotos for 1997.
        data, outlines = self.sant_erasmo()
        certosa = islands.project(shape(next(item['geometry'] for item in json.loads((islands.DATA / 'production-areas.geojson').read_text())['features']
                                             if item['properties']['name'] == 'La Certosa')))
        on_certosa = [identifier for identifier, outline in outlines.items() if certosa.covers(outline.representative_point())]
        self.assertGreater(len(on_certosa), 40)
        for identifier in on_certosa:
            self.assertGreaterEqual(min(islands.standing_slots(data['editions'], identifier, outlines[identifier].representative_point())),
                                    SLOT['1997'], identifier)
        for era in islands.INPUT_EDITIONS:
            ground = [islands.project(shape(item['geometry'])) for item in data['editions'][era]['surfaces'] if item['id'] == 'certosa-ground']
            self.assertTrue(len(ground) == 1 and ground[0].buffer(1).covers(certosa), era)

    def test_sant_erasmo_uses_only_photo_matches_in_1997_and_its_sites_clear_their_stock(self):
        data, outlines = self.sant_erasmo()
        keep = set(data['editions']['1997']['keep'])
        self.assertTrue(0 < len(keep) < len(outlines))
        for identifier, outline in outlines.items():
            expected = [SLOT['1997'], SLOT['today']] if identifier in keep else [SLOT['today']]
            self.assertEqual(islands.standing_slots(data['editions'], identifier, outline.representative_point()), expected, identifier)
        first = {'forte-sant-andrea': 'c1729', 'tezon-grande': 'c1729', 'torre-massimiliana': '1846', 'ridotto-nuovo-casemate': '1846',
                 'sant-erasmo-church': '1997'}
        for site, era in first.items():
            self.assertEqual([edition for edition in islands.INPUT_EDITIONS if site in data['editions'][edition].get('landmarks', {})],
                             [edition for edition in islands.INPUT_EDITIONS if SLOT[edition] >= SLOT[era]], site)
        # Each site's clearance holds the stock outlines its model draws, so the stock does not draw them Today.
        clearance = islands.clearances(islands.load_inputs())['sant-erasmo']
        for identifier in ('island-ctrn-94a8cbf2-32d2-43c5-a889-c42cafc18ab7', 'island-osm-way-959080482', 'island-osm-way-959080483',
                           'island-ctrn-4fa337be-6b09-45ec-bd2a-4b8cf35e188e', 'island-ctrn-5d9e6dae-1e62-4336-9172-52abe701fa56',
                           'island-ctrn-89dff16c-d55e-4c9f-8619-0c1ec026daa6', 'island-ctrn-4e774c80-d8fa-4ddb-9735-b9941c10346d'):
            self.assertLess(outlines[identifier].difference(clearance).area, islands.MIN_AREA, identifier)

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
                                                             heights={'island-ctrn-a': dict(HEIGHT, appearance=dict(grade='C', note=NOTE))},
                                                             surfaces=[dict(id='sacca', kind='water', geometry=murano,
                                                                            label=NOTE, note=NOTE, grades=dict(GRADES, roof='N'))],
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
            (dict(area='murano', editions={'1846': entry(surfaces=[dict(id='a', kind='water', geometry=murano, label={'en': 'x'})])}),
             'needs an English and an Italian label'),
            (dict(area='murano', editions={'1846': entry(surfaces=[dict(id='a', kind='water', geometry=murano,
                                                                        grades=dict(GRADES, roof='E'))])}), 'grades must give'),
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
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': 20})}), 'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, metres='20 m')})}), 'heights must map'),
            # An overflowing literal such as 1e309 parses as infinity, which is no height.
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, metres=json.loads('1e309'))})}),
             'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, metres=float('nan'))})}), 'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, grade='E')})}), 'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, sources=['elsewhere'])})}), 'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, note={'en': 'x'})})}), 'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, appearance=dict(grade='E', note=NOTE))})}),
             'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, appearance=dict(grade='C'))})}), 'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-elsewhere': HEIGHT})}), 'heights names IDs outside'),
            # Malformed source lists are reported, not raised as a TypeError (review round 2, S10).
            (dict(area='murano', editions={'1846': entry(sources=None, heights={'island-ctrn-a': HEIGHT})}), 'cite its sources'),
            (dict(area='murano', editions={'1846': entry(sources=None, heights={'island-ctrn-a': HEIGHT})}), 'heights must map'),
            (dict(area='murano', editions={'1846': entry(heights={'island-ctrn-a': dict(HEIGHT, sources=[{'id': 'dated-plan'}])})}),
             'heights must map'),
            (dict(area='murano', editions={'1846': entry(landmarks=['murano-donato'])}), 'landmarks must map'),
            (dict(area='murano', editions={'1846': entry(remove=['island-ctrn-elsewhere'])}), 'outside the murano stock'),
            (dict(area='murano', editions={'1846': entry(builtExtent=mapping(box(12.40, 45.48, 12.42, 45.49)))}),
             'reaches the city or another island area'),
        ]:
            with self.assertRaisesRegex(ValueError, message):
                islands.validate(data, 'murano', self.scope())

    def test_a_fragment_that_a_water_mask_detaches_from_its_island_is_not_drawn(self):
        # A house across Burano's mapped shore, whose land half lies under an accepted water surface: what the mask
        # leaves stands off the island and must not be drawn (review round 2, S2).
        burano = max(islands.area_polygons()['burano-torcello'], key=lambda polygon: polygon.area)
        shore = burano.exterior.interpolate(0)
        house = box(shore.x - 15, shore.y - 15, shore.x + 15, shore.y + 15)
        water = house.intersection(burano).buffer(1)
        props = dict(id='island-osm-way-1', area='burano-torcello', source='osm', height=6.2, method='storey-rule',
                     kind='house', facade='casa', grades=dict(GRADES, appearance='C'))
        feature = dict(type='Feature', properties=props,
                       geometry=mapping(transform(house, islands.geographic, interleaved=False)))
        drawn = []

        class Evidence:
            def cite(self, *args):
                pass

            def key(self, *args, **kwargs):
                return 'i0'

        with TemporaryDirectory() as folder:
            path = Path(folder) / 'stock.geojson.gz'
            with gzip.open(path, 'wt') as target:
                json.dump(dict(type='FeatureCollection', features=[feature]), target)
            masks = {slot: Polygon() for slot in SLOTS}
            masks[SLOT['today']] = water
            record = {area: {} for area in islands.AREAS}
            with patch.object(islands, 'STOCK', path):
                islands.stock(lambda first, last, footprint, *args, **kwargs: drawn.append(footprint), Evidence(), masks,
                              {area: {'editions': {}} for area in islands.AREAS}, record)
        self.assertTrue(house.difference(water).area >= islands.MIN_AREA)
        self.assertEqual([part.wkt for part in drawn if not part.intersects(burano)], [])

    def test_a_building_s_own_height_replaces_the_rule_with_its_grade_and_reasoning(self):
        lido = max(islands.area_polygons()['lido'], key=lambda polygon: polygon.area)
        centre = lido.representative_point()
        house = box(centre.x - 10, centre.y - 10, centre.x + 10, centre.y + 10)
        props = dict(id='island-osm-way-1', area='lido', source='osm', height=6.9, method='lidar-2008', kind='house',
                     facade='casa', grades=dict(GRADES, appearance='C'))
        feature = dict(type='Feature', properties=props, geometry=mapping(transform(house, islands.geographic, interleaved=False)))
        own = dict(HEIGHT, grade='D')
        inputs = {area: {'editions': {}} for area in islands.AREAS}
        inputs['lido'] = {'editions': {'1913': entry(keep=['island-osm-way-1'], height={'rule': 'today'}, heights={'island-osm-way-1': own})}}
        drawn, keys = [], []

        class Evidence:
            def cite(self, *args):
                pass

            def key(self, prefix, kind, note, sources, notes=None):
                keys.append((sources['height'], notes))
                return 'i0'

        with TemporaryDirectory() as folder:
            path = Path(folder) / 'stock.geojson.gz'
            with gzip.open(path, 'wt') as target:
                json.dump(dict(type='FeatureCollection', features=[feature]), target)
            with patch.object(islands, 'STOCK', path):
                islands.stock(lambda first, last, footprint, height, *args, **kwargs: drawn.append((first, height, kwargs['height_grade'])),
                              Evidence(), {slot: Polygon() for slot in SLOTS}, inputs, {area: {} for area in islands.AREAS})
        self.assertIn((SLOT['1913'], 20.0, 'D'), drawn)
        self.assertIn((SLOT['today'], 6.9, 'C'), drawn)
        self.assertIn((['dated-plan'], {'height': NOTE}), keys)

    def test_a_building_s_own_appearance_grade_and_reasoning_replace_the_entry_s(self):
        # San Lazzaro's monastery in 1997: a catalogue record describes it, so it is not graded as the entry's ordinary walls.
        lido = max(islands.area_polygons()['lido'], key=lambda polygon: polygon.area)
        centre = lido.representative_point()
        house = box(centre.x - 10, centre.y - 10, centre.x + 10, centre.y + 10)
        props = dict(id='island-osm-way-1', area='lido', source='osm', height=6.9, method='lidar-2008', kind='house',
                     facade='casa', grades=dict(GRADES, appearance='C'))
        feature = dict(type='Feature', properties=props, geometry=mapping(transform(house, islands.geographic, interleaved=False)))
        seen = {'en': 'The catalogue record describes its levels and roofs.', 'it': 'La scheda di catalogo ne descrive piani e tetti.'}
        own = dict(HEIGHT, appearance=dict(grade='C', note=seen))
        inputs = {area: {'editions': {}} for area in islands.AREAS}
        inputs['lido'] = {'editions': {'1913': entry(keep=['island-osm-way-1'], height={'rule': 'today'}, grades=dict(GRADES, appearance='D'),
                                                     heights={'island-osm-way-1': own})}}
        drawn, keys = [], []

        class Evidence:
            def cite(self, *args):
                pass

            def key(self, prefix, kind, note, sources, notes=None):
                keys.append((sources.get('appearance'), notes))
                return 'i0'

        with TemporaryDirectory() as folder:
            path = Path(folder) / 'stock.geojson.gz'
            with gzip.open(path, 'wt') as target:
                json.dump(dict(type='FeatureCollection', features=[feature]), target)
            with patch.object(islands, 'STOCK', path):
                islands.stock(lambda first, last, footprint, height, *args, **kwargs:
                              drawn.append((first, height, kwargs['height_grade'], kwargs['appearance_grade'])),
                              Evidence(), {slot: Polygon() for slot in SLOTS}, inputs, {area: {} for area in islands.AREAS})
        self.assertIn((SLOT['1913'], 20.0, 'C', 'C'), drawn)
        self.assertIn((['dated-plan'], {'height': NOTE, 'appearance': seen}), keys)

    def test_an_extent_and_a_surface_on_west_certosa_or_the_vignole_tip_are_accepted(self):
        # Certosa and the west tip of the Vignole lie partly inside the city rectangle, which the island input may not
        # reach. Their own registered ground stays open to the Sant'Erasmo builder (review round 2, S3).
        areas = islands.area_polygons()
        ground = union_all(areas['sant-erasmo'])
        for name, west in (('Certosa', box(12.3678, 45.4313, 12.3735, 45.4375)), ('Vignole', box(12.3730, 45.4368, 12.3739, 45.4438))):
            inside = ground.intersection(islands.project(west)).buffer(-1)
            self.assertTrue(inside.area > 100 and inside.intersects(islands.CITY), name)
            shape_ = mapping(transform(inside, islands.geographic, interleaved=False))
            data = dict(area='sant-erasmo', editions={'1846': entry(builtExtent=shape_,
                                                                    surfaces=[dict(id='garden', kind='garden', geometry=shape_)])})
            scope = islands.context('sant-erasmo', areas, set(), set())
            self.assertIs(islands.validate(data, 'sant-erasmo', scope), data, name)
        rialto = mapping(box(12.334, 45.437, 12.337, 45.439))
        with self.assertRaisesRegex(ValueError, 'reaches the city'):
            islands.validate(dict(area='sant-erasmo', editions={'1846': entry(surfaces=[dict(id='rialto', kind='water', geometry=rialto)])}),
                             'sant-erasmo', islands.context('sant-erasmo', areas, set(), set()))

    def block_group(self, **changes):
        geometry = mapping(box(12.3520, 45.4560, 12.3524, 45.4562))
        return dict(dict(id='rows', geometry=geometry, storeys=3, type='casa', grades=GRADES, sources=SOURCE, note=NOTE), **changes)

    def test_validation_accepts_block_groups_and_rejects_bad_ones(self):
        valid = dict(area='murano', editions={'1846': entry(blockGroups=[self.block_group(),
                                                                          self.block_group(id='works', geometry=mapping(box(12.3526, 45.4560, 12.3530, 45.4562)))])})
        self.assertIs(islands.validate(valid, 'murano', self.scope()), valid)
        sheet = dict(id='sheet', title='Austrian sheet', url='https://asve.arianna4.cloud/patrimonio/007ec096-6b9d-43bc-a4a5-301a3a30fa2a')
        for group, message in [
            (self.block_group(storeys=0), 'storeys'), (self.block_group(storeys=2.5), 'storeys'),
            (self.block_group(type='cottage'), 'façade type'), (self.block_group(id='Rows'), 'slug id'),
            (self.block_group(height=9), 'slug id and only the keys'), (self.block_group(sources=[sheet]), 'restricted'),
            (self.block_group(note={'en': 'x'}), 'Italian note'), (self.block_group(grades=dict(GRADES, roof='N')), 'grades'),
            (self.block_group(geometry=mapping(box(12.334, 45.437, 12.337, 45.439))), 'reaches the city'),
            (self.block_group(depth=2), 'row depth'), (self.block_group(whole='yes'), 'whole must be true or false'),
            (self.block_group(frontage=mapping(box(12.3520, 45.4560, 12.3524, 45.4562))), 'frontage as a LineString'),
            (self.block_group(frontage={'type': 'LineString', 'coordinates': [[12.334, 45.437], [12.337, 45.439]]}),
             'frontage must be valid lines on the area'),
        ]:
            with self.assertRaisesRegex(ValueError, message):
                islands.validate(dict(area='murano', editions={'1846': entry(blockGroups=[group])}), 'murano', self.scope())
        with self.assertRaisesRegex(ValueError, 'block groups overlap'):
            islands.validate(dict(area='murano', editions={'1846': entry(blockGroups=[self.block_group(), self.block_group(id='again')])}),
                             'murano', self.scope())

    def draw_groups(self, groups, keep=(), water=None, sites=None, feature_box=None, eras=('1846',)):
        """Bake one Murano edition of block groups beside an optional kept house, water and site."""
        geo = lambda geometry: mapping(transform(geometry, islands.geographic, interleaved=False))  # noqa: E731
        props = dict(id='island-osm-way-1', area='murano', source='osm', height=6.2, method='storey-rule', kind='house',
                     facade='casa', grades=dict(GRADES, appearance='C'))
        features = [dict(type='Feature', properties=props, geometry=geo(feature_box))] if feature_box is not None else []
        inputs = {area: {'editions': {}} for area in islands.AREAS}
        inputs['murano'] = {'sites': {name: {'clearance': geo(site)} for name, site in (sites or {}).items()},
                            'editions': {era: entry(keep=list(keep), blockGroups=groups) for era in eras}}
        drawn = []

        class Evidence:
            def cite(self, *args):
                pass

            def key(self, *args, **kwargs):
                return 'i0'

        with TemporaryDirectory() as folder:
            path = Path(folder) / 'stock.geojson.gz'
            with gzip.open(path, 'wt') as target:
                json.dump(dict(type='FeatureCollection', features=features), target)
            masks = {slot: Polygon() for slot in SLOTS}
            if water is not None:
                masks[SLOT['1846']] = water
            record = {area: {} for area in islands.AREAS}
            with patch.object(islands, 'STOCK', path):
                islands.stock(lambda first, last, footprint, height, tone, identifier, anchor, **kwargs:
                              drawn.append((first, footprint, height, identifier, dict(kwargs, last=last))), Evidence(), masks,
                              inputs, record)
        return [item for item in drawn if item[3].startswith('island-block-')], record

    def test_a_part_the_supplied_frontage_does_not_reach_stays_open_unless_it_is_narrow(self):
        murano = max(islands.area_polygons()['murano'], key=lambda polygon: polygon.area)
        centre = murano.representative_point()
        geo = lambda geometry: mapping(transform(geometry, islands.geographic, interleaved=False))  # noqa: E731
        # Three parts: a wide one the frontage reaches, a wide one and a narrow one it does not (review round 2, S8).
        reached = box(centre.x - 50, centre.y - 25, centre.x + 50, centre.y + 25)
        missed = box(centre.x - 50, centre.y + 40, centre.x + 50, centre.y + 90)
        narrow = box(centre.x - 50, centre.y - 60, centre.x + 50, centre.y - 44)
        frontage = MultiLineString([[(centre.x - 50, centre.y - 25), (centre.x + 50, centre.y - 25)]])
        groups, _ = self.draw_groups([self.block_group(geometry=geo(MultiPolygon([reached, missed, narrow])), frontage=geo(frontage))])
        drawn = union_all([footprint for _, footprint, _, _, _ in groups])
        self.assertGreater(drawn.intersection(reached).area, 500)
        self.assertLess(drawn.intersection(missed).area, 1)
        self.assertAlmostEqual(drawn.intersection(narrow).area, narrow.area, delta=narrow.area * 0.02)
        # Without a frontage the same group fronts every part's whole boundary.
        groups, _ = self.draw_groups([self.block_group(geometry=geo(MultiPolygon([reached, missed, narrow])))])
        self.assertGreater(union_all([footprint for _, footprint, _, _, _ in groups]).intersection(missed).area, 500)

    def test_a_unit_unchanged_across_consecutive_editions_is_drawn_once(self):
        murano = max(islands.area_polygons()['murano'], key=lambda polygon: polygon.area)
        centre = murano.representative_point()
        geo = lambda geometry: mapping(transform(geometry, islands.geographic, interleaved=False))  # noqa: E731
        block = box(centre.x - 50, centre.y - 25, centre.x + 50, centre.y + 25)
        groups, record = self.draw_groups([self.block_group(geometry=geo(block))], eras=('1846', 'c1863', 'c1886', '1997'))
        self.assertEqual({(first, kwargs['last']) for first, _, _, _, kwargs in groups}, {(SLOT['1846'], SLOT['c1886']), (SLOT['1997'], SLOT['1997'])})
        self.assertEqual(len({identifier for _, _, _, identifier, _ in groups}) * 2, len(groups))
        self.assertEqual(record['murano']['blockWalls']['1846'], record['murano']['blockWalls']['c1886'])

    def test_a_whole_group_is_one_mass_around_the_kept_walls_water_and_sites(self):
        murano = max(islands.area_polygons()['murano'], key=lambda polygon: polygon.area)
        centre = murano.representative_point()
        geo = lambda geometry: mapping(transform(geometry, islands.geographic, interleaved=False))  # noqa: E731
        block = box(centre.x - 30, centre.y - 8, centre.x + 30, centre.y + 8)
        kept = box(centre.x - 30, centre.y - 8, centre.x - 20, centre.y + 8)
        water = box(centre.x + 25, centre.y - 8, centre.x + 30, centre.y + 8)
        site = box(centre.x - 2, centre.y - 2, centre.x + 2, centre.y + 2)
        groups, record = self.draw_groups([self.block_group(geometry=geo(block), whole=True)], keep=['island-osm-way-1'],
                                          water=water, sites={'tower': site}, feature_box=kept)
        self.assertEqual([(first, identifier) for first, _, _, identifier, _ in groups], [(SLOT['1846'], 'island-block-murano-rows')])
        first, footprint, height, _, kwargs = groups[0]
        self.assertEqual(height, 9.3)
        self.assertEqual((kwargs['height_source'], kwargs['facade_type'], kwargs['island_area']), ('period-city-blocks', 'casa', 'murano'))
        # The ridge runs along the block's 60 m axis, east to west.
        self.assertAlmostEqual(kwargs['ridge_deg'] % 180, 90, delta=1)
        for other in (kept, water, site):
            self.assertAlmostEqual(footprint.intersection(other).area, 0, delta=1)
        self.assertAlmostEqual(footprint.area, block.area - kept.area - water.area - site.area, delta=5)
        self.assertEqual(record['murano']['blockWalls'], {'1846': 1})

    def test_a_long_remnant_of_a_bank_is_not_a_house(self):
        self.assertEqual(islands.row_units(box(0, 0, 170, 1), None, 12, 'bank'), [])
        self.assertEqual(len(islands.row_units(box(0, 0, 10, 6), None, 12, 'house')), 1)

    def test_a_group_is_rendered_as_row_units_along_its_frontage_with_its_interior_open(self):
        murano = max(islands.area_polygons()['murano'], key=lambda polygon: polygon.area)
        centre = murano.representative_point()
        geo = lambda geometry: mapping(transform(geometry, islands.geographic, interleaved=False))  # noqa: E731
        # A wide block fronting streets on its north and south sides, and a narrow one, 16 m deep, fronting one side.
        wide = box(centre.x - 50, centre.y - 25, centre.x + 50, centre.y + 25)
        narrow = box(centre.x - 50, centre.y + 40, centre.x + 50, centre.y + 56)
        frontage = MultiLineString([[(centre.x - 50, centre.y - 25), (centre.x + 50, centre.y - 25)],
                                    [(centre.x - 50, centre.y + 25), (centre.x + 50, centre.y + 25)],
                                    [(centre.x - 50, centre.y + 40), (centre.x + 50, centre.y + 40)]])
        group = self.block_group(geometry=geo(MultiPolygon([wide, narrow])), frontage=geo(frontage))
        first, _ = self.draw_groups([group])
        again, _ = self.draw_groups([group])
        self.assertEqual([(identifier, footprint.wkt, height) for _, footprint, height, identifier, _ in first],
                         [(identifier, footprint.wkt, height) for _, footprint, height, identifier, _ in again])
        units = [footprint for _, footprint, _, _, _ in first]
        self.assertGreater(len(units), 15)
        drawn = union_all(units)
        # Every unit stays inside its group, and the units do not overlap.
        self.assertLess(drawn.difference(wide.union(narrow)).area, 1)
        self.assertAlmostEqual(sum(unit.area for unit in units), drawn.area, delta=1)
        # The wide block keeps an open interior beyond two 12 m rows; the narrow one is filled.
        self.assertTrue(box(centre.x - 40, centre.y - 12, centre.x + 40, centre.y + 12).difference(drawn).area > 1500)
        self.assertAlmostEqual(drawn.intersection(narrow).area, narrow.area, delta=narrow.area * 0.02)
        for _, footprint, height, identifier, kwargs in first:
            self.assertIn(round(height / islands.STOREY), (2, 3, 4), identifier)
            self.assertEqual((kwargs['footprint_grade'], kwargs['roof_grade'], kwargs['appearance_grade']), ('D', 'C', 'C'))
            # Each unit is about one 8–12 m row-house wide along its street, its ridge along that street.
            self.assertLess(footprint.minimum_rotated_rectangle.area, 14 * 30)
            self.assertAlmostEqual(kwargs['ridge_deg'] % 180, 90, delta=5)

    def test_a_restricted_source_with_a_fragment_or_a_trailing_slash_is_still_rejected(self):
        # A manuscript the research directory's own registry marks restricted (review round 2, S8). The island sheets
        # of the Austrian cadastre are published with the archive's permission, so they may be cited.
        sheet = 'https://digi.vatlib.it/view/MSS_Urb.lat.440'
        restricted = islands.restricted_sources()
        self.assertIn(sheet, restricted)
        self.assertNotIn('https://asve.arianna4.cloud/patrimonio/007ec096-6b9d-43bc-a4a5-301a3a30fa2a', restricted)
        scope = islands.context('murano', islands.area_polygons(), {'island-ctrn-a'}, restricted)
        for url in (sheet + '#top', sheet + '/', sheet + '/#top'):
            data = dict(area='murano', editions={'1846': entry(keep=['island-ctrn-a'], sources=[dict(id='sheet', title='Sheet', url=url)])})
            with self.assertRaisesRegex(ValueError, 'restricted', msg=url):
                islands.validate(data, 'murano', scope)


class Murano(unittest.TestCase):
    """The Murano input (research/notes/city/islands-murano.md) against its register and event list."""

    @classmethod
    def setUpClass(cls):
        cls.entries = islands.load_inputs()['murano']['editions']
        with gzip.open(islands.STOCK, 'rt') as source:
            stock = [item for item in json.load(source)['features'] if item['properties']['area'] == 'murano']
        cls.outlines = {item['properties']['id']: islands.project(shape(item['geometry'])) for item in stock}
        cls.anchors = {identifier: outline.representative_point() for identifier, outline in cls.outlines.items()}

    def standing(self, era):
        return {identifier for identifier, anchor in self.anchors.items()
                if SLOT[era] in islands.standing_slots(self.entries, identifier, anchor)}

    def groups(self, era):
        return {group['id']: group for group in self.entries[era].get('blockGroups', [])}

    def test_before_1997_no_modern_outline_stands_alone_and_the_plan_gives_block_groups(self):
        # The plan's fit allows blocks, not single buildings (review round 1, S1), and the woodcut is not fitted (S2).
        for era in ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'):
            self.assertEqual(self.standing(era), set(), era)
        plan = islands.project(shape(self.groups('1846')['plan-blocks']['geometry']))
        banks = islands.project(shape(self.groups('c1729')['banks-blocks']['geometry']))
        self.assertGreater(plan.area, 100000)
        # The bank frontage is part of the plan's blocks, but for the six-decimal rounding of both.
        self.assertTrue(banks.difference(plan).area < 0.001 * banks.area and banks.area < plan.area)
        self.assertNotIn('plan-blocks', self.groups('1500'))
        woodcut = self.groups('1500')['banks-blocks']
        self.assertEqual(woodcut['geometry'], self.groups('c1729')['banks-blocks']['geometry'])
        self.assertEqual(woodcut['grades']['position'], 'D')
        self.assertEqual(woodcut['storeys'], 2)
        for era in ('1846', 'c1863', 'c1886', '1913'):
            self.assertEqual(self.groups(era)['plan-blocks']['geometry'], self.groups('1846')['plan-blocks']['geometry'], era)

    def test_dated_buildings_stand_only_where_a_source_shows_them_and_san_pietro_is_rebuilding_in_1500(self):
        dated = {'san-pietro-martire', 'santa-maria-degli-angeli', 'palazzo-da-mula', 'palazzo-giustinian', 'santa-chiara'}
        self.assertEqual(set(self.groups('1500')) - {'banks-blocks'}, {'palazzo-da-mula', 'santa-chiara'})
        for era in ('c1729', '1846', 'c1863', 'c1886', '1913'):
            self.assertEqual(set(self.groups(era)) - {'plan-blocks', 'banks-blocks'}, dated, era)
        locators = {item['id'] for item in self.entries['1500']['surfaces'] if item['kind'] == 'site-locator'}
        self.assertEqual(locators, {'san-pietro-martire-rebuilding', 'santa-maria-degli-angeli-rebuilding'})
        church = self.outlines['island-ctrn-e4f4cd78-2754-4104-a7d1-8097cf2a850c']
        for group in self.groups('1500').values():
            self.assertLess(islands.project(shape(group['geometry'])).intersection(church).area, 1)

    def test_the_sacche_are_water_before_their_fills_and_no_group_stands_on_them(self):
        san_mattia = islands.project(Point(12.3510, 45.4630))
        serenella = islands.project(Point(12.3457, 45.4561))
        for era in ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'):
            water = union_all([islands.project(shape(item['geometry'])) for item in self.entries[era]['surfaces'] if item['kind'] == 'water'])
            self.assertTrue(water.covers(san_mattia) and water.covers(serenella), era)
            for group in self.groups(era).values():
                self.assertLess(islands.project(shape(group['geometry'])).intersection(water).area, 1, f'{era} {group["id"]}')
        self.assertFalse(self.entries['1997'].get('surfaces'))

    def test_1997_holds_every_outline_the_raster_does_not_hatch(self):
        check = json.loads((islands.INPUTS / 'murano-1997.json').read_text())['outlines']
        self.assertEqual(set(check), set(self.outlines))
        standing = self.standing('1997')
        for identifier, row in check.items():
            if identifier in self.entries['1997']['keep']:
                continue
            carried = row['inside'] >= 0.15
            self.assertEqual(row['decision'] == 'carried', carried, identifier)
            self.assertEqual(identifier in standing, carried and identifier not in {
                'island-ctrn-ef6d8d25-56d5-484d-a67e-e9b436a64686', 'island-ctrn-3567e97f-0279-465a-bab6-c0f4db536e13',
                'island-ctrn-3419252e-66e1-4c17-8485-ef7af05410d8'}, identifier)
        # A single raster line crosses this outline, which the old 6% test passed (review round 1, S3).
        self.assertEqual(check['island-ctrn-6a77a51b-af2c-4e52-a349-d3390798cdf4']['decision'], 'disputed')
        self.assertNotIn('island-ctrn-6a77a51b-af2c-4e52-a349-d3390798cdf4', standing)


class MinorIslands(unittest.TestCase):
    """The minor islands' dated input keeps to its register (research/notes/registers/islands-minor.md)."""

    @classmethod
    def setUpClass(cls):
        cls.input = islands.load_inputs()['minor-islands']['editions']
        areas = json.loads((islands.DATA / 'production-areas.geojson').read_text())['features']
        cls.islands = {item['properties']['source'].rsplit('/', 1)[1]: islands.project(shape(item['geometry']))
                       for item in areas if item['properties']['areaId'] == 'minor-islands'}
        with gzip.open(islands.STOCK, 'rt') as source:
            cls.stock = [item for item in json.load(source)['features'] if item['properties']['area'] == 'minor-islands']

    def surface(self, era, kind):
        return union_all([islands.polygonal(item['geometry']) for item in self.input[era].get('surfaces', []) if item['kind'] == kind])

    def standing(self, way):
        """The editions before Today in which any stock outline on an island stands."""
        island = self.islands[way]
        eras = set()
        for item in self.stock:
            footprint = islands.project(shape(item['geometry']))
            if footprint.intersection(island).area > footprint.area / 2:
                anchor = footprint.representative_point()
                eras |= {islands.ERA[slot] for slot in islands.standing_slots(self.input, item['properties']['id'], anchor)}
        return eras - {'today'}

    def test_every_edition_is_supplied_and_the_two_towers_are_cleared_for_their_models(self):
        self.assertEqual(sorted(self.input), sorted(islands.INPUT_EDITIONS))
        sites = islands.load_inputs()['minor-islands']['sites']
        self.assertEqual(sorted(sites), ['poveglia-campanile', 'san-lazzaro-campanile', 'san-lazzaro-church'])

    def test_sacca_sessola_is_lagoon_without_stock_before_its_fill_of_1860_1870(self):
        sacca = self.islands['23074620']
        for era in ('1500', 'c1729', '1846'):
            self.assertTrue(self.surface(era, 'water').covers(sacca), era)
        self.assertTrue(self.surface('c1863', 'reclaimed').covers(sacca.buffer(-1)))
        for era in ('c1886', '1913', '1997'):
            self.assertTrue(self.surface(era, 'water').intersection(sacca).is_empty, era)
        self.assertEqual(self.standing('23074620'), {'1997'})

    def test_the_tresse_fill_is_lagoon_until_1997_and_never_stock(self):
        tresse = self.islands['107637330']
        # No source gives the fill's extent in 1913, so only lagoon is drawn then (review round 1, S3).
        for era in ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'):
            self.assertTrue(self.surface(era, 'water').covers(tresse), era)
        self.assertTrue(self.surface('1997', 'water').intersection(tresse).is_empty)
        self.assertEqual(self.standing('107637330'), set())

    def test_san_lazzaro_keeps_only_its_dated_area_before_the_fills_of_1947(self):
        # Harutyunyan and Samuelyan: 7,900 m² before the 1815 fill, 13,700 m² after it, 16,970 m² in 1912 (review
        # round 1, S3). The rest of today's island is lagoon, and the tower and church stand on the land that remains.
        island = self.islands['23074594']
        sites = {name: islands.project(shape(site['clearance'])) for name, site in islands.load_inputs()['minor-islands']['sites'].items()}
        for era, area in (('1500', 7900), ('c1729', 7900), ('1846', 13700), ('c1863', 13700), ('c1886', 13700), ('1913', 16970)):
            land = island.difference(self.surface(era, 'water'))
            self.assertAlmostEqual(land.area, area, delta=area * 0.02, msg=era)
            if era in ('1846', 'c1863', 'c1886', '1913'):
                self.assertTrue(land.buffer(0.5).covers(sites['san-lazzaro-campanile']), era)
            if era == '1913':
                self.assertTrue(land.buffer(0.5).covers(sites['san-lazzaro-church']), era)
        self.assertTrue(self.surface('1997', 'water').intersection(island).is_empty)
        # The growth to 1912 lies toward the western corner, where the account places that year's works (round 2, S3).
        growth = island.difference(self.surface('1913', 'water')).difference(island.difference(self.surface('1846', 'water')))
        west = min(island.exterior.coords, key=lambda c: c[0])
        centre = island.difference(self.surface('1846', 'water')).centroid
        self.assertGreater(growth.area, 3000)
        self.assertGreater((growth.centroid.x - centre.x) * (west[0] - centre.x) + (growth.centroid.y - centre.y) * (west[1] - centre.y), 0)

    def test_san_servolo_and_san_clemente_keep_only_ground_the_sources_place_before_their_fills(self):
        # San Servolo was doubled to the south in 1822–1824 and reached its present size in 1863–1867; San Clemente was
        # "recently enlarged" in 1875. Before then each keeps only its convent's ground (round 2, S3).
        servolo, clemente = self.islands['172262441'], self.islands['23074603']
        land = {era: (servolo.difference(self.surface(era, 'water')), clemente.difference(self.surface(era, 'water'))) for era in self.input}
        self.assertAlmostEqual(land['c1729'][0].area, land['1500'][0].area, delta=1)
        self.assertAlmostEqual(land['1846'][0].area, 2 * land['1500'][0].area, delta=0.02 * land['1846'][0].area)
        self.assertAlmostEqual(land['c1863'][0].area, land['1846'][0].area, delta=1)
        self.assertLess(land['1846'][0].centroid.y, land['1500'][0].centroid.y)
        for era in ('1500', 'c1729', '1846', 'c1863'):
            self.assertLess(land[era][0].area, servolo.area / 2, era)
            self.assertLess(land[era][1].area, clemente.area / 2, era)
        for era in ('c1886', '1913', '1997'):
            self.assertTrue(self.surface(era, 'water').intersection(servolo.union(clemente)).is_empty, era)

    def test_san_lazzaro_draws_only_its_detailed_site_until_1997(self):
        # The 1866 rotunda, the 1869–1875 museum and observatory and the 1912 boathouse have no dated outline, so
        # in c. 1863, as in every edition before 1997, no stock stands on the island; the detailed site draws the
        # cloister core and bell tower from 1846 and the church, with its 1899 apse, from 1913.
        self.assertEqual(self.standing('23074594'), {'1997'})
        states = {era: entry['landmarks']['san-lazzaro-degli-armeni'] for era, entry in self.input.items()}
        self.assertEqual(states, {'1500': 'held', 'c1729': 'held', '1846': 'bell-tower-and-cloister',
                                  'c1863': 'bell-tower-and-cloister',
                                  'c1886': 'bell-tower-and-cloister',
                                  '1913': 'bell-tower-church-and-cloister', '1997': 'bell-tower-and-church'})
        self.assertNotIn('island-ctrn-d5c5e3e2-60dc-47e6-b995-5ec251bbfd6e', self.input['1997']['keep'])

    def test_no_modern_outline_stands_before_1997(self):
        # The register admits the outlines of San Clemente's and San Servolo's churches from 1846 but holds their height,
        # roof and front, and a named church drawn by itself takes no D after 900, so both are held (review round 1, S1).
        # The bell towers of San Lazzaro and Poveglia are modelled by src/minor-islands-landmarks.js.
        for era, entry in self.input.items():
            self.assertNotIn('builtExtent', entry, era)
            if era != '1997':
                self.assertNotIn('keep', entry, era)
            self.assertNotIn('island-ctrn-bc197f82-4460-45c7-9147-999d38756887', entry.get('keep', []), era)


if __name__ == '__main__':
    unittest.main()
