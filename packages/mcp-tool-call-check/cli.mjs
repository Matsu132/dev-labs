#!/usr/bin/env node
import {closeSync,constants,fstatSync,lstatSync,openSync,readSync} from 'node:fs';
import {checkCalls} from './check.mjs';

const limit=262144;
function fail(code) {
  process.stderr.write(JSON.stringify({code})+'\n');
  process.exitCode=2;
}
function readFile(path) {
  let fd;
  try {
    if (!lstatSync(path).isFile()) throw Error('INPUT_FILE');
    fd=openSync(path,constants.O_RDONLY|constants.O_NONBLOCK|(constants.O_NOFOLLOW??0));
    if (!fstatSync(fd).isFile()) throw Error('INPUT_FILE');
    const bytes=Buffer.alloc(limit+1);
    let length=0;
    while (length<bytes.length) {
      const count=readSync(fd,bytes,length,bytes.length-length,null);
      if (!count) break;
      length+=count;
    }
    if (length>limit) throw Error('INPUT_LIMIT');
    let fixture;
    try {fixture=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length)));}
    catch {throw Error('INPUT_JSON');}
    return fixture;
  } finally {if (fd!==undefined) closeSync(fd);}
}
const args=process.argv.slice(2);
const showIdentifiers=args[0]==='--show-identifiers';
if(showIdentifiers)args.shift();
if(args.length!==2||args.some(arg=>arg.startsWith('-')))fail('INPUT_ARGUMENTS');
else {
  try{
    const findings=checkCalls(readFile(args[0]),readFile(args[1]),{showIdentifiers});
    process.stdout.write(JSON.stringify({findings})+'\n');
    process.exitCode=findings.some(f=>f.severity==='error')?1:0;
  }catch(error){
    fail(['INPUT_LIMIT','INPUT_JSON'].includes(error?.message)?error.message:'INPUT_FILE');
  }
}
