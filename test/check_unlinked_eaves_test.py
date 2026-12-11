"""Run with uv run --python 3.13 --with 'shapely==2.2.0' python -B -m unittest discover -s test -p 'check_unlinked_eaves_test.py'."""

import unittest

from scripts.check_unlinked_eaves import cause


def classify(places=(), **flags):
    return cause(**dict(dict(stock=True, kept=False, tall=False, aerial=None), **flags), places=list(places))


class UnlinkedEavesCauseTest(unittest.TestCase):
    def test_walls_without_a_stock_footprint_or_with_their_own_record_come_first(self):
        self.assertEqual(classify(['this'], stock=False), 'own-record')
        self.assertEqual(classify(['this'], kept=True), 'kept-own-record')

    def test_a_record_centred_in_the_wall_needs_a_rule_that_set_it_aside(self):
        self.assertEqual(classify(['this', 'other'], tall=True), 'tall-part-rule')
        self.assertEqual(classify(['this'], aerial='inconclusive'), 'aerial-check')
        self.assertEqual(classify(['this'], aerial='changed'), 'aerial-check')
        with self.assertRaises(ValueError):
            classify(['this'], aerial='consistent')

    def test_records_near_the_wall_are_unattached_or_belong_to_neighbours(self):
        self.assertEqual(classify(['other', 'none']), 'unattached-record-nearby')
        self.assertEqual(classify(['other', 'other']), 'neighbour-records-only')
        self.assertEqual(classify([]), 'no-record-nearby')
        # A tall part without a record centred in it has the cause of its nearby records.
        self.assertEqual(classify(['other'], tall=True), 'neighbour-records-only')


if __name__ == '__main__':
    unittest.main()
