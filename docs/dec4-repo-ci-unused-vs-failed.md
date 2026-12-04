# 文書だけのPRでCI未起動とテスト失敗を区別する

パスの条件でワークフロー全体が起動しなかった場合、関連する必須チェックが保留のままマージを止める場合があります。起動したワークフロー内で条件付きジョブがスキップされた状態とは別です。スキップ済みのジョブを「テスト実施済み」とも「失敗」とも記録しません。

確認順: ①対象のPRとチェック名を確認、②ワークフロー実行の有無を確認、③実行済みなら対象ジョブの結果を区別、④必須かどうかを別欄に記録。文書だけのPRでも既存の必須設定は仮定せず、表示を確かめます。この例はマージ可否を決めるツールではありません。

以下は合成ログだけを使う例です。 `fixture.mjs` に保存して `node fixture.mjs` で実行できます。全条件が通れば無出力で終了します。

```js
import assert from 'node:assert/strict';
const rows = [
  {required: false, run: 'not-triggered'},
  {required: true, run: 'not-triggered'},
  {required: true, run: 'triggered', job: 'skipped'},
  {required: true, run: 'triggered', job: 'success'},
  {required: true, run: 'triggered', job: 'failure'},
];
function evidence(row) {
  if (row.run === 'not-triggered') {
    return row.required ? 'required-check-may-remain-pending' : 'not-run-not-required';
  }
  if (row.job === 'skipped') return 'job-skipped-no-test-evidence';
  return row.job === 'success' ? 'job-passed' : 'job-failed';
}
assert.deepEqual(rows.map(evidence), [
  'not-run-not-required', 'required-check-may-remain-pending',
  'job-skipped-no-test-evidence', 'job-passed', 'job-failed',
]);
```

[GitHub Docs](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks#handling-skipped-but-required-checks)
