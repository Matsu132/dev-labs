# 一括確認でレビューの対象コミットを区別する

レビューの `state` は判断を、`commit_id` はそのレビューが対象とするコミットを表します。このガイドの照合はレビューの記録対象を知る方法であり、GitHubの承認失効ルールやBotのコメントの解釈とは別です。

次の合成例を `fixture.mjs` として保存し、`node fixture.mjs` で実行します。アサーションが通れば出力はありません。外部APIは呼び出しません。

```js
import assert from 'node:assert/strict';
const head = 'a'.repeat(40);
const old = 'b'.repeat(40);
const evidence = [
  { state: 'APPROVED', commit_id: head },
  { state: 'APPROVED', commit_id: old },
  { state: 'CHANGES_REQUESTED', commit_id: head },
  { state: 'APPROVED', commit_id: null },
];
function classify({ state, commit_id }) {
  if (state !== 'APPROVED') return 'not-approved';
  if (!commit_id) return 'unknown-commit';
  return commit_id === head ? 'current-head' : 'old-head';
}
assert.deepEqual(evidence.map(classify), [
  'current-head', 'old-head', 'not-approved', 'unknown-commit',
]);
```

実運用ではPR番号・現在headも記録し、単一のレビュー行をそのPRの最終判断に置き換えないでください。

[GitHub Docs](https://docs.github.com/en/rest/pulls/reviews?apiVersion=2022-11-28#list-reviews-for-a-pull-request)
