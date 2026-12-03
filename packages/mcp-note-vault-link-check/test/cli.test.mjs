import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const cli=fileURLToPath(new URL('../bin/check.mjs',import.meta.url));
const fixture=fileURLToPath(new URL('../examples/vault',import.meta.url));

function expect(args,exit,report){
  const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  assert.equal(result.status,exit,result.stderr);
  assert.equal(result.stderr,'');
  assert.equal(result.stdout,JSON.stringify(report)+'\n');
}
function withVault(run){
  const base=mkdtempSync(join(tmpdir(),'note-vault-'));
  const vault=join(base,'vault');
  mkdirSync(vault);
  try{run(vault,base);}finally{rmSync(base,{recursive:true,force:true});}
}

test('fixture reports broken links, same-name ambiguity, and isolated directions',()=>{
  const findings=[
    {code:'AMBIGUOUS_WIKILINK',note:0,line:2},
    {code:'MISSING_WIKILINK_TARGET',note:0,line:2},
    {code:'MISSING_MARKDOWN_TARGET',note:0,line:3},
    {code:'NO_INBOUND_LINKS',note:1},
    {code:'NO_OUTBOUND_LINKS',note:1},
    {code:'NO_OUTBOUND_LINKS',note:3},
  ];
  expect([fixture],1,{noteCount:4,findings});
  expect(['--show-relative-paths',fixture],1,{noteCount:4,findings,notes:[
    {index:0,path:'Home.md'},{index:1,path:'Lonely.md'},{index:2,path:'a/Guide.md'},{index:3,path:'b/Guide.md'},
  ]});
});

test('clean subfolder links pass and external URLs or fenced examples are not opened or counted',()=>{
  withVault(vault=>{
    mkdirSync(join(vault,'sub'));
    writeFileSync(join(vault,'Home.md'),
      '[[sub/Readme|a note]]\n[external](https://example.invalid/not-local.md)\n```\n[[fenced-away]]\n```\n');
    writeFileSync(join(vault,'sub','Readme.md'),'[return](../Home.md#title)\n`[[inline-away]]`\n');
    expect([vault],0,{noteCount:2,findings:[]});
  });
});

test('ignores symlink entries and rejects a symlink passed as the root',()=>{
  withVault((vault,base)=>{
    mkdirSync(join(base,'other'));
    writeFileSync(join(base,'other','Private.md'),'unrelated external text\n');
    writeFileSync(join(vault,'Home.md'),'[[Alias]]\n');
    symlinkSync(join(base,'other','Private.md'),join(vault,'Alias.md'));
    symlinkSync(join(base,'other'),join(vault,'other-dir'));
    symlinkSync(vault,join(base,'vault-alias'));
    expect([vault],1,{noteCount:1,findings:[
      {code:'MISSING_WIKILINK_TARGET',note:0,line:1},
      {code:'NO_INBOUND_LINKS',note:0},
      {code:'NO_OUTBOUND_LINKS',note:0},
    ]});
    expect([join(base,'vault-alias')],2,{findings:[{code:'INVALID_VAULT'}]});
  });
});

test('oversized fixture fails without printing the note, name, or root',()=>{
  withVault(vault=>{
    writeFileSync(join(vault,'Private.md'),' '.repeat(256*1024+1));
    expect([vault],2,{findings:[{code:'INVALID_VAULT'}]});
  });
});

test('path dictionary omits nonportable names and links outside the fixture never resolve',()=>{
  withVault((vault,base)=>{
    writeFileSync(join(base,'neighbor.md'),'not part of the scan');
    writeFileSync(join(vault,'secret[quote].md'),'[outside](../neighbor.md)\n');
    expect(['--show-relative-paths',vault],1,{noteCount:1,findings:[
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:1},
      {code:'NO_INBOUND_LINKS',note:0},
      {code:'NO_OUTBOUND_LINKS',note:0},
    ],notes:[{index:0}]});
  });
});

test('ignores escaped openers and checks the extension after decoding',()=>{
  withVault(vault=>{
    writeFileSync(join(vault,'A.md'),[
      '\\[example](Missing.md)',
      '\\[[Missing]]',
      '\\\\[encoded](B%2Emd)',
      '[missing](Absent%2emd)',
    ].join('\n')+'\n');
    writeFileSync(join(vault,'B.md'),'[return](A.md)\n');
    expect([vault],1,{noteCount:2,findings:[
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:4},
    ]});
  });
});

test('keeps links between escaped backticks while masking genuine same-line code spans',()=>{
  withVault(vault=>{
    writeFileSync(join(vault,'A.md'),["\\`[visible](Missing.md)\\`","`[hidden](NotCounted.md)`","``marker ` [hidden](NotCounted.md)`` [outside](Else.md)","`[inside](NotCounted.md)\\` [after](After.md)","`[unmatched](Last.md)"].join('\n')+'\n');
    expect([vault],1,{noteCount:1,findings:[
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:1},
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:3},
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:4},
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:5},
      {code:'NO_INBOUND_LINKS',note:0},
      {code:'NO_OUTBOUND_LINKS',note:0},
    ]});
  });
});

test('distinguishes an escaped exclamation from an image marker',()=>{
  withVault(vault=>{
    writeFileSync(join(vault,'A.md'),["\\![missing](Missing.md)","![ignored](Image.md)","\\\\![also ignored](ImageTwo.md)","\\![visible](B.md)"].join('\n')+'\n');
    writeFileSync(join(vault,'B.md'),'[return](A.md)\n');
    expect([vault],1,{noteCount:2,findings:[
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:1},
    ]});
  });
});

test('rejects backtick info strings containing backticks, but keeps valid fences',()=>{
  withVault(vault=>{
    writeFileSync(join(vault,'A.md'),["```example```","[active after inline span](Missing.md)","```notes","[hidden in backtick fence](Hidden.md)","```","~~~notes`annotation`","[hidden in tilde fence](HiddenToo.md)","~~~","[active after both fences](AlsoMissing.md)"].join('\n')+'\n');
    expect([vault],1,{noteCount:1,findings:[
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:2},
      {code:'MISSING_MARKDOWN_TARGET',note:0,line:9},
      {code:'NO_INBOUND_LINKS',note:0},
      {code:'NO_OUTBOUND_LINKS',note:0},
    ]});
  });
});
