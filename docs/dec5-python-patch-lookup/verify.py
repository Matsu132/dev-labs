import sys
import unittest
from unittest.mock import patch

sys.dont_write_bytecode = True
from aisle_card import card

class CardTest(unittest.TestCase):
    def test_patch_definition_does_not_change_captured_import(self):
        with patch("source.label_for", autospec=True, return_value="変更済"):
            self.assertEqual(card("north"), "[棚 north]")

    def test_patch_lookup_changes_card_and_checks_signature(self):
        with patch("aisle_card.label_for", autospec=True, return_value="変更済") as label:
            self.assertEqual(card("north"), "[変更済]")
            label.assert_called_once_with("north")
            with self.assertRaises(TypeError):
                label()

unittest.main()
