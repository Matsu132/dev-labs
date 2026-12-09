import test from 'node:test';
import assert from 'node:assert/strict';
import { checkTrace } from '../dist/index.js';

const form = JSON.stringify({
  kind: 'request', id: 1, mode: 'form',
  requestedSchema: {
    type: 'object',
    properties: {
      rating: { type: 'integer', minimum: 1, maximum: 5 },
      note: { type: 'string', maxLength: 10 }
    },
    required: ['rating']
  }
});

test('accepts a valid form response', () => {
  const report = checkTrace([form, JSON.stringify({ kind: 'response', id: 1, action: 'accept', content: { rating: 5 } })].join('\n'));
  assert.deepEqual(report.findings, []);
  assert.equal(report.requests, 1);
  assert.equal(report.responses, 1);
});

test('reports a missing required field', () => {
  const report = checkTrace([form, JSON.stringify({ kind: 'response', id: 1, action: 'accept', content: {} })].join('\n'));
  assert.ok(report.findings.some((item) => item.code === 'REQUIRED_FIELD_MISSING'));
});

test('reports numeric bounds and type mismatch', () => {
  const report = checkTrace([form, JSON.stringify({ kind: 'response', id: 1, action: 'accept', content: { rating: 8, note: 2 } })].join('\n'));
  assert.ok(report.findings.some((item) => item.code === 'FIELD_ABOVE_MAXIMUM'));
  assert.ok(report.findings.some((item) => item.code === 'FIELD_TYPE_MISMATCH'));
});

test('reports unrequested fields', () => {
  const report = checkTrace([form, JSON.stringify({ kind: 'response', id: 1, action: 'accept', content: { rating: 3, admin: true } })].join('\n'));
  assert.ok(report.findings.some((item) => item.code === 'FIELD_NOT_REQUESTED'));
});

test('decline and cancel do not carry content', () => {
  const report = checkTrace([form, JSON.stringify({ kind: 'response', id: 1, action: 'decline', content: {} })].join('\n'));
  assert.ok(report.findings.some((item) => item.code === 'CONTENT_ON_NON_ACCEPT'));
});

test('correlates URL completion before acceptance', () => {
  const trace = [
    JSON.stringify({ kind: 'request', id: 'url-1', mode: 'url', elicitationId: 'e-1' }),
    JSON.stringify({ kind: 'completion', elicitationId: 'e-1' }),
    JSON.stringify({ kind: 'response', id: 'url-1', action: 'accept' })
  ].join('\n');
  assert.deepEqual(checkTrace(trace).findings, []);
});

test('rejects URL acceptance before completion', () => {
  const trace = [
    JSON.stringify({ kind: 'request', id: 2, mode: 'url', elicitationId: 'e-2' }),
    JSON.stringify({ kind: 'response', id: 2, action: 'accept' })
  ].join('\n');
  assert.ok(checkTrace(trace).findings.some((item) => item.code === 'URL_ACCEPTED_BEFORE_COMPLETION'));
});

test('distinguishes numeric and string request ids', () => {
  const trace = [
    form,
    JSON.stringify({ kind: 'response', id: '1', action: 'accept', content: { rating: 4 } })
  ].join('\n');
  assert.ok(checkTrace(trace).findings.some((item) => item.code === 'ORPHAN_RESPONSE'));
  assert.ok(checkTrace(trace).findings.some((item) => item.code === 'UNANSWERED_REQUEST'));
});

test('reports malformed JSON without echoing source content', () => {
  const report = checkTrace('{"kind":"request","secret":"do-not-print"');
  assert.deepEqual(report.findings, [{ code: 'INVALID_JSON', line: 1 }]);
  assert.equal(JSON.stringify(report).includes('do-not-print'), false);
});
