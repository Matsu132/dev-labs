#!/usr/bin/env node
import {closeSync, constants, fstatSync, openSync, readSync} from 'node:fs';
import {measureSubmission} from './submission-size.mjs';
import {checkManifest, MAX_FILE_BYTES} from './check.mjs';

function readManifest(path) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    if (!fstatSync(fd).isFile()) throw new Error('not a regular file');
    const buffer = Buffer.alloc(MAX_FILE_BYTES + 1);
    let bytes = 0;
    while (bytes < buffer.length) {
      const chunk = readSync(fd, buffer, bytes, buffer.length - bytes, null);
      if (!chunk) break;
      bytes += chunk;
    }
    if (bytes > MAX_FILE_BYTES) return {error: 'INPUT_TOO_LARGE'};
    try {
      const json = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(buffer.subarray(0, bytes));
      return {value: JSON.parse(json), bytes};
    } catch {
      return {error: 'INPUT_JSON'};
    }
  } finally {
    closeSync(fd);
  }
}

let failure;
let findings;
let size;
const args = process.argv.slice(2);
const measure = args.length === 2 && args[0] === '--measure-submission';
const path = measure ? args[1] : args[0];
if ((!measure && args.length !== 1) || !path) {
  failure = 'INPUT_ARGUMENTS';
} else {
  try {
    const input = readManifest(path);
    if (input.error) failure = input.error;
    else {
      findings = checkManifest(input.value);
      if (measure) size = measureSubmission(input.value, input.bytes);
    }
  } catch {
    failure = 'INPUT_READ';
  }
}
if (failure) {
  console.error(JSON.stringify({code: failure}));
  process.exitCode = 2;
} else {
  console.log(JSON.stringify(size ? {findings, size} : {findings}));
  process.exitCode = findings.length ? 1 : 0;
}
