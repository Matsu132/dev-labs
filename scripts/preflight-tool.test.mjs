import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import process from 'node:process';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {inspectTool} from './preflight-tool.mjs';

const cli = fileURLToPath(new URL('./preflight-tool.mjs',import.meta.url));
const required = '>=26.14.0 <27';
const marker = 'throw new Error("Preflight must never execute artifacts");\n';
function put(root,path,content) {
  const target = join(root,path);
  mkdirSync(dirname(target),{recursive:true});
  writeFileSync(target,content,'utf8');
}
function checkout(t) {
  const root = mkdtempSync(join(tmpdir(),'dev labs preflight with spaces '));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  put(root,'package.json',JSON.stringify({
    engines:{node:required},workspaces:['packages/mcp-catalog-lint'],
  }));
  for (const name of ['mcp-catalog-lint','mcp-pagination-guard']) {
    put(root,'packages/'+name+'/package.json',JSON.stringify({name,engines:{node:required}}));
  }
  return root;
}
function invoke(...args) {
  const p = spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});
  assert.equal(p.error,undefined);
  assert.equal(p.stderr,'');
  return {exit:p.status,result:JSON.parse(p.stdout)};
}

test('preflight through the CLI handles a workspace root with spaces and never launches an artifact',t=>{
  const root = checkout(t);
  for (const file of ['dist/cli.js','dist/mcp.js']) {
    put(root,'packages/mcp-catalog-lint/'+file,marker);
  }
  const {exit,result} = invoke('--root',root,'mcp-catalog-lint');
  const expected = inspectTool(root,'mcp-catalog-lint');
  assert.deepEqual(result,expected);
  assert.equal(exit,expected.node.compatible ? 0 : 1);
  assert.deepEqual(result.setup,{mode:'workspace',cwd:'.'});
  assert.equal(result.node.actual,process.versions.node);
  assert.equal(result.node.required,required);
  assert.ok(result.entrypoints.every(entry=>entry.present));
  assert.equal(readFileSync(join(root,'packages/mcp-catalog-lint/dist/mcp.js'),'utf8'),marker);
});

test('partial workspace build and unbuilt standalone reports identify missing regular files',t=>{
  const root = checkout(t);
  put(root,'packages/mcp-catalog-lint/dist/cli.js',marker);
  mkdirSync(join(root,'packages/mcp-pagination-guard/dist/index.js'),{recursive:true});
  const partial = inspectTool(root,'mcp-catalog-lint','26.14.0');
  assert.equal(partial.status,'unbuilt');
  assert.deepEqual(partial.entrypoints,[
    {path:'packages/mcp-catalog-lint/dist/cli.js',present:true},
    {path:'packages/mcp-catalog-lint/dist/mcp.js',present:false},
  ]);
  const standalone = inspectTool(root,'mcp-pagination-guard','26.14.0');
  assert.equal(standalone.status,'unbuilt');
  assert.deepEqual(standalone.setup,{mode:'standalone',cwd:'packages/mcp-pagination-guard'});
  assert.deepEqual(standalone.entrypoints,[{path:'packages/mcp-pagination-guard/dist/index.js',present:false}]);
  assert.equal(invoke('--root',root,'mcp-pagination-guard').exit,1);
});

test('Node support uses the declared range rather than an exact .nvmrc patch',t=>{
  const root = checkout(t);
  put(root,'packages/mcp-pagination-guard/dist/index.js',marker);
  for (const version of ['26.14.0','26.14.1','26.100.0']) {
    assert.equal(inspectTool(root,'mcp-pagination-guard',version).status,'ready');
  }
  for (const version of ['24.22.3','26.13.99','26.14.0-alpha.0','27.0.0']) {
    const r = inspectTool(root,'mcp-pagination-guard',version);
    assert.equal(r.status,'wrong_node',version);
    assert.equal(r.node.compatible,false);
    assert.equal(r.entrypoints[0].present,true);
  }
});

test('unknown packages, invalid arguments and invalid checkout are separate outcomes',t=>{
  const root = checkout(t);
  assert.deepEqual(invoke('--root',root,'../bad'),{exit:2,result:{status:'unknown_package'}});
  assert.deepEqual(invoke('--root'),{exit:2,result:{status:'invalid_arguments'}});
  put(root,'package.json','{}');
  assert.deepEqual(invoke('--root',root,'mcp-pagination-guard'),{exit:2,result:{status:'invalid_checkout'}});
});

test('registered no-build entrypoints are neither built artifacts nor unknown packages',t=>{
  const root = checkout(t);
  const name = 'agent-skill-evals-check';
  put(root,'packages/'+name+'/package.json',JSON.stringify({name,engines:{node:required}}));
  const source = 'packages/'+name+'/bin/check.mjs';
  assert.equal(inspectTool(root,name,'26.14.0').status,'missing_source_entrypoint');
  put(root,source,marker);
  assert.deepEqual(inspectTool(root,name,'26.14.0'),{
    status:'ready_no_build',
    package:name,
    setup:{mode:'standalone',cwd:'packages/'+name},
    node:{actual:'26.14.0',required,compatible:true},
    entrypoints:[{path:source,present:true}],
  });
  const actual = inspectTool(root,name);
  assert.deepEqual(invoke('--root',root,name),{exit:actual.node.compatible?0:1,result:actual});
  assert.equal(inspectTool(root,'mcp-pagination-guard','26.14.0').status,'unbuilt');
  assert.deepEqual(inspectTool(root,'unregistered','26.14.0'),{status:'unknown_package'});
});
