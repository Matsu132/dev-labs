import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=(x)=>readFileSync(new URL(x,import.meta.url),'utf8');
const html=read('./cards.html');
const data=[["mcp-catalog-lint","ツール一覧の定義を点検","catalog.json","単一のJSON報告（--format json）: findings 配列"],["mcp-result-contract-check","保存したツール結果を確認","schema.json,result.json","JSON報告: findings 配列"],["mcp-annotation-behavior-check","呼び出し前後の振る舞いを確認","additive.json","JSON報告: コードのみの findings 配列"]];
assert.equal([...html.matchAll(/<article data-package=/gu)].length,data.length);
for(const [packageName,heading,files,output] of data){
 test(packageName,()=>{
  const card=[...html.matchAll(/<article data-package="([^"]+)">([\s\S]*?)<\/article>/gu)].find(x=>x[1]===packageName)?.[2];
  for(const label of ['入力ファイル','期待する出力','合成サンプル'])assert.ok(card.includes('<dt>'+label+'</dt>'));
  assert.ok(card.includes('<h2>'+heading+'</h2'));
  assert.ok(card.includes(output));
  const base='../../packages/'+packageName+'/';
  const source=read(base+'README.md');
  for(const file of files.split(',')){
   assert.ok(card.includes('href="'+base+'examples/'+file+'"'));
   assert.ok(source.includes('examples/'+file));
   assert.doesNotThrow(()=>JSON.parse(read(base+'examples/'+file)));
  }
  if(packageName==='mcp-catalog-lint')assert.ok(source.includes('--format json'));
 });
}
