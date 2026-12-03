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

test('new output schema profile accepts shape variants without loosening input schema rules', () => {
  const schemas = [{type:'array'}, {type:'number'}, {type:['string','null']}, {$ref:'#/example'}, true, false];
  const tools = schemas.map((outputSchema, i) => ({ name: String(i), inputSchema: {type:'object'}, outputSchema }));
  assert.deepEqual(lintCatalog({tools}, '2026-07-28'), []);
  assert.equal(lintCatalog({tools}).filter(f => f.code === 'OUTPUT_SCHEMA').length, schemas.length);
  const bad = [null, [], 42, 'object'].map((outputSchema, i) => ({name:String(i), inputSchema:{type:'string'}, outputSchema}));
  assert.deepEqual(lintCatalog({tools:bad}, '2026-07-28').map(f => f.code), bad.flatMap(() => ['INPUT_SCHEMA','OUTPUT_SCHEMA']));
  assert.throws(() => lintCatalog({tools}, 'unsupported'), {name:'RangeError'});
});

test('reports every later exact static URI without leaking URI values or comparing with templates', () => {
  const uri = 'private://fixture';
  const result = lintCatalog({
    resources: [
      {name:'shared-display',uri},
      {name:'other-display',uri},
      {name:'shared-display',uri},
      {name:'uppercase',uri:'PRIVATE://fixture'},
      {name:'surrounded',uri:' '+uri+' '},
      {name:'blank1',uri:' '},
      {name:'blank2',uri:' '},
      {name:'malformed',uri:42},
    ],
    resourceTemplates: [{name:'shared-display',uriTemplate:uri}],
  });
  assert.deepEqual(result.map(f => [f.code,f.path]), [
    ['DUPLICATE_URI','$.resources[1].uri'],
    ['DUPLICATE_NAME','$.resources[2].name'],
    ['DUPLICATE_URI','$.resources[2].uri'],
    ['URI','$.resources[5].uri'],
    ['URI','$.resources[6].uri'],
    ['URI','$.resources[7].uri'],
  ]);
  assert.doesNotMatch(JSON.stringify(result), /private:\/\/fixture/i);
});
