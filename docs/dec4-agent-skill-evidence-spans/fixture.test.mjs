import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function outcome({lines,line,quote}) {
 if(!Number.isInteger(line)||typeof quote!=='string'||!quote.trim())return 'missing';
 return lines[line-1]?.includes(quote)?'matches':'mismatch';
}

const rows=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of rows)test(row.id,()=>assert.deepEqual(outcome(row),row.want));
