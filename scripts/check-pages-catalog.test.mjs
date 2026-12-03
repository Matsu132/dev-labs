import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const cli=fileURLToPath(new URL('./check-pages-catalog.mjs',import.meta.url));
const pkg='packages/sample-tool/README.md';
const skill='skills/sample-skill/SKILL.md';
const unlisted='skills/unlisted-skill/SKILL.md';
const orphan='packages/missing-tool/README.md';
const url=target=>'https://github.com/Matsu132/dev-labs/blob/main/'+target;
const article=href=>`<article class="card"><h3><a href="${href}">Entry</a></h3></article>`;
const catalog=(packages,skills,extra='')=>`
 <section id="start">${extra}</section>
 <section class="section" id="packages">${packages}</section>
 <section id='skills'>${skills}</section>`;

function check(html,modify=()=>{}){
 const tmp=mkdtempSync(join(tmpdir(),'pages-catalog-test-'));
 const repo=join(tmp,'repo');
 const snapshot=join(tmp,'catalog.html');
 try{
  const put=(target,contents='example')=>{
   const path=join(repo,target);
   mkdirSync(dirname(path),{recursive:true});
   writeFileSync(path,contents);
  };
  put('README.md',`# Example\n- [Sample tool](${pkg}) notes\n`);
  put('skills/README.md','- [Sample skill](sample-skill/SKILL.md): notes\n');
  put(pkg);
  put(skill);
  put(unlisted);
  modify({put,repo,tmp});
  writeFileSync(snapshot,html);
  const result=spawnSync(process.execPath,[cli,repo,snapshot],{encoding:'utf8',timeout:10000});
  assert.ifError(result.error);
  assert.equal(result.stderr,'');
  assert.equal(result.signal,null);
  assert(!result.stdout.includes(tmp),'output must not include absolute input paths');
  return {status:result.status,...JSON.parse(result.stdout)};
 }finally{rmSync(tmp,{recursive:true,force:true});}
}

test('matches explicitly listed local files, ignoring deliberate links in starter examples and comments',()=>{
 const full=catalog(article(url(pkg))+`<!-- ${article(url(orphan))} -->`,article(url(skill)),article(url(pkg)));
 assert.deepEqual(check(full),{status:0,findings:[]});
});

test('detects missing and duplicate cards without treating repeated starter links as duplicates',()=>{
 assert.deepEqual(check(catalog(article(url(pkg))+article(url(pkg)),'')),{status:1,findings:[
  {code:'DUPLICATE_CARD',card:1,target:pkg},{code:'MISSING_CARD',target:skill},
 ]});
});

test('distinguishes an orphan card and a real but ineligible target',()=>{
 assert.deepEqual(check(catalog(article(url(pkg))+article(url(orphan)),article(url(skill))+article(url(unlisted)))),{status:1,findings:[
  {code:'ORPHAN_CARD',card:1,target:orphan},{code:'NOT_PUBLICLY_LISTED',card:3,target:unlisted},
 ]});
});

test('rejects a foreign URL, wrong section, and missing sections without checking network',()=>{
 assert.deepEqual(check(catalog(article('https://example.invalid/'+pkg),article(url(pkg)))),{status:1,findings:[
  {code:'INVALID_CARD_TARGET',card:0},{code:'INVALID_CARD_TARGET',card:1},
  {code:'MISSING_CARD',target:pkg},{code:'MISSING_CARD',target:skill},
 ]});
 assert.deepEqual(check('<section id="packages"></section>'),{status:2,findings:[{code:'INVALID_CATALOG'}]});
});

test('does not grant eligibility from a commented or fenced README example',()=>{
 const result=check(catalog(article(url(pkg)),article(url(skill))+article(url(unlisted))),({put})=>{
  put('skills/README.md',[
   '- [Sample skill](sample-skill/SKILL.md): notes',
   '<!--',
   '- [Example](unlisted-skill/SKILL.md)',
   '-->',
   '~~~md',
   '- [Example](unlisted-skill/SKILL.md)',
   '~~~',
  ].join('\n'));
 });
 assert.deepEqual(result,{status:1,findings:[{code:'NOT_PUBLICLY_LISTED',card:2,target:unlisted}]});
});

test('rejects symlink targets instead of treating them as local documentation',()=>{
 const result=check(catalog(article(url(pkg)),article(url(skill))),({repo,tmp})=>{
  rmSync(join(repo,pkg));
  const external=join(tmp,'other.md');
  writeFileSync(external,'synthetic');
  symlinkSync(external,join(repo,pkg));
 });
 assert.deepEqual(result,{status:1,findings:[
  {code:'ORPHAN_CARD',card:0,target:pkg},{code:'MISSING_REPOSITORY_TARGET',target:pkg},
 ]});
});
