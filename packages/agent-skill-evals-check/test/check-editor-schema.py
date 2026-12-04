"""Optional offline editor-schema tests using an already installed jsonschema."""

import copy
import json
import unittest
from pathlib import Path

from jsonschema import Draft7Validator

ROOT = Path(__file__).resolve().parents[1]


def load_json(relative):
    return json.loads((ROOT / relative).read_text(encoding="utf-8"))


class EvalEditorSchemaTest(unittest.TestCase):
    def setUp(self):
        schema = load_json("schema/evals.schema.json")
        Draft7Validator.check_schema(schema)
        self.validator = Draft7Validator(schema)
        self.sample = load_json("examples/sample-skill/evals/evals.json")

    def test_checked_in_examples(self):
        self.assertTrue(self.validator.is_valid(self.sample))
        self.assertFalse(
            self.validator.is_valid(load_json("examples/invalid-skill/evals/evals.json"))
        )

    def test_single_field_errors(self):
        for key, value in (
            ("id", 1.5),
            ("id", 2 ** 53),
            ("id", True),
            ("prompt", "\u00a0\ufeff"),
            ("expected_output", " \t\n"),
            ("files", None),
            ("files", ["../outside.txt"]),
            ("files", ["./local.txt"]),
            ("files", ["/absolute.txt"]),
            ("files", ["nested//bad.txt"]),
            ("files", ["nested\\bad.txt"]),
            ("files", ["name:bad.txt"]),
            ("files", ["name\n"]),
            ("files", ["a"] * 17),
            ("files", ["a/" * 32 + "last"]),
        ):
            with self.subTest(key=key, value=value):
                fixture = copy.deepcopy(self.sample)
                fixture["evals"][0][key] = value
                self.assertFalse(self.validator.is_valid(fixture))

    def test_document_shape_errors(self):
        for patch in ({"skill_name": "Not-A-Skill"}, {"evals": []}, {"evals": [{}] * 129}):
            with self.subTest(keys=patch.keys()):
                self.assertFalse(self.validator.is_valid({**self.sample, **patch}))

    def test_semantic_checks_stay_in_cli(self):
        fixture = copy.deepcopy(self.sample)
        fixture["skill_name"] = "synthetic-other-name"
        fixture["evals"][0]["files"] = ["evals/does-not-exist.txt"]
        fixture["evals"].append(copy.deepcopy(fixture["evals"][0]))
        self.assertTrue(self.validator.is_valid(fixture))

    def test_compatible_extensions_and_boundaries(self):
        fixture = copy.deepcopy(self.sample)
        fixture["extra"] = "upstream metadata"
        fixture["evals"][0].update(id=-(2 ** 53) + 1, extra="upstream case metadata")
        fixture["evals"][0]["files"] = ["notes/one file.txt"]
        self.assertTrue(self.validator.is_valid(fixture))


if __name__ == "__main__":
    unittest.main()
