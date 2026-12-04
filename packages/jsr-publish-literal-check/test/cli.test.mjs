import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const sample=(path,gitignored=false)=>({path,gitignored});
const doc=(files,profile='jsr')=>({profile,files});
const out=(index,code)=>({code,index});
function run(t,c,f){
  const dir=mkdtempSync(join(tmpdir(),'jsr-literal-preview-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const args=[c,f].map((x,i)=>{
    const path=join(dir,'fixture'+i);
    writeFileSync(path,typeof x==='string'?x:JSON.stringify(x));
    return path;
  });
  const p=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(p.stderr,'');
  for(const raw of ['src/inert.ts','dist/inert.ts',dir])assert.ok(!p.stdout.includes(raw));
  return {status:p.status,...JSON.parse(p.stdout)};
}
test('classifies positive publish selection and exclusion by literal segments in both profiles',t=>{
  const c={publish:{include:['src'],exclude:['src/notes/']}};
  const files=[sample('src/inert.ts'),sample('src/notes/demo.txt'),sample('src-other/demo.ts'),sample('src/notes')];
  for(const profile of ['jsr','deno']){
    assert.deepEqual(run(t,c,doc(files,profile)),{status:0,profile,state:'classified',ruleSource:'publish',outcomes:[
      out(0,'SELECTED_BY_PUBLISH_INCLUDE'),out(1,'EXCLUDED_BY_PUBLISH_RULE'),out(2,'OUTSIDE_PUBLISH_INCLUDE'),out(3,'SELECTED_BY_PUBLISH_INCLUDE')
    ],findings:[]});
  }
});
test('recognizes documented unignore without an include list',t=>{
  const files=[sample('dist/inert.ts',true),sample('dist-other/demo.ts',true),sample('src/inert.ts')];
  const c={publish:{exclude:['!./dist']}};
  assert.deepEqual(run(t,c,doc(files)),{status:0,profile:'jsr',state:'classified',ruleSource:'publish',outcomes:[
    out(0,'REINCLUDED_BY_PUBLISH_RULE'),out(1,'EXCLUDED_BY_SAVED_IGNORE'),out(2,'SELECTED_BY_BASELINE')
  ],findings:[]});
});
test('does not infer undocumented mixed-scope, pattern or rule precedence',t=>{
  const files=doc([sample('src/inert.ts')],'deno');
  const no=(code,detail={})=>({status:1,profile:'deno',state:'unconfirmed',outcomes:[],findings:[{code,...detail}]});
  assert.deepEqual(run(t,{exclude:['src']},files),no('TOP_LEVEL_RULE_SCOPE_UNCONFIRMED'));
  assert.deepEqual(run(t,{exclude:['src'],publish:{include:['src']}},files),no('MIXED_RULE_SCOPES_UNCONFIRMED'));
  assert.deepEqual(run(t,{publish:{include:['src/**/*.ts']}},files),no('UNSUPPORTED_RULE_PATTERN',{field:'include',ruleIndex:0}));
  assert.deepEqual(run(t,{publish:{include:[]}},files),no('EMPTY_EXPLICIT_INCLUDE_UNCONFIRMED'));
  const conflict=out(0,'LITERAL_RULE_CONFLICT_UNCONFIRMED');
  assert.deepEqual(run(t,{publish:{exclude:['src','!src']}},files),{status:1,profile:'deno',state:'unconfirmed',ruleSource:'publish',outcomes:[conflict],findings:[conflict]});
});
test('unknown ignore evidence and include/ignore overlap are not marked clean',t=>{
  const c={publish:{include:['src']}},files=[sample('src/one',true),sample('src/two',null)];
  const a=out(0,'INCLUDE_IGNORE_INTERACTION_UNCONFIRMED'),b=out(1,'IGNORE_EVIDENCE_UNCONFIRMED');
  assert.deepEqual(run(t,c,doc(files)),{status:1,profile:'jsr',state:'unconfirmed',ruleSource:'publish',outcomes:[a,b],findings:[a,b]});
  const n=out(0,'INCLUDE_NEGATION_INTERACTION_UNCONFIRMED');
  assert.deepEqual(run(t,{publish:{include:['src'],exclude:['!src']}},doc([sample('src/inert.ts',true)])),
    {status:1,profile:'jsr',state:'unconfirmed',ruleSource:'publish',outcomes:[n],findings:[n]});
});
test('rejects invalid or ambiguous fixtures',t=>{
  assert.deepEqual(run(t,{},doc([sample('src/inert.ts'),sample('src/inert.ts')])),{status:2,code:'INVALID_CANDIDATE',index:1});
  assert.deepEqual(run(t,{},doc([sample('src/inert.ts')],'npm')),{status:2,code:'INVALID_FIXTURE'});
  assert.deepEqual(run(t,'{"publish":{},"publis\\u0068":{}}',doc([sample('src/inert.ts')])),{status:2,code:'DUPLICATE_JSON_PROPERTY',input:'config'});
});
