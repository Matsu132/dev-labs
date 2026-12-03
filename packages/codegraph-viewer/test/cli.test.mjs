import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import process from 'node:process';
import test from 'node:test';
import {fileURLToPath, URL} from 'node:url';

const cli = fileURLToPath(new URL('../dist/cli.js', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding:'utf8',timeout:5000});

function fixture(t, kind) {
  const dir = mkdtempSync(join(tmpdir(), 'codegraph-cli-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const a = kind === 'type-only' ? "import type {B} from './b'; export type A = {b?: B};" : "import './b';";
  const b = kind === 'type-only' ? "import type {A} from './a'; export type B = {a?: A};" : (kind === 'runtime' ? "import './a';" : 'export {};');
  writeFileSync(join(dir, 'a.ts'), a);
  writeFileSync(join(dir, 'b.ts'), b);
  return dir;
}

test('runtime cycles only fail when requested and still write a report', t => {
  const dir=fixture(t, 'runtime');
  const legacy=join(dir,'legacy.json');
  const flagged=join(dir,'flagged.json');
  const result=run(dir,legacy);
  assert.equal(result.status,0,result.stderr);
  const failed=run('--fail-on-cycle',dir,flagged);
  assert.equal(failed.status,2,failed.stderr);
  assert.match(failed.stderr,/Runtime dependency cycle groups: 1/);
  const graph=JSON.parse(readFileSync(flagged,'utf8'));
  assert.equal(graph.cycles.length,1);
  assert.deepEqual(graph,JSON.parse(readFileSync(legacy,'utf8')));
});

test('type-only cycles and acyclic graphs do not fail the optional check', t => {
  for (const kind of ['type-only','acyclic']) {
    const dir=fixture(t,kind), output=join(dir,'graph.json');
    const res=run(dir,output,'--fail-on-cycle');
    assert.equal(res.status,0,res.stderr);
    assert.deepEqual(JSON.parse(readFileSync(output,'utf8')).cycles,[]);
  }
});

test('an existing report is never overwritten and remains an operational error', t => {
  const dir=fixture(t,'runtime'), output=join(dir,'existing.json');
  writeFileSync(output,'keep this');
  const res=run('--fail-on-cycle',dir,output);
  assert.equal(res.status,1,res.stderr);
  assert.equal(readFileSync(output,'utf8'),'keep this');
});

function saveBaseline(t, kind) {
  const dir = fixture(t, kind);
  const baseline = join(dir, 'baseline.json');
  const result = run(dir, baseline);
  assert.equal(result.status, 0, result.stderr);
  return baseline;
}

test('baseline matches relative groups across roots and ignores member order', t => {
  const baseline = saveBaseline(t, 'runtime');
  const report = JSON.parse(readFileSync(baseline, 'utf8'));
  report.cycles[0].reverse();
  const saved = JSON.stringify(report);
  writeFileSync(baseline, saved);

  const dir = fixture(t, 'runtime');
  const output = join(dir, 'current.json');
  const result = run(dir, output, '--fail-on-new-cycle', baseline);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(output, 'utf8')).cycles, [['a.ts', 'b.ts']]);
  assert.equal(readFileSync(baseline, 'utf8'), saved);
});

test('a new group fails the baseline check and still writes the requested HTML', t => {
  const baseline = saveBaseline(t, 'runtime');
  const dir = fixture(t, 'runtime');
  writeFileSync(join(dir, 'c.ts'), "import './d';");
  writeFileSync(join(dir, 'd.ts'), "import './c';");
  const output = join(dir, 'current.html');
  const result = run('--fail-on-new-cycle', baseline, dir, output);
  assert.equal(result.status, 2, result.stderr);
  assert.match(result.stderr, /New runtime dependency cycle groups: 1\b/);
  assert.match(readFileSync(output, 'utf8'), /<!doctype html>/i);
});

test('a resolved group and a type-only replacement do not count as new', t => {
  const baseline = saveBaseline(t, 'runtime');
  for (const kind of ['acyclic', 'type-only']) {
    const dir = fixture(t, kind);
    const output = join(dir, 'current.json');
    const result = run('--fail-on-new-cycle', baseline, dir, output);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(readFileSync(output, 'utf8')).cycles, []);
  }
});

test('a newly introduced group is detected against a clean baseline', t => {
  const baseline = saveBaseline(t, 'acyclic');
  const dir = fixture(t, 'runtime');
  const output = join(dir, 'current.json');
  const result = run('--fail-on-new-cycle', baseline, dir, output);
  assert.equal(result.status, 2, result.stderr);
  assert.deepEqual(JSON.parse(readFileSync(output, 'utf8')).cycles, [['a.ts', 'b.ts']]);
});

test('invalid or absent baselines are operational errors and write no report', t => {
  const dir = fixture(t, 'runtime');
  const output = join(dir, 'current.json');
  const baseline = join(dir, 'baseline.json');
  const invalid = ['{', '{}', JSON.stringify({nodes: [], edges: [], unresolved: [], cycles: [['absent.ts']]})];
  for (const value of [undefined, ...invalid]) {
    if (value !== undefined) writeFileSync(baseline, value);
    const result = run('--fail-on-new-cycle', baseline, dir, output);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /Invalid cycle baseline/);
    assert.throws(() => readFileSync(output), {code:'ENOENT'});
  }
});

test('baseline mode requires a path and cannot be combined with fail-on-cycle', t => {
  const missing = run('--fail-on-new-cycle');
  assert.equal(missing.status, 1, missing.stderr);
  assert.match(missing.stderr, /Usage:/);
  const baseline = saveBaseline(t, 'runtime');
  const result = run('--fail-on-cycle', '--fail-on-new-cycle', baseline);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /Usage:/);
});

test('dependents mode reports shortest runtime paths in stable order across cycles', t => {
  const dir=fixture(t,'runtime');
  writeFileSync(join(dir,'c.ts'),"import './a';");
  writeFileSync(join(dir,'d.ts'),"import './b'; import './c';");
  writeFileSync(join(dir,'e.ts'),"import type {X} from './a'; export type E = X;");
  writeFileSync(join(dir,'f.ts'),"import './e';");
  const result=run('--dependents','a.ts',dir);
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stderr,'');
  assert.deepEqual(JSON.parse(result.stdout),{
    file:'a.ts',depth:2,total:3,truncated:false,
    dependents:[{file:'b.ts',depth:1},{file:'c.ts',depth:1},{file:'d.ts',depth:2}],
  });
  const output=join(dir,'dependents.json');
  const direct=run('--dependents','a.ts','--depth','1',dir,output);
  assert.equal(direct.status,0,direct.stderr);
  assert.equal(direct.stdout,'');
  assert.deepEqual(JSON.parse(readFileSync(output,'utf8')),{
    file:'a.ts',depth:1,total:2,truncated:false,
    dependents:[{file:'b.ts',depth:1},{file:'c.ts',depth:1}],
  });
});

test('dependents mode rejects unknown seeds, invalid depths and incompatible flags without creating a report', t => {
  const dir=fixture(t,'runtime'),output=join(dir,'dependents.json');
  const forms=[
    ['--dependents','absent.ts'],['--dependents','./a.ts'],
    ['--dependents','a.ts','--depth','0'],['--dependents','a.ts','--depth','5'],
    ['--dependents','a.ts','--depth','1.5'],['--dependents','a.ts','--fail-on-cycle'],
    ['--dependents','a.ts','--fail-on-new-cycle','baseline.json'],['--depth','2'],
  ];
  for(const flags of forms){
    const result=run(...flags,dir,output);
    assert.equal(result.status,1,result.stderr);
    assert.equal(result.stdout,'');
    assert.throws(()=>readFileSync(output),{code:'ENOENT'});
  }
  const html=join(dir,'dependents.html');
  assert.equal(run('--dependents','a.ts',dir,html).status,1);
  assert.throws(()=>readFileSync(html),{code:'ENOENT'});
});

test('dependents mode caps result rows without hiding the reachable count', t => {
  const dir=fixture(t,'acyclic');
  for(let i=0;i<45;i++)writeFileSync(join(dir,'importer-'+String(i).padStart(2,'0')+'.ts'),"import './b';");
  const result=run('--dependents','b.ts','--depth','1',dir);
  assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout);
  assert.equal(report.total,46);
  assert.equal(report.truncated,true);
  assert.equal(report.dependents.length,40);
  assert.equal(report.dependents[0].file,'a.ts');
  assert.equal(report.dependents[39].file,'importer-38.ts');
});

test('dependents mode rejects oversized JSON before writing output', t => {
  const dir=fixture(t,'acyclic');
  const nested=join(dir,'x'.repeat(185),'y'.repeat(185));
  mkdirSync(nested,{recursive:true});
  for(let i=0;i<40;i++)writeFileSync(join(nested,'z'.repeat(100)+i+'.ts'),"import '../../b';");
  const output=join(dir,'oversize.json');
  const result=run('--dependents','b.ts','--depth','1',dir,output);
  assert.equal(result.status,1,result.stderr);
  assert.match(result.stderr,/response budget/);
  assert.equal(result.stdout,'');
  assert.throws(()=>readFileSync(output),{code:'ENOENT'});
});

test('literal directory exclusions skip nested matches without skipping similarly named siblings', t=>{
  const dir=fixture(t,'acyclic');
  for(const folder of ['apps/web/generated','apps/web/generated-extra','apps/api/generated','vendor']){
    mkdirSync(join(dir,folder),{recursive:true});
    writeFileSync(join(dir,folder,'index.ts'),'export {};');
  }
  writeFileSync(join(dir,'a.ts'),"import './apps/web/generated/index';");
  const original=join(dir,'original.json'),filtered=join(dir,'filtered.json');
  assert.equal(run(dir,original).status,0);
  assert.equal(JSON.parse(readFileSync(original,'utf8')).edges.length,1);
  const result=run('--exclude-dir','apps/web/generated',dir,filtered,'--exclude-dir','vendor');
  assert.equal(result.status,0,result.stderr);
  const graph=JSON.parse(readFileSync(filtered,'utf8'));
  assert.deepEqual(graph.nodes.map(node=>node.id).sort(),[
    'a.ts','apps/api/generated/index.ts','apps/web/generated-extra/index.ts','b.ts',
  ]);
  assert.deepEqual(graph.edges,[]);
  assert.deepEqual(graph.unresolved,[{from:'a.ts',specifier:'./apps/web/generated/index'}]);
});

test('excluded directories are skipped before source budgets apply', t=>{
  const dir=fixture(t,'acyclic'),generated=join(dir,'generated');
  mkdirSync(generated);
  writeFileSync(join(generated,'too-large.ts'),' '.repeat(1024*1024+1));
  const output=join(dir,'graph.json');
  const original=run(dir,output);
  assert.equal(original.status,1,original.stderr);
  assert.match(original.stderr,/Source scan limit exceeded/);
  assert.throws(()=>readFileSync(output),{code:'ENOENT'});
  assert.equal(run('--exclude-dir','generated',dir,output).status,0);
  assert.equal(JSON.parse(readFileSync(output,'utf8')).nodes.length,2);
});

test('directory exclusions apply to cycle checks and dependent reports',t=>{
  const dir=fixture(t,'acyclic');
  mkdirSync(join(dir,'generated'));
  writeFileSync(join(dir,'a.ts'),"import './b'; import './generated/c';");
  writeFileSync(join(dir,'generated/c.ts'),"import '../a';");
  const unfiltered=join(dir,'unfiltered.json'),filtered=join(dir,'filtered.json'),regression=join(dir,'checked.json');
  assert.equal(run('--fail-on-cycle',dir,unfiltered).status,2);
  assert.equal(run('--exclude-dir','generated','--fail-on-cycle',dir,filtered).status,0);
  assert.equal(run('--fail-on-new-cycle',filtered,'--exclude-dir','generated',dir,regression).status,0);
  const raw=run('--dependents','a.ts',dir);
  const excluded=run('--dependents','a.ts','--exclude-dir','generated',dir);
  assert.equal(raw.status,0,raw.stderr);
  assert.equal(excluded.status,0,excluded.stderr);
  assert.deepEqual(JSON.parse(raw.stdout).dependents,[{file:'generated/c.ts',depth:1}]);
  assert.deepEqual(JSON.parse(excluded.stdout).dependents,[]);
});

test('invalid exclusion forms fail without output and cannot consume a following flag',t=>{
  const dir=fixture(t,'acyclic'),output=join(dir,'graph.json');
  for(const value of ['/absolute','C:/generated','C:generated','a\\b','./generated','a/../b','a/./b','a//b','a/','*','a/[x]','a/{x,y}','a/?','a/+(b|c)','--fail-on-cycle']){
    const result=run(dir,output,'--exclude-dir',value);
    assert.equal(result.status,1,result.stderr);
    assert.throws(()=>readFileSync(output),{code:'ENOENT'});
  }
  assert.equal(run(dir,output,'--exclude-dir').status,1);
  assert.equal(run('--',dir,output).status,0);
});

test('unresolved local imports only fail with the explicit gate and preserve the full graph', t=>{
  const dir=fixture(t,'acyclic');
  writeFileSync(join(dir,'a.ts'),"import './b'; import './missing'; import 'not-a-local-package';");
  const original=join(dir,'original.json'),strict=join(dir,'strict.json');
  const plain=run(dir,original),checked=run('--fail-on-unresolved',dir,strict);
  assert.equal(plain.status,0,plain.stderr);
  assert.equal(checked.status,2,checked.stderr);
  assert.match(checked.stderr,/Unresolved local imports: 1\b/);
  const graph=JSON.parse(readFileSync(strict,'utf8'));
  assert.deepEqual(graph,JSON.parse(readFileSync(original,'utf8')));
  assert.deepEqual(graph.unresolved,[{from:'a.ts',specifier:'./missing'}]);
  assert.equal(graph.edges.length,1);
});

test('resolved local imports and external packages do not trip the unresolved gate',t=>{
  const dir=fixture(t,'acyclic'),output=join(dir,'graph.json');
  writeFileSync(join(dir,'a.ts'),"import './b'; import 'not-a-local-package';");
  const checked=run(dir,output,'--fail-on-unresolved');
  assert.equal(checked.status,0,checked.stderr);
  assert.deepEqual(JSON.parse(readFileSync(output,'utf8')).unresolved,[]);
});

test('the unresolved gate combines with either cycle gate and still writes HTML',t=>{
  const dir=fixture(t,'runtime'),baseline=join(dir,'baseline.json'),output=join(dir,'graph.html');
  assert.equal(run(dir,baseline).status,0);
  writeFileSync(join(dir,'a.ts'),"import './b'; import './missing';");
  const both=run('--fail-on-unresolved','--fail-on-cycle',dir,output);
  assert.equal(both.status,2,both.stderr);
  assert.match(both.stderr,/Unresolved local imports: 1\b/);
  assert.match(both.stderr,/Runtime dependency cycle groups: 1\b/);
  assert.match(readFileSync(output,'utf8'),/<!doctype html>/i);
  const baselineCheck=run('--fail-on-new-cycle',baseline,'--fail-on-unresolved',dir,join(dir,'current.json'));
  assert.equal(baselineCheck.status,2,baselineCheck.stderr);
  assert.match(baselineCheck.stderr,/Unresolved local imports: 1\b/);
  assert.doesNotMatch(baselineCheck.stderr,/New runtime dependency cycle groups/);
});

test('the unresolved gate rejects dependents and preserves existing output',t=>{
  const dir=fixture(t,'acyclic'),output=join(dir,'graph.json');
  const invalid=run('--dependents','a.ts','--fail-on-unresolved',dir,output);
  assert.equal(invalid.status,1,invalid.stderr);
  assert.throws(()=>readFileSync(output),{code:'ENOENT'});
  writeFileSync(output,'keep this');
  writeFileSync(join(dir,'a.ts'),"import './missing';");
  const failure=run('--fail-on-unresolved',dir,output);
  assert.equal(failure.status,1,failure.stderr);
  assert.equal(readFileSync(output,'utf8'),'keep this');
});

test('Mermaid output is deterministic, directed, and omits type-only and duplicate edges', t=>{
  const dir=fixture(t,'acyclic');
  writeFileSync(join(dir,'a.ts'),"import './b'; export {x} from './b'; import type {Y} from './c';");
  writeFileSync(join(dir,'b.ts'),'export const x = 1;');
  writeFileSync(join(dir,'c.ts'),'export type Y = number;');
  const first=join(dir,'first.mmd'),second=join(dir,'second.mmd');
  for(const output of [first,second]){
    const res=run('--mermaid',dir,output);
    assert.equal(res.status,0,res.stderr);
  }
  assert.equal(readFileSync(first,'utf8'),'flowchart LR\n  n0["a.ts"]\n  n1["b.ts"]\n  n2["c.ts"]\n  n0 --> n1\n');
  assert.equal(readFileSync(first,'utf8'),readFileSync(second,'utf8'));
});

test('Mermaid output keeps punctuation inert and never overwrites', t=>{
  const dir=fixture(t,'acyclic');
  writeFileSync(join(dir,"odd %{x} [#] &!.ts"),'export {};');
  const output=join(dir,'graph.mmd');
  assert.equal(run('--mermaid',dir,output).status,0);
  const result=readFileSync(output,'utf8');
  assert.match(result,/  n2\["odd _u0025__u007B_x_u007D_ _u005B__u0023__u005D_ _u0026__u0021_\.ts"\]/);
  assert.doesNotMatch(result,/%|[{#&!]/);
  const duplicate=run('--mermaid',dir,output);
  assert.equal(duplicate.status,1,duplicate.stderr);
  assert.equal(readFileSync(output,'utf8'),result);
});

test('Mermaid output rejects oversized diagrams and incompatible modes before creating a file', t=>{
  const dir=fixture(t,'acyclic');
  const output=join(dir,'graph.mmd');
  for(const flags of [['--fail-on-cycle'],['--fail-on-unresolved'],['--dependents','a.ts']]){
    assert.equal(run('--mermaid',...flags,dir,output).status,1);
    assert.throws(()=>readFileSync(output),{code:'ENOENT'});
  }
  for(let i=0;i<99;i++)writeFileSync(join(dir,'source'+i+'.ts'),'export {};');
  const res=run('--mermaid',dir,output);
  assert.equal(res.status,1,res.stderr);
  assert.match(res.stderr,/exceeds 100 nodes/);
  assert.throws(()=>readFileSync(output),{code:'ENOENT'});
});

test('Mermaid output rejects too many distinct runtime arrows', t=>{
  const dir=fixture(t,'acyclic'),output=join(dir,'graph.mmd');
  for(let i=0;i<15;i++) {
    const imports=Array.from({length:15},(_,j)=>"import './module"+j+"';").join('\n');
    writeFileSync(join(dir,'module'+i+'.ts'),imports);
  }
  const res=run('--mermaid',dir,output);
  assert.equal(res.status,1,res.stderr);
  assert.match(res.stderr,/exceeds 200 runtime edges/);
  assert.throws(()=>readFileSync(output),{code:'ENOENT'});
});

test('Mermaid output checks its encoded byte limit before writing', {skip: process.platform === 'win32'}, t=>{
  const dir=fixture(t,'acyclic'),output=join(dir,'large.mmd');
  const nested=join(dir,'x'.repeat(180),'y'.repeat(180));
  mkdirSync(nested,{recursive:true});
  for(let i=0;i<95;i++)writeFileSync(join(nested,'source'+i+'.ts'),'export {};');
  const res=run('--mermaid',dir,output);
  assert.equal(res.status,1,res.stderr);
  assert.match(res.stderr,/exceeds 32 KiB/);
  assert.throws(()=>readFileSync(output),{code:'ENOENT'});
});

test('boundaries check directed runtime edges and full directory segments',t=>{
  const dir=fixture(t,'acyclic');
  for(const folder of ['domain/nested','ui','ui-kit','types'])mkdirSync(join(dir,folder),{recursive:true});
  writeFileSync(join(dir,'domain/nested/a.ts'),[
    "import '../../ui/b'; export {x} from '../../ui/b';",
    "import '../../ui-kit/u';",
    "import type {Y} from '../../types/t';",
  ].join('\n'));
  writeFileSync(join(dir,'ui/b.ts'),"import '../domain/nested/a'; export const x=1;");
  writeFileSync(join(dir,'ui-kit/u.ts'),'export {};');
  writeFileSync(join(dir,'types/t.ts'),'export type Y=number;');
  const rules=join(dir,'boundaries.json');
  writeFileSync(rules,JSON.stringify([
    {from:'domain',to:'ui'},
    {from:'domain/nested',to:'ui'},
    {from:'domain',to:'types'},
    {from:'ui',to:'ui-kit'},
  ]));
  const result=run('--boundaries',rules,dir);
  assert.equal(result.status,2,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),{total:2,truncated:false,findings:[
    {rule:0,from:'domain/nested/a.ts',to:'ui/b.ts'},
    {rule:1,from:'domain/nested/a.ts',to:'ui/b.ts'},
  ]});
  const filtered=run('--boundaries',rules,'--exclude-dir','domain',dir);
  assert.equal(filtered.status,0,filtered.stderr);
  assert.deepEqual(JSON.parse(filtered.stdout),{total:0,truncated:false,findings:[]});
});

test('boundary rules and outputs remain bounded, and existing output is not overwritten',t=>{
  const dir=fixture(t,'acyclic');
  mkdirSync(join(dir,'lib'));mkdirSync(join(dir,'ui'));
  writeFileSync(join(dir,'lib/a.ts'),"import '../ui/b';");
  writeFileSync(join(dir,'ui/b.ts'),'export {};');
  const rules=join(dir,'boundaries.json'),output=join(dir,'results.json');
  writeFileSync(rules,JSON.stringify(Array.from({length:52},()=>({from:'lib',to:'ui'}))));
  const result=run('--boundaries',rules,dir,output);
  assert.equal(result.status,2,result.stderr);
  assert.equal(result.stdout,'');
  const saved=readFileSync(output,'utf8');
  const report=JSON.parse(saved);
  assert.equal(report.total,52);
  assert.equal(report.truncated,true);
  assert.equal(report.findings.length,50);
  assert.deepEqual(report.findings.at(-1),{rule:49,from:'lib/a.ts',to:'ui/b.ts'});
  assert.equal(run('--boundaries',rules,dir,output).status,1);
  assert.equal(readFileSync(output,'utf8'),saved);
});

test('invalid literal paths or rule inputs fail without creating a report',t=>{
  const dir=fixture(t,'acyclic'),rules=join(dir,'boundaries.json'),output=join(dir,'results.json');
  const invalid=[
    'null','[]','[{}]','[',
    JSON.stringify(Array.from({length:65},()=>({from:'domain',to:'ui'}))),
    ' '.repeat(65537),
    ...['../domain','/domain','C:/domain','domain/*','domain/.','domain//nested','domain/(thing)/+(foo)']
      .map(from=>JSON.stringify([{from,to:'ui'}])),
    JSON.stringify([{from:'domain',to:'ui',extra:true}]),
  ];
  for(const input of invalid){
    writeFileSync(rules,input);
    const result=run('--boundaries',rules,dir,output);
    assert.equal(result.status,1,result.stderr);
    assert.match(result.stderr,/Invalid boundary rules/);
    assert.throws(()=>readFileSync(output),{code:'ENOENT'});
  }
  writeFileSync(rules,'[{"from":"domain","to":"ui"}]');
  const conflict=run('--boundaries',rules,'--fail-on-cycle',dir,output);
  assert.equal(conflict.status,1,conflict.stderr);
  assert.throws(()=>readFileSync(output),{code:'ENOENT'});
});
