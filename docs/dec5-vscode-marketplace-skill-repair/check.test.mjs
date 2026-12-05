import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const data = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8"));

function inspect(records, profile) {
  if (!records.completeBefore || profile.partial) return ["UNKNOWN"];
  const index = list => new Map(list.map(item => [item.id, item.files]));
  const before = index(records.before);
  const after = index(profile.after);
  if (before.size !== records.before.length || after.size !== profile.after.length ||
      !before.has(records.target) || !after.has(records.target)) return ["UNKNOWN"];
  const findings = new Set();
  const old = before.get(records.target);
  const next = after.get(records.target);
  for (const [file, label] of Object.entries(old)) {
    if (!Object.hasOwn(next, file)) findings.add("EXISTING_FILE_REMOVED");
    else if (next[file] !== label) findings.add("EXISTING_FILE_CHANGED");
  }
  for (const [file, label] of Object.entries(records.package)) {
    if (!Object.hasOwn(old, file) && (!Object.hasOwn(next, file) || next[file] !== label))
      findings.add("MISSING_NOT_RESTORED");
  }
  for (const file of Object.keys(next)) {
    if (!Object.hasOwn(old, file) && !Object.hasOwn(records.package, file))
      findings.add("UNEXPECTED_FILE_ADDED");
  }
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    if (id === records.target) continue;
    const left = before.get(id);
    const right = after.get(id);
    if (!left || !right || Object.keys(left).length !== Object.keys(right).length ||
        Object.entries(left).some(([file, label]) => !Object.hasOwn(right, file) || right[file] !== label))
      findings.add("OTHER_INSTALLATION_CHANGED");
  }
  return [...findings].sort();
}
for (const profile of data.profiles) test(profile.label, () => assert.deepEqual(inspect(data, profile), profile.out));
