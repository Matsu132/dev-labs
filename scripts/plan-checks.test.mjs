import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import process from 'node:process';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli = fileURLToPath(new URL('./plan-checks.mjs', import.meta.url));
const run = (input, args = ['-']) => spawnSync(process.execPath, [cli, ...args], {
  input, encoding: 'utf8', timeout: 5000,
});

function plan(paths) {
  const result = run(JSON.stringify(paths));
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  return JSON.parse(result.stdout);
}

test('standalone plan uses package cwd and the known local checks', () => {
  assert.deepEqual(plan(['packages/mcp-pagination-guard/src/index.ts']), {
    status: 'package_checks',
    checks: [{
      package: 'mcp-pagination-guard',
      cwd: 'packages/mcp-pagination-guard',
      commands: ['npm run typecheck', 'npm test'],
    }],
    documentation: [], unclassified: [],
  });
});

test('shared manifest or lockfile selects only root workspaces', () => {
  for (const file of ['package.json', 'package-lock.json']) {
    const result = plan([file]);
    assert.deepEqual(result.checks.map(check => [check.package, check.cwd]), [
      ['mcp-catalog-lint', '.'], ['mcp-tool-pin', '.'],
    ]);
    assert.ok(result.checks[0].commands.includes('npm test --workspace=mcp-catalog-lint'));
  }
});

test('mixed inputs select each affected package once in deterministic order', () => {
  const input = [
    'packages/mcp-tool-pin/src/index.ts', 'README.md', '.github/workflows/codegraph-viewer.yml',
    'packages/codegraph-viewer/src/index.ts', 'package-lock.json', 'src/unknown.mjs', 'README.md',
  ];
  const result = plan(input);
  assert.deepEqual(plan(input.toReversed()), result);
  assert.equal(result.status, 'needs_manual_check');
  assert.deepEqual(result.checks.map(check => check.package), [
    'codegraph-viewer', 'mcp-catalog-lint', 'mcp-tool-pin',
  ]);
  assert.deepEqual(result.documentation, ['README.md']);
  assert.deepEqual(result.unclassified, ['src/unknown.mjs']);
});

test('.nvmrc selects all nine packages; doc-only and no changes have explicit states', () => {
  assert.equal(plan(['.nvmrc']).checks.length, 9);
  assert.deepEqual(plan(['skills/fde-delivery/SKILL.md', 'docs/example.md']), {
    status: 'docs_only', checks: [], documentation: ['docs/example.md', 'skills/fde-delivery/SKILL.md'],
    unclassified: [],
  });
  assert.deepEqual(plan([]), {status: 'no_changes', checks: [], documentation: [], unclassified: []});
});

test('invalid paths, large lists and malformed JSON fail without a plan', () => {
  const invalid = [
    '{', 'null', '[2]', '["/absolute.md"]', '["C:/absolute.md"]',
    '["../no.md"]', '["docs//no.md"]', '["docs/./no.md"]',
    JSON.stringify(['docs\\no.md']), JSON.stringify(['bad\nname.md']),
    JSON.stringify(Array(4097).fill('README.md')),
    JSON.stringify(['a'.repeat(256 * 1024)]),
  ];
  for (const input of invalid) {
    const result = run(input);
    assert.equal(result.error, undefined);
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /Invalid path list/);
  }
});

test('invalid invocation prints usage, not a plan', () => {
  const result = run('', []);
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Usage:/);
});

test('registered sample checks are fixed and added only for fixture or test changes', () => {
  const root = 'docs/dec4-typescript-export-pattern-null';
  const command = 'node --test docs/dec4-typescript-export-pattern-null/check.test.mjs';
  assert.deepEqual(plan([root + '/README.md']), {
    status: 'docs_only', checks: [], documentation: [root + '/README.md'], unclassified: [],
  });
  const samplePaths = [root + '/check.test.mjs', root + '/fixture/consumer.mjs'];
  const expected = {
    status: 'sample_checks', checks: [], documentation: [], unclassified: [],
    sampleChecks: [{sample: 'typescript-export-pattern-null', cwd: '.', commands: [command]}],
  };
  assert.deepEqual(plan([samplePaths[1]]), expected);
  assert.deepEqual(plan(samplePaths), expected);
  const unknown = 'docs/unknown-example/fixture/warning.mjs';
  assert.deepEqual(plan([unknown]), {
    status: 'needs_manual_check', checks: [], documentation: [], unclassified: [unknown],
  });
  const mixed = plan([samplePaths[0], 'packages/mcp-tool-pin/README.md', unknown]);
  assert.equal(mixed.status, 'needs_manual_check');
  assert.deepEqual(mixed.sampleChecks, expected.sampleChecks);
  assert.deepEqual(mixed.checks.map(row => row.package), ['mcp-tool-pin']);
});
