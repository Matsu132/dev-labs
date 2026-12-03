import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../dist/cli.js',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:8000});
function fixture(t,files){
  const root=mkdtempSync(join(tmpdir(),'codegraph-python-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const [name,source] of Object.entries(files)){
    const target=join(root,name);
    mkdirSync(dirname(target),{recursive:true});
    writeFileSync(target,source);
  }
  return root;
}

test('Python mode resolves absolute and relative package imports and writes ordinary cycle JSON',t=>{
  const root=fixture(t,{
    'app.py':"import pkg.core as core, third_party\nraise RuntimeError('never execute')\n",
    'pkg/__init__.py':'',
    'pkg/core.py':'from . import helper\n',
    'pkg/helper.py':'from . import core\n',
    'pkg/sub/__init__.py':'',
    'pkg/sub/worker.py':'from ..util import thing as renamed\n',
    'pkg/util.py':'def thing(): return 1\n',
    'ignore.ts':"import './elsewhere';",
  });
  const output=join(root,'python.json');
  const result=run('--python','--fail-on-cycle','--fail-on-unresolved',root,output);
  assert.equal(result.status,2,result.stderr);
  assert.match(result.stderr,/Runtime dependency cycle groups: 1/);
  assert.doesNotMatch(result.stderr,/Unresolved local imports/);
  const graph=JSON.parse(readFileSync(output,'utf8'));
  assert.deepEqual(graph.cycles,[['pkg/core.py','pkg/helper.py']]);
  assert.deepEqual(graph.nodes.map(node=>node.id),['app.py','pkg/__init__.py','pkg/core.py','pkg/helper.py',
    'pkg/sub/__init__.py','pkg/sub/worker.py','pkg/util.py']);
  assert.deepEqual(graph.edges.map(({from,to})=>[from,to]),[
    ['app.py','pkg/core.py'],['pkg/core.py','pkg/helper.py'],['pkg/helper.py','pkg/core.py'],
    ['pkg/sub/worker.py','pkg/util.py'],
  ]);
  assert.deepEqual(graph.unresolved,[{from:'app.py',specifier:'third_party',external:true}]);
});

test('Python mode ignores lexical lookalikes and distinguishes missing local imports from external ones',t=>{
  const root=fixture(t,{
    'pkg/__init__.py':'',
    'pkg/x.py':[
      '"""', 'import nonexistent_inside_string', '"""', '# import nonexistent_comment',
      'from ..invalid import x', 'import stdlib', 'import pkg.not_scanned',
      'from pkg import (', ' not_a_supported_continuation', ')',
    ].join('\n'),
    'default.ts':'export function keepMe() {}',
  });
  const output=join(root,'python.json'),legacy=join(root,'legacy.json');
  const result=run('--python',root,output,'--fail-on-unresolved');
  assert.equal(result.status,2,result.stderr);
  assert.match(result.stderr,/Unresolved local imports: 2/);
  assert.deepEqual(JSON.parse(readFileSync(output,'utf8')).unresolved,[
    {from:'pkg/x.py',specifier:'..invalid:x'},
    {from:'pkg/x.py',specifier:'pkg.not_scanned'},
    {from:'pkg/x.py',specifier:'stdlib',external:true},
  ]);
  assert.equal(run(root,legacy).status,0);
  assert.equal(readFileSync(legacy,'utf8'),JSON.stringify({
    nodes:[{id:'default.ts',symbols:['keepMe'],locations:[{name:'keepMe',kind:'FunctionDeclaration',line:1,endLine:1}]}],
    edges:[],cycles:[],unresolved:[],
  },null,2));
});
