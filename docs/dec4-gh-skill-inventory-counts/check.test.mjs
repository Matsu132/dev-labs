import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const nonempty = value => typeof value==='string' && value.trim().length>0;

function summarize(rows) {
  const keys = {project:new Set(),user:new Set()};
  const hostLabels = new Set();
  let deferredRows = 0;
  for (const row of rows) {
    if (!row || !Object.hasOwn(keys,row.scope) || !nonempty(row.skillName) || !nonempty(row.path) ||
        !Array.isArray(row.agentHosts) || !row.agentHosts.every(nonempty)) {
      deferredRows++;
      continue;
    }
    keys[row.scope].add(row.path);
    for (const host of row.agentHosts) hostLabels.add(host);
  }
  const {project,user} = keys;
  return {placements:{project:project.size,user:user.size,total:project.size+user.size},
    observedHostLabels:hostLabels.size,deferredRows};
}

const fixtures=JSON.parse(readFileSync(new URL('./cases.json',import.meta.url),'utf8'));
for(const [i,f] of fixtures.entries()) test('saved skill inventory case '+(i+1),()=>assert.deepEqual(summarize(f.input),f.expected));
