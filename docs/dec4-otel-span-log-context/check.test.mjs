import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const relation = ({traceId, spanId}) => traceId
  ? spanId ? 'span-reference' : 'trace-only'
  : spanId ? 'span-without-trace' : 'uncorrelated';
for (const [input, expected] of cases) test(expected, () => assert.equal(relation(input), expected));
