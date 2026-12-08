import test from 'node:test';
import assert from 'node:assert/strict';
import { checkDrainTrace, parseTraceLine } from '../src/check.js';

const event = (value: object): string => JSON.stringify(value);

test('accepts close after request and extensions settle', () => {
  const rows = [
    { event: 'request-start', requestId: 1 },
    { event: 'factory-start', requestId: 1 },
    { event: 'close-start' },
    { event: 'factory-settled', requestId: 1 },
    { event: 'extensions-settled', requestId: 1 },
    { event: 'response-sent', requestId: 1 },
    { event: 'close-resolved' },
  ].map(event);
  assert.deepEqual(checkDrainTrace(rows), []);
});

test('detects close resolving while a factory is in flight', () => {
  const rows = [
    { event: 'request-start', requestId: 'x' },
    { event: 'factory-start', requestId: 'x' },
    { event: 'close-start' },
    { event: 'close-resolved' },
  ].map(event);
  assert.ok(checkDrainTrace(rows).some((item) => item.code === 'CLOSE_RESOLVED_WITH_IN_FLIGHT_REQUESTS'));
});

test('detects close resolving while extensions are settling', () => {
  const rows = [
    { event: 'request-start', requestId: 2 },
    { event: 'factory-settled', requestId: 2 },
    { event: 'close-start' },
    { event: 'close-resolved' },
  ].map(event);
  assert.ok(checkDrainTrace(rows).some((item) => item.code === 'CLOSE_RESOLVED_WITH_IN_FLIGHT_REQUESTS'));
});

test('detects a request started after close begins', () => {
  const rows = [{ event: 'close-start' }, { event: 'request-start', requestId: 3 }].map(event);
  assert.ok(checkDrainTrace(rows).some((item) => item.code === 'REQUEST_STARTED_DURING_CLOSE'));
});

test('detects duplicate active request IDs', () => {
  const rows = [{ event: 'request-start', requestId: 0 }, { event: 'request-start', requestId: 0 }].map(event);
  assert.ok(checkDrainTrace(rows).some((item) => item.code === 'DUPLICATE_REQUEST_START'));
});

test('distinguishes string and numeric request IDs', () => {
  const rows = [\n    { event: 'request-start', requestId: 1 },\n    { event: 'request-start', requestId: '1' },\n    { event: 'response-sent', requestId: 1 },\n    { event: 'response-sent', requestId: '1' },\n  ].map(event);
  assert.equal(checkDrainTrace(rows).length, 0);
});

test('detects malformed JSON and events', () => {
  const result = checkDrainTrace(['{', event({ event: 'unknown' })]);
  assert.deepEqual(result.map((item) => item.code), ['INVALID_JSON', 'INVALID_EVENT']);
});

test('does not expose request IDs in diagnostics', () => {
  const result = checkDrainTrace([{ event: 'request-start', requestId: 'private-id' }, { event: 'close-start' }, { event: 'close-resolved' }].map(event));
  assert.ok(result.every((item) => !item.message.includes('private-id')));
});

test('rejects invalid request IDs', () => {
  assert.equal(parseTraceLine({ event: 'request-start', requestId: null }), undefined);
});
