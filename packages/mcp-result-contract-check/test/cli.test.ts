import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../src/cli.js',import.meta.url));
const run=(...args:string[])=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:5000});

test('warning-only results fail only with the opt-in flag',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'result.json');
  writeFileSync(file,JSON.stringify({content:[],structuredContent:{ok:true}}));
  const normal=run('-',file);
  const strict=run('--fail-on-warning','-',file);
  assert.equal(normal.status,0,normal.stderr);
  assert.equal(strict.status,1,strict.stderr);
  assert.deepEqual(JSON.parse(strict.stdout),JSON.parse(normal.stdout));
  assert.deepEqual(JSON.parse(strict.stdout),{findings:[{severity:'warning',code:'MISSING_MATCHING_TEXT_FALLBACK'}]});
  writeFileSync(file,JSON.stringify({content:[{type:'text',text:'{"ok":true}'}],structuredContent:{ok:true}}));
  assert.equal(run('--fail-on-warning','-',file).status,0);
  writeFileSync(file,'{');
  const invalid=run('--fail-on-warning','-',file);
  assert.equal(invalid.status,2);
  assert.equal(invalid.stdout,'');
});

test('validation errors still fail with or without the option',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'result.json');
  writeFileSync(file,'{}');
  assert.equal(run('-',file).status,1);
  assert.equal(run('--fail-on-warning','-',file).status,1);
});

test('expected outcomes distinguish success and well-formed tool errors',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'result.json');
  const mismatch={findings:[{severity:'error',code:'UNEXPECTED_OUTCOME',path:'/isError'}]};
  for(const [fixture,outcome,opposite] of [
    [{content:[]},'success','tool-error'],
    [{content:[],isError:false},'success','tool-error'],
    [{content:[{type:'text',text:'synthetic-payload'}],isError:true},'tool-error','success'],
  ] as const) {
    writeFileSync(file,JSON.stringify(fixture));
    const matched=run('--expect-outcome',outcome,'-',file);
    assert.equal(matched.status,0,matched.stderr);
    assert.deepEqual(JSON.parse(matched.stdout),{findings:[]});
    assert.equal(run('-',file).status,0);
    const wrong=run('--expect-outcome',opposite,'-',file);
    assert.equal(wrong.status,1,wrong.stderr);
    assert.deepEqual(JSON.parse(wrong.stdout),mismatch);
    assert.doesNotMatch(wrong.stdout+wrong.stderr,/synthetic-payload/);
  }
});

test('expected outcome combines with warnings and success-schema validation',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const schema=join(dir,'schema.json');
  const file=join(dir,'result.json');
  writeFileSync(schema,JSON.stringify({type:'object',required:['ok'],properties:{ok:{type:'boolean'}}}));
  writeFileSync(file,JSON.stringify({content:[],structuredContent:{ok:true}}));
  const warn=run('--expect-outcome','success',schema,file);
  const strict=run('--fail-on-warning','--expect-outcome','success',schema,file);
  assert.equal(warn.status,0,warn.stderr);
  assert.equal(strict.status,1,strict.stderr);
  assert.equal(strict.stdout,warn.stdout);
  writeFileSync(file,JSON.stringify({content:[],structuredContent:{ok:'not-a-boolean'}}));
  const invalid=run('--expect-outcome','success',schema,file);
  assert.equal(invalid.status,1);
  assert.ok(invalid.stdout.includes('SCHEMA_type'));
  writeFileSync(file,JSON.stringify({content:[],isError:true}));
  assert.equal(run('--expect-outcome','tool-error','--fail-on-warning',schema,file).status,0);
});

test('malformed input and invalid or duplicate options keep exit status 2',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-contract-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'result.json');
  writeFileSync(file,'{');
  const invalid=run('--expect-outcome','success','-',file);
  assert.equal(invalid.status,2);
  assert.equal(invalid.stdout,'');
  writeFileSync(file,'{"content":[null],"isError":true}');
  const badContent=run('--expect-outcome','success','-',file);
  assert.equal(badContent.status,1);
  assert.deepEqual(JSON.parse(badContent.stdout),{findings:[{severity:'error',code:'INVALID_CONTENT'}]});
  for (const flags of [
    ['--expect-outcome'],['--expect-outcome','unexpected'],
    ['--expect-outcome','tool-error','--expect-outcome','success'],
    ['--fail-on-warning','--fail-on-warning'],
  ]) {
    const result=run(...flags,'-',file);
    assert.equal(result.status,2);
    assert.equal(result.stdout,'');
    assert.match(result.stderr,/Usage:/);
  }
});

test('saved catalog selects the exact declared output schema and redacts paths',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-catalog-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const catalog=join(dir,'catalog.json'), result=join(dir,'result.json');
  const schema={type:'object',properties:{sensitiveField:{type:'boolean'}},required:['sensitiveField']};
  writeFileSync(catalog,JSON.stringify({tools:[{name:'sensitiveTool',outputSchema:schema},{name:'SensitiveTool'}]}));
  const args=['--from-catalog',catalog,'sensitiveTool',result];
  writeFileSync(result,JSON.stringify({content:[],structuredContent:{sensitiveField:true}}));
  assert.equal(run(...args).status,0);
  assert.equal(run('--fail-on-warning',...args).status,1);
  writeFileSync(result,JSON.stringify({content:[],structuredContent:{sensitiveField:'sensitiveValue'}}));
  const invalid=run(...args);
  assert.equal(invalid.status,1);
  assert.match(invalid.stdout,/SCHEMA_type/);
  assert.doesNotMatch(invalid.stdout+invalid.stderr,/sensitive/i);
  writeFileSync(result,JSON.stringify({content:[],isError:true}));
  assert.equal(run('--expect-outcome','tool-error',...args).status,0);
  assert.equal(run('--expect-outcome','success',...args).status,1);
});

test('malformed catalog selections do not fall back to schema-free checks',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-catalog-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const catalog=join(dir,'catalog.json'), result=join(dir,'result.json');
  writeFileSync(result,JSON.stringify({content:[],isError:true}));
  const named={name:'sensitiveTool',outputSchema:{type:'object'}};
  for(const fixture of [
    {tools:[named,named]},{tools:[{...named,name:'SensitiveTool'}]},
    {tools:[{name:named.name}]},{tools:[{...named,outputSchema:null}]},
    {tools:[{...named,outputSchema:{type:'invalid'}}]},{tools:[null,named]},
    {result:{tools:[named]}},
  ]){
    writeFileSync(catalog,JSON.stringify(fixture));
    const output=run('--from-catalog',catalog,named.name,result);
    assert.equal(output.status,2);
    assert.equal(output.stdout,'');
    assert.doesNotMatch(output.stderr,/sensitive/i);
  }
  assert.equal(run('-',result).status,0);
});

test('explicit draft-07 selects its validator, including for a catalog-derived schema',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-dialects-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const schema=join(dir,'schema.json'),catalog=join(dir,'catalog.json'),result=join(dir,'result.json');
  const name='sensitiveToolName';
  const contract={type:'object',properties:{sensitiveField:{type:'array',items:[{type:'integer'}],additionalItems:false,minItems:1}},required:['sensitiveField']};
  const writeResult=(value:unknown)=>{
    const structuredContent={sensitiveField:value};
    writeFileSync(result,JSON.stringify({content:[{type:'text',text:JSON.stringify(structuredContent)}],structuredContent}));
  };
  for (const protocol of ['http','https']) {
    for (const fragment of ['', '#']) {
      const old={$schema:protocol+'://json-schema.org/draft-07/schema'+fragment,...contract};
      writeFileSync(schema,JSON.stringify(old));
      writeFileSync(catalog,JSON.stringify({tools:[{name,outputSchema:old}]}));
      writeResult([12]);
      assert.equal(run(schema,result).status,0);
      assert.equal(run('--from-catalog',catalog,name,result).status,0);
      writeResult(['sensitiveValue']);
      const mismatch=run('--from-catalog',catalog,name,result);
      assert.equal(mismatch.status,1);
      assert.deepEqual(JSON.parse(mismatch.stdout),{findings:[{severity:'error',code:'SCHEMA_type'}]});
      assert.doesNotMatch(mismatch.stdout+mismatch.stderr,/sensitive/i);
    }
  }
});

test('unknown dialects and unresolved remote refs preserve invalid schema outcomes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-unsupported-dialect-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const schema=join(dir,'schema.json'),result=join(dir,'result.json'),catalog=join(dir,'catalog.json');
  const name='sensitiveToolName';
  const value={ok:true};
  writeFileSync(result,JSON.stringify({content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value}));
  const dialect07='http://json-schema.org/draft-07/schema#';
  for (const unsupported of [
    {$schema:'https://example.invalid/sensitive-dialect',type:'object'},
    {$schema:dialect07,$ref:'https://example.invalid/sensitive-reference'},
    {$schema:dialect07,$async:true,type:'object'},
  ]) {
    writeFileSync(schema,JSON.stringify(unsupported));
    writeFileSync(catalog,JSON.stringify({tools:[{name,outputSchema:unsupported}]}));
    const standalone=run(schema,result);
    assert.equal(standalone.status,1);
    assert.deepEqual(JSON.parse(standalone.stdout),{findings:[{severity:'error',code:'INVALID_OR_UNSUPPORTED_SCHEMA'}]});
    const selected=run('--from-catalog',catalog,name,result);
    assert.equal(selected.status,2);
    assert.equal(selected.stdout,'');
    assert.doesNotMatch(standalone.stdout+standalone.stderr+selected.stderr,/sensitive/i);
  }
});

test('unmarked schemas keep 2020-12 tuple semantics',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-default-dialect-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const schema=join(dir,'schema.json'),result=join(dir,'result.json');
  writeFileSync(schema,JSON.stringify({type:'object',properties:{tuple:{type:'array',prefixItems:[{type:'integer'}],items:false,minItems:1}},required:['tuple']}));
  for (const [entry,expected] of [[12,0],['not-integer',1]] as const) {
    const value={tuple:[entry]};
    writeFileSync(result,JSON.stringify({content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value}));
    const output=run(schema,result);
    assert.equal(output.status,expected,output.stdout+output.stderr);
  }
});

test('redacted standalone reports hide nested dynamic keys without altering findings or status',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-redact-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const schema=join(dir,'schema.json'),result=join(dir,'result.json');
  const value={records:{'private-dynamic/key':{count:'private-synthetic-value'}}};
  writeFileSync(schema,JSON.stringify({type:'object',properties:{records:{type:'object',
    additionalProperties:{type:'object',properties:{count:{type:'integer'}}}}}}));
  writeFileSync(result,JSON.stringify({content:[],structuredContent:value}));
  const normal=run(schema,result),redacted=run('--redact-paths',schema,result);
  assert.equal(normal.status,1,normal.stderr);
  assert.equal(redacted.status,normal.status,redacted.stderr);
  assert.deepEqual(JSON.parse(normal.stdout),{findings:[
    {severity:'error',code:'SCHEMA_type',path:'/records/private-dynamic~1key/count'},
    {severity:'warning',code:'MISSING_MATCHING_TEXT_FALLBACK'},
  ]});
  assert.deepEqual(JSON.parse(redacted.stdout),{findings:[
    {severity:'error',code:'SCHEMA_type'},
    {severity:'warning',code:'MISSING_MATCHING_TEXT_FALLBACK'},
  ]});
  assert.doesNotMatch(redacted.stdout+redacted.stderr,/private-|\/records|path/);
});

test('redaction combines with schema-free outcome and warning policies',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-redact-free-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const result=join(dir,'result.json');
  writeFileSync(result,JSON.stringify({content:[],structuredContent:{key:'private-marker'}}));
  const redacted=run('--redact-paths','--fail-on-warning','--expect-outcome','tool-error','-',result);
  assert.equal(redacted.status,1,redacted.stderr);
  assert.deepEqual(JSON.parse(redacted.stdout),{findings:[
    {severity:'error',code:'UNEXPECTED_OUTCOME'},
    {severity:'warning',code:'MISSING_MATCHING_TEXT_FALLBACK'},
  ]});
  assert.doesNotMatch(redacted.stdout+redacted.stderr,/private-marker|\/isError/);
  assert.equal(run('--redact-paths','-',result).status,0);
  assert.equal(run('--redact-paths','--fail-on-warning','-',result).status,1);
  assert.equal(run('--redact-paths','--redact-paths','-',result).status,2);
  writeFileSync(result,'{');
  assert.equal(run('--redact-paths','-',result).status,2);
});

test('saved response mode checks the nested tool result and redacts finding paths',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-rpc-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const result=join(dir,'rpc.json'),schema=join(dir,'schema.json'),catalog=join(dir,'catalog.json');
  const name='sensitive-tool-name';
  const contract={type:'object',additionalProperties:{type:'integer'}};
  writeFileSync(schema,JSON.stringify(contract));
  writeFileSync(catalog,JSON.stringify({tools:[{name,outputSchema:contract}]}));
  const response=(id:string|number,value:unknown)=>writeFileSync(result,JSON.stringify({jsonrpc:'2.0',id,result:value}));
  const valid={content:[],structuredContent:{example:1}};
  response(0,valid);
  assert.equal(run('--jsonrpc-result',schema,result).status,0);
  assert.deepEqual(JSON.parse(run(schema,result).stdout),{findings:[{severity:'error',code:'INVALID_RESULT'}]});
  response('sensitive-id',{content:[],structuredContent:{'sensitive-key':'sensitive-value'}});
  const bad=run('--jsonrpc-result',schema,result);
  assert.equal(bad.status,1,bad.stderr);
  assert.deepEqual(JSON.parse(bad.stdout),{findings:[
    {severity:'error',code:'SCHEMA_type'},
    {severity:'warning',code:'MISSING_MATCHING_TEXT_FALLBACK'},
  ]});
  assert.doesNotMatch(bad.stdout+bad.stderr,/sensitive|path/);
  assert.equal(run('--jsonrpc-result','--from-catalog',catalog,name,result).status,1);
  response(0,{content:[{type:'text',text:'sensitive-error'}],isError:true});
  assert.equal(run('--jsonrpc-result','--expect-outcome','tool-error',schema,result).status,0);
  assert.equal(run('--expect-outcome','success','--jsonrpc-result',schema,result).status,1);
  writeFileSync(result,JSON.stringify(valid));
  assert.equal(run(schema,result).status,0);
  assert.equal(run('--jsonrpc-result',schema,result).status,2);
});

test('saved response mode distinguishes RPC errors from malformed envelopes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-rpc-invalid-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const result=join(dir,'rpc.json');
  const valid={jsonrpc:'2.0',id:'sensitive-id',result:{content:[]}};
  const error={code:-32603,message:'sensitive-message',data:'sensitive-data'};
  for(const [value,code] of [
    [{jsonrpc:'2.0',id:null,error},'RPC_ERROR_RESPONSE'],
    [{...valid,error},'INVALID_RPC_RESPONSE'],
    [{...valid,jsonrpc:'1.0'},'INVALID_RPC_RESPONSE'],
    [{...valid,id:null},'INVALID_RPC_RESPONSE'],
    [{...valid,id:0.5},'INVALID_RPC_RESPONSE'],
    [{...valid,id:true},'INVALID_RPC_RESPONSE'],
    [{...valid,result:[]},'INVALID_RPC_RESPONSE'],
    [{jsonrpc:'2.0',id:'sensitive-id',error:{message:'sensitive-message'}},'INVALID_RPC_RESPONSE'],
  ] as const){
    writeFileSync(result,JSON.stringify(value));
    const output=run('--jsonrpc-result','-',result);
    assert.equal(output.status,2);
    assert.equal(output.stdout,'');
    assert.equal(output.stderr.trim(),code);
  }
});

test('batch results are ordered and redacted with invalid files ahead of violations',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-batch-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const [schema,good,bad,broken]=['schema.json','good.json','sensitive-path.json','broken.json'].map(file=>join(dir,file));
  writeFileSync(schema,JSON.stringify({type:'object',additionalProperties:{type:'integer'}}));
  const fixture=(value:unknown)=>JSON.stringify({structuredContent:value,content:[{type:'text',text:JSON.stringify(value)}]});
  writeFileSync(good,fixture({key:1}));
  writeFileSync(bad,fixture({'sensitive-key':'sensitive-value'}));
  writeFileSync(broken,'{');
  const mixed=run('--batch','--expect-outcome','success',schema,good,broken,bad);
  assert.equal(mixed.status,2,mixed.stderr);
  assert.deepEqual(JSON.parse(mixed.stdout),{results:[
    {index:0,findings:[]},{index:1,findings:[{severity:'error',code:'INVALID_INPUT'}]},
    {index:2,findings:[{severity:'error',code:'SCHEMA_type'}]},
  ]});
  assert.doesNotMatch(mixed.stdout+mixed.stderr,/sensitive|path/);
  assert.equal(run('--batch',schema,good,bad).status,1);
  assert.equal(run('--batch',schema,good,good).status,0);
  assert.equal(run('--batch',schema,good).status,2);
  assert.equal(run('--batch',schema,...Array<string>(65).fill(good)).status,2);
  assert.equal(run(schema,good,bad).status,2);
});

test('batch catalog and RPC modes apply shared expectations and byte limits',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-batch-rpc-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const [catalog,first,second,oversized]=['catalog.json','first.json','second.json','oversized.json'].map(file=>join(dir,file));
  const name='synthetic-tool';
  writeFileSync(catalog,JSON.stringify({tools:[{name,outputSchema:{type:'object'}}]}));
  const fixture=JSON.stringify({jsonrpc:'2.0',id:0,result:{structuredContent:{},content:[]}});
  writeFileSync(first,fixture);
  writeFileSync(second,fixture+' '.repeat(1024*1024-Buffer.byteLength(fixture)));
  writeFileSync(oversized,fixture+' '.repeat(1024*1024-Buffer.byteLength(fixture)+1));
  const args=['--batch','--jsonrpc-result','--from-catalog',catalog,name];
  assert.equal(run(...args,first,second).status,0);
  assert.equal(run('--fail-on-warning',...args,first,second).status,1);
  const bounded=run(...args,oversized,second);
  assert.equal(bounded.status,2,bounded.stderr);
  assert.deepEqual(JSON.parse(bounded.stdout),{results:[
    {index:0,findings:[{severity:'error',code:'INVALID_INPUT'}]},
    {index:1,findings:[{severity:'warning',code:'MISSING_MATCHING_TEXT_FALLBACK'}]},
  ]});
  writeFileSync(first,JSON.stringify({jsonrpc:'2.0',id:0,error:{code:-32603,message:'sensitive-error'}}));
  const failed=run(...args,first,second);
  assert.equal(failed.status,2);
  assert.match(failed.stdout,/RPC_ERROR_RESPONSE/);
  assert.doesNotMatch(failed.stdout+failed.stderr,/sensitive-error/);
});

test('opt-in media checks validate string fields without exposing saved block contents',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-media-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'fixture.json');
  const flag='--check-content-block-shapes';
  const text={type:'text',text:'synthetic-marker'};
  const extension={type:'private-extension',data:{marker:'private-marker'}};
  const invalid=[
    {type:'image',mimeType:'private-image-mime'},
    {type:'image',data:'private-image-data',mimeType:13},
    {type:'audio',data:['private-audio-data'],mimeType:'private-audio-mime'},
    {type:'audio',data:'private-audio-data'},
  ];
  writeFileSync(file,JSON.stringify({content:[text,extension,...invalid]}));
  assert.deepEqual(JSON.parse(run('-',file).stdout),{findings:[]});
  const strict=run(flag,'-',file);
  assert.equal(strict.status,1,strict.stderr);
  assert.deepEqual(JSON.parse(strict.stdout),{findings:[
    {severity:'error',code:'INVALID_IMAGE_CONTENT'},{severity:'error',code:'INVALID_AUDIO_CONTENT'},
  ]});
  assert.doesNotMatch(strict.stdout+strict.stderr,/private-|synthetic-marker|path/);
  writeFileSync(file,JSON.stringify({content:[text,extension,
    {type:'image',data:'no decoding',mimeType:'image/png'},
    {type:'audio',data:'no decoding',mimeType:'audio/wav'},
  ]}));
  assert.equal(run(flag,'-',file).status,0);
});

test('media checks stack with batch, catalog, JSON-RPC and tool-error expectations',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-media-policy-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const [catalog,clean,invalid]=['catalog.json','clean.json','invalid.json'].map(name=>join(dir,name));
  const name='synthetic-tool';
  writeFileSync(catalog,JSON.stringify({tools:[{name,outputSchema:{type:'object'}}]}));
  writeFileSync(clean,JSON.stringify({jsonrpc:'2.0',id:0,result:{content:[],isError:true}}));
  writeFileSync(invalid,JSON.stringify({jsonrpc:'2.0',id:0,result:{content:[{type:'audio',data:'private-payload'}],isError:true}}));
  const result=run('--batch','--check-content-block-shapes','--jsonrpc-result','--expect-outcome','tool-error',
    '--from-catalog',catalog,name,clean,invalid);
  assert.equal(result.status,1,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),{results:[
    {index:0,findings:[]},{index:1,findings:[{severity:'error',code:'INVALID_AUDIO_CONTENT'}]},
  ]});
  assert.doesNotMatch(result.stdout+result.stderr,/private-payload/);
});

test('opt-in resource block shape findings are redacted and independent from media checks',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-resources-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'fixture.json');
  const flag='--check-resource-block-shapes';
  const valid=[
    {type:'resource_link',name:'synthetic',uri:'app://sample/unlisted'},
    {type:'resource',resource:{uri:'app://sample/text',text:''}},
    {type:'resource',resource:{uri:'app://sample/blob',blob:'inert-placeholder',mimeType:'text/plain'}},
  ];
  writeFileSync(file,JSON.stringify({content:valid}));
  assert.equal(run(flag,'-',file).status,0);
  writeFileSync(file,JSON.stringify({content:[...valid,
    {type:'resource_link',uri:'private-uri'},
    {type:'resource_link',uri:'app://sample/link',name:'link',mimeType:1},
    {type:'resource',resource:{uri:'private-uri',text:'private-text',blob:'private-blob'}},
    {type:'resource',resource:{uri:'app://sample/res',blob:'synth',mimeType:1}},
  ]}));
  assert.equal(run('-',file).status,0);
  assert.equal(run('--check-content-block-shapes','-',file).status,0);
  const strict=run(flag,'--redact-paths','-',file);
  assert.equal(strict.status,1,strict.stderr);
  assert.deepEqual(JSON.parse(strict.stdout),{findings:[
    {severity:'error',code:'INVALID_RESOURCE_LINK_CONTENT'},{severity:'error',code:'INVALID_EMBEDDED_RESOURCE_CONTENT'},
  ]});
  assert.doesNotMatch(strict.stdout+strict.stderr,/private-|path/);
});

test('resource block shape checks work for catalog, JSON-RPC, batch and tool-error results',t=>{
  const dir=mkdtempSync(join(tmpdir(),'result-resource-policy-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const [catalog,clean,invalid]=['catalog.json','clean.json','invalid.json'].map(name=>join(dir,name));
  const name='synthetic-tool';
  writeFileSync(catalog,JSON.stringify({tools:[{name,outputSchema:{type:'object'}}]}));
  writeFileSync(clean,JSON.stringify({jsonrpc:'2.0',id:0,result:{content:[],isError:true}}));
  writeFileSync(invalid,JSON.stringify({jsonrpc:'2.0',id:0,result:{content:[{type:'resource',resource:{uri:'app://sample'}}],isError:true}}));
  const result=run('--batch','--check-resource-block-shapes','--jsonrpc-result','--expect-outcome','tool-error',
    '--from-catalog',catalog,name,clean,invalid);
  assert.equal(result.status,1,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout),{results:[
    {index:0,findings:[]},{index:1,findings:[{severity:'error',code:'INVALID_EMBEDDED_RESOURCE_CONTENT'}]},
  ]});
});
