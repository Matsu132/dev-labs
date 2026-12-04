#!/usr/bin/env node
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

const MAX_BYTES = 512 * 1024;
const MAX_RUNS = 32;
const MAX_ITEMS = 4096;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const idPattern = /^.{1,1024}:\d+:\d+(?::\(\d+\))?$/u;
const validId = id => typeof id === 'string' && id.length <= 1060 && idPattern.test(id) && !/[\u0000-\u001f\u007f]/u.test(id);

async function read(path, input) {
  let handle;
  try {
    handle = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    if (!(await handle.stat()).isFile()) return { code: 'INPUT_UNREADABLE', input };
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, null);
      if (bytesRead === 0) break;
      length += bytesRead;
    }
    if (length > MAX_BYTES) return { code: 'INPUT_TOO_LARGE', input };
    try {
      return { data: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length))) };
    } catch {
      return { code: 'INVALID_JSON', input };
    }
  } catch {
    return { code: 'INPUT_UNREADABLE', input };
  } finally {
    await handle?.close();
  }
}

function analyse(state, observations) {
  if (!Array.isArray(state) || state.length > MAX_RUNS) return { invalid: { code: 'INVALID_STATE' } };
  const latest = new Map();
  const known = new Set();
  let total = 0;
  for (const [attempt, snapshot] of state.entries()) {
    const run = attempt + 1;
    if (!object(snapshot)) return { invalid: { code: 'INVALID_SNAPSHOT', run } };
    for (const [record, [id, entry]] of Object.entries(snapshot).entries()) {
      total += 1;
      if (total > MAX_ITEMS) return { invalid: { code: 'RECORD_LIMIT', run } };
      if (!validId(id) || !object(entry) || typeof entry.name !== 'string' ||
          !Number.isInteger(entry.passed_on_attempt) || entry.passed_on_attempt < 0 ||
          entry.passed_on_attempt > attempt || (entry.children !== undefined && !Array.isArray(entry.children)) ||
          (entry.duration_ms !== undefined && (!Number.isFinite(entry.duration_ms) || entry.duration_ms < 0))) {
        return { invalid: { code: 'INVALID_PASS_RECORD', run, record: record + 1 } };
      }
      known.add(id);
      if (attempt === state.length - 1) latest.set(id, { attempt: entry.passed_on_attempt, record: record + 1 });
    }
  }

  const findings = [];
  if (observations !== undefined) {
    if (!Array.isArray(observations) || observations.length > MAX_ITEMS) return { invalid: { code: 'INVALID_OBSERVATIONS' } };
    const seen = new Set();
    for (const [i, entry] of observations.entries()) {
      const observation = i + 1;
      if (!object(entry) || !validId(entry.id) || !['failed', 'unknown'].includes(entry.outcome) || seen.has(entry.id)) {
        return { invalid: { code: 'INVALID_OBSERVATION', observation } };
      }
      seen.add(entry.id);
      if (latest.has(entry.id)) {
        if (entry.outcome === 'failed') findings.push({ code: 'CONFLICTING_EVIDENCE', observation });
      } else {
        findings.push({ code: entry.outcome === 'failed' ? 'OBSERVED_FAILURE' : 'OUTCOME_INDETERMINATE', observation });
      }
    }
  }

  let previousPass = 0;
  let latestFirstAttemptPass = 0;
  let latestLaterAttemptPass = 0;
  for (const { attempt } of latest.values()) {
    if (attempt < state.length - 1) previousPass += 1;
    else if (attempt === 0) latestFirstAttemptPass += 1;
    else latestLaterAttemptPass += 1;
  }
  const historicalOnly = known.size - latest.size;
  return {
    coverage: 'indeterminate',
    snapshots: state.length,
    records: { previousPass, latestFirstAttemptPass, latestLaterAttemptPass, historicalOnly },
    findings,
  };
}

function emit(result, status) {
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = status;
}

const paths = process.argv.slice(2);
if (paths.length < 1 || paths.length > 2) emit({ findings: [{ code: 'INVALID_USAGE' }] }, 2);
else {
  try {
    const state = await read(paths[0], 'state');
    const observations = paths.length === 2 ? await read(paths[1], 'observations') : {};
    const failedRead = state.code ? state : observations.code ? observations : null;
    if (failedRead) emit({ findings: [failedRead] }, 2);
    else {
      const result = analyse(state.data, observations.data);
      if (result.invalid) emit({ findings: [result.invalid] }, 2);
      else emit(result, result.findings.some(x => x.code === 'OBSERVED_FAILURE' || x.code === 'CONFLICTING_EVIDENCE') ? 1 : 0);
    }
  } catch {
    emit({ findings: [{ code: 'INPUT_UNREADABLE' }] }, 2);
  }
}
