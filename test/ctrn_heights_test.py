"""Run with uv run --with 'shapely==2.2.0' python -m unittest discover -s test -p '*_test.py'."""

import gzip
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

from shapely.geometry import Point, box, mapping

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from ctrn_survey import measurement, survey_records


class CtrnHeightTest(unittest.TestCase):
    def setUp(self):
        self.properties = dict(piede=0.9, gronda=16.4, altezza=15.5)
        self.footprint = box(0, 0, 10, 10)

    def test_survey_retains_measurement_and_records_carry_forward(self):
        record = dict(id='123', geometry=mapping(self.footprint), properties=self.properties)
        invalid = dict(record, properties=self.properties | dict(altezza=99))
        with TemporaryDirectory(dir=Path.cwd()) as root:
            path = Path(root) / 'heights.json.gz'
            with gzip.open(path, 'wt') as output:
                json.dump(dict(features=[record, invalid]), output)
            [(geometry, evidence)] = survey_records(lambda geometry: geometry, path)
        self.assertTrue(geometry.equals(self.footprint))
        self.assertEqual(evidence['height_source_id'], '123')
        self.assertEqual(evidence['survey_eaves_m'], 16.4)
        self.assertEqual(evidence['height_grade'], 'C')

    def test_arsenale_keeps_close_scale_footprints_and_surveyed_eaves(self):
        # Each point lies in a close-scale outline that the broad WMS triangle missed.
        checks = {
            '2855045': (13.17, (12.349621, 45.435123)),
            '2855048': (9.76, (12.349670, 45.435510)),
            '2856603': (18.05, (12.350605, 45.435002)),
            '2859174': (8.96, (12.350473, 45.434389)),
            '2859194': (10, (12.350595, 45.434771)),
        }
        records = {evidence['height_source_id']: (geometry, evidence)
                   for geometry, evidence in survey_records(lambda geometry: geometry)
                   if evidence['height_source_id'] in checks}
        self.assertEqual(records.keys(), checks.keys())
        for source_id, (eaves, point) in checks.items():
            with self.subTest(source_id=source_id):
                geometry, evidence = records[source_id]
                self.assertTrue(geometry.contains(Point(*point)))
                self.assertEqual(evidence['survey_eaves_m'], eaves)

    def test_invalid_or_inconsistent_heights_are_rejected(self):
        for change in (dict(piede=None), dict(altezza=float('nan')), dict(altezza=8)):
            self.assertIsNone(measurement(self.properties | change))


if __name__ == '__main__':
    unittest.main()
