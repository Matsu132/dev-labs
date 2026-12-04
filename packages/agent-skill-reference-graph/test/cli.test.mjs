import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,symlink,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const file=relative=>fileURLToPath(new URL('../'+relative,import.meta.url));
const run=root=>spawnSync(process.execPath,[file('src/cli.mjs'),root],{encoding:'utf8'});
const data=result=>JSON.parse(result.stdout).findings;
async function skill(t,files){
  const root=await mkdtemp(join(tmpdir(),'skill-refgraph-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  for(const [name,value] of Object.entries(files)){
    const file=join(root,name);
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file,value);
  }
  return root;
}

test('direct local reference and external/anchor examples are clean',()=>{
  const r=run(file('examples/clean'));
  assert.equal(r.status,0);
  assert.deepEqual(data(r),[]);
});

test('reports depth, missing linked assets and closing cycle edges with stable locations',async t=>{
  const root=await skill(t,{
    'SKILL.md':'[start](refs/first.md)\n[root lint owns this missing target](missing-root.md)',
    'refs/first.md':'# First\nRead [another](./second.md).\n[asset](../assets/missing.txt)',
    'refs/second.md':'[return](first.md)\n[back](../SKILL.md)',
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[
    {code:'DEEP_REFERENCE',file:'refs/first.md',line:2,column:6},
    {code:'MISSING_REFERENCE',file:'refs/first.md',line:3,column:1},
    {code:'REFERENCE_CYCLE',file:'refs/second.md',line:1,column:1},
    {code:'REFERENCE_CYCLE',file:'refs/second.md',line:2,column:1},
  ]);
  assert.doesNotMatch(r.stdout,/missing-root|missing.txt/u);
  assert.equal(run(root).stdout,r.stdout);
});

test('does not flag links to Markdown already directly reachable from SKILL.md',async t=>{
  const root=await skill(t,{
    'SKILL.md':'[a](a.md)\n[b](b%20notes.md)',
    'a.md':'[b](<b notes.md> "example")',
    'b notes.md':'[entry section](#top)',
  });
  assert.equal(run(root).status,0);
});

test('ignores inline/fenced/quoted-fenced/indented code, images, and external links',async t=>{
  const root=await skill(t,{
    'SKILL.md':'[read](a.md)',
    'a.md':[
      'The '+String.fromCharCode(96)+'[sample](missing-inline.md)'+String.fromCharCode(96)+' text',
      '~~~markdown','[sample](missing-fenced.md)','~~~',
      '> '+String.fromCharCode(96).repeat(3),' > [sample](missing-quoted.md)','> '+String.fromCharCode(96).repeat(3),
      '    [sample](missing-indented.md)','[example](//example.invalid/x.md)','[example](https://example.invalid/x.md)',
      '![image](missing-image.md)',
    ].join('\n'),
  });
  const r=run(root);
  assert.equal(r.status,0);
  assert.deepEqual(data(r),[]);
});

test('does not read symlink references or targets outside fixture',async t=>{
  const outside=await skill(t,{'private/hidden.md':'[outside](visible-only-if-read.md)'});
  const root=await skill(t,{'SKILL.md':'[a](a.md)','a.md':'[link](folder/hidden.md)\n[escape](%2e%2e/else.md)\n[ambiguous](nested%2Fhidden.md)\n[absolute](/hidden.md)'});
  await symlink(join(outside,'private'),join(root,'folder'));
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),Array.from({length:4},(_,i)=>({code:'UNSAFE_REFERENCE',file:'a.md',line:i+1,column:1})));
  assert.doesNotMatch(r.stdout,/hidden|private|else/u);
});

test('visited invalid data fails closed and unused documents are never read',async t=>{
  const good=await skill(t,{'SKILL.md':'[a](a.md)','a.md':'clean','unused.md':Buffer.from([255])});
  assert.equal(run(good).status,0);
  const bad=await skill(t,{'SKILL.md':'[a](a.md)','a.md':Buffer.alloc(128*1024+1,32)});
  const r=run(bad);
  assert.equal(r.status,2);
  assert.deepEqual(data(r),[{code:'INVALID_FIXTURE'}]);
  assert.equal(r.stderr,'');
});

test('a closing quote fence with different spacing restores links inside and after its block',async t=>{
  const root=await skill(t,{
    'SKILL.md':'[reference](a.md)',
    'a.md':'> ~~~markdown\n> [ignored](old.md)\n>~~~\n> [outside fence](missing-one.md)\n[unquoted](missing-two.md)',
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[
    {code:'MISSING_REFERENCE',file:'a.md',line:4,column:3},
    {code:'MISSING_REFERENCE',file:'a.md',line:5,column:1},
  ]);
});

test('an odd number of opening-bracket escape slashes is literal, an even number is not',async t=>{
  const root=await skill(t,{
    'SKILL.md':'[a](a.md)',
    'a.md':'\\[literal](unused.md)\n\\\\[real](used.md)',
    'unused.md':'[must not be visited](missing-from-unused.md)',
    'used.md':'# Ordinary reference',
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[{code:'DEEP_REFERENCE',file:'a.md',line:2,column:3}]);
});

test('destinations decode entities and escaped punctuation once before resolution',async t=>{
  const root=await skill(t,{
    'SKILL.md':'[amp](a&amp;b.md)\n[numeric](caf&#xE9;.md)\n[punctuation](note\\(sample\\).md)\n[literal entity](raw\\&amp;entity.md)\n[external](https&colon;//example.invalid/docs.md)',
    'a&b.md':'[missing](missing-first.txt)',
    'café.md':'[missing](missing-second.txt)',
    'note(sample).md':'[missing](missing-third.txt)',
    'raw&amp;entity.md':'[missing](missing-fourth.txt)',
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),['a&b.md','café.md','note(sample).md','raw&amp;entity.md'].map(file=>
    ({code:'MISSING_REFERENCE',file,line:1,column:1})));
});

test('escaped prose backticks do not hide links while genuine code spans stay inert',async t=>{
  const tick=String.fromCharCode(96),slash=String.fromCharCode(92);
  const root=await skill(t,{
    'SKILL.md':slash+tick+'[read](a.md)'+slash+tick,
    'a.md':[
      slash+tick+tick+'[inert](never-read.md)'+tick,
      tick+'[also inert](never-read.md)'+slash+tick,
      '[found](missing.txt)',
    ].join('\n'),
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[{code:'MISSING_REFERENCE',file:'a.md',line:3,column:1}]);
});

test('inline links with empty labels still make their destination reachable',async t=>{
  const root=await skill(t,{'SKILL.md':'[](a.md)','a.md':'[](missing.txt)'});
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[{code:'MISSING_REFERENCE',file:'a.md',line:1,column:1}]);
});

test('literal escaped exclamation before an inline link is not an image',async t=>{
  const root=await skill(t,{
    'SKILL.md':'\\![read](a.md)\n![real image](unread.md)\n\\\\![image after literal slash](also-unread.md)',
    'a.md':'[ordinary missing](note.txt)',
    'unread.md':'[not visited](unread-note.txt)',
    'also-unread.md':'[not visited](another-note.txt)',
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[{code:'MISSING_REFERENCE',file:'a.md',line:1,column:1}]);
});

test('backticks in info text prevent opening a backtick fence but not a tilde fence',async t=>{
  const ticks=String.fromCharCode(96).repeat(3);
  const root=await skill(t,{
    'SKILL.md':ticks+'sample'+ticks+'\n[read](a.md)',
    'a.md':['~~~info'+ticks,'[ignored](no-one.md)','~~~',
      ticks+'text','[ignored](no-two.md)',ticks,
      '[checked](missing-note.txt)'].join('\n'),
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[{code:'MISSING_REFERENCE',file:'a.md',line:7,column:1}]);
});

test('plain and angle destinations preserve literal paired backticks, but prose code stays inert',async t=>{
  const tick=String.fromCharCode(96);
  const angle='angle'+tick+'mark'+tick+'.md',plain='plain'+tick+'mark'+tick+'.md';
  const root=await skill(t,{
    'SKILL.md':'[read](<'+angle+'>)\n[also read]('+plain+')',
    [angle]:tick+'[not read](never.md)'+tick+'\n[checked](missing.txt)',
    [plain]:'[checked](missing.txt)',
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[
    {code:'MISSING_REFERENCE',file:angle,line:2,column:1},
    {code:'MISSING_REFERENCE',file:plain,line:1,column:1},
  ]);
});

test('leaving an unclosed quoted fence reprocesses the first outer fence opener',async t=>{
  const ticks=String.fromCharCode(96).repeat(3);
  const root=await skill(t,{
    'SKILL.md':'[read](a.md)',
    'a.md':['> ~~~','> quoted example',ticks,'[inert](example.md)',ticks,'[checked](missing-note.txt)'].join('\n'),
  });
  const r=run(root);
  assert.equal(r.status,1);
  assert.deepEqual(data(r),[{code:'MISSING_REFERENCE',file:'a.md',line:6,column:1}]);
});
