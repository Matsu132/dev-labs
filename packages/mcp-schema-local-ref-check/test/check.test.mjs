import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/check.mjs', import.meta.url));
function run(tools) {
  const dir = mkdtempSync(join(tmpdir(), 'schema-ref-check-'));
  try {
    const path = join(dir, 'catalog.json');
    writeFileSync(path, JSON.stringify({ tools }));
    const r = spawnSync(process.execPath, [cli, path], { encoding: 'utf8' });
    assert.equal(r.stderr, '');
    return { status: r.status, value: JSON.parse(r.stdout) };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const by = (...refs) => Object.fromEntries(refs.map((ref,i) => ['p'+i, {$ref:ref}]));
const codes = r => r.value.references.map(x => x.code);

test('root, percent spelling, escape order and array selectors', () => {
  const r = run([{ inputSchema: {
    $defs: {'label~/': true, '~1': {}, 'blue sky': false},
    properties: by('#','#/$defs/label~0~1','#/$defs/~01','#/$defs/blue%20sky','#/allOf/0'),
    allOf:[false]
  } }]);
  assert.equal(r.status, 0);
  assert.deepEqual(codes(r), Array(5).fill('FOUND_SCHEMA_SHAPE'));
});

test('missing, malformed, target shapes, anchors and external values are different', () => {
  const r = run([{ inputSchema: { properties: by('#/absent','#/allOf/01','#/title','#/allOf','#/$defs/bad~2','#/x%ZZ',7,'#named','other.json#/label'), title:'sample',allOf:[{}] } }]);
  assert.equal(r.status, 1);
  assert.deepEqual(codes(r), ['MISSING_TARGET','MISSING_TARGET','TARGET_NOT_SCHEMA_SHAPE','TARGET_NOT_SCHEMA_SHAPE','INVALID_REFERENCE','INVALID_REFERENCE','INVALID_REFERENCE','UNSUPPORTED_REFERENCE','UNSUPPORTED_REFERENCE']);
  assert.ok(r.value.references.every(x => Object.keys(x).join(',') === 'toolIndex,schemaField,referenceIndex,code'));
});

test('fields stay separate and base-changing source and target are unsupported', () => {
  const r = run([{ inputSchema: {
    $defs: { label: { $id: 'separate.json', $ref: '#', properties: { value: {} } } },
    properties: by('#/$defs/label/properties/value'),
    examples: [{$ref:'#/not-an-inspected-position'}]
  }, outputSchema: { $ref: '#/$defs/label' } }]);
  assert.deepEqual(codes(r), ['UNSUPPORTED_BASE','UNSUPPORTED_BASE','MISSING_TARGET']);
  assert.deepEqual(r.value.references.map(x => x.referenceIndex), [0,1,0]);
});

test('whole-file bounds and malformed catalog shape exit 2 without echo', () => {
  assert.deepEqual(run('wrong'),{status:2,value:{code:'INVALID_INPUT'}});
  assert.deepEqual(run([{inputSchema:{title:'a'.repeat(256 * 1024)}}]),{status:2,value:{code:'INVALID_INPUT'}});
});
