import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('./check-readme-parity.mjs',import.meta.url));
const make=(packages,skills,ja=false)=>
 `## ${ja?'パッケージ':'Packages'}\n${packages}\n\n## ${ja?'エージェント向けスキル':'Agent skills'}\n${skills}\n`;
const a='- [Example A](packages/example-a/README.md)';
const b='- [Example B](packages/example-b/README.md)';
const skill='- [Example skill](skills/example-skill/SKILL.md)';
const clean={exit:0,missingInEnglish:[],missingInJapanese:[],invalid:[]};

function run(...args){
 const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000});
 assert.ifError(result.error);
 assert.equal(result.signal,null);
 assert.equal(result.stderr,'');
 return {exit:result.status,...JSON.parse(result.stdout)};
}
function supplied(en,ja){
 const dir=mkdtempSync(join(tmpdir(),'readme-parity-'));
 try{
  const english=join(dir,'README.md'),japanese=join(dir,'README.ja.md');
  writeFileSync(english,en);
  writeFileSync(japanese,ja);
  return run(english,japanese);
 }finally{rmSync(dir,{force:true,recursive:true});}
}

test('repository language versions have the same package and skill links',()=>{
 assert.deepEqual(run(),clean);
});

test('translated labels, descriptions, order and a leading ./ do not change parity',()=>{
 const ja='- [Bの紹介](./packages/example-b/README.md) — サンプル\n- [Aの紹介](packages/example-a/README.md)';
 assert.deepEqual(supplied(make(a+'\n'+b,skill),make(ja,skill,true)),clean);
});

test('reports missing entries in both directions on deliberately desynchronized fixtures',()=>{
 assert.deepEqual(supplied(make(a,skill),make(b,'',true)),{
  exit:1,invalid:[],missingInEnglish:['packages/example-b/README.md'],
  missingInJapanese:['packages/example-a/README.md','skills/example-skill/SKILL.md'],
 });
});

test('ignores prose links outside the lists and examples inside fences or comments',()=>{
 const extras='<!--\n'+b+'\n-->\n~~~md\n'+b+'\n~~~';
 assert.deepEqual(supplied(make(a+'\n'+extras,skill)+'\n## Usage\n'+b,make(a,skill,true)),clean);
});

test('rejects broken targets, duplicate entries and missing list headings',()=>{
 assert.deepEqual(supplied(make(a+'\n'+a,skill),'## パッケージ\n'+skill),{
  exit:2,missingInEnglish:[],missingInJapanese:['packages/example-a/README.md','skills/example-skill/SKILL.md'],
  invalid:[
   {code:'DUPLICATE_TARGET',target:'packages/example-a/README.md',language:'en'},
   {code:'INVALID_LIST_ENTRY',scope:'packages',language:'ja'},
   {code:'MISSING_SECTION',scope:'skills',language:'ja'},
  ],
 });
});
