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
  const p = spawnSync(process.execPath, [cli, ...args], { encoding:'utf8', timeout:5000 });
  assert.equal(p.stderr,'');
  assert.doesNotMatch(p.stdout,/sample-|Synthetic-only|PRIVATE|unread-fixture/u);
  return {status:p.status,...JSON.parse(p.stdout)};
}
function save(t,value) {
  const dir = mkdtempSync(join(tmpdir(),'vscode-provider-id-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path = join(dir,'unread-fixture.json');
  writeFileSync(path,typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value));
  return path;
}

test('matches exact IDs independently of inventory order and ignores provider labels', () => {
  assert.deepEqual(run(example('manifest'),example('registration')), {
    status:0,declared:2,registered:2,matched:2,findings:[],
  });
});

test('separates duplicates, missing declaration, and absent registration without case folding', () => {
  assert.deepEqual(run(example('manifest'),example('drift')), {
    status:1,declared:2,registered:2,matched:1,findings:[
      {code:'DUPLICATE_REGISTRATION_ID',registration:2,firstRegistration:1},
      {code:'DECLARED_PROVIDER_NOT_IN_REGISTRATION_INVENTORY',declaration:2},
      {code:'REGISTRATION_MISSING_DECLARATION',registration:3},
    ],
  });
});

test('duplicate declaration and invalid IDs do not make extra valid entries', t => {
  const a=save(t,{contributes:{mcpServerDefinitionProviders:[{id:'test'},{id:'test'},{id:' PRIVATE '},{}]}});
  const b=save(t,{providerIds:['test',null]});
  assert.deepEqual(run(a,b),{
    status:1,declared:1,registered:1,matched:1,findings:[
      {code:'DUPLICATE_DECLARATION_ID',declaration:2,firstDeclaration:1},
      {code:'INVALID_DECLARATION_ID',declaration:3},
      {code:'INVALID_DECLARATION_ID',declaration:4},
      {code:'INVALID_REGISTRATION_ID',registration:2},
    ],
  });
});

test('absent contribution means an empty declaration set; malformed inventories are errors', t => {
  const noProviders=save(t,{contributes:{commands:[]}});
  assert.deepEqual(run(noProviders,save(t,{providerIds:[]})), {status:0,declared:0,registered:0,matched:0,findings:[]});
  assert.deepEqual(run(noProviders,save(t,{providerIds:['test']})).findings,[{code:'REGISTRATION_MISSING_DECLARATION',registration:1}]);
  assert.deepEqual(run(example('manifest'),save(t,{})),{status:2,findings:[{code:'INVALID_REGISTRATION_INVENTORY',input:'registrations'}]});
  assert.deepEqual(run(save(t,'{'),example('registration')),{status:2,findings:[{code:'INVALID_JSON',input:'manifest'}]});
  assert.deepEqual(run(save(t,Buffer.alloc(256*1024+1)),example('registration')),{status:2,findings:[{code:'INPUT_TOO_LARGE',input:'manifest'}]});
});
