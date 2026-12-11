"""Run with uv run --with 'shapely==2.2.0' python -m unittest test.period_city_modern_test."""

import json
from subprocess import check_output
import unittest

from shapely import STRtree
from shapely.geometry import LineString, Point, box, shape

from scripts.period_city import modern


def eaves(identifier, height):
    return dict(height_source_id=identifier, survey_eaves_m=height)


class ModernPeriodCityTest(unittest.TestCase):
    def test_precedence_and_unanchored_block_fallback(self):
        buildings = {str(n): box(n * 10, 0, n * 10 + 10, 10) for n in range(4)}
        buildings['isolated'] = box(100, 0, 110, 10)
        areas = dict.fromkeys(buildings, 'san-polo')
        evidence = modern.match_survey(modern.attach_records(buildings, [
            (box(1, 1, 9, 9), eaves('42', 13)),
        ]))
        osm = {
            '0': dict(ref='way/1', tags={'height': '27'}),
            '1': dict(ref='way/2', tags={'height': '30 ft', 'building:levels': '6'}),
            '2': dict(ref='way/3', tags={'height': 'unknown', 'building:levels': '3'}),
        }
        rows = modern.height_estimates(buildings, areas, evidence, osm, 3.5)
        self.assertEqual(
            [(rows[key]['source'], rows[key]['grade'], rows[key]['height']) for key in buildings],
            [(modern.CTRN, 'A', 13), ('osm-height', 'B', 9.144), ('osm-levels', 'C', 10.5),
             ('ctrn-block-median', 'C', 13), ('ctrn-type-median', 'C', 13)],
        )
        self.assertEqual(rows['3']['surveyIds'], ['42'])

    def test_record_attaches_to_the_one_component_containing_its_centroid(self):
        buildings = {'west': box(0, 0, 10, 10), 'east': box(10, 0, 20, 10)}
        records = [
            (LineString([(2, 2), (8, 8)]), eaves('1', 9)),      # segment inside west
            (Point(5, 5), eaves('2', 11)),                      # point record
            (LineString([(6, 5), (14.5, 5)]), eaves('3', 15)),  # centroid in east, runs 3.5 m into west
            (LineString([(8, 5), (12, 5)]), eaves('4', 20)),    # centroid on the shared wall
            (Point(30, 5), eaves('5', 7)),                      # off the stock
        ]
        attached = modern.attach_records(buildings, records)
        self.assertEqual({key: [(row['height_source_id'], clear) for row, clear in rows]
                          for key, rows in attached.items()},
                         {'west': [('1', True), ('2', True)], 'east': [('3', False)]})
        used = [row['height_source_id'] for rows in attached.values() for row, _ in rows]
        self.assertEqual(len(used), len(set(used)))
        matched = modern.match_survey(attached)
        self.assertEqual((matched['west']['grade'], matched['west']['survey_eaves_m']), ('A', 9))
        self.assertEqual((matched['east']['grade'], matched['east']['surveyIds']), ('B', ['3']))

    def test_unambiguous_records_take_precedence_and_give_an_observed_median(self):
        buildings = {'stock': box(0, 0, 30, 10)}
        records = [(Point(5, 5), eaves('101', 12)), (Point(15, 5), eaves('102', 90)),
                   (Point(25, 5), eaves('103', 15)), (Point(20, 5), eaves('104', 14)),
                   (LineString([(20, 2), (20, 30)]), eaves('105', 3))]
        [row] = modern.match_survey(modern.attach_records(buildings, records)).values()
        self.assertEqual((row['survey_eaves_m'], row['height_source_id'], row['grade']), (14, '104', 'A'))
        self.assertEqual(row['surveyIds'], ['101', '102', '103', '104'])

    def test_churches_and_towers_draw_no_house_type(self):
        church = dict(container=dict(ref='way/9', share=.8, tags={'building': 'church', 'amenity': 'place_of_worship'}))
        part = dict(church, tags={'building:part': 'yes', 'height': '20'})
        tower = dict(church, tags={'man_made': 'tower', 'tower:type': 'bell_tower'})
        large = box(0, 0, 40, 40)
        for row, kind in ((church, 'church'), (part, 'church'), (tower, 'tower'),
                          (dict(tags={'building': 'chapel'}), 'church'),
                          (dict(tags={'building': 'yes', 'amenity': 'place_of_worship'}), 'church')):
            with self.subTest(row=row):
                self.assertEqual(modern.facade_type(large, 20, row), kind)
        # Size alone no longer makes a palace: an untagged large component is often a merged block of houses.
        self.assertEqual(modern.facade_type(large, 20, {}), 'casa')
        self.assertEqual(modern.facade_type(large, 20, dict(tags={'building': 'palace'})), 'palazzo')
        # A tall building part on a slender footprint is the upper stage of a campanile.
        crown = dict(ref='way/8', tags={'building:part': 'yes', 'height': '34'})
        self.assertEqual(modern.facade_type(box(0, 0, 10, 10), 34, crown), 'tower')
        self.assertEqual(modern.facade_type(large, 34, crown), 'casa')

    def test_small_structures_take_their_own_class_height(self):
        buildings = {'house': box(0, 0, 10, 10), 'hut': box(10, 0, 16, 7), 'shed': box(40, 0, 46, 7)}
        areas = dict.fromkeys(buildings, 'dorsoduro')
        osm = {'hut': dict(ref='way/1', tags={'building': 'hut'}),
               'shed': dict(ref='way/2', tags={'building': 'shed'})}
        survey = modern.match_survey(modern.attach_records(buildings, [
            (Point(5, 5), eaves('1', 14)), (Point(43, 3), eaves('2', 3.9))]))
        rows = modern.height_estimates(buildings, areas, survey, osm, 3.5)
        self.assertEqual((rows['hut']['source'], rows['hut']['height'], rows['hut']['type']),
                         ('ctrn-type-median', 3.9, 'pavilion'))
        for kind in ('kiosk', 'garage', 'roof'):
            self.assertEqual(modern.facade_type(box(0, 0, 6, 7), 14, dict(tags={'building': kind})), 'pavilion')
        port = dict(container=dict(ref='relation/1', share=1, tags={'landuse': 'industrial'}))
        self.assertEqual(modern.facade_type(box(0, 0, 60, 60), 14, port), 'industrial')

    def test_fractional_level_tags(self):
        self.assertIsNone(modern.tagged_levels('14.78'))
        self.assertEqual(modern.tagged_levels('2.5'), 2.5)

    def test_tall_tagged_parts_keep_their_height_and_houses_set_house_medians(self):
        buildings = {'tower': box(0, 0, 6, 6), 'campanile': box(6, 0, 12, 6), 'house': box(12, 0, 22, 10),
                     'annex': box(22, 0, 32, 10), 'hotel': box(32, 0, 42, 10), 'small': box(100, 0, 106, 6)}
        areas = dict.fromkeys(buildings, 'san-marco')
        osm = {'tower': dict(ref='way/1', tags={'building:part': 'yes', 'height': '50', 'man_made': 'tower'}),
               'campanile': dict(ref='way/2', tags={'man_made': 'tower'}),
               'hotel': dict(ref='way/4', tags={'building': 'hotel'}),
               'small': dict(ref='way/3', tags={'building': 'house'})}
        records = [(Point(3, 3), eaves('1', 5.3)), (Point(9, 3), eaves('2', 74.65)),
                   (Point(17, 5), eaves('3', 9.5)), (Point(37, 5), eaves('5', 30)), (Point(103, 3), eaves('4', 4.2))]
        survey = {key: row for key, row in modern.match_survey(modern.attach_records(buildings, records)).items()
                  if not modern.tall_part(osm.get(key, {}))}
        self.assertEqual(survey.keys(), {'campanile', 'house', 'hotel', 'small'})
        rows = modern.height_estimates(buildings, areas, survey, osm, 3.5)
        self.assertEqual((rows['tower']['source'], rows['tower']['height'], rows['tower']['type']),
                         ('osm-height', 50, 'tower'))
        # Neither the surveyed campanile nor the hotel raises the annex above its house neighbour.
        self.assertEqual((rows['annex']['source'], rows['annex']['height'], rows['annex']['surveyIds']),
                         ('ctrn-block-median', 9.5, ['3']))
        self.assertEqual(rows['small']['type'], 'casa')

    def test_parts_that_tag_their_own_roof_stand_at_their_eaves(self):
        # research/data/period-city/tagged-roofs.json: a part takes its own CTRN record, else its tag less roof:height. A raised
        # top, a part without a roof shape and a tower above the record covering it keep the tag.
        buildings = {'nave': box(0, 0, 20, 10), 'body': box(30, 0, 50, 10), 'top': box(60, 0, 70, 10),
                     'tower': box(80, 0, 86, 6), 'flat': box(100, 0, 110, 10), 'small': box(120, 0, 140, 10)}
        entries = {key: dict(height=23.0, source='osm-height', grade='B', type='church', area='san-marco')
                   for key in buildings}
        entries['tower']['type'] = 'tower'
        records = [(box(1, 1, 19, 9), eaves('own', 19.73)),          # centred in the nave, covers most of it
                   (box(25, -2, 55, 12), eaves('wide', 21)),         # covers the body but lies mostly outside it
                   (box(78, -2, 90, 8), eaves('below', 17.5)),       # the lower building under the tower
                   (box(121, 1, 125, 9), eaves('annexe', 10))]       # a small record inside a large part
        def part(**tags):
            return dict(way=1, version=1, tags={'height': '23', **tags})
        parts = {'nave': part(**{'roof:height': '6', 'roof:shape': 'gabled'}),
                 'body': part(**{'roof:height': '4.5', 'roof:shape': 'gabled'}),
                 'top': part(**{'min_height': '15.5', 'roof:height': '2', 'roof:shape': 'pyramidal'}),
                 'tower': part(**{'roof:height': '1', 'roof:shape': 'gabled'}),
                 'flat': part(**{'roof:height': '1'}),
                 'small': part(**{'roof:height': '3', 'roof:shape': 'skillion', 'roof:direction': '245'})}
        applied, decisions = modern.tagged_roofs(buildings, entries, records, parts)
        self.assertEqual(decisions, {'body': 'tagged height less roof:height', 'flat': 'kept: no tagged roof shape',
                                     'nave': 'eaves of CTRN own', 'small': 'tagged height less roof:height',
                                     'top': 'kept: raised top (min_height)',
                                     'tower': 'kept: tower whose inferred eaves stand above CTRN below'})
        self.assertEqual((applied['nave']['height'], applied['nave']['source']), (19.73, modern.CTRN))
        self.assertEqual((applied['body']['height'], applied['body']['source']), (18.5, modern.ROOF_HEIGHT))
        self.assertEqual(applied['small']['roof']['direction'], '245')
        modern.roofed_tags(entries, applied)
        self.assertEqual((entries['nave']['grade'], entries['body']['grade']), ('B', 'C'))

    def test_storey_calibration_targets_eaves_elevation(self):
        survey = {str(n): dict(eaves(str(n), 8), grade='A', surveyIds=[str(n)]) for n in range(1, 7)}
        survey['7'] = dict(eaves('7', 30), grade='B', surveyIds=['7'])
        survey['8'] = dict(eaves('8', 30), grade='A', surveyIds=['8', '9'])
        osm = {key: dict(tags={'building:levels': '2'}) for key in survey}
        fit = modern.calibrate(survey, osm)
        self.assertEqual(fit['storeyHeightM'], 4)
        self.assertEqual(fit['matched'], 6)
        self.assertEqual(fit['heldOut'], 1)
        self.assertEqual(fit['heldOutMAEM'], 0)

    def test_extract_coverage_and_giudecca_mask(self):
        extract = json.loads(check_output(['node', 'scripts/city-extract.mjs'], cwd=modern.ROOT))
        stock = modern.stock(extract)
        today = modern.read_gzip(modern.OUTPUT / 'today-heights.json.gz')
        # The island areas draw their own stock (scripts/island-stock.py).
        self.assertEqual(today.keys(), stock.keys() - modern.island_parts(stock))
        self.assertTrue(modern.island_parts(stock))
        scene = modern.read_json(modern.ROOT / 'public/city/giudecca-1997.geojson')['features']
        geometry = [shape(feature['geometry']) for feature in scene
                    if feature['properties']['kind'] != 'giudecca-land']
        spatial = STRtree(geometry)
        for feature in modern.read_gzip(modern.OUTPUT / 'city-1997.geojson.gz')['features']:
            footprint = shape(feature['geometry'])
            self.assertTrue(footprint.is_valid, feature['id'])
            for index in spatial.query(footprint, predicate='intersects'):
                self.assertEqual(geometry[index].intersection(footprint).area, 0, feature['id'])
