import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const path = (name) => fileURLToPath(new URL(name, import.meta.url));
const cli = path('../../packages/mcp-result-contract-check/dist/src/cli.js');

for (const [fixture, warning] of [['matching', false], ['missing', true], ['different', true]]) {
  test(fixture + ': strict mode changes only the exit status for warnings', () => {
    const run = (...flags) => {
      const r = spawnSync(process.execPath, [cli, ...flags, path('schema.json'), path(fixture + '.json')], { encoding: 'utf8', timeout: 5_000 });
      assert.ifError(r.error);
      assert.equal(r.stderr, '');
      return { status: r.status, report: JSON.parse(r.stdout) };
    };
    const regular = run();
    const strict = run('--fail-on-warning');
    assert.equal(regular.status, 0);
    assert.equal(strict.status, warning ? 1 : 0);
    assert.deepEqual(strict.report, regular.report);
    assert.deepEqual(regular.report.findings, warning ? [{ severity: 'warning', code: 'MISSING_MATCHING_TEXT_FALLBACK' }] : []);
  });
}
