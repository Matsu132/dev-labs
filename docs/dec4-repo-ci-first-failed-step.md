# CI失敗の実行回・ジョブ・最初の失敗ステップを記録する

同じワークフロー実行を再実行した場合、実行IDだけでは初回と再試行を区別できません。PR番号、実行ID、実行回、ジョブ名、最初に失敗したステップ、共有可と確認した短い診断を記録します。複数ジョブのエラーは混ぜず、最初の失敗は同じジョブ内のステップ順で確認します。ログ全文、実データ、秘密情報は転載しません。

確認メモの例: 合成PR #1、実行 100 の初回、fixture-checks の Check shape で `FIXTURE_SHAPE`。同じ実行の2回目では成功。初回の失敗がなかったとは書きません。この例の成功は全チェック合格の判定ではありません。

以下は合成ログだけを使う例です。 `fixture.mjs` に保存して `node fixture.mjs` で実行できます。全条件が通れば無出力で終了します。

```js
import assert from 'node:assert/strict';
const attempts = [
  {run: 100, attempt: 1, job: 'fixture-checks', steps: [
    {name: 'Read fixture', result: 'success'},
    {name: 'Check shape', result: 'failure', code: 'FIXTURE_SHAPE'},
    {name: 'Summarize', result: 'failure', code: 'FIXTURE_SUMMARY'},
  ]},
  {run: 100, attempt: 2, job: 'fixture-checks', steps: [
    {name: 'Read fixture', result: 'success'},
    {name: 'Check shape', result: 'success'},
  ]},
];
const evidence = row => {
  const step = row.steps.find(s => s.result === 'failure');
  return [row.run, row.attempt, row.job, step?.name ?? null, step?.code ?? null];
};
assert.deepEqual(attempts.map(evidence), [
  [100, 1, 'fixture-checks', 'Check shape', 'FIXTURE_SHAPE'],
  [100, 2, 'fixture-checks', null, null],
]);
```

[GitHub Docs](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs)
