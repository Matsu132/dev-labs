import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const examples=fileURLToPath(new URL('../examples/',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
const read=result=>JSON.parse(result.stdout).findings;
const entry=(id,more={})=>({id,prompt:'private-synthetic-prompt',expected_output:'private-synthetic-result',...more});
function temp(t){
 const dir=mkdtempSync(join(tmpdir(),'private-skill-eval-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const skill=join(dir,'demo-skill');
 mkdirSync(join(skill,'evals'),{recursive:true});
 writeFileSync(join(skill,'SKILL.md'),'---\nname: demo-skill\ndescription: Synthetic fixtures only.\n---\n');
 return {skill,dir,evalFile:join(skill,'evals','evals.json')};
}
test('valid synthetic skill and saved run index pass without outputs or prompts',()=>{
 const ok=run('--require-evals','--results',join(examples,'sample-runs.json'),join(examples,'sample-skill'));
 assert.equal(ok.status,0,ok.stderr);
 assert.deepEqual(read(ok),[]);
 const bad=run('--require-evals',join(examples,'invalid-skill'));
 assert.equal(bad.status,1,bad.stderr);
 assert.deepEqual(read(bad).map(row=>row.code),[
  'SKILL_NAME_MISMATCH','EMPTY_OR_INVALID_PROMPT','EMPTY_OR_INVALID_EXPECTED_OUTPUT',
  'FILE_MISSING','UNSAFE_FILE_PATH','DUPLICATE_CASE_ID','INVALID_CASE_ID',
 ]);
 assert.doesNotMatch(bad.stdout+bad.stderr,/outside-synthetic|different-synthetic|Synthetic prompt/);
});
test('missing optional evals are skipped and malformed or oversized data is invalid',t=>{
 const {skill,evalFile}=temp(t);
 assert.equal(run(skill).status,0);
 const absent=run('--require-evals',skill);
 assert.equal(absent.status,1);
 assert.deepEqual(read(absent),[{code:'EVALS_MISSING'}]);
 for(const bytes of ['{"private-broken"', ' '.repeat(256*1024+1), JSON.stringify({skill_name:'demo-skill',evals:[]})]){
  writeFileSync(evalFile,bytes);
  const result=run('--require-evals',skill);
  assert.deepEqual(read(result),[{code:'INVALID_EVALS'}]);
  assert.doesNotMatch(result.stdout+result.stderr,/private-/);
 }
});
test('unsafe fixture path checks do not read symlinked files',t=>{
 const {skill,dir,evalFile}=temp(t);
 const out=join(dir,'private-outside.txt');
 writeFileSync(out,'private marker');
 symlinkSync(out,join(skill,'external-link.txt'),'file');
 writeFileSync(evalFile,JSON.stringify({skill_name:'demo-skill',evals:[entry(24001,{files:['external-link.txt','evals','missing.txt',3]})]}));
 const result=run(skill);
 assert.deepEqual(read(result),[
  {code:'UNSAFE_FILE_PATH',source:'evals',index:0,fileIndex:0},
  {code:'FILE_NOT_REGULAR',source:'evals',index:0,fileIndex:1},
  {code:'FILE_MISSING',source:'evals',index:0,fileIndex:2},
  {code:'INVALID_FILE_ENTRY',source:'evals',index:0,fileIndex:3},
 ]);
 assert.doesNotMatch(result.stdout+result.stderr,/private|external-link|24001/);
});
test('case and run comparison reports mismatches independently by row index',t=>{
 const {skill,dir,evalFile}=temp(t), results=join(dir,'private-runs.json');
 writeFileSync(evalFile,JSON.stringify({skill_name:'demo-skill',evals:[entry(1),entry(24002)]}));
 writeFileSync(results,JSON.stringify({runs:[{eval_id:1},{eval_id:1},{eval_id:24003},{eval_id:'private-invalid'}]}));
 const result=run('--results',results,skill);
 assert.equal(result.status,1);
 assert.deepEqual(read(result),[
  {code:'RESULT_WITHOUT_CASE',source:'results',index:2},{code:'INVALID_RESULT_ID',source:'results',index:3},
  {code:'CASE_WITHOUT_RESULT',source:'evals',index:1},
 ]);
 assert.doesNotMatch(result.stdout+result.stderr,/private|24002|24003/);
});
