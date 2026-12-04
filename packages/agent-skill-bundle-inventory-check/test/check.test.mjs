import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../check.mjs', import.meta.url));
const example = n => fileURLToPath(new URL('../examples/' + n + '.json', import.meta.url));
function run(...args) {
  const p = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 5000 });
  assert.equal(p.stderr, '');
  assert.doesNotMatch(p.stdout, /example-skill|補足|PRIVATE|unread-fixture/u);
  return { status:p.status, ...JSON.parse(p.stdout) };
}
function save(t,v) {
  const d = mkdtempSync(join(tmpdir(),'skill-path-list-'));
  t.after(() => rmSync(d, {force:true,recursive:true}));
  const p = join(d,'unread-fixture.json');
  writeFileSync(p, typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v));
  return p;
}

test('single root includes root SKILL.md and explicit companions by case-sensitive path', () => {
  assert.deepEqual(run(example('valid')), {status:0,roots:1,files:3,comparisons:true,findings:[]});
});

test('multiple roots never satisfy companion policy across roots', () => {
  assert.deepEqual(run(example('multiple')), {status:1,roots:2,files:2,comparisons:false,findings:[
    {code:'MULTIPLE_TOP_FOLDERS'},
  ]});
});

test('nested SKILL.md is not the root file; reports positions of missing companions', () => {
  assert.deepEqual(run(example('missing')), {status:1,roots:1,files:2,comparisons:true,findings:[
    {code:'ROOT_SKILL_FILE_MISSING'},{code:'COMPANION_FILE_MISSING',requirement:2},
  ]});
});

test('reports duplicate entries, malformed inventory literals, rootless paths and no partial comparison', t => {
  const r = run(save(t,{entries:['dir/SKILL.md','dir/SKILL.md','loose.txt','dir//PRIVATE'],
    requiredCompanions:['notes.txt','notes.txt','SKILL.md']}));
  assert.deepEqual(r,{status:1,roots:1,files:1,comparisons:false,findings:[
    {code:'DUPLICATE_FILE_ENTRY',entry:2,firstEntry:1},
    {code:'ROOTLESS_FILE_ENTRY',entry:3},
    {code:'INVALID_ENTRY_PATH',entry:4},
    {code:'DUPLICATE_COMPANION_PATH',requirement:2,firstRequirement:1},
    {code:'INVALID_COMPANION_PATH',requirement:3},
  ]});
  assert.deepEqual(run(save(t,{entries:[],requiredCompanions:[]})).findings,[{code:'TOP_FOLDER_MISSING'}]);
  assert.deepEqual(run(save(t,Buffer.alloc(256*1024+1))),{status:2,findings:[{code:'INPUT_TOO_LARGE'}]});
  assert.deepEqual(run(save(t,'{')),{status:2,findings:[{code:'INVALID_JSON'}]});
});

test('file and descendant conflict in either row order without presence conclusions', t => {
  const ordinaryPaths = ['sample/SKILL.md', 'sample/notes.txt', 'sample/notes.txt/detail.txt'];
  for (const reversed of [false, true]) {
    const entries = reversed ? ordinaryPaths.toReversed() : ordinaryPaths;
    assert.deepEqual(run(save(t, { entries, requiredCompanions: ['another.txt'] })), {
      status: 1, roots: 1, files: 3, comparisons: false,
      findings: [{ code: 'FILE_ANCESTOR_CONFLICT', entry: reversed ? 1 : 3, ancestorEntry: 2 }],
    });
  }
});
