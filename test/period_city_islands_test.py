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
        self.assertEqual(sorted(inputs['sant-erasmo']['editions']), sorted(islands.INPUT_EDITIONS))

    def sant_erasmo(self):
        """The sant-erasmo input and its stock, with each outline's representative point in the metric frame."""
        with gzip.open(islands.STOCK, 'rt') as source:
            stock = [item for item in json.load(source)['features'] if item['properties']['area'] == 'sant-erasmo']
        points = {item['properties']['id']: islands.project(shape(item['geometry'])).representative_point() for item in stock}
        return islands.load_inputs()['sant-erasmo']['editions'], points

    def test_the_certosa_has_dated_ground_and_no_modern_outline_before_today(self):
        # Before PR #392 the bake drew six modern outlines on the west of the Certosa from 1500 to 1913. The monastery's
        # footprint is held and no present outline on the island has a dated match (research/notes/registers/islands-sant-erasmo.md).
        entries, points = self.sant_erasmo()
        certosa = islands.project(shape(next(item['geometry'] for item in json.loads((islands.DATA / 'production-areas.geojson').read_text())['features']
                                             if item['properties']['name'] == 'La Certosa')))
        on_certosa = [identifier for identifier, point in points.items() if certosa.covers(point)]
        self.assertGreater(len(on_certosa), 40)
        for identifier in on_certosa:
            self.assertEqual(islands.standing_slots(entries, identifier, points[identifier]), [SLOT['today']], identifier)
        for era in islands.INPUT_EDITIONS:
            land = [islands.project(shape(item['geometry'])) for item in entries[era]['surfaces'] if item['kind'] == 'land']
            self.assertTrue(any(ground.buffer(1).covers(certosa) for ground in land), era)

    def test_dated_buildings_stand_only_from_their_dates(self):
        entries, points = self.sant_erasmo()
        first = {
            'island-ctrn-4fa337be-6b09-45ec-bd2a-4b8cf35e188e': 'c1729',  # Tezon Grande, inscriptions of 1593
            'island-ctrn-89dff16c-d55e-4c9f-8619-0c1ec026daa6': '1846',  # Ridotto Nuovo casemate, 1832–33
            'island-ctrn-5d9e6dae-1e62-4336-9172-52abe701fa56': '1846',  # Torre Massimiliana, 1843–44
            'island-ctrn-4e774c80-d8fa-4ddb-9735-b9941c10346d': '1997',  # parish church, 1928–29
        }
        for identifier, era in first.items():
            self.assertEqual(islands.standing_slots(entries, identifier, points[identifier]),
                             [slot for slot in SLOTS if slot >= SLOT[era]], identifier)
        drawn = {identifier for entry in entries.values() for identifier in entry.get('keep', [])}
        self.assertEqual(drawn, set(first))
        self.assertTrue(all('builtExtent' not in entry for entry in entries.values()))

    def test_a_detailed_site_replaces_its_stock_outlines_and_names_only_its_own_stock(self):
        scope = self.scope('sant-erasmo')
        valid = dict(area='sant-erasmo', detailedSites={'forte-sant-andrea': {'stock': ['island-ctrn-a']}}, editions={})
        self.assertIs(islands.validate(valid, 'sant-erasmo', scope), valid)
        for sites, message in [({'forte-sant-andrea': {'stock': ['island-ctrn-x']}}, 'outside the sant-erasmo stock'),
                               ({'forte-sant-andrea': ['island-ctrn-a']}, 'detailedSites must map'),
                               ({'Forte': {'stock': ['island-ctrn-a']}}, 'detailedSites must map')]:
            with self.assertRaisesRegex(ValueError, message):
                islands.validate(dict(valid, detailedSites=sites), 'sant-erasmo', scope)
        surface = dict(id='ground', kind='land', geometry=mapping(box(12.380, 45.434, 12.381, 45.435)))
        for extra, message in [(dict(grades=dict(GRADES, height='E')), 'grades must give'), (dict(note={'en': 'x'}), 'Italian note'),
                               (dict(label='x'), 'unknown keys')]:
            with self.assertRaisesRegex(ValueError, message):
                islands.validate(dict(area='sant-erasmo', editions={'1846': entry(surfaces=[dict(surface, **extra)])}), 'sant-erasmo', scope)
        fort = set(islands.load_inputs()['sant-erasmo']['detailedSites']['forte-sant-andrea']['stock'])
        self.assertEqual(len(fort), 3)

    def test_the_stock_a_detailed_site_replaces_is_not_drawn_even_today(self):
        drawn = []

        class Evidence:
            def cite(self, *args):
                pass

            def key(self, *args, **kwargs):
                return 'i0'

        inputs = {area: {'editions': {}} for area in islands.AREAS}
        inputs['sant-erasmo'] = islands.load_inputs()['sant-erasmo']
        record = {area: {} for area in islands.AREAS}
        islands.stock(lambda *args, **kwargs: drawn.append(args[5]), Evidence(), {slot: Polygon() for slot in SLOTS}, inputs, record)
        fort = inputs['sant-erasmo']['detailedSites']['forte-sant-andrea']['stock']
        self.assertTrue(drawn)
        self.assertFalse(set(fort) & set(drawn))
        self.assertEqual(record['sant-erasmo']['replacedBySites'], 3)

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


if __name__ == '__main__':
    unittest.main()
