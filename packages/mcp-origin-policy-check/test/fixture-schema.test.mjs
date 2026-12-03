import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runFixture } from '../dist/fixture.js';

const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const schema = load('../schemas/policy-fixture.schema.json');
const example = () => load('../examples/policy-fixture.json');

// Offline test helper limited to the structural keywords used by this file.
// A new keyword must be added explicitly, rather than silently ignored.
function conforms(value, spec) {
  const supported = new Set(['$schema', 'definitions', '$ref', 'title', 'description', 'type',
    'properties', 'required', 'additionalProperties', 'minItems', 'maxItems', 'items',
    'pattern', 'maxLength', 'enum', 'const', 'if', 'then']);
  assert.ok(Object.keys(spec).every(key => supported.has(key)));

  if (spec.$ref) {
    const name = spec.$ref.match(/^#\/definitions\/([^/]+)$/)?.[1];
    assert.ok(name && Object.hasOwn(schema.definitions, name), 'only local known references');
    return conforms(value, schema.definitions[name]);
  }
  if (spec.enum && !spec.enum.includes(value)) return false;
  if (Object.hasOwn(spec, 'const') && value !== spec.const) return false;
  if (spec.type === 'string' && (typeof value !== 'string' ||
    (spec.maxLength !== undefined && [...value].length > spec.maxLength) ||
    (spec.pattern && !new RegExp(spec.pattern, 'u').test(value)))) return false;
  if (spec.type === 'array' && (!Array.isArray(value) ||
    value.length < (spec.minItems ?? 0) || value.length > (spec.maxItems ?? Infinity) ||
    !value.every(item => conforms(item, spec.items)))) return false;

  if (spec.type === 'object' && (typeof value !== 'object' || value === null || Array.isArray(value))) return false;
  if (spec.required && !spec.required.every(key => Object.hasOwn(value, key))) return false;
  if (spec.additionalProperties === false && !Object.keys(value).every(key => Object.hasOwn(spec.properties, key))) return false;
  if (spec.properties && !Object.entries(spec.properties).every(([key, child]) =>
    !Object.hasOwn(value, key) || conforms(value[key], child))) return false;
  return !spec.if || !conforms(value, spec.if) || conforms(value, spec.then);
}

test('checked-in synthetic sample matches the schema and compiled fixture evaluator', () => {
  assert.equal(schema.$schema, 'http://json-schema.org/draft-07/schema#');
  const fixture = example();
  assert.equal(conforms(fixture, schema), true);
  assert.equal(runFixture(fixture).exit, 0);
  fixture.cases[2].expectedReason = 'host';
  assert.equal(conforms(fixture, schema), true);
  assert.equal(runFixture(fixture).exit, 0);
});

test('schema and runtime agree on invalid fixture shapes and array limits', () => {
  for (const mutate of [
    f => { f.$schema = './policy-fixture.schema.json'; },
    f => { f.policy.hosts = []; },
    f => { f.policy.origins = Array(129).fill('https://client.invalid'); },
    f => { f.cases = []; },
    f => { f.cases = Array(129).fill({ expected: 'deny' }); },
    f => { f.cases[0].expected = 'unknown'; },
    f => { f.cases[0].expectedReason = 'host'; },
    f => { f.cases[2].expectedReason = 'other'; },
    f => { f.cases[0].host = 'service.invalid\n'; },
    f => { f.cases[0].origin = 'https://client.invalid/'; },
  ]) {
    const fixture = example();
    mutate(fixture);
    assert.equal(conforms(fixture, schema), false);
    assert.equal(runFixture(fixture).exit, 2);
  }
});
