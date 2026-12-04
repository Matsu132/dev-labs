import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const cli=fileURLToPath(new URL('../dist/cli.mjs',import.meta.url));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
async function fixture(t,value,args=[]){
  const dir=await mkdtemp(join(tmpdir(),'llms-txt-check-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const filename=join(dir,'PrivateFixture.txt');
  await writeFile(filename,value);
  return run(...args,filename);
}
const codes=result=>JSON.parse(result.stdout).findings.map(x=>x.code);

test('strict profile accepts synthetic valid file',()=>{
  const result=run('--strict',fileURLToPath(new URL('../examples/llms.txt',import.meta.url)));
  assert.equal(result.status,0);
  assert.deepEqual(codes(result),[]);
});

test('v2.1 accepts BOM, relative links, H3 preamble, section prose, and fenced preamble',async t=>{
  const result=await fixture(t,'\uFEFF# Docs\r\n> Summary\r\nBase URL: https://docs.example.invalid/base\r\n### Detail\r\n~~~txt\r\n# Literal not a heading\r\n~~~\r\n## Learn\r\nShort summary.\r\nStill the same paragraph.\r\n\r\n- [Read](<read(1).md>): local note\r\n');
  assert.equal(result.status,0);
  assert.deepEqual(codes(result),[]);
});

test('strict reports all issue policy failures and never echoes content',async t=>{
  const result=await fixture(t,'PrivateProse\n# Docs\n# Second\n### Heading\n## Optional\nPrivateSectionProse\n- PrivateInvalid\n- [Label](path.md): PrivateNote\n- [Again](path.md)\n## Optional\n## PrivateSectionTitle\n',['--strict']);
  assert.equal(result.status,1);
  assert.equal(result.stderr,'');
  assert.doesNotMatch(result.stdout,/Private|path.md/u);
  assert.deepEqual(codes(result),['CONTENT_BEFORE_H1','MULTIPLE_H1','UNSUPPORTED_HEADING','NON_LIST_CONTENT','INVALID_LINK_ITEM','RELATIVE_LINK','RELATIVE_LINK','DUPLICATE_LINK','DUPLICATE_OPTIONAL','OPTIONAL_NOT_LAST']);
  assert.deepEqual(JSON.parse(result.stdout).findings.at(-1),{code:'OPTIONAL_NOT_LAST',line:11,section:3});
});

test('checks missing and empty titles, invalid base, URLs and prose after a list',async t=>{
  assert.deepEqual(codes(await fixture(t,'## No title\n')),['MISSING_H1','CONTENT_BEFORE_H1']);
  assert.deepEqual(codes(await fixture(t,'#\n')),['MISSING_H1','EMPTY_H1']);
  assert.deepEqual(codes(await fixture(t,'# Title\nBase URL: relative\n## Intro\n- [L](file:///tmp/x)\nText after list\n')),['INVALID_BASE_URL','INVALID_LINK_URL','NON_LIST_CONTENT']);
  assert.deepEqual(codes(await fixture(t,'# Title\nBase URL: https://example.invalid/a\n## Intro\n- [L](x)\n- [L](https://example.invalid/a/x)\n')),['DUPLICATE_LINK']);
});

test('invalid UTF-8, size, line count and extra CLI args are redacted',async t=>{
  for(const value of [Buffer.from([255]),Buffer.alloc(256*1024+1,32),'\n'.repeat(5001)]){
    const result=await fixture(t,value);
    assert.equal(result.status,2);
    assert.deepEqual(codes(result),['INVALID_INPUT']);
    assert.equal(result.stderr,'');
  }
  assert.deepEqual(codes(run('--unknown','unknown.txt')),['INVALID_INPUT']);
});

for(const args of [[],['--strict']]){
  test('rejects nested list items without treating sibling indentation as nested ('+(args[0]??'default')+')',async t=>{
    const result=await fixture(t,[
      '# Docs',
      '## Lists',
      '- [Parent](https://example.invalid/a)',
      '  - [Child](https://example.invalid/c)',
      '  - [Still nested](https://example.invalid/d)',
      '- [Sibling](https://example.invalid/c)',
      '## Ordered',
      '  10. [Ordered](https://example.invalid/e)',
      '   11. [Indented sibling](https://example.invalid/f)',
      '       - [Nested after padding](https://example.invalid/g)',
      '## Fresh section',
      '   - [Fresh indented item](https://example.invalid/h)',
    ].join('\n'),args);
    assert.equal(result.status,1);
    assert.equal(result.stderr,'');
    assert.doesNotMatch(result.stdout,/example\.invalid|Child/u);
    assert.deepEqual(JSON.parse(result.stdout).findings,[
      {code:'NESTED_LIST_ITEM',line:4,section:1},
      {code:'NESTED_LIST_ITEM',line:5,section:1},
      {code:'NESTED_LIST_ITEM',line:10,section:2},
    ]);
  });
}
