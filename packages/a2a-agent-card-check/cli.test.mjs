import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('cli.mjs', import.meta.url));
const fixture = (profile) => fileURLToPath(new URL('fixtures/' + profile + '.json', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 3000 });
const save = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'agent card '));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return (name, input) => {
    const path = join(dir, name + '.json');
    writeFileSync(path, typeof input === 'string' || Buffer.isBuffer(input) ? input : JSON.stringify(input));
    return path;
  };
};

for (const profile of ['0.3', '1.0']) {
  test(profile + ' clean card passes', () => {
    const result = run(fixture(profile));
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { findings: [] });
  });

  test(profile + ' redacted defects: required fields, skills, endpoint, capabilities, schemes and media', (t) => {
    const write = save(t);
    const card = JSON.parse(readFileSync(fixture(profile)));
    delete card.description;
    const modern = profile === '1.0';
    const url = 'http://private.invalid/.well-known/agent-card.json?private-data';
    if (modern) {
      card.supportedInterfaces[0].url = url;
      card.securityRequirements.push({ schemes: { 'private-scheme': { list: [] } } });
    } else {
      card.url = url;
      card.security.push({ 'private-scheme': [] });
    }
    card.capabilities.streaming = 'private-content';
    card.defaultInputModes = ['text/plain', 'private-media'];
    card.defaultOutputModes = [null];
    card.skills.push(card.skills[0], { id: 'Private-Skill' });
    const result = run(write('bad', card));
    assert.equal(result.status, 1, result.stderr);
    assert.doesNotMatch(result.stdout, /private|synthetic/i);
    const endpoint = modern ? '/supportedInterfaces/0/url' : '/url';
    const security = modern ? '/securityRequirements/1/schemes' : '/security/1';
    assert.deepEqual(JSON.parse(result.stdout).findings, [
      { code: 'MISSING_REQUIRED_FIELD', path: '/description' },
      { code: 'ENDPOINT_REQUIRES_HTTPS', path: endpoint },
      { code: 'ENDPOINT_IS_CARD_URL', path: endpoint },
      { code: 'NON_BOOLEAN_CAPABILITY', path: '/capabilities/streaming' },
      { code: 'INVALID_MEDIA_TYPE', path: '/defaultInputModes/1' },
      { code: 'INVALID_MEDIA_TYPE', path: '/defaultOutputModes/0' },
      { code: 'DUPLICATE_SKILL_ID', path: '/skills/1/id' },
      { code: 'INVALID_SKILL_ID', path: '/skills/2/id' },
      { code: 'UNKNOWN_SECURITY_SCHEME', path: security },
    ]);
  });
}

test('localhost HTTP is opt-in and does not extend to other hostnames', (t) => {
  const write = save(t);
  const card = JSON.parse(readFileSync(fixture('0.3')));
  card.url = 'http://[::1]:8080/rpc';
  const path = write('local', card);
  assert.equal(run(path).status, 1);
  assert.equal(run('--allow-local-http', path).status, 0);
  card.url = 'http://localhost.example.invalid/rpc';
  assert.equal(run('--allow-local-http', write('other', card)).status, 1);
});

test('explicit profile finds missing profile-specific endpoints and empty skill sets', (t) => {
  const write = save(t);
  for (const [profile, field] of [['0.3', 'url'], ['1.0', 'supportedInterfaces']]) {
    const card = JSON.parse(readFileSync(fixture(profile)));
    card.skills = [];
    delete card[field];
    const result = run('--profile', profile, write(profile, card));
    assert.equal(result.status, 1, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).findings, [
      { code: 'MISSING_REQUIRED_FIELD', path: '/' + field },
      { code: 'EMPTY_SKILLS', path: '/skills' },
    ]);
  }
});

test('validates nested security references without echoing dynamic keys', (t) => {
  const write = save(t);
  const card = JSON.parse(readFileSync(fixture('1.0')));
  card.skills[0].securityRequirements = [{ schemes: { 'private-key': { list: [] } } }];
  const result = run(write('nested', card));
  assert.deepEqual(JSON.parse(result.stdout).findings, [
    { code: 'UNKNOWN_SECURITY_SCHEME', path: '/skills/0/securityRequirements/0/schemes' },
  ]);
});

test('invalid inputs and resource limits never expose source filenames or raw content', (t) => {
  const write = save(t);
  for (const value of ['invalid private text', Buffer.from([0xff]), ' '.repeat(256 * 1024 + 1), '[]']) {
    const result = run(write('private-fixture', value));
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, 'INVALID_INPUT: expected one bounded local JSON object and supported options\n');
  }
  const card = JSON.parse(readFileSync(fixture('1.0')));
  card.skills = Array(257).fill(card.skills[0]);
  assert.deepEqual(JSON.parse(run(write('large', card)).stdout).findings, [
    { code: 'COLLECTION_LIMIT_EXCEEDED', path: '/skills' },
  ]);
});
