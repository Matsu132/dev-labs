import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const nonempty = x => typeof x === 'string' && x.trim().length > 0;

function assess(reachability, inventory) {
  if (reachability?.complete !== true || inventory?.complete !== true ||
      !nonempty(reachability.snapshot) || reachability.snapshot !== inventory.snapshot ||
      !nonempty(reachability.id) ||
      !Array.isArray(inventory.ids) || !inventory.ids.every(nonempty) ||
      typeof reachability.production !== 'boolean' ||
      typeof reachability.development !== 'boolean') return 'unknown';

  if (reachability.production) return 'production-reachable';
  if (!reachability.development) return 'unknown';
  return inventory.ids.includes(reachability.id) ? 'dev-only-included' : 'dev-only-excluded';
}

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
for (const { label, reachability, inventory, expected } of cases) {
  test(label, () => assert.equal(assess(reachability, inventory), expected));
}
