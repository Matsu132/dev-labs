import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=(file)=>readFileSync(new URL('./'+file,import.meta.url),'utf8');
const cases=JSON.parse(read('fixture.json'));
const expected=[['余白','確認済み'],['折り返し','要確認']];
const row=/<tr><th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><\/tr>/gu;
function associations(html){return [...html.matchAll(row)].map((match)=>[match[1],match[2]]);}
for(const {id,filename,want} of cases){
  test(id,()=>{
    const actual=associations(read(filename));
    assert.equal(actual.length,expected.length);
    assert.deepEqual(actual.map(([,value])=>value),expected.map(([,value])=>value));
    const matches=actual.every(([label,value],index)=>label===expected[index][0]&&value===expected[index][1]);
    assert.equal(matches,want);
  });
}
test('only row header text changes between the two examples',()=>{
  const mask=(html)=>html.replaceAll(row,'<tr><th scope="row">ITEM</th><td>$2</td></tr>');
  assert.equal(mask(read(cases[0].filename)),mask(read(cases[1].filename)));
});
