#!/usr/bin/env node
import {closeSync, constants, fstatSync, openSync, readSync} from 'node:fs';
import {checkAppsFixture, MAX_FILE_BYTES} from './check.mjs';

function readFixture(path) {
  const descriptor = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    if (!fstatSync(descriptor).isFile()) throw new Error('expected file');
    const buffer = Buffer.alloc(MAX_FILE_BYTES + 1);
    let bytes = 0;
    while (bytes < buffer.length) {
      const size = readSync(descriptor, buffer, bytes, buffer.length - bytes, null);
      if (!size) break;
      bytes += size;
    }
    if (bytes > MAX_FILE_BYTES) return {error:'INPUT_TOO_LARGE'};
    try {
      const text = new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,bytes));
      return {fixture:JSON.parse(text)};
    } catch {
      return {error:'INPUT_JSON'};
    }
  } finally {
    closeSync(descriptor);
  }
}

let error;
let findings;
if (process.argv.length !== 3 || !process.argv[2]) error = 'INPUT_ARGUMENTS';
else {
  try {
    const input = readFixture(process.argv[2]);
    if (input.error) error = input.error;
    else findings = checkAppsFixture(input.fixture);
  } catch {
    error = 'INPUT_READ';
  }
}
if (error) {
  console.error(JSON.stringify({code:error}));
  process.exitCode = 2;
} else {
  console.log(JSON.stringify({findings}));
  process.exitCode = findings.length ? 1 : 0;
}
