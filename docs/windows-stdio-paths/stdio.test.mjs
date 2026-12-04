import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('JSON example separates the fictional Windows command and arguments', () => {
  const docs = readFileSync(new URL('./README.md', import.meta.url), 'utf8');
  const raw = docs.match(/^```json\r?\n([\s\S]*?)^```$/mu)?.[1];
  const { command, args } = JSON.parse(raw).mcpServers['toy-path-example'];
  assert.equal(command, String.raw`C:\Program Files\nodejs\node.exe`);
  assert.deepEqual(args, [
    String.raw`C:\My Workspace\dev-labs\docs\windows-stdio-paths\stdio-probe.mjs`,
    'toy label',
  ]);
});

test('an actual pipe preserves an argument path containing spaces', () => {
  const folder = mkdtempSync(join(tmpdir(), 'stdio-paths-'));
  try {
    const script = join(folder, 'stdio probe.mjs');
    copyFileSync(new URL('./stdio-probe.mjs', import.meta.url), script);
    let command = process.execPath;
    if (process.platform !== 'win32') {
      command = join(folder, 'toy node');
      symlinkSync(process.execPath, command);
    }
    const run = (args) => spawnSync(command, args, {
      input: 'demo\r\n', encoding: 'utf8', shell: false, timeout: 3000,
    });
    const good = run([script, 'toy label']);
    assert.ifError(good.error);
    assert.equal(good.status, 0, good.stderr);
    assert.match(good.stdout, /^[^\n]+\n$/u);
    assert.deepEqual(JSON.parse(good.stdout), { args: ['toy label'], stdin: 'demo' });

    const split = run([join(folder, 'stdio'), 'probe.mjs', 'toy label']);
    assert.ifError(split.error);
    assert.notEqual(split.status, 0);
    assert.equal(split.stdout, '');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
