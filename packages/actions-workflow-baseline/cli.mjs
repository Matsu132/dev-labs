#!/usr/bin/env node
import {closeSync, constants, fstatSync, lstatSync, openSync, readSync} from 'node:fs';
import {checkWorkflow} from './check.mjs';

const maxBytes = 262_144;
const fail = code => {
  process.stderr.write(JSON.stringify({code}) + '\n');
  process.exitCode = 2;
};
function main(args) {
  if (args.length !== 1 || args[0].startsWith('-')) return fail('INPUT_ARGUMENTS');
  let fd;
  try {
    if (!lstatSync(args[0]).isFile()) return fail('INPUT_FILE');
    fd = openSync(args[0],constants.O_RDONLY | constants.O_NONBLOCK | (constants.O_NOFOLLOW ?? 0));
    if (!fstatSync(fd).isFile()) return fail('INPUT_FILE');
    const bytes = Buffer.alloc(maxBytes + 1);
    let length = 0;
    while (length < bytes.length) {
      const count = readSync(fd,bytes,length,bytes.length-length,null);
      if (count === 0) break;
      length += count;
    }
    if (length > maxBytes) return fail('INPUT_LIMIT');
    let input;
    try { input = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,length))); }
    catch { return fail('INPUT_JSON'); }
    const findings = checkWorkflow(input);
    process.stdout.write(JSON.stringify({findings}) + '\n');
    process.exitCode = findings.length ? 1 : 0;
  } catch { fail('INPUT_FILE'); }
  finally { if (fd !== undefined) closeSync(fd); }
}
main(process.argv.slice(2));
