import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {devNull,tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('Git reports effective line ending policy without changing the three fixtures', () => {
  const root=mkdtempSync(path.join(tmpdir(),'toy-git-attributes-'));
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>!key.startsWith('GIT_')));
  Object.assign(env,{GIT_CONFIG_GLOBAL:devNull,GIT_CONFIG_NOSYSTEM:'1',GIT_ATTR_NOSYSTEM:'1'});
  const git=(...args)=>execFileSync('git',['-c','core.attributesFile='+devNull,'-C',root,...args],{
    env,encoding:'utf8',timeout:5000,
  });
  try{
    git('init','--quiet','--template=');
    writeFileSync(path.join(root,'.gitattributes'),'*.sh text eol=lf\n*.legacy text eol=crlf\n*.bin -text\n');
    const rows=[
      ['scripts/print.sh',Buffer.from("printf 'Demo\\n'\n"),'set','lf'],
      ['reader/title.legacy',Buffer.from('Demo\r\n'),'set','crlf'],
      ['samples/pixel.bin',Buffer.from([0,13,10,255]),'unset','unspecified'],
    ];
    for(const [name,bytes] of rows){
      const target=path.join(root,name);
      mkdirSync(path.dirname(target));
      writeFileSync(target,bytes);
    }
    const paths=rows.map(([name])=>name);
    const actual=git('check-attr','text','eol','--',...paths).trimEnd().split(/\r?\n/u);
    assert.deepEqual(actual,rows.flatMap(([name,,text,eol])=>[`${name}: text: ${text}`,`${name}: eol: ${eol}`]));
    for(const [name,bytes] of rows) assert.deepEqual(readFileSync(path.join(root,name)),bytes);
  }finally{
    rmSync(root,{recursive:true});
  }
});
