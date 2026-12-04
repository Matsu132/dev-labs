import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function run({states}){
 const announcements=[],ended=new Set(),runId='synthetic-scan';
 const focus='inspectButton';
 for(const state of states){
   if(state!=='success'&&state!=='failure')continue;
   if(ended.has(runId))continue;
   ended.add(runId);
   announcements.push(state==='success'?'完了':'要確認');
 }
 return {announcements,focus};
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
