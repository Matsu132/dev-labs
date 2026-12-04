import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

function missing(expected, observed) {
  const seen = new Set(observed);
  return [...new Set(expected)].filter(name => !seen.has(name)).sort();
}
function compare({enabled,context,appOrigin,webOrigin,seenApp,seenWeb}) {
  if (!enabled) return {status:'bridge-disabled'};
  if (context==='unavailable') return {status:'context-unavailable'};
  if (context!=='available') return {status:'context-unknown'};
  if (!Array.isArray(seenApp)||!Array.isArray(seenWeb)) return {status:'observation-missing'};
  return {status:'checked',missingFromApp:missing(webOrigin,seenApp),missingFromWeb:missing(appOrigin,seenWeb)};
}

const cases=JSON.parse(readFileSync(new URL('./cases.json',import.meta.url),'utf8'));
for(const {scenario,input,expected} of cases) {
  test(scenario,()=>assert.deepEqual(compare(input),expected));
}
