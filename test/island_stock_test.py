"""Unit checks for the Today island stock's grades (research/notes/city/islands-bake.md#grades).

uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'island_stock_test.py'
"""

import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

from shapely.geometry import box, mapping

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts' / 'island-stock.py'
spec = importlib.util.spec_from_file_location('island_stock', SCRIPT)
stock = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stock)

EXCELSIOR = 'c44d9675-c3ae-474c-b8fb-2f3f8648a818'
DES_BAINS = '31ff4c39-5c7a-4b2e-a5ab-ff13da9b0345'
HUNGARIA = '8d90cdac-66cf-41e8-9529-b75a78ca3f83'
TOWER = '945ceb48-5b36-4797-9227-8d904d93b01f'


def outline(**tags):
    return dict(ref='way/1', version=1, tags=tags)


def mapped(tags):
    """An OpenStreetMap outline that the survey misses, drawn on its own."""
    return dict(geometry=box(0, 0, 10, 10), source='osm', iou=None, match=tags, container=tags, method='storey-rule')


def surveyed(match=None, iou=0.0, container=None):
    return dict(geometry=box(0, 0, 10, 10), source='ctrn', ctrn='survey-1', iou=iou, match=match, container=container,
                method='storey-rule')


class AppearanceGrade(unittest.TestCase):
    """Appearance is C only where OpenStreetMap types the building; a type read from the footprint's size is D."""

    def test_an_outline_tagged_only_building_yes_is_graded_d(self):
        row = mapped(outline(building='yes'))
        self.assertEqual(stock.kind_of(row), 'house')
        self.assertEqual(stock.grades(row)['appearance'], 'D')

    def test_a_typed_outline_is_graded_c(self):
        row = mapped(outline(building='church'))
        self.assertEqual(stock.kind_of(row), 'church')
        self.assertEqual(stock.grades(row)['appearance'], 'C')

    def test_a_survey_footprint_takes_its_container_s_type(self):
        self.assertEqual(stock.grades(surveyed(container=outline(building='yes')))['appearance'], 'D')
        self.assertEqual(stock.grades(surveyed(container=outline(building='house')))['appearance'], 'C')
        self.assertEqual(stock.grades(surveyed())['appearance'], 'D')

    def test_a_typed_match_grades_c_without_a_container(self):
        # A match of IoU 0.4 or more lends its tags even where it covers under half the footprint, so holds no container.
        row = surveyed(match=outline(building='industrial'), iou=0.45)
        self.assertEqual(stock.kind_of(row), 'industrial')
        self.assertEqual(stock.grades(row)['appearance'], 'C')
        # A weaker match lends nothing.
        self.assertEqual(stock.grades(surveyed(match=outline(building='industrial'), iou=0.3))['appearance'], 'D')


class OpenRoof(unittest.TestCase):
    """An outline typed building=roof is a roof on open sides, which the stock's closed walls contradict: it keeps the
    small type for its height and façade, and its appearance is D."""

    def test_a_roof_outline_is_small_and_graded_d(self):
        row = mapped(outline(building='roof', name='Burano'))
        self.assertEqual(stock.kind_of(row), 'small')
        self.assertTrue(stock.open_roof(row))
        self.assertEqual(stock.grades(row)['appearance'], 'D')

    def test_a_survey_footprint_typed_by_a_roof_is_graded_d(self):
        self.assertEqual(stock.grades(surveyed(match=outline(building='roof'), iou=0.94))['appearance'], 'D')
        self.assertEqual(stock.grades(surveyed(container=outline(building='roof')))['appearance'], 'D')
        # A typed match decides the type, so a roof that only contains it does not.
        row = surveyed(match=outline(building='shed'), iou=0.6, container=outline(building='roof'))
        self.assertFalse(stock.open_roof(row))
        self.assertEqual(stock.grades(row)['appearance'], 'C')

    def test_a_closed_small_building_stays_c(self):
        row = mapped(outline(building='shed'))
        self.assertFalse(stock.open_roof(row))
        self.assertEqual(stock.grades(row)['appearance'], 'C')


LON, LAT = 12.37, 45.41
# The Ottagono Alberoni rampart's survey outline, under trees or open in every orthophoto since 1994.
OTTAGONO = 'b8d364fe-5910-45b4-b2e5-1f34d7c00a7c'
# The Torcello cathedral's survey footprint, whose church outline the cathedral model draws; what is left is its portico.
CATHEDRAL_REMNANT = 'e55fecc1-d72b-4b70-b856-4efb5776c127'


def square(east, north, side):
    """A square of `side` metres whose south-west corner lies `east` and `north` metres from (LON, LAT), in degrees."""
    west, south = LON + east / 78100, LAT + north / 111100
    return box(west, south, west + side / 78100, south + side / 111100)


def world(*buildings):
    """The build's inputs for a Lido of the given buildings, each a CTRN classid, a square and the tags of the
    OpenStreetMap outline drawn on the same square, or None."""
    areas = {area: [] for area in stock.AREAS}
    areas['lido'] = [stock.project(box(LON - 0.01, LAT - 0.01, LON + 0.02, LAT + 0.02))]
    ctrn, osm = [], []
    for number, (classid, shape, tags) in enumerate(buildings):
        ctrn.append(dict(type='Feature', geometry=mapping(shape),
                         properties=dict(classid=classid, edi_stat='03', anno_agg='2010-01-01')))
        if tags is not None:
            points = [dict(lon=x, lat=y) for x, y in shape.exterior.coords]
            osm.append(dict(type='way', id=number + 1, version=1, tags=tags, geometry=points))
    return areas, dict(elements=osm), dict(features=ctrn)


class DatedHeights(unittest.TestCase):
    """A building with a dated or printed height takes it in the full build, ahead of the LiDAR proxy, a storey count
    and the storey rule, with its grade, note and sources on the wall."""

    @classmethod
    def setUpClass(cls):
        areas, osm, ctrn = world(
            (EXCELSIOR, square(0, 0, 60), dict(building='yes')),
            (DES_BAINS, square(100, 0, 60), dict(building='ruins', name='Grand Hotel de Bains')),
            (HUNGARIA, square(200, 0, 30), {'building': 'hotel', 'building:levels': '4'}),
            (TOWER, square(300, 0, 8), {'building': 'yes', 'man_made': 'tower', 'tower:type': 'bell_tower'}),
            ('house-with-lidar', square(400, 0, 20), dict(building='yes')),
            ('canopy', square(500, 0, 20), dict(building='roof', name='Burano')),
            (OTTAGONO, square(600, 0, 20), None),
            (CATHEDRAL_REMNANT, square(700, 0, 30), dict(building='church')),
        )
        # The 2008 proxy over each building: a low part of the two hotels, as on the Lido.
        readings = {EXCELSIOR: 6.54, DES_BAINS: 6.91, 'house-with-lidar': 8.2}

        def lidar(geometry, cells):
            classid = next(row['properties']['classid'] for row in ctrn['features']
                           if stock.project(stock.shape(row['geometry'])).centroid.distance(geometry.centroid) < 0.5)
            height = readings.get(classid)
            return dict(height=height, cells=40, lidarCells=['81532']) if height else None

        with patch.object(stock, 'lidar_eaves', lidar):
            features, cls.summary = stock.build(areas, osm, ctrn, cells=[('81532', None, None)])
        cls.walls = {item['properties']['id'].removeprefix('island-ctrn-'): item['properties'] for item in features}

    def test_each_building_takes_its_dated_height_and_grade(self):
        for classid, metres in ((EXCELSIOR, 18.6), (DES_BAINS, 18.6), (HUNGARIA, 20), (TOWER, 19)):
            wall = self.walls[classid]
            self.assertEqual((wall['height'], wall['method'], wall['grades']['height']), (metres, 'dated-height', 'C'), classid)
            self.assertNotIn('lidarCells', wall)

    def test_the_wall_carries_its_note_and_sources(self):
        wall = self.walls[EXCELSIOR]
        self.assertIn('6.54 m', wall['heightNote']['en'])
        self.assertIn('6,54 m', wall['heightNote']['it'])
        self.assertEqual([source['id'] for source in wall['heightSources']], ['baedeker-1913-hotels', 'nicoletto-2024'])
        self.assertTrue(all(source['url'].startswith('https://') and source['title'] for source in wall['heightSources']))
        self.assertEqual([source['id'] for source in self.walls[TOWER]['heightSources']], ['levi-1890'])

    def test_other_buildings_keep_their_measured_height(self):
        wall = self.walls['house-with-lidar']
        self.assertEqual((wall['height'], wall['method']), (8.2, 'lidar-2008'))
        self.assertNotIn('heightNote', wall)
        self.assertEqual(self.summary['lido']['byHeightMethod']['dated-height'], 4)

    def test_a_roof_outline_is_drawn_small_and_flagged_open(self):
        wall = self.walls['canopy']
        self.assertEqual((wall['kind'], wall['facade'], wall['grades']['appearance']), ('small', 'pavilion', 'D'))
        self.assertIs(wall['openRoof'], True)
        self.assertNotIn('openRoof', self.walls[EXCELSIOR])


    def test_a_survey_outline_with_no_roof_today_is_not_drawn(self):
        self.assertNotIn(OTTAGONO, self.walls)
        self.assertEqual(self.summary['lido']['drawnWalls'], len(self.walls))
        self.assertIn('orthophoto', stock.ABSENT['island-ctrn-' + OTTAGONO])


    def test_what_a_site_model_leaves_of_its_church_s_footprint_takes_no_type_from_it(self):
        wall = self.walls[CATHEDRAL_REMNANT]
        self.assertEqual((wall['kind'], wall['grades']['appearance']), ('church', 'D'))
        self.assertIs(wall['modelRemnant'], True)
        self.assertNotIn('modelRemnant', self.walls[EXCELSIOR])


if __name__ == '__main__':
    unittest.main()
