"""Checks for early block masks, continuity and deterministic feature IDs."""

import gzip
import json
import re
import unittest

from shapely import union_all
from shapely.geometry import Polygon, box

from scripts.period_city.blocks import (
    EDITIONS, MIN_AREA, OUTPUT, count_catastici, edition_events, load_packets, metric, read, stable_id,
)
from scripts.period_city.parcels_1846 import records


class PeriodBlocksTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.events = read(OUTPUT / 'events.json')['events']
        cls.collections = []
        for edition in EDITIONS:
            with gzip.open(OUTPUT / f'blocks-{edition}.geojson.gz', 'rt', encoding='utf-8') as source:
                cls.collections.append(json.load(source)['features'])

    def test_later_giardini_fill_excludes_early_masses(self):
        event = next(row for row in self.events if row['id'] == 'giardini-napoleonici-reclamation')
        repository, _ = load_packets({})
        masks, _, _, _ = edition_events([event], 0, {}, {}, repository)
        fill = masks[event['id']]
        self.assertGreater(fill.area, 1_000)
        # The post-fill 1808 export contains masses in this area, so simple carry-back would be wrong.
        source_overlap = sum(metric(row['geometry']).intersection(fill).area
                             for row in records() if row['properties']['area'] == 'castello')
        self.assertGreater(source_overlap, 1)
        for rows in self.collections:
            groups = [metric(row['geometry']) for row in rows
                      if row['properties']['kind'] == 'block-group' and row['properties']['area'] == 'castello']
            self.assertLess(union_all(groups).intersection(fill).area, 0.2)

    def test_later_demolition_retains_1808_group_id_in_both_editions(self):
        event = 'santa-lucia-church-demolished'
        retained = [{row['properties']['id'] for row in rows
                     if row['properties']['kind'] == 'block-group' and event in row['properties']['events']}
                    for rows in self.collections]
        self.assertTrue(retained[0] & retained[1])

    def test_canals_use_their_edition_specific_water_boundary(self):
        repository, _ = load_packets({})
        event = next(row for row in self.events if row['id'] == 'via-eugenia-fill')
        key = ('public/city/revisions.geojson', 'rio-de-castelo')
        for slot, (props, water) in enumerate(repository[key]):
            # c. 1600 (slot 0.5) is built back from the c. 1729 water (scripts/period_city/c1600.py), so a run ends in its
            # edition and may start earlier.
            self.assertEqual(props['last'], slot)
            self.assertLessEqual(props['first'], slot)
            masks, _, _, _ = edition_events([event], slot, {}, {}, repository)
            self.assertTrue(water.equals(masks[event['id']]))

    def test_enclosure_annotates_its_houses_without_masking_them(self):
        event = next(row for row in self.events if row['id'] == 'ghetto-novissimo')
        features = [item for ref in event['geometryRef'] for item in ref['features']]
        epfl = {item['id']: ('building', box(10 * index, 0, 10 * index + 5, 5)) for index, item in enumerate(features)}
        masks, retained, _, _ = edition_events([event], 0, epfl, {}, {})
        self.assertNotIn(event['id'], masks)
        self.assertIn(event['id'], retained)
        geometry_ids = {str(item['geometryId']) for item in features}
        roofed = [{match[1] for row in rows if (match := re.match(r'roof-epfl1808-(\d+)-', row['properties']['id']))
                   and match[1] in geometry_ids} for rows in self.collections]
        self.assertGreaterEqual(len(roofed[1]), 16)
        self.assertEqual(roofed[0], roofed[1])
        for rows in self.collections:
            tagged = {row['properties']['kind'] for row in rows if event['id'] in row['properties']['events']}
            self.assertEqual(tagged, {'block-group'})

    def test_construction_restores_its_linked_predecessor_trace(self):
        repository, _ = load_packets({})
        event = next(row for row in self.events if row['id'] == 'dogana-da-mar-built')
        _, _, drawn, _ = edition_events([event], 0, {}, {}, repository)
        self.assertIn(event['id'], drawn)
        groups = [row['properties'] for row in self.collections[0]
                  if row['properties']['id'] == 'block-before-dogana-da-mar-built']
        self.assertEqual([group['traces'] for group in groups], [['dorsoduro-early-dogana-1500']])
        overlap = read(OUTPUT / 'blocks-summary.json')['1500']['traceOverlap']['dorsoduro-early-dogana-1500']
        self.assertIn('block-before-dogana-da-mar-built', overlap)

    def test_roof_units_cite_only_events_that_touch_them(self):
        repository, _ = load_packets({})
        osm = {row['properties']['id']: metric(row['geometry'])
               for row in read(OUTPUT / 'blocks-osm-references.geojson')['features']
               if row['geometry']['type'] in {'Polygon', 'MultiPolygon'}}
        event = next(row for row in self.events if row['id'] == 'libreria-sansoviniana-built')
        _, retained, _, _ = edition_events([event], 1, {}, osm, repository)
        rows = [row for row in self.collections[1] if event['id'] in row['properties']['events']]
        units = [metric(row['geometry']) for row in rows if row['properties']['kind'] == 'roof-unit']
        self.assertTrue(units and len(units) < len(rows))
        for unit in units:
            # Allow for the eight-decimal coordinate rounding of the export.
            self.assertGreater(unit.intersection(retained[event['id']]).area, 0.8 * MIN_AREA)

    def test_ids_ignore_winding_and_start_vertex(self):
        a = box(1, 2, 3, 4)
        b = Polygon([(1, 4), (3, 4), (3, 2), (1, 2)])
        self.assertEqual(stable_id(a), stable_id(b))

    def test_1740_records_count_once_and_require_a_nearby_linked_parcel(self):
        tsv = 'id_napo\tx\ty\n17,18\t1\t1\n17\t50\t50\n999\t1\t1\n'
        linked = {'17': [(box(0, 0, 2, 2), 'first')], '18': [(box(1, 1, 2, 2), 'second')]}
        self.assertEqual(count_catastici(tsv, linked), {'first': 1})
