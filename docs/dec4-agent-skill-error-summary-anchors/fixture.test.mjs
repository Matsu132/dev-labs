import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const example=readFileSync(new URL('./form.html',import.meta.url),'utf8');
function run({field,message}){
 assert.ok(example.includes('href="#'+field+'">'+message));
 assert.ok(example.includes('id="'+field+'-error">'+message));
 const values={label:example.match(/id="label" value="([^"]*)"/u)[1],json:example.match(/id="json"[^>]*>([^<]*)/u)[1]};
 return values[field];
}
const cases=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url),'utf8'));
for(const row of cases)test(row.id,()=>assert.deepEqual(run(row),row.want));
