import {createReadStream} from 'node:fs';
import process from 'node:process';
import {TextDecoder} from 'node:util';

const maxInputBytes = 256 * 1024;
const maxRows = 1000;
const usage = 'Usage: node scripts/check-fde-handoff.mjs <handoff.json|->';

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const nonblank = value => typeof value === 'string' && value.trim().length > 0;
const sha = value => typeof value === 'string' && /^[0-9a-f]{40}$/u.test(value);
const id = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/u.test(value);
const outcomes = new Set(['passed', 'failed', 'blocked']);

function validate(value) {
  const findings = [];
  const add = (code, path) => findings.push({code, path});
  if (!record(value)) {
    add('INVALID_RECORD', '$');
    return findings;
  }

  const hasHead = sha(value.headSha);
  const hasReview = sha(value.reviewedSha);
  if (!hasHead) add('INVALID_HEAD_SHA', '$.headSha');
  if (!hasReview) add('INVALID_REVIEWED_SHA', '$.reviewedSha');
  if (hasHead && hasReview && value.headSha !== value.reviewedSha) {
    add('REVIEWED_SHA_MISMATCH', '$.reviewedSha');
  }
  if (!nonblank(value.reviewEvidence)) add('MISSING_REVIEW_EVIDENCE', '$.reviewEvidence');

  const hasAcceptance = Array.isArray(value.acceptanceIds) &&
    value.acceptanceIds.length > 0 && value.acceptanceIds.length <= maxRows;
  const hasResults = Array.isArray(value.qaResults) && value.qaResults.length <= maxRows;
  if (!hasAcceptance) add('INVALID_ACCEPTANCE_LIST', '$.acceptanceIds');
  if (!hasResults) add('INVALID_RESULT_LIST', '$.qaResults');

  const firstCriteria = new Map();
  if (hasAcceptance) {
    for (const [index, criterion] of value.acceptanceIds.entries()) {
      const path = '$.acceptanceIds['+index+']';
      if (!id(criterion)) add('INVALID_ACCEPTANCE_ID', path);
      else if (firstCriteria.has(criterion)) add('DUPLICATE_ACCEPTANCE_ID', path);
      else firstCriteria.set(criterion, path);
    }
  }

  const seenResults = new Set();
  if (hasResults) {
    for (const [index, result] of value.qaResults.entries()) {
      const path = '$.qaResults['+index+']';
      if (!record(result)) {
        add('INVALID_QA_RESULT', path);
        continue;
      }
      if (!id(result.id)) add('INVALID_RESULT_ID', path+'.id');
      else {
        if (seenResults.has(result.id)) add('DUPLICATE_RESULT_ID', path+'.id');
        seenResults.add(result.id);
        if (hasAcceptance && !firstCriteria.has(result.id)) add('UNKNOWN_RESULT_ID', path+'.id');
      }
      if (!outcomes.has(result.status)) add('INVALID_QA_STATUS', path+'.status');
      else if (result.status !== 'passed') add('QA_NOT_PASSED', path+'.status');
      if (!nonblank(result.evidence)) add('MISSING_QA_EVIDENCE', path+'.evidence');
    }
    for (const [criterion, path] of firstCriteria) {
      if (!seenResults.has(criterion)) add('MISSING_QA_RESULT', path);
    }
  }
  return findings;
}

async function readRecord(file) {
  const input = file === '-' ? process.stdin : createReadStream(file);
  const chunks = [];
  let bytes = 0;
  for await (const chunk of input) {
    bytes += chunk.byteLength;
    if (bytes > maxInputBytes) throw new Error('Input exceeds 256 KiB');
    chunks.push(chunk);
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,bytes)));
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else if (args.length !== 1 || (args[0].startsWith('-') && args[0] !== '-')) {
  console.error(JSON.stringify({status:'invalid_input',findings:[{code:'INVALID_ARGUMENTS',path:'$'}]}));
  process.exitCode = 2;
} else {
  try {
    const findings = validate(await readRecord(args[0]));
    console.log(JSON.stringify({status:findings.length ? 'findings' : 'complete',findings}));
    if (findings.length) process.exitCode = 1;
  } catch {
    console.error(JSON.stringify({status:'invalid_input',findings:[{code:'UNREADABLE_JSON',path:'$'}]}));
    process.exitCode = 2;
  }
}
