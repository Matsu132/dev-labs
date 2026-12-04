import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,writeFileSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const cli=fileURLToPath(new URL('../cli.mjs',import.meta.url));
const run=(...a)=>spawnSync(process.execPath,[cli,...a],{encoding:'utf8',timeout:5000});
const fixture=(t,files)=>{
  const root=mkdtempSync(join(tmpdir(),'md-links-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const [k,v] of Object.entries(files)){const p=join(root,k);mkdirSync(dirname(p),{recursive:true});writeFileSync(p,v);}
  return root;
};
const report=(r,status)=>{
  assert.equal(r.status,status,r.stderr||r.stdout);
  assert.equal(r.stderr,'');
  assert.doesNotMatch(r.stdout,/PRIVATE|example\.invalid/u);
  return JSON.parse(r.stdout).findings;
};
const row=(code,source,line)=>({code,source,line});

test('valid English, Japanese, shared docs, duplicate slugs and encoded fragments pass',t=>{
  const root=fixture(t,{
    'README.md':'# Home\n[second](docs/Guide.md#topic-1)\n[here](#home)',
    'README.ja.md':'# ご案内\n[ここ](#%E3%81%94%E6%A1%88%E5%86%85)\n[ガイド](docs/Guide.md#%E6%A6%82%E8%A6%81)',
    'docs/Guide.md':'# Topic\n# Topic\n## 概要\n[asset](<../assets/info one.txt>)',
    'assets/info one.txt':'an inert fixture',
  });
  assert.deepEqual(report(run(root,'README.md','README.ja.md','docs/Guide.md'),0),[]);
});
test('reports missing files, wrong-case paths and anchors without values',t=>{
  const root=fixture(t,{
    'README.md':'[missing](docs/PRIVATE-MISSING.md)\n[case](docs/guide.md#topic)\n[anchor](docs/Guide.md#topic-2)\n[bad](docs/Guide.md#%ZZ)',
    'docs/Guide.md':'# Topic\n# Topic',
  });
  assert.deepEqual(report(run(root,'README.md'),1),[
    row('LINK_MISSING',0,1),row('LINK_CASE',0,2),row('ANCHOR_MISSING',0,3),row('LINK_ENCODING',0,4),
  ]);
});
test('fences, inline code, external URLs and unsupported forms are not inspected',t=>{
  const root=fixture(t,{'README.md':[
    '~~~text','[literal](PRIVATE-inside.md)','~~~',
    '\x60\x60\x60sample\x60\x60\x60',
    '\x60[literal](PRIVATE-inline.md)\x60',
    '[external](https://example.invalid/PRIVATE)',
    '[site path](/docs/not-local.md)','[reference][id]',
    '[escaped](PRIVATE-local.md)',
  ].join('\n')});
  assert.deepEqual(report(run(root,'README.md'),1),[row('LINK_MISSING',0,9)]);
});
test('refuses outside and symlink targets, including intermediate directories',t=>{
  const root=fixture(t,{'README.md':'[outside](../PRIVATE.md)\n[symlink](Alias.md)\n[symlink-dir](Linked/Target.md)',
    'docs/Target.md':'# Target'});
  symlinkSync(join(root,'docs/Target.md'),join(root,'Alias.md'),'file');
  symlinkSync(join(root,'docs'),join(root,'Linked'),'dir');
  assert.deepEqual(report(run(root,'README.md'),1),[
    row('LINK_OUTSIDE_OR_INVALID',0,1),row('LINK_SYMLINK',0,2),row('LINK_SYMLINK',0,3),
  ]);
});
test('bounds input and restricts sources to the supported root locations',t=>{
  const root=fixture(t,{'README.md':' '.repeat(262145),'other.md':'# Other'});
  assert.deepEqual(report(run(root,'README.md'),1),[{code:'WORK_LIMIT',source:0}]);
  const invalid=run(root,'other.md');
  assert.equal(invalid.status,2);
  assert.equal(invalid.stderr,'{"code":"INPUT_ARGUMENTS"}\n');
});

test('ordinary inline syntax and images with empty alternative text are checked',t=>{
  const root=fixture(t,{
    'README.md':'Notes [draft] use [start](docs/Guide.md#setup). ![](assets/icon.png)\n'+
      'Next [guide](docs/Guide.md) and ![](assets/PRIVATE-missing.png).\n'+
      'Unlinked [aside] does not prevent [the next link](docs/Guide.md#setup).',
    'docs/Guide.md':'# Setup',
    'assets/icon.png':'inert asset',
  });
  assert.deepEqual(report(run(root,'README.md'),1),[row('LINK_MISSING',0,2)]);
});

test('checks outer destinations of linked images and balanced bracket labels',t=>{
  const root=fixture(t,{
    'README.md':'[![icon](assets/icon.png)](docs/PRIVATE-missing.md)\n'+
      '[guide [draft]](docs/Guide.md#PRIVATE-missing)\n'+
      '[![badge](assets/PRIVATE-missing.png)](docs/Guide.md#setup)\n'+
      '[guide [current]](docs/Guide.md#setup)',
    'docs/Guide.md':'# Setup',
    'assets/icon.png':'inert asset',
  });
  assert.deepEqual(report(run(root,'README.md'),1),[
    row('LINK_MISSING',0,1),row('ANCHOR_MISSING',0,2),row('LINK_MISSING',0,3),
  ]);
});
test('plain and angle-bracket destinations permit surrounding whitespace',t=>{
  const root=fixture(t,{
    'README.md':'[missing]( docs/PRIVATE-missing.md )\n'+
      '[bad anchor](\tdocs/Guide.md#PRIVATE-missing \t)\n'+
      '[valid]( docs/Guide.md#setup )\n'+
      '[angle file]( <docs/Guide file.md> )',
    'docs/Guide.md':'# Setup',
    'docs/Guide file.md':'# Notes',
  });
  assert.deepEqual(report(run(root,'README.md'),1),[
    row('LINK_MISSING',0,1),row('ANCHOR_MISSING',0,2),
  ]);
});

test('escaped literal backticks leave links visible without changing real code spans',t=>{
  const root=fixture(t,{
    'README.md':["\\`[visible](PRIVATE-one.md)\\`","`[masked](PRIVATE-masked.md)\\` [visible](PRIVATE-two.md)","prefix \\``[masked](PRIVATE-masked.md)` [visible](PRIVATE-three.md)","[![icon](assets/icon.png)](docs/Guide.md#setup) ` [unmatched](PRIVATE-four.md)"].join('\n'),
    'docs/Guide.md':'# Setup',
    'assets/icon.png':'inert icon',
  });
  assert.deepEqual(report(run(root,'README.md'),1),[1,2,3,4].map(line=>row('LINK_MISSING',0,line)));
});

test('unescapes ordinary Markdown punctuation and character references before local lookup',t=>{
  const root=fixture(t,{
    'README.md':["[plain](docs/some\\_file.md)","[angle](<docs/with\\+plus.md>)","[closing punctuation](docs/page\\).md)","[ampersand](docs/Tea&amp;Cake.md)","[numeric](docs/Tea&#x26;Cake.md)","[encoded protocol](https&#58;//example.invalid/ignored)","[missing](docs/some\\_missing.md)"].join('\n'),
    'docs/some_file.md':'# Guide',
    'docs/with+plus.md':'# Notes',
    'docs/page).md':'# Punctuation',
    'docs/Tea&Cake.md':'# Tea and cake',
  });
  assert.deepEqual(report(run(root,'README.md'),1),[row('LINK_MISSING',0,7)]);
});

test('literal destination backticks do not change their paths or hide prose links',t=>{
  const root=fixture(t,{
    'README.md':["[angle file](<docs/a`b`c.txt>)","[plain file](docs/a`b.txt) [other](docs/PRIVATE-missing.md) `","`[code](docs/PRIVATE-masked.md)` [after](docs/Guide.md#setup)","[with `literal [inside]` label](docs/Guide.md#setup)"].join('\n'),
    'docs/a\x60b\x60c.txt':'a local example',
    'docs/a\x60b.txt':'a second example',
    'docs/Guide.md':'# Setup',
  });
  assert.deepEqual(report(run(root,'README.md'),1),[row('LINK_MISSING',0,2)]);
});

test('malformed angle destination text does not hide later inline links',t=>{
  const root=fixture(t,{
    'README.md':["[draft](<unfinished) [visible](docs/PRIVATE-missing.md)","[aside](<notes> and [section](docs/Guide.md#PRIVATE-missing)","[angle](<docs/Guide file.md>) [section](docs/Guide.md#setup)"].join('\n'),
    'docs/Guide.md':'# Setup',
    'docs/Guide file.md':'# Notes',
  });
  assert.deepEqual(report(run(root,'README.md'),1),[
    row('LINK_MISSING',0,1),row('ANCHOR_MISSING',0,2),
  ]);
});
