import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../dist/cli.js',import.meta.url));

function render(t,files){
  const root=mkdtempSync(join(tmpdir(),'codegraph-text-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const output=join(root,'graph.html');
  for(const [name,text] of Object.entries(files))writeFileSync(join(root,name),text);
  const result=spawnSync(process.execPath,[cli,root,output],{encoding:'utf8',timeout:5000});
  assert.equal(result.status,0,result.stderr);
  return readFileSync(output,'utf8');
}

function browser(markup){
  class Element {
    children=[];
    attributes={};
    listeners={};
    value='';
    append(...elements){this.children.push(...elements);}
    replaceChildren(){this.children.length=0;}
    setAttribute(name,value){this.attributes[name]=value;}
    addEventListener(name,callback){this.listeners[name]=callback;}
    getBoundingClientRect(){return {left:0,right:0,top:0,bottom:0};}
    emit(name){this.listeners[name]();}
  }
  const elements=new Map();
  const get=id=>{
    if(!elements.has(id))elements.set(id,new Element());
    return elements.get(id);
  };
  const scripts=[...markup.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,2);
  get('data').textContent=scripts[0][1];
  get('types').checked=true;
  get('zoom').value='100';
  runInNewContext(scripts[1][1],{document:{
    getElementById:get,
    createElement:()=>new Element(),
    createElementNS:()=>new Element(),
  }});
  return {
    get,
    rows:()=>get('connections-rows').children.map(row=>row.children.map(cell=>cell.textContent)),
    nodes:()=>get('graph').children.filter(node=>node.attributes.role==='button'),
  };
}

test('HTML offers the native disclosure before the SVG and updates the same filtered directed edges',t=>{
  // Angle brackets and ampersands test inert labels from a local synthetic filename.
  const name=process.platform==='win32'?'special & name.ts':'special <&> name.ts';
  const markup=render(t,{
    'main.ts':`import './${name}'; import type {T} from './types'; export type U=T;`,
    [name]:"export * from './main';",
    'types.ts':'export type T=number;',
    'other.ts':"import './types';",
  });
  assert.match(markup,/<details id="connections">\s*<summary>Connections as text<\/summary>/);
  assert.ok(markup.indexOf('<summary>Connections as text')<markup.indexOf('<svg id="graph"'));
  assert.match(markup,/<caption>Visible connections \(importer → dependency\)<\/caption>/);
  assert.equal([...markup.matchAll(/<th scope="col">/g)].length,4);
  assert.doesNotMatch(markup,/<&> name|special & name/);
  const view=browser(markup),{get,rows,nodes}=view;
  assert.equal(rows().length,4);
  assert.ok(rows().some(r=>r[0]==='main.ts'&&r[1]===name&&r[2]==='import'&&r[3]==='Runtime'));
  assert.ok(rows().some(r=>r[0]===name&&r[1]==='main.ts'&&r[2]==='export'));
  assert.ok(rows().some(r=>r[1]==='types.ts'&&r[3]==='Type-only'));
  get('types').checked=false;
  get('types').emit('input');
  assert.equal(rows().length,3);
  nodes().find(n=>n.attributes['aria-label'].startsWith('main.ts')).emit('click');
  get('focus-only').checked=true;
  get('focus-only').emit('input');
  assert.equal(rows().length,2);
  get('reset').onclick();
  get('cycles').checked=true;
  get('cycles').emit('input');
  assert.equal(rows().length,2);
  get('search').value='no-such-file';
  get('search').emit('input');
  assert.deepEqual(rows(),[]);
  assert.equal(get('connections-table').hidden,true);
  assert.match(get('connections-count').textContent,/No connections/);
});

test('matches empty graph state and reports omitted edges in a bounded table',t=>{
  const empty=browser(render(t,{}));
  assert.equal(empty.get('connections-table').hidden,true);
  assert.match(empty.get('connections-count').textContent,/No connections/);
  const files=Object.fromEntries(Array.from({length:103},(_,i)=>[`dep-${i}.ts`,'export {};']));
  files['main.ts']=Object.keys(files).map(file=>`import ${JSON.stringify('./'+file)};`).join('\n');
  const many=browser(render(t,files));
  assert.equal(many.rows().length,100);
  assert.equal(many.get('connections-count').textContent,'Showing 100 of 103 connections. 3 omitted (limit 100).');
});
