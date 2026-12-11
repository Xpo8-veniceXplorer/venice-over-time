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
        # bell tower from 1846 and the church, with its 1899 apse, from 1913.
        self.assertEqual(self.standing('23074594'), {'1997'})
        states = {era: entry['landmarks']['san-lazzaro-degli-armeni'] for era, entry in self.input.items()}
        self.assertEqual(states, {'1500': 'held', 'c1729': 'held', '1846': 'bell-tower', 'c1863': 'bell-tower',
                                  'c1886': 'bell-tower', '1913': 'bell-tower-and-church', '1997': 'bell-tower-and-church'})
        self.assertNotIn('island-ctrn-d5c5e3e2-60dc-47e6-b995-5ec251bbfd6e', self.input['1997']['keep'])

    def test_no_ordinary_building_stands_before_1997(self):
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
