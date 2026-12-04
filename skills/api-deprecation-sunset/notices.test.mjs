import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const examples = fs.readFileSync(new URL('./examples.md', import.meta.url), 'utf8');
const [confirmed, unknown] = examples.split('## Unknown sunset');

test('deprecation and sunset match their UTC prose dates and are ordered', () => {
  const rawDeprecation = confirmed.match(/^Deprecation: @([0-9]+)$/mu)?.[1];
  const rawSunset = confirmed.match(/^Sunset: (.+)$/mu)?.[1];
  const deprecation = new Date(Number(rawDeprecation) * 1000);
  const sunset = new Date(rawSunset);
  assert.equal(deprecation.toISOString(), '2030-01-01T00:00:00.000Z');
  assert.equal(sunset.toISOString(), '2030-02-01T00:00:00.000Z');
  assert.equal(rawSunset, sunset.toUTCString());
  assert.ok(sunset >= deprecation);
  assert.match(confirmed, /2030-01-01 00:00 UTC/u);
  assert.match(confirmed, /2030-02-01 00:00 UTC/u);
});

test('unknown sunset is explicit and carries no unapproved Sunset header', () => {
  assert.match(unknown, /^Deprecation: @1893456000$/mu);
  assert.match(unknown, /not confirmed/u);
  assert.doesNotMatch(unknown, /^Sunset:/mu);
});

test('both notices scope the decision and identify the replacement', () => {
  for (const notice of [confirmed, unknown]) {
    assert.match(notice, /Only `GET \/v1\/labels`/u);
    assert.match(notice, /Migrate to `GET \/v2\/labels`/u);
    assert.match(notice, /`displayTitle`/u);
  }
});
