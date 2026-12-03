import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,readFile,rm,symlink} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../dist/rust.js',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});

async function crate(t,files){
  const root=await mkdtemp(path.join(tmpdir(),'codegraph-rust-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  for(const [name,text] of Object.entries(files)){
    const file=path.join(root,name);
    await mkdir(path.dirname(file),{recursive:true});
    await writeFile(file,text);
  }
  return root;
}

test('built CLI maps declared module files, crate uses, externals, and relative diagnostics',async t=>{
  const root=await crate(t,{
    'lib.rs':'pub mod alpha;\nmod flat;\nmod absent;\nmod ambiguous;\nuse std::fmt::Display;\nuse crate::alpha::deep::Item as Alias;\nuse crate::alpha::missing::Item;\n',
    'alpha/mod.rs':'pub(crate) mod deep;\nuse crate::flat::*;\nuse self::local::Item;\n',
    'alpha/deep.rs':'use super::sibling::Item;\nuse crate::flat::Item;\n',
    'flat.rs':'use crate::alpha::deep::Item;\nuse synth_package::Thing;\n',
    'ambiguous.rs':'',
    'ambiguous/mod.rs':'',
    'unreferenced.rs':'use absent_package::Item;\n',
  });
  const result=run(root);
  assert.equal(result.status,0,result.stderr);
  const graph=JSON.parse(result.stdout);
  assert.deepEqual(graph.nodes.map(x=>x.id),['alpha/deep.rs','alpha/mod.rs','external:std','external:synth_package','flat.rs','lib.rs']);
  assert.deepEqual(graph.edges.map(x=>[x.from,x.to]),[
    ['alpha/deep.rs','flat.rs'],['alpha/mod.rs','alpha/deep.rs'],['alpha/mod.rs','flat.rs'],
    ['flat.rs','alpha/deep.rs'],['flat.rs','external:synth_package'],
    ['lib.rs','alpha/deep.rs'],['lib.rs','alpha/mod.rs'],['lib.rs','external:std'],['lib.rs','flat.rs'],
  ]);
  assert.ok(graph.edges.every(edge=>edge.kind==='import'&&edge.typeOnly===false));
  assert.deepEqual(graph.cycles,[['alpha/deep.rs','flat.rs']]);
  assert.deepEqual(graph.unresolved,[
    {from:'alpha/deep.rs',specifier:'relative-unresolved:super::sibling::Item'},
    {from:'alpha/mod.rs',specifier:'relative-unresolved:self::local::Item'},
    {from:'lib.rs',specifier:'crate::alpha::missing::Item'},
    {from:'lib.rs',specifier:'mod absent'},
    {from:'lib.rs',specifier:'mod ambiguous'},
  ]);
  assert.equal(run(root).stdout,result.stdout);
});

test('synthetic comments, strings, macros, attributes and grouped/multiline imports stay inert',async t=>{
  const source=[
    '#![allow(dead_code)]',
    '/* nested /* comment */',
    'mod bad;',
    '*/',
    'const RAW: &str = r###"',
    'use raw_fake::Item;',
    '"###;',
    'const NORMAL: &str = "',
    'use string_fake::Item;',
    '";',
    'example_macro! {',
    'use macro_fake::Item;',
    '}',
    '#[path = "different.rs"]',
    'mod attributed;',
    'use group_fake::{One, Two};',
    'use multi_fake::',
    '    Thing;',
    'pub use clean::Item; // comment',
  ].join('\n');
  const root=await crate(t,{'main.rs':source,'attributed.rs':''});
  const target=path.join(root,'rust.json');
  const result=run(root,target);
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout,'');
  const report=JSON.parse(await readFile(target,'utf8'));
  assert.deepEqual(report.nodes.map(x=>x.id),['external:clean','main.rs']);
  assert.deepEqual(report.unresolved,[]);
  assert.equal(run(root,target).status,2);
  assert.deepEqual(JSON.parse(await readFile(target,'utf8')),report);
});

test('scan skips symlink modules and refuses ambiguous crate roots or oversized source',async t=>{
  const root=await crate(t,{'lib.rs':'mod linked;\n','actual.rs':'use not_followed::Item;'});
  await symlink('actual.rs',path.join(root,'linked.rs'));
  assert.deepEqual(JSON.parse(run(root).stdout).unresolved,[{from:'lib.rs',specifier:'mod linked'}]);
  await writeFile(path.join(root,'main.rs'),'');
  assert.equal(run(root).status,2);
  const oversized=await crate(t,{'lib.rs':Buffer.alloc(1024*1024+1,0x20)});
  assert.equal(run(oversized).status,2);
});


test('an attributed item does not hide the following unrelated declaration',async t=>{
  const source=[
    '#[derive(Debug)] struct Marker;',
    'mod first;',
    '#[cfg(test)] mod tests { }',
    'mod second;',
    '#[path = "ignored.rs"] #[allow(dead_code)] mod ignored;',
    'use sample_crate::Item;',
    '#[allow(',
    '  dead_code',
    ')] mod multiline;',
    'mod third;',
    '#[path = "still_ignored.rs"]',
    'mod still_ignored;',
    'mod last;',
  ].join('\n');
  const root=await crate(t,{'lib.rs':source,'first.rs':'','second.rs':'','third.rs':'','last.rs':'',
    'ignored.rs':'','multiline.rs':'','still_ignored.rs':''});
  const result=run(root);
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).nodes.map(x=>x.id),
    ['external:sample_crate','first.rs','last.rs','lib.rs','second.rs','third.rs']);
});

test('a normal string continuation does not escape a closing quote on the next line',async t=>{
  const source=['const S: &str = "'+String.fromCharCode(92),'";','mod next_file;',
    'const Q: &str = "'+String.fromCharCode(92),'use inert_package::Item;','";',
    'use reported_package::Item;'].join('\n');
  const root=await crate(t,{'lib.rs':source,'next_file.rs':''});
  const result=run(root);
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).nodes.map(x=>x.id),
    ['external:reported_package','lib.rs','next_file.rs']);
});

test('backslashes do not escape zero-hash raw string delimiters',async t=>{
  for(const prefix of ['r','br','cr']){
    const source=['const S = '+prefix+'"'+String.fromCharCode(92)+'";','mod alpha;',
      'const T = '+prefix+'"','use inert_package::Item;','";','use seen_package::Item;'].join('\n');
    const root=await crate(t,{'lib.rs':source,'alpha.rs':''});
    const result=run(root);
    assert.equal(result.status,0,result.stderr);
    assert.deepEqual(JSON.parse(result.stdout).nodes.map(x=>x.id),
      ['alpha.rs','external:seen_package','lib.rs']);
  }
});

test('root-level items and wildcards resolve to the crate root rather than unresolved',async t=>{
  const root=await crate(t,{
    'lib.rs':'pub struct Shared;\nmod alpha;\nmod wildcard;\n',
    'alpha.rs':'use crate::Shared;\nuse crate::unknown::Value;\n',
    'wildcard.rs':'use crate::*;\n',
  });
  const result=run(root);
  assert.equal(result.status,0,result.stderr);
  const graph=JSON.parse(result.stdout);
  assert.deepEqual(graph.edges.map(x=>[x.from,x.to]),[
    ['alpha.rs','lib.rs'],['lib.rs','alpha.rs'],['lib.rs','wildcard.rs'],['wildcard.rs','lib.rs'],
  ]);
  assert.deepEqual(graph.cycles,[['alpha.rs','lib.rs','wildcard.rs']]);
  assert.deepEqual(graph.unresolved,[{from:'alpha.rs',specifier:'crate::unknown::Value'}]);
});
