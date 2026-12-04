import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

function loadFixture(name){
  const lines=readFileSync(new URL(`./${name}.ini.txt`,import.meta.url),'utf8').trim().split(/\r?\n/u);
  const file={root:false,sections:[]};
  let current;
  for(const line of lines.filter(Boolean)){
    const header=line.match(/^\[(\*|\*\.md)\]$/u);
    if(header){
      current={pattern:header[1],properties:{}};
      file.sections.push(current);
    }else{
      const [key,value]=line.split(' = ');
      if(current) current.properties[key]=value;
      else{
        assert.equal(key,'root');
        assert.equal(value,'true');
        file.root=true;
      }
    }
  }
  return file;
}

function resolve(file){
  const parents=[...(file.startsWith('docs/')?[loadFixture('docs')]:[]),loadFixture('project'),loadFixture('parent')];
  const applicable=[];
  for(const config of parents){
    applicable.unshift(config);
    if(config.root) break;
  }
  const result={};
  for(const config of applicable){
    for(const {pattern,properties} of config.sections){
      if(pattern==='*'||file.endsWith('.md')) Object.assign(result,properties);
    }
  }
  return result;
}

test('root, closer overrides, and the Markdown-only exception yield three effective settings', () => {
  for(const [file,indent,trim] of [
    ['src/label.ts','2','true'],
    ['docs/generate.ts','4','true'],
    ['docs/guide.md','4','false'],
  ]){
    assert.deepEqual(resolve(file),{
      indent_style:'space',indent_size:indent,trim_trailing_whitespace:trim,
    });
  }
});
