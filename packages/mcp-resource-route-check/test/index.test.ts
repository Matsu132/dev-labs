import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkRoutes} from '../src/index.js';
const check=(templates:string[],samples:string[]=[])=>checkRoutes({templates,samples});
test('disjoint',()=>assert.deepEqual(check(['app://host/users/{id}','app://host/jobs/{id}'],['app://host/users/42']),[]));
test('literal overlap',()=>assert.deepEqual(check(['app://host/users/{id}','app://host/users/me']),[{code:'OVERLAPPING_TEMPLATES',routes:[0,1]}]));
test('cross overlap',()=>assert.equal(check(['app://host/{x}/me','app://host/users/{y}'])[0].code,'OVERLAPPING_TEMPLATES'));
test('different lengths',()=>assert.deepEqual(check(['app://host/{id}','app://host/{id}/details']),[]));
test('different hosts',()=>assert.deepEqual(check(['app://one/{id}','app://two/{id}']),[]));
test('unmatched',()=>assert.equal(check(['app://host/users/{id}'],['app://host/jobs/1'])[0].code,'UNMATCHED_SAMPLE'));
test('ambiguous',()=>assert.equal(check(['app://host/{id}','app://host/me'],['app://host/me'])[1].code,'AMBIGUOUS_SAMPLE'));
test('unsupported expressions',()=>{for(const x of ['{+id}','{id*}','{id}/{id}','..','%2F','{id?}'])assert.equal(check(['app://host/'+x])[0].code,'INVALID_FIXTURE');});
test('invalid sample',()=>assert.equal(check(['app://host/{id}'],['app://host/{id}'])[0].code,'INVALID_FIXTURE'));
test('invalid fixture',()=>assert.equal(checkRoutes(null)[0].code,'INVALID_FIXTURE'));

test('coverage can report an unexercised route without changing the default',()=>{
  const templates=['app://host/users/{id}','app://host/jobs/{id}'];
  const samples=['app://host/users/42'];
  assert.deepEqual(checkRoutes({templates,samples}),[]);
  assert.deepEqual(checkRoutes({templates,samples,requireCoverage:true}),[{code:'UNCOVERED_TEMPLATE',routes:[1]}]);
  assert.deepEqual(checkRoutes({templates,samples:[...samples,'app://host/jobs/7'],requireCoverage:true}),[]);
});
test('an ambiguous sample does not cover either route',()=>{
  const result=checkRoutes({templates:['app://host/users/{id}','app://host/users/me'],samples:['app://host/users/me'],requireCoverage:true});
  assert.deepEqual(result.filter(f=>f.code==='UNCOVERED_TEMPLATE'),[
    {code:'UNCOVERED_TEMPLATE',routes:[0]},
    {code:'UNCOVERED_TEMPLATE',routes:[1]},
  ]);
});
test('invalid coverage setting is rejected',()=>{
  assert.deepEqual(checkRoutes({templates:[],samples:[],requireCoverage:'true'}),[{code:'INVALID_FIXTURE'}]);
});
