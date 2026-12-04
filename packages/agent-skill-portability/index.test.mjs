import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const base='---\nname: example\n';
function run(skill,script) {
 const dir=mkdtempSync(join(tmpdir(),'skill-port-'));
 try {
   writeFileSync(join(dir,'SKILL.md'),skill);
   mkdirSync(join(dir,'scripts'));
   writeFileSync(join(dir,'scripts/example'),script);
   const r=spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),dir],{encoding:'utf8'});
   assert.equal(r.stderr,'');
   return [r.status,JSON.parse(r.stdout)];
 } finally {rmSync(dir,{recursive:true,force:true});}
}
test('portable syntax and interpreter',()=>assert.deepEqual(run(base+'---\nReview the examples.','#!/usr/bin/env -S python3 -I\n'),[0,{classification:'portable',findings:[]}]));
test('codes do not expose instruction or interpreter text',()=>{
 const markdown=base+'allowed-tools: example\n---\nUse '+ '\${CLAUDE_PLUGIN_ROOT}'+' with /config and PreToolUse.';
 assert.deepEqual(run(markdown,'#!/bin/inert-example\n'),[1,{classification:'host-specific',findings:[
   {code:'HOST_EXTENSION',classification:'host-specific',field:'allowed-tools',line:3},
   {code:'HOST_VARIABLE',classification:'host-specific',line:5},
   {code:'HOST_COMMAND',classification:'host-specific',line:5},
   {code:'HOST_HOOK',classification:'host-specific',line:5},
   {code:'SCRIPT_RUNTIME_UNKNOWN',classification:'unknown',path:'scripts/example'},
 ]}]);
});
test('unknown interpreter does not claim host binding',()=>assert.equal(run(base+'---\n','#!/bin/inert-example\n')[1].classification,'unknown'));
test('oversized first line returns fixed error',()=>assert.deepEqual(run(base+'---\n','x'.repeat(1025)),[2,{code:'INVALID_SKILL_INPUT'}]));

test('metadata values are checked like body text without leaking matched words',()=>{
 const skill = base+'description: '+ '\${CLAUDE_PLUGIN_ROOT}'+' contains an inert PreToolUse label.\n# /config\nmetadata: |\n  /permissions\n---\nNeutral body.';
 assert.deepEqual(run(skill,'#!/bin/sh\n'),[1,{classification:'host-specific',findings:[
   {code:'HOST_VARIABLE',classification:'host-specific',line:3},
   {code:'HOST_HOOK',classification:'host-specific',line:3},
   {code:'HOST_COMMAND',classification:'host-specific',line:6},
 ]}]);
});

test('ordinary directory suffixes do not dereference a final root link',()=>{
 const dir=mkdtempSync(join(tmpdir(),'skill-port-root-'));
 try {
   const skill=join(dir,'skill');
   mkdirSync(skill);
   writeFileSync(join(skill,'SKILL.md'),base+'---\nNeutral body.');
   const alias=join(dir,'alias');
   symlinkSync('skill',alias,'dir');
   const call=path=>spawnSync(process.execPath,[fileURLToPath(new URL('./index.mjs',import.meta.url)),path],{encoding:'utf8'});
   for(const suffix of ['', '/', '/./', '//.', '/.//.', '//././/']) {
     const result=call(skill+suffix);
     assert.equal(result.status,0);
     assert.equal(result.stderr,'');
     assert.deepEqual(JSON.parse(result.stdout),{classification:'portable',findings:[]});
   }
   for(const suffix of ['', '/', '//', '/./']) {
     const result=call(alias+suffix);
     assert.equal(result.status,2);
     assert.equal(result.stderr,'');
     assert.deepEqual(JSON.parse(result.stdout),{code:'INVALID_SKILL_INPUT'});
   }
 } finally {rmSync(dir,{recursive:true,force:true});}
});

test('key-like labels in literal and folded frontmatter values are scanned as text',()=>{
 const markdown=base+'description: |\n  PreToolUse: Synthetic label.\n\n'+
   'metadata: >- # folded fixture\n  PostToolUse: Synthetic continuation.\n'+
   'UserPromptSubmit: Plain field value.\n---\nNeutral body.';
 assert.deepEqual(run(markdown,'#!/bin/sh\n'),[1,{classification:'host-specific',findings:[
   {code:'HOST_HOOK',classification:'host-specific',line:4},
   {code:'HOST_HOOK',classification:'host-specific',line:7},
 ]}]);
});
