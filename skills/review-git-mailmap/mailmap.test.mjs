import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {devNull,tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('Git groups one synthetic alias without changing stored author fields or commits', () => {
  const root=mkdtempSync(path.join(tmpdir(),'toy-mailmap-'));
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GIT_')));
  Object.assign(env,{GIT_CONFIG_GLOBAL:devNull,GIT_CONFIG_NOSYSTEM:'1'});
  const git=(...args)=>execFileSync('git',['-c','core.hooksPath='+path.join(root,'empty-hooks'),'-c','commit.gpgsign=false','-C',root,...args],{env,encoding:'utf8',timeout:5000}).trim();
  const author='Toy Author <toy-author@example.invalid>';
  const alias='T. Author <toy-alias@example.invalid>';
  const other='Other Toy <other@example.invalid>';
  try{
    git('init','--quiet','--template=');
    for(const name of [alias,author,other]){
      git('-c','user.name=Toy Maintainer','-c','user.email=toy@example.invalid','commit','--quiet','--allow-empty','--author='+name,'-m','Synthetic label update');
    }
    const originalIds=git('log','--format=%H');
    const originalAuthors=git('log','--format=%an <%ae>');
    assert.deepEqual(originalAuthors.split(/\r?\n/u),[other,author,alias]);
    writeFileSync(path.join(root,'.mailmap'),`${author} ${alias}\n`);

    assert.equal(git('check-mailmap',alias),author);
    assert.equal(git('check-mailmap',other),other);
    assert.deepEqual(git('log','--format=%aN <%aE>').split(/\r?\n/u),[other,author,author]);
    assert.equal(git('log','--format=%an <%ae>'),originalAuthors);
    assert.equal(git('log','--format=%H'),originalIds);
  }finally{
    rmSync(root,{recursive:true});
  }
});
