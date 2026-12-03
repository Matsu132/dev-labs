#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 256 * 1024;
const MAX_LINES = 2000;
const MAX_LINE_BYTES = 16 * 1024;
const TYPES = new Set([
  'TEXT_MESSAGE_START', 'TEXT_MESSAGE_CONTENT', 'TEXT_MESSAGE_END', 'TEXT_MESSAGE_CHUNK',
  'TOOL_CALL_START', 'TOOL_CALL_ARGS', 'TOOL_CALL_END', 'TOOL_CALL_CHUNK', 'TOOL_CALL_RESULT',
  'STATE_SNAPSHOT', 'STATE_DELTA', 'MESSAGES_SNAPSHOT', 'ACTIVITY_SNAPSHOT', 'ACTIVITY_DELTA',
  'RAW', 'CUSTOM', 'RUN_STARTED', 'RUN_FINISHED', 'RUN_ERROR', 'STEP_STARTED', 'STEP_FINISHED',
  'REASONING_START', 'REASONING_MESSAGE_START', 'REASONING_MESSAGE_CONTENT', 'REASONING_MESSAGE_END',
  'REASONING_MESSAGE_CHUNK', 'REASONING_END', 'REASONING_ENCRYPTED_VALUE',
  'SUBAGENT_STARTED', 'SUBAGENT_FINISHED', 'SUBAGENT_ERROR',
]);
const TEXT_FOLLOW = new Set(['TEXT_MESSAGE_CONTENT', 'TEXT_MESSAGE_END']);
const TOOL_FOLLOW = new Set(['TOOL_CALL_ARGS', 'TOOL_CALL_END', 'TOOL_CALL_RESULT']);
const PATCH_OPS = new Set(['add', 'remove', 'replace', 'move', 'copy', 'test']);
const usage = 'Usage: node cli.mjs <events.jsonl>';
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = (id) => typeof id === 'string' && id.trim() !== '';
const pointer = (path) => typeof path === 'string' && (path === '' || path.startsWith('/')) && !/~(?![01])/u.test(path);

async function read(path) {
  const file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error();
    const bytes = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < bytes.length) {
      const { bytesRead } = await file.read(bytes, length, bytes.length - length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) throw new Error();
    return bytes.subarray(0, length);
  } finally {
    await file.close();
  }
}

function* lines(bytes) {
  let start = 0;
  while (start < bytes.length) {
    const end = bytes.indexOf(10, start);
    const stop = end < 0 ? bytes.length : end;
    const line = bytes.subarray(start, stop);
    yield line.at(-1) === 13 ? line.subarray(0, -1) : line;
    start = stop + 1;
  }
}

function validDelta(delta) {
  return Array.isArray(delta) && delta.every((entry) => object(entry) &&
    PATCH_OPS.has(entry.op) && pointer(entry.path) &&
    (!['move', 'copy'].includes(entry.op) || pointer(entry.from)) &&
    (!['add', 'replace', 'test'].includes(entry.op) || Object.hasOwn(entry, 'value')));
}

function boundedLines(input) {
  const rows = [];
  for (const line of lines(input)) {
    if (line.length > MAX_LINE_BYTES || rows.length === MAX_LINES) throw new Error();
    rows.push(line);
  }
  return rows;
}

function inspect(input) {
  const findings = [];
  const notices = [];
  const closed = new Set();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  let run;
  let line = 0;
  let afterTerminal = false;
  const add = (code, at = line) => findings.push({ code, line: at });
  for (const bytes of boundedLines(input)) {
    line += 1;
    let event;
    try {
      event = JSON.parse(decoder.decode(bytes));
    } catch {
      add('MALFORMED_LINE');
      continue;
    }
    if (!object(event) || typeof event.type !== 'string') {
      add('MALFORMED_LINE');
      continue;
    }
    const { type } = event;
    if (!TYPES.has(type)) {
      add('UNKNOWN_EVENT_TYPE');
      if (!run && afterTerminal) add('EVENT_AFTER_TERMINAL');
      continue;
    }
    if (type === 'RAW' || type === 'CUSTOM') {
      notices.push({ code: type === 'RAW' ? 'RAW_EVENT_NOT_VALIDATED' : 'CUSTOM_EVENT_NOT_VALIDATED', line });
    }
    if (type === 'RUN_STARTED') {
      if (!isId(event.runId)) add('INVALID_EVENT_ID');
      else if (run?.id === event.runId) add('DUPLICATE_RUN_START');
      else if (closed.has(event.runId)) add('EVENT_AFTER_TERMINAL');
      else if (run) add('OVERLAPPING_RUN');
      else {
        run = { id: event.runId, line, messages: new Set(), calls: new Set() };
        afterTerminal = false;
      }
      continue;
    }
    if (!run) {
      add(afterTerminal ? 'EVENT_AFTER_TERMINAL' : 'EVENT_WITHOUT_RUN');
      continue;
    }
    if (type === 'RUN_FINISHED' || type === 'RUN_ERROR') {
      if (type === 'RUN_FINISHED' && !isId(event.runId)) add('INVALID_EVENT_ID');
      else if (Object.hasOwn(event, 'runId') && event.runId !== run.id) add('TERMINAL_RUN_MISMATCH');
      else {
        closed.add(run.id);
        run = undefined;
        afterTerminal = true;
      }
      continue;
    }
    if (type === 'TEXT_MESSAGE_START' || TEXT_FOLLOW.has(type)) {
      if (!isId(event.messageId)) add('INVALID_EVENT_ID');
      else if (type === 'TEXT_MESSAGE_START') run.messages.add(event.messageId);
      else if (!run.messages.has(event.messageId)) add('TEXT_MESSAGE_WITHOUT_START');
    }
    if (type === 'TOOL_CALL_START' || TOOL_FOLLOW.has(type)) {
      if (!isId(event.toolCallId)) add('INVALID_EVENT_ID');
      else if (type === 'TOOL_CALL_START') run.calls.add(event.toolCallId);
      else if (!run.calls.has(event.toolCallId)) add('TOOL_CALL_WITHOUT_START');
    }
    if (type === 'STATE_DELTA' && !validDelta(event.delta)) add('INVALID_STATE_DELTA_SHAPE');
  }
  if (run) add('MISSING_RUN_TERMINAL', run.line);
  if (line === 0) add('EMPTY_STREAM', 1);
  return { findings, notices };
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else {
  try {
    if (args.length !== 1 || args[0].startsWith('--')) throw new Error();
    const result = inspect(await read(args[0]));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.findings.length ? 1 : 0;
  } catch {
    console.error('INVALID_INPUT: expected one bounded local JSONL fixture');
    process.exitCode = 2;
  }
}
