import test from 'node:test';import assert from 'node:assert/strict';import {lintCatalog} from '../dist/lint.js';
test('valid catalog',()=>assert.deepEqual(lintCatalog({tools:[{name:'hello',inputSchema:{type:'object'}}]}),[]));
test('duplicate tool names',()=>assert.equal(lintCatalog({tools:[{name:'a',inputSchema:{type:'object'}},{name:'a',inputSchema:{type:'object'}}]}).some(x=>x.code==='DUPLICATE_NAME'),true));
test('invalid schemas and URI',()=>assert.deepEqual(lintCatalog({tools:[{name:'x',inputSchema:{type:'array'}}],resources:[{name:'r'}]}).map(x=>x.code),['INPUT_SCHEMA','URI']));
test('invalid root',()=>assert.equal(lintCatalog(null)[0].code,'ROOT'));

test('catalog groups are required, but each present array may be empty',()=>{
  for (const group of ['tools','resources','prompts']) assert.deepEqual(lintCatalog({[group]:[]}),[]);
  for (const input of [{},{ unrelated:[] },{ jsonrpc:'2.0', id:1, result:{ tools:[] } }]) {
    assert.deepEqual(lintCatalog(input).map(({code,path})=>[code,path]),[['ROOT','$']]);
  }
  assert.deepEqual(lintCatalog({tools:null}).map(({code})=>code),['ARRAY']);
});

test('accepts empty and mixed resource templates without conflating display names with identity', () => {
  assert.deepEqual(lintCatalog({ resourceTemplates: [] }), []);
  assert.deepEqual(lintCatalog({
    prompts: [{ name: 'example' }],
    resourceTemplates: [
      { name: 'example', uriTemplate: 'docs:///{id}' },
      { name: 'example', uriTemplate: 'users:///{id}' },
    ],
  }), []);
});

test('reports malformed entries, required fields, and exact duplicate URI templates', () => {
  assert.deepEqual(lintCatalog({ resourceTemplates: {} }).map(({ code, path }) => [code, path]), [
    ['ARRAY', '$.resourceTemplates'],
  ]);
  const result = lintCatalog({ resourceTemplates: [
    null,
    { name: ' ', uriTemplate: ' ' },
    { uriTemplate: 'docs:///{id}' },
    { name: 'another title', uriTemplate: 'docs:///{id}' },
    { name: 'missing URI template' },
  ] });
  assert.deepEqual(result.map(({ code, path }) => [code, path]), [
    ['ITEM', '$.resourceTemplates[0]'],
    ['NAME', '$.resourceTemplates[1].name'],
    ['URI_TEMPLATE', '$.resourceTemplates[1].uriTemplate'],
    ['NAME', '$.resourceTemplates[2].name'],
    ['DUPLICATE_URI_TEMPLATE', '$.resourceTemplates[3].uriTemplate'],
    ['URI_TEMPLATE', '$.resourceTemplates[4].uriTemplate'],
  ]);
});
