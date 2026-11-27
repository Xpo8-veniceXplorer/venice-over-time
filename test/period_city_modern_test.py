"""Run with uv run --with 'shapely==2.2.0' python -m unittest test.period_city_modern_test."""

import json
from subprocess import check_output
import unittest

from shapely import STRtree
from shapely.geometry import box, shape

from scripts.period_city import modern


def eaves(identifier, height):
    return dict(height_source_id=identifier, survey_eaves_m=height)


class ModernPeriodCityTest(unittest.TestCase):
    def test_precedence_and_unanchored_block_fallback(self):
        buildings = {str(n): box(n * 10, 0, n * 10 + 10, 10) for n in range(4)}
        buildings['isolated'] = box(100, 0, 110, 10)
        areas = dict.fromkeys(buildings, 'san-polo')
        evidence = modern.match_survey(buildings, modern.survey_pieces(buildings, [
            (buildings['0'], eaves('42', 13)),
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

    def test_fractional_level_tags(self):
        self.assertIsNone(modern.tagged_levels('14.78'))
        self.assertEqual(modern.tagged_levels('2.5'), 2.5)

    def test_storey_calibration_targets_eaves_elevation(self):
        survey = {str(n): dict(eaves(str(n), 8), survey_height_m=6, iou=1) for n in range(1, 7)}
        osm = {key: dict(tags={'building:levels': '2'}) for key in survey}
        fit = modern.calibrate(survey, osm)
        self.assertEqual(fit['storeyHeightM'], 4)
        self.assertEqual(fit['heldOut'], 1)
        self.assertEqual(fit['heldOutMAEM'], 0)

    def test_aggregate_stock_uses_an_observed_eaves_and_counts_overlap_once(self):
        buildings = {'stock': box(0, 0, 30, 10)}
        pieces = [
            (box(0, 0, 15, 10), eaves('101', 12)),
            (box(0, 0, 15, 10), eaves('102', 90)),
            (box(15, 0, 26, 10), eaves('103', 15)),
        ]
        [row] = modern.match_survey(buildings, modern.survey_pieces(buildings, pieces)).values()
        self.assertEqual(row['survey_eaves_m'], 12)
        self.assertEqual(row['surveyIds'], ['101', '103'])
        self.assertAlmostEqual(row['surveyCover'], .8667)

    def test_extract_coverage_and_giudecca_mask(self):
        extract = json.loads(check_output(['node', 'scripts/city-extract.mjs'], cwd=modern.ROOT))
        stock = modern.stock(extract)
        today = modern.read_gzip(modern.OUTPUT / 'today-heights.json.gz')
        self.assertEqual(today.keys(), stock.keys())
        scene = modern.read_json(modern.ROOT / 'public/city/giudecca-1997.geojson')['features']
        geometry = [shape(feature['geometry']) for feature in scene
                    if feature['properties']['kind'] != 'giudecca-land']
        spatial = STRtree(geometry)
        for feature in modern.read_gzip(modern.OUTPUT / 'city-1997.geojson.gz')['features']:
            footprint = shape(feature['geometry'])
            self.assertTrue(footprint.is_valid, feature['id'])
            for index in spatial.query(footprint, predicate='intersects'):
                self.assertEqual(geometry[index].intersection(footprint).area, 0, feature['id'])
