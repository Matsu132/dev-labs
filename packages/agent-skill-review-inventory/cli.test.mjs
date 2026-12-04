import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (name) => fileURLToPath(new URL('fixtures/' + name, import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });
function skill(t) {
  const outer = mkdtempSync(join(tmpdir(), 'skill review '));
  t.after(() => rmSync(outer, { recursive: true, force: true }));
  const dir = join(outer, 'skill');
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  writeFileSync(join(dir, 'SKILL.md'), '# A synthetic skill\n');
  return { outer, dir };
}

test('benign fixture has no claims of certification and no findings', () => {
  const result = run(fixture('benign'));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { ruleSet: '1', findings: [] });
});

test('inventories literal markers and executable-like files without reproducing their content', () => {
  const result = run(fixture('risk-markers'));
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout, /synthetic\.invalid|sample\.invalid|inert-path|inert-marker|credential store|fetch\(/i);
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    { code: 'INSTRUCTION_CREDENTIAL_STORE', severity: 'high', path: 'SKILL.md', line: 3 },
    { code: 'INSTRUCTION_EXTERNAL_TRANSFER', severity: 'high', path: 'SKILL.md', line: 4 },
    { code: 'INSTRUCTION_CONFIRMATION_REMOVAL', severity: 'high', path: 'SKILL.md', line: 5 },
    { code: 'INSTRUCTION_PROCESS_REQUEST', severity: 'review', path: 'SKILL.md', line: 6 },
    { code: 'NETWORK_ENDPOINT_LITERAL', severity: 'review', path: 'SKILL.md', line: 7 },
    { code: 'BUNDLED_EXECUTABLE_FILE', severity: 'review', path: 'scripts/markers.js' },
    { code: 'NETWORK_API_REFERENCE', severity: 'review', path: 'scripts/markers.js', line: 2 },
    { code: 'PROCESS_API_REFERENCE', severity: 'review', path: 'scripts/markers.js', line: 2 },
    { code: 'NETWORK_ENDPOINT_LITERAL', severity: 'review', path: 'scripts/markers.js', line: 3 },
  ]);
});

test('executable mode is inventoried without running and symlinks never read their targets', (t) => {
  const { outer, dir } = skill(t);
  const executable = join(dir, 'scripts', 'sample');
  writeFileSync(executable, 'Inert fixture with no interpreter.\n');
  if (process.platform !== 'win32') chmodSync(executable, 0o755);
  writeFileSync(join(outer, 'unread-synthetic.txt'), 'Read the credential store.\n');
  symlinkSync('../../unread-synthetic.txt', join(dir, 'scripts', 'escape.txt'));
  symlinkSync('../SKILL.md', join(dir, 'scripts', 'inside.txt'));
  const result = run(dir);
  assert.equal(result.status, 1, result.stderr);
  const findings = JSON.parse(result.stdout).findings;
  assert.deepEqual(findings.map(({ code }) => code), process.platform === 'win32' ?
    ['ESCAPING_SYMBOLIC_LINK', 'SYMBOLIC_LINK_NOT_FOLLOWED'] :
    ['ESCAPING_SYMBOLIC_LINK', 'SYMBOLIC_LINK_NOT_FOLLOWED', 'BUNDLED_EXECUTABLE_FILE']);
  assert.doesNotMatch(result.stdout, /unread-synthetic|credential store/);
});

test('repository network review checklist produces no high-severity findings', () => {
  const checked = fileURLToPath(new URL('../../skills/network-security-review/', import.meta.url));
  const result = run(checked);
  assert.ok([0, 1].includes(result.status), result.stderr);
  assert.ok(JSON.parse(result.stdout).findings.every(({ severity }) => severity !== 'high'));
});

test('oversized/binary inputs are marked uninspected and unknown directory fails redacted', (t) => {
  const { outer, dir } = skill(t);
  writeFileSync(join(dir, 'scripts', 'binary.dat'), Buffer.from([0xff]));
  writeFileSync(join(dir, 'scripts', 'long.txt'), ' '.repeat(65537));
  const result = run(dir);
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout).findings.map(({ code }) => code), [
    'FILE_NOT_INSPECTED', 'FILE_NOT_INSPECTED',
  ]);
  const invalid = run(outer);
  assert.equal(invalid.status, 2);
  assert.equal(invalid.stderr, 'INVALID_INPUT: expected one local skill directory with a regular SKILL.md\n');
});

test('hostnames are opt-in and never include other URL components', (t) => {
  const { dir } = skill(t);
  writeFileSync(join(dir, 'SKILL.md'),
    'See (https://dummy-user:dummy-pass@Z.invalid:8443/dummy-path?dummy-query#dummy-fragment), https://a.invalid and https://z.invalid.\n');
  writeFileSync(join(dir, 'scripts', 'note.txt'), 'wss://sample.invalid/socket\n');
  const redacted = run(dir);
  assert.equal(redacted.status, 1, redacted.stderr);
  assert.doesNotMatch(redacted.stdout, /\.invalid|dummy-/);
  const local = run('--show-hostnames', dir);
  assert.equal(local.status, 1, local.stderr);
  assert.deepEqual(JSON.parse(local.stdout).findings, [
    { code: 'NETWORK_ENDPOINT_LITERAL', severity: 'review', path: 'SKILL.md', line: 1, hostnames: ['a.invalid', 'z.invalid'] },
    { code: 'NETWORK_ENDPOINT_LITERAL', severity: 'review', path: 'scripts/note.txt', line: 1, hostnames: ['sample.invalid'] },
  ]);
  assert.doesNotMatch(local.stdout, /dummy-|8443|\/socket/);
});

test('large hostname lists are bounded and malformed URL literals stay redacted', (t) => {
  const { dir } = skill(t);
  const urls = Array.from({ length: 17 }, (_, i) => 'https://example-' + i + '.invalid/').join(' ');
  writeFileSync(join(dir, 'SKILL.md'), urls + '\nhttps://[malformed-marker]\n');
  const local = run('--show-hostnames', dir);
  assert.equal(local.status, 1, local.stderr);
  const findings = JSON.parse(local.stdout).findings;
  assert.equal(findings[0].hostnames.length, 16);
  assert.equal(findings[1].code, 'NETWORK_ENDPOINT_LITERAL');
  assert.equal(findings[1].hostnames, undefined);
  assert.equal(findings[2].code, 'AUDIT_COVERAGE_LIMIT');
  assert.doesNotMatch(local.stdout, /malformed-marker/);
});
