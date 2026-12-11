"""Unit checks for the island areas' dated input (research/notes/city/islands-bake.md).

uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'period_city_islands_test.py'
"""

import gzip
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from shapely import transform, union_all
from shapely.geometry import Point, Polygon, box, mapping, shape

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from period_city import islands  # noqa: E402
from period_city.slots import SLOT, SLOTS  # noqa: E402

GRADES = dict(position='C', footprint='C', height='C', roof='C', appearance='D', date='C')
SOURCE = [dict(id='dated-plan', title='A dated plan', url='https://example.org/plan')]
NOTE = dict(en='A dated plan shows the block.', it='Una pianta datata mostra l’isolato.')


def entry(**changes):
    return dict(dict(grades=GRADES, sources=SOURCE, note=NOTE), **changes)


class DatedInput(unittest.TestCase):
    def test_the_checked_in_inputs_are_valid(self):
        inputs = islands.load_inputs()
        self.assertEqual(sorted(inputs), sorted(islands.AREAS))
        self.assertTrue(islands.restricted_sources())
        self.assertTrue(all(set(data['editions']) <= set(islands.INPUT_EDITIONS) for data in inputs.values()))
        self.assertEqual(sorted(inputs['murano']['editions']), sorted(islands.INPUT_EDITIONS))
        # The reader's copy without geometry is the bake's own (src/island-evidence.js).
        self.assertEqual((islands.INPUTS / 'reader-inputs.json').read_text(), islands.reader_inputs(inputs, path=None))

    def test_burano_torcello_holds_ordinary_buildings_before_1997_and_dates_its_land(self):
        # The register holds every ordinary building from 1500 to 1913: those editions keep named landmarks only.
        entries = islands.load_inputs()['burano-torcello']['editions']
        self.assertEqual(sorted(entries), sorted(islands.INPUT_EDITIONS))
        for era in ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'):
            self.assertNotIn('builtExtent', entries[era], era)
            self.assertTrue(1 <= len(entries[era]['keep']) <= 4, era)
            # The canal dug through Santa Caterina's island in 1927 is land until then; in 1500 a locator marks San
            # Martino's undescribed church.
            self.assertEqual([(item['id'], item['kind']) for item in entries[era]['surfaces']],
                             [('mazzorbo-canal-before-1927', 'land')] + ([('san-martino-before-rebuilding', 'site-locator')] if era == '1500' else []))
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

    def test_a_restricted_source_with_a_fragment_or_a_trailing_slash_is_still_rejected(self):
        # The research directory's own registry marks the island sheets of the Austrian cadastre restricted
        # (review round 2, S8).
        sheet = 'https://asve.arianna4.cloud/patrimonio/007ec096-6b9d-43bc-a4a5-301a3a30fa2a'
        restricted = islands.restricted_sources()
        self.assertIn(sheet, restricted)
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
        cls.anchors = {item['properties']['id']: islands.project(shape(item['geometry'])).representative_point() for item in stock}

    def standing(self, era):
        return {identifier for identifier, anchor in self.anchors.items()
                if SLOT[era] in islands.standing_slots(self.entries, identifier, anchor)}

    def test_ordinary_stock_stands_in_1846_only_inside_its_dated_extent(self):
        extent = islands.project(shape(self.entries['1846']['builtExtent']))
        standing = self.standing('1846')
        self.assertGreater(len(standing), 300)
        self.assertLess(len(standing), len(self.anchors) * 0.8)
        self.assertEqual(sorted(i for i in standing if not extent.covers(self.anchors[i])), [])
        # The bank frontage of 1500 and c. 1729 lies within the plan's built land.
        self.assertTrue(self.standing('1500') and self.standing('1500') < standing)

    def test_no_building_the_events_date_after_an_edition_stands_in_it(self):
        lighthouse = 'island-ctrn-3419252e-66e1-4c17-8485-ef7af05410d8'  # stone tower of 1934–1936
        north_annex = 'island-ctrn-d993b7d3-b36b-4544-a02e-33a29f6fb9ec'  # sacristy built in the restoration of 1866–1873
        donato = {'island-ctrn-ef6d8d25-56d5-484d-a67e-e9b436a64686', 'island-ctrn-3567e97f-0279-465a-bab6-c0f4db536e13'}
        for era in ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'):
            self.assertNotIn(lighthouse, self.standing(era), era)
        for era in ('1500', 'c1729', '1846', 'c1863'):
            self.assertNotIn(north_annex, self.standing(era), era)
        self.assertIn(north_annex, self.standing('c1886'))
        # The landmark model draws the church and its tower in every edition.
        for era in islands.INPUT_EDITIONS:
            self.assertFalse(donato & self.standing(era), era)

    def test_the_sacche_are_water_before_their_fills_and_nothing_stands_on_them(self):
        san_mattia = islands.project(Point(12.3510, 45.4630))
        serenella = islands.project(Point(12.3457, 45.4561))
        for era in ('1500', 'c1729', '1846', 'c1863', 'c1886', '1913'):
            water = union_all([islands.project(shape(item['geometry'])) for item in self.entries[era]['surfaces'] if item['kind'] == 'water'])
            self.assertTrue(water.covers(san_mattia) and water.covers(serenella), era)
            self.assertEqual(sorted(i for i in self.standing(era) if water.covers(self.anchors[i])), [], era)
        self.assertFalse(self.entries['1997'].get('surfaces'))
        # In 1997 both Sacche are built on, and the outlines the 1994 CTR raster does not draw are taken out.
        standing = self.standing('1997')
        self.assertTrue(any(islands.project(box(12.3445, 45.4550, 12.3480, 45.4580)).covers(self.anchors[i]) for i in standing))
        self.assertGreater(len(self.entries['1997']['remove']), 100)
        self.assertEqual(len(standing), len(self.anchors) - len(self.entries['1997']['remove']))


if __name__ == '__main__':
    unittest.main()
