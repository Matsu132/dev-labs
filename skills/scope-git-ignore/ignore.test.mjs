import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {devNull,tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('Git distinguishes ignored output, its exception, and tracked files', () => {
  const root=mkdtempSync(path.join(tmpdir(),'toy-git-ignore-'));
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GIT_')));
  Object.assign(env,{GIT_CONFIG_GLOBAL:devNull,GIT_CONFIG_NOSYSTEM:'1'});
  const git=(expected,...args)=>{
    const result=spawnSync('git',['-c','core.excludesFile='+devNull,'-C',root,...args],{
      env,encoding:'utf8',timeout:5000,
    });
    assert.ifError(result.error);
    assert.equal(result.status,expected,result.stderr);
    return result.stdout.trim();
  };
  try{
    git(0,'init','--quiet','--template=');
    mkdirSync(path.join(root,'outputs'));
    for(const name of ['generated','example','previous']) writeFileSync(path.join(root,'outputs',name+'.txt'),name+'\n');
    git(0,'add','--','outputs/previous.txt');
    writeFileSync(path.join(root,'.gitignore'),'/outputs/*\n!/outputs/example.txt\n');

    assert.match(git(0,'check-ignore','-v','--','outputs/generated.txt'),/\.gitignore:1:\/outputs\/\*/u);
    git(1,'check-ignore','-q','--','outputs/example.txt');
    git(1,'check-ignore','-q','--','outputs/previous.txt');
    git(0,'check-ignore','--no-index','-q','--','outputs/previous.txt');
    assert.equal(git(0,'ls-files','--','outputs/previous.txt'),'outputs/previous.txt');
    assert.equal(readFileSync(path.join(root,'outputs/previous.txt'),'utf8'),'previous\n');
  }finally{
    rmSync(root,{recursive:true});
  }
});
