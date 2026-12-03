import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const example=name=>fileURLToPath(new URL('../examples/'+name,import.meta.url));

function expect(path,exit,report){
  const result=spawnSync(process.execPath,[cli,...(path?[path]:[])],{encoding:'utf8'});
  assert.equal(result.status,exit);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,JSON.stringify(report)+'\n');
}
function withInventory(input,check){
  const dir=mkdtempSync(join(tmpdir(),'synthetic-policy-'));
  try{
    const path=join(dir,'private-inventory.json');
    writeFileSync(path,typeof input==='string'?input:JSON.stringify(input));
    check(path);
  }finally{rmSync(dir,{recursive:true,force:true});}
}

test('complete synthetic guidance passes without printing its address or body',()=>{
  expect(example('ready.json'),0,{
    policies:[{file:'SECURITY.md',contentSaved:true,contact:true,versionGuidance:true}],findings:[],
  });
});
test('short template reports each placeholder and missing guidance by code only',()=>{
  const file='docs/SECURITY.md';
  const flags=['POLICY_TOO_SHORT','CONTACT_ROUTE_MISSING','VERSION_GUIDANCE_MISSING','PLACEHOLDER_TODO',
    'PLACEHOLDER_PROMPT','PLACEHOLDER_TEMPLATE','PLACEHOLDER_EXAMPLE_CONTACT'];
  expect(example('not-ready.json'),1,{
    policies:[{file,contentSaved:true,contact:false,versionGuidance:false}],
    findings:flags.map(code=>({code,file})),
  });
});
test('missing policies, unsaved text and empty saved text are distinguishable',()=>{
  withInventory({files:['README.md','nested/SECURITY.md']},path=>expect(path,1,{
    policies:[],findings:[{code:'SECURITY_POLICY_MISSING'}],
  }));
  withInventory({files:['SECURITY.md','.github/SECURITY.md'],policies:{'.github/SECURITY.md':' \n'}},path=>expect(path,1,{
    policies:[
      {file:'.github/SECURITY.md',contentSaved:true,contact:false,versionGuidance:false},
      {file:'SECURITY.md',contentSaved:false},
    ],
    findings:[
      ...['POLICY_EMPTY','CONTACT_ROUTE_MISSING','VERSION_GUIDANCE_MISSING'].map(code=>({code,file:'.github/SECURITY.md'})),
      {code:'POLICY_CONTENT_NOT_SAVED',file:'SECURITY.md'},
    ],
  }));
});
test('recognizes a synthetic HTTPS contact and supported-version table without following its link',()=>{
  const content=[
    '# Policy',
    'Report a concern privately: https://reporter.invalid/intake',
    'See this synthetic guidance before preparing your report (do not submit to the demonstration destination).',
    '',
    '| Version | Supported |','| --- | --- |','| 2.x | Yes |',
  ].join('\n');
  withInventory({files:['.github/SECURITY.md'],policies:{'.github/SECURITY.md':content}},path=>expect(path,0,{
    policies:[{file:'.github/SECURITY.md',contentSaved:true,contact:true,versionGuidance:true}],findings:[],
  }));
});
test('unrelated links and commented contacts do not satisfy reporting guidance',()=>{
  const file='SECURITY.md';
  const content='# Policy\nhttps://info.invalid/about\n<!-- Contact: private@project.invalid -->\n'+
    '# Supported versions\nRelease 2.x is supported.\n'+
    'This synthetic explanatory paragraph is long enough to meet the documentation length threshold without giving contact details.';
  withInventory({files:[file],policies:{[file]:content}},path=>expect(path,1,{
    policies:[{file,contentSaved:true,contact:false,versionGuidance:true}],
    findings:[{code:'CONTACT_ROUTE_MISSING',file}],
  }));
});
test('invalid inventories never echo passed names or text',()=>{
  const report={policies:[],findings:[{code:'INVALID_INVENTORY'}]};
  for(const bad of ['{',{files:['../SECURITY.md']},{files:['README.md'],policies:{'SECURITY.md':'not an inventory member'}},
    ' '.repeat(1024*1024+1)]){
    withInventory(bad,path=>expect(path,2,report));
  }
  expect(undefined,2,report);
});

test('recognizes a route on reporting headings but not an unrelated sibling heading',()=>{
  const file='SECURITY.md';
  const versions='\n## Supported versions\nRelease 2.x receives fixes. Release 1.x is unsupported.\n'+
    'This synthetic supporting text records the expected readiness guidance for a sample project test.';
  for(const heading of [
    '## Contact security@project.invalid',
    '## Report privately via [intake](https://reporter.invalid/intake)',
    '## Report privately\n### Intake https://reporter.invalid/intake',
  ]){
    withInventory({files:[file],policies:{[file]:heading+versions}},path=>expect(path,0,{
      policies:[{file,contentSaved:true,contact:true,versionGuidance:true}],findings:[],
    }));
  }
  withInventory({files:[file],policies:{[file]:'## Contact\n## About https://project.invalid/info'+versions}},
    path=>expect(path,1,{
      policies:[{file,contentSaved:true,contact:false,versionGuidance:true}],
      findings:[{code:'CONTACT_ROUTE_MISSING',file}],
    }));
});
