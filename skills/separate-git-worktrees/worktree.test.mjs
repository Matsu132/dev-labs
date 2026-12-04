import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdtempSync,rmSync,unlinkSync,writeFileSync} from 'node:fs';
import {devNull,tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('two branch worktrees isolate untracked work and only the clean one is removed', () => {
  const home=mkdtempSync(path.join(tmpdir(),'toy-worktrees-'));
  const repo=path.join(home,'seed');
  const preview=path.join(home,'preview-wording');
  const print=path.join(home,'print-layout');
  const note=path.join(preview,'toy-scratch.txt');
  const env={...process.env,GIT_CONFIG_GLOBAL:devNull,GIT_CONFIG_SYSTEM:devNull,GIT_CONFIG_NOSYSTEM:'1'};
  for(const key of Object.keys(env)){
    if(key.startsWith('GIT_')&&!['GIT_CONFIG_GLOBAL','GIT_CONFIG_SYSTEM','GIT_CONFIG_NOSYSTEM'].includes(key)) delete env[key];
  }
  const git=(cwd,...args)=>execFileSync('git',['-c','core.hooksPath='+path.join(home,'empty-hooks'),'-c','commit.gpgsign=false','-C',cwd,...args],{env,encoding:'utf8',timeout:5000});
  try{
    git(home,'init','--quiet','--template=','-b','main',repo);
    writeFileSync(path.join(repo,'label.txt'),'Demo\n');
    git(repo,'add','label.txt');
    git(repo,'-c','user.name=Toy Author','-c','user.email=toy@example.invalid','commit','--quiet','-m','Toy baseline');
    git(repo,'worktree','add','--quiet','-b','toy-preview',preview,'HEAD');
    git(repo,'worktree','add','--quiet','-b','toy-print',print,'HEAD');
    assert.equal(git(preview,'branch','--show-current').trim(),'toy-preview');
    assert.equal(git(print,'branch','--show-current').trim(),'toy-print');

    writeFileSync(note,'Synthetic note, deliberately untracked.\n');
    assert.equal(git(preview,'status','--short','--untracked-files=all').trim(),'?? toy-scratch.txt');
    assert.equal(git(print,'status','--short','--untracked-files=all').trim(),'');
    assert.equal(existsSync(path.join(print,'toy-scratch.txt')),false);

    git(repo,'worktree','remove',print);
    const remaining=git(repo,'worktree','list','--porcelain');
    assert.match(remaining,/^branch refs\/heads\/toy-preview$/mu);
    assert.doesNotMatch(remaining,/^branch refs\/heads\/toy-print$/mu);
    assert.equal(git(repo,'branch','--list','toy-print').trim(),'toy-print');
    assert.equal(existsSync(note),true);

    unlinkSync(note);
    git(repo,'worktree','remove',preview);
  }finally{
    // Remove only the temporary directory created by this test, never a user's worktree.
    rmSync(home,{recursive:true});
  }
});
