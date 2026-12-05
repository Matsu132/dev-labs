
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {scanLogJsonl} from '../src/scanner.js';
const row=(data:unknown)=>JSON.stringify({jsonrpc:'2.0',method:'notifications/message',params:{level:'info',data}});
test('detects bearer credentials without echoing values',()=>{const r=scanLogJsonl(row({authorization:'Bearer abcdefghijklmnop'}));assert.equal(r[0]?.rule,'BEARER_CREDENTIAL');assert.equal(JSON.stringify(r).includes('abcdefghijklmnop'),false);});
test('detects nested secret assignments',()=>assert.equal(scanLogJsonl(row({nested:{api_key:'supersecretvalue'}}))[0]?.rule,'SECRET_ASSIGNMENT'));
test('detects private key markers',()=>assert.equal(scanLogJsonl(row('-----BEGIN PRIVATE KEY-----'))[0]?.rule,'PRIVATE_KEY'));
test('detects AWS access key identifiers',()=>assert.equal(scanLogJsonl(row('AKIA1234567890ABCDEF'))[0]?.rule,'AWS_ACCESS_KEY'));
test('reports email as warning',()=>assert.equal(scanLogJsonl(row('contact user@example.com'))[0]?.severity,'warning'));
test('ignores unrelated methods',()=>assert.deepEqual(scanLogJsonl(JSON.stringify({method:'tools/call',params:{data:'Bearer abcdefghijklmnop'}})),[]));
test('reports malformed JSON without echoing input',()=>assert.equal(scanLogJsonl('{broken')[0]?.rule,'INVALID_JSON'));
test('tracks JSONL line numbers',()=>assert.equal(scanLogJsonl(row('ok')+'\n'+row('Bearer abcdefghijklmnop'))[0]?.line,2));
test('handles empty input',()=>assert.deepEqual(scanLogJsonl(''),[]));
