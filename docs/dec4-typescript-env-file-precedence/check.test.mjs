import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const run = env => spawnSync(process.execPath, [
  '--env-file=base.env', '--env-file=local.env', 'observe.mjs',
], { cwd: fileURLToPath(new URL('fixture/', import.meta.url)), env, encoding: 'utf8' });

test('later env file wins unless key is already set in the child environment', () => {
  const layered = run({});
  assert.equal(layered.status, 0, layered.stderr);
  assert.deepEqual(JSON.parse(layered.stdout), ['later','base-only']);
  const explicit = run({ EXAMPLE_LABEL: 'already-set' });
  assert.equal(explicit.status, 0, explicit.stderr);
  assert.deepEqual(JSON.parse(explicit.stdout), ['already-set','base-only']);
});
