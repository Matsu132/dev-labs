#!/usr/bin/env node
import {closeSync, constants, fstatSync, openSync, readSync} from 'node:fs';
import {checkBundle, MAX_FILE_BYTES} from './check.mjs';

function read(path) {
  let fd;
  try {
    fd = openSync(path,constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
    if (!fstatSync(fd).isFile()) return {error:'INPUT_READ'};
    const buffer = Buffer.alloc(MAX_FILE_BYTES + 1);
    let used = 0;
    while (used < buffer.length) {
      const n = readSync(fd,buffer,used,buffer.length-used,null);
      if (!n) break;
      used += n;
    }
    if (used > MAX_FILE_BYTES) return {error:'INPUT_TOO_LARGE'};
    try { return {value:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,used)))}; }
    catch { return {error:'INPUT_JSON'}; }
  } catch { return {error:'INPUT_READ'}; }
  finally { if (fd !== undefined) closeSync(fd); }
}

const supplied = process.argv.slice(2);
const options = {
  '--require-tool-descriptions': 'requireToolDescriptions',
  '--require-mcp-config-v2.1.2': 'requireMcpConfigV212',
};
const selected = {};
let index = 0;
while (index < supplied.length && Object.hasOwn(options,supplied[index])) {
  const key = options[supplied[index]];
  if (selected[key]) break;
  selected[key] = true;
  index += 1;
}
const args = supplied.slice(index);
let error;
let findings;
if (args.length !== 2 || args.some(arg => !arg || arg.startsWith('-'))) error = 'INPUT_ARGUMENTS';
else {
  const manifest = read(args[0]);
  const listing = read(args[1]);
  error = manifest.error ?? listing.error;
  if (!error) findings = checkBundle(manifest.value,listing.value,selected);
}
if (error) {
  console.error(JSON.stringify({code:error}));
  process.exitCode = 2;
} else {
  console.log(JSON.stringify({findings}));
  process.exitCode = findings.length ? 1 : 0;
}
