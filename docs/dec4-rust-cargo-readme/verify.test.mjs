import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const cases=JSON.parse(readFileSync(new URL('cases.json', import.meta.url),'utf8'));

function inspect({declared,observed,files}) {
  if (declared === false) return observed == null ? 'disabled' : 'selection-drift';
  const intended = declared === true ? 'README.md' : typeof declared === 'string' ? declared : undefined;
  if (intended !== undefined && observed != null && intended !== observed) return 'selection-drift';
  if (declared === undefined && observed != null && !['README.md','README.txt','README'].includes(observed)) return 'selection-drift';
  const expectedPath = intended ?? observed;
  if (expectedPath == null) return 'unknown';
  return files.includes(expectedPath) ? 'listed' : 'missing';
}

test('all saved declarations and member listings get the expected evidence state',()=>{
  assert.equal(cases.length,7);
  for (const evidence of cases) assert.equal(inspect(evidence),evidence.expected);
});

test('a visible guessed filename does not establish auto-selection',()=>{
  assert.equal(inspect({files:['README.md']}),'unknown');
});
