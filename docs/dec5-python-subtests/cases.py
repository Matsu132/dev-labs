import sys
import unittest

mode = sys.argv[1]

class InventoryTest(unittest.TestCase):
    def test_counts(self):
        quantities = {"west": 1, "east": 0, "central": 2}
        if mode == "fixed":
            quantities = dict.fromkeys(quantities, 2)
        for aisle, count in quantities.items():
            if mode == "first":
                self.assertEqual(count, 2, aisle)
            else:
                with self.subTest(aisle=aisle):
                    self.assertEqual(count, 2)

unittest.main(argv=[sys.argv[0]])
