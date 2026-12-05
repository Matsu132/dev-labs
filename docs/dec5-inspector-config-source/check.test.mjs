import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const cases = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8"));

function source({catalog, config, environment}) {
  if (catalog === "present" && config === "present") return "explicit-conflict";
  if (catalog === "unrecorded" || config === "unrecorded") return "unknown";
  if (config === "present") return "config-option";
  if (catalog === "present") return "catalog-option";
  if (environment === "present") return "environment-default";
  if (environment === "absent") return "no-override";
  return "unknown";
}

for (const entry of cases) {
  test(entry.name, () => assert.equal(source(entry), entry.expected));
}
