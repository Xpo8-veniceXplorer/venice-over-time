"""Run with uv run --with pyproj==3.8.0 --with shapely==2.2.0 python -B -m unittest test.period_city_parcels_test."""

import json
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from shapely import STRtree
from shapely.geometry import box, mapping, shape

from scripts.period_city.parcels_1846 import (
    feature, frontage, inferred_storeys, modern_summary, named_floor, osm_footprints, overlap_join, parcel_ids,
    persistence, project, read_epfl, records, tile_core,
)


class PeriodCityParcelsTest(unittest.TestCase):
    def test_two_way_match_carries_eaves_but_a_merged_match_does_not(self):
        parcels = [box(0, 0, 10, 10), box(10, 0, 20, 10), box(30, 0, 40, 10)]
        modern = [box(0, 0, 20, 10), box(30, 0, 40, 10)]
        matches, reverse = overlap_join(parcels, modern)
        self.assertEqual(reverse, [1, 1])
        self.assertEqual([persistence(match) for match in matches], ['persisted'] * 3)
        self.assertEqual([match.direct for match in matches], [False, False, True])

    def test_partial_split_sliver_and_unmatched_modern_are_distinct(self):
        parcels = [box(0, 0, 10, 10), box(15, 0, 25, 10), box(30, 0, 40, 10)]
        modern = [box(0, 0, 6, 10), box(6, 0, 10, 10), box(24, 0, 27, 10), box(50, 0, 60, 10)]
        matches, reverse = overlap_join(parcels, modern)
        self.assertEqual([persistence(match) for match in matches], ['modified', 'gone', 'gone'])
        self.assertEqual(matches[0].coverage, 1)
        self.assertEqual(reverse[-1], 0)
        other_matches, _ = overlap_join(parcels, [box(15, 0, 25, 10)])
        self.assertEqual(persistence(matches[1], other_matches[1]), 'persisted')

    def test_containment_inside_a_larger_footprint_needs_a_matching_group(self):
        [match], _ = overlap_join([box(0, 0, 10, 10)], [box(0, 0, 20, 20)])
        self.assertEqual(match.best_share, 1)
        self.assertEqual(match.reciprocal_share, .25)
        self.assertEqual(persistence(match), 'modified')

    def test_new_requires_coverage_in_the_1808_survey(self):
        parcels = [box(0, 0, 10, 10)]
        modern = [box(0, 0, 10, 10), box(12, 0, 16, 10), box(21, 0, 25, 10), box(35, 0, 40, 10)]
        matches, reverse = overlap_join(parcels, modern)
        areas = dict(castello=box(0, 0, 30, 10), giudecca=box(30, 0, 50, 10))
        coverage = STRtree([box(0, 0, 20, 10)])
        summary = modern_summary(modern, matches, reverse, areas, coverage)
        self.assertEqual(summary['byArea']['castello'],
                         dict(footprints=3, matched=1, new=1, outside1808Coverage=1))
        self.assertEqual(summary['byArea']['giudecca']['outside1808Coverage'], 1)

    def test_osm_union_excludes_buffers_and_raised_building_parts(self):
        x, y, zoom = 8752, 5865, 14
        _, bottom, seam, _ = tile_core(x, y, zoom).bounds
        footprint = box(seam - .001, bottom + .002, seam + .001, bottom + .004)

        def fragment(identifier, col, geometry, min_height=0):
            return dict(id=identifier, tile=[col, y, zoom], geometry=mapping(geometry), minHeight=min_height)

        extract = dict(building=[
            fragment('building', x, footprint),
            fragment('building', x + 1, footprint),
            fragment('buffer-copy', x + 1, box(seam - .001, bottom + .002, seam, bottom + .004)),
            fragment('raised-part', x, box(seam - .001, bottom + .004, seam, bottom + .005), 3),
        ])
        with patch('scripts.period_city.parcels_1846.check_output', return_value=json.dumps(extract)):
            [result] = osm_footprints(project(footprint.buffer(.001)))
        self.assertAlmostEqual(result.area / project(footprint).area, 1, places=5)

    def test_frontage_takes_priority_over_the_longer_side_wall(self):
        geometry = box(0, 0, 10, 20)
        self.assertEqual(frontage(geometry, STRtree([box(0, -2, 10, 0.1)])), (90, 10))
        self.assertEqual(frontage(geometry, STRtree([])), (0, 0))

    def test_height_inference_uses_nearby_similar_areas_and_respects_the_passage(self):
        geometry = box(0, 0, 5, 10)
        neighbors = STRtree([geometry, box(6, 0, 11, 10), box(12, 0, 50, 50), box(60, 0, 65, 10)])
        self.assertEqual(inferred_storeys(geometry, neighbors, [6.2, 12.4, 18.6, 6.2], 3.1), (3, 1))
        self.assertEqual(inferred_storeys(geometry, STRtree([]), [], 0), (3, 0))

    def test_register_entries_name_their_highest_floor(self):
        for quality, floor in [("Porzione di casa d'affitto al secondo, e terzo piano", 3),
                               ("Porzione di casa d'affitto al primo piano, e secondo, e terzo di propria abitazione", 3),
                               ("Casa d'affitto al primo. 2° e 3° piano", 3), ("Porzione di casa d'affitto al terzo paino", 3),
                               ("Appartamento di proprio uso al sesto piano e d'affitto al settimo", 7),
                               ("Porzione di casa d'affitto al secondo, terzo, quarto, ottavo, sesto, settimo piano", 8),
                               ("Casa d'affitto al 6°. 7° e 8° piano", 8),
                               ('Casa in pian terreno e corte', 0), ('Casa goduta dal Primo Prete', 0), ('Bottega', 0)]:
            self.assertEqual(named_floor(quality), floor, quality)

    def test_a_named_floor_raises_the_estimate_and_counts_the_passage_as_ground(self):
        empty = STRtree([])
        props = dict(id='way/1', geometry_type='building')
        for floor, storeys, height in [(None, 3, 9.3), (1, 3, 9.3), (3, 4, 12.4)]:
            item = feature('epfl1808-1', box(0, 0, 10, 10), props, 'san-polo', 'modified', None, empty, [], empty, None, floor)
            self.assertEqual((item['properties']['storeys'], item['properties']['height']), (storeys, height), floor)
        raised = feature('epfl1808-1', box(0, 0, 10, 10), props, 'san-polo', 'modified', None, empty, [], empty, None, 3)
        self.assertEqual(raised['properties']['sources']['height'][0], 'epfl-1808')
        self.assertTrue(raised['properties']['note']['en'].startswith('The 1808 register names the third floor'))
        passage = feature('epfl1808-2', box(0, 0, 10, 10), dict(props, geometry_type='sottoportico'), 'san-polo',
                          'modified', None, empty, [], empty, None, 3)
        self.assertEqual((passage['properties']['storeys'], passage['properties']['height']), (3, 12.4))

    def test_ids_preserve_nonunique_and_missing_source_geometry_ids(self):
        def parcel(source_id, geometry_id, category, width):
            return box(0, 0, width, 1), dict(id=source_id, geometry_id=geometry_id, geometry_type=category)

        parcels = [parcel('way/3', '9', 'building', 1), parcel('relation/2', '9', 'building', 2),
                   parcel('way/1', '9', 'sottoportico', 3), parcel('way/4', None, 'building', 1)]
        self.assertEqual(parcel_ids(parcels),
                         ['epfl1808-9-way-3', 'epfl1808-9', 'epfl1808-9-way-1', 'epfl1808-unassigned-way-4'])

    def test_cached_epfl_bytes_are_verified_before_loading(self):
        raw = json.dumps(dict(features=[{'id': 1}])).encode()
        with TemporaryDirectory(dir=Path.cwd()) as directory:
            path = Path(directory) / 'epfl.geojson'
            path.write_bytes(raw)
            source = dict(sha256=sha256(raw).hexdigest())
            self.assertEqual(read_epfl(path, source), [{'id': 1}])
            path.write_text('{}')
            with self.assertRaisesRegex(ValueError, 'checksum mismatch'):
                read_epfl(path, source)

    def test_export_has_valid_polygon_geometry_after_rounding(self):
        failures = [row['properties']['id'] for row in records()
                    if (geometry := shape(row['geometry'])).is_empty or not geometry.is_valid]
        self.assertEqual(failures, [])


if __name__ == '__main__':
    unittest.main()
