# Synthetic walkthrough: zero page size is replaced by the default

This is a fictional local checkout, not a bug report about dev-labs. The version labels below are illustrative.

1. **Symptom.** In the local preview at `v0.2`, explicitly requesting zero items returns five items. Expected 0, actual 5. Node 26.14.0, an in-memory list, no configuration or external data. The affected path is explicit empty previews. The minimal assertion reports `5 !== 0`.
2. **Reproduction.** With the broken function below, the same `pageSize(0)` assertion fails on every run. An omitted argument already returns 5. Test just this function rather than rendering the preview.
3. **Onset.** In the example record, `v0.1` passes and `v0.2` fails. With only those two known release snapshots, record `(v0.1, v0.2]` as the onset window; do not invent a commit.
4. **Suspects.** First `page-size.mjs`, because it normalizes the supplied value and changed in the window. Second `preview.mjs`, because it consumes the normalized size, although it was unchanged. The assertion singles out the former before any rendering runs.
5. **Hypothesis.** The fallback treats zero as missing. Hold input and default constant; change only the fallback condition. If the assertion then passes and the omitted case stays at 5, it supports the hypothesis.
6. **Proof.** In a scratch folder, use the following code as `page-size.test.mjs` and run `node --test page-size.test.mjs`. It should fail. Replace only `requested || 5` with `requested ?? 5` and run the same test again; it should pass. This illustrates a contract in which only null/undefined mean absent. Check other defaults in the same module for accidental replacement of zero before proposing related changes.
7. **Record.** Explicit zero was lost during normalization; onset between the two known releases; use a nullish fallback; the regression preserves zero and confirms the omitted default. Record the actual command and both outcomes if you run the exercise.

```js
import test from 'node:test';
import assert from 'node:assert/strict';

const pageSize = requested => requested || 5;

test('explicit zero is preserved while omitted size defaults', () => {
  assert.equal(pageSize(0), 0);
  assert.equal(pageSize(), 5);
});
```
