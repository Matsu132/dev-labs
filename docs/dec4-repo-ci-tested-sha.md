# CIが試したSHAとPRブランチの先端を分ける

GitHub Actions の `pull_request` では `GITHUB_SHA` はテスト用のマージコミットを指します。PRブランチ自体の先端は `github.event.pull_request.head.sha` です。チェックアウトを明示的に変更する場合、テストしたコミットは実際のチェックアウトから別途記録します。単にマージSHAがheadと違うことは失敗ではありません。PRの現在のheadが変われば、古いheadのチェック結果を引き継がないでください。

次の合成例を `fixture.mjs` として保存し、`node fixture.mjs` で実行します。アサーションが通れば出力はありません。外部APIは呼び出しません。

```js
import assert from 'node:assert/strict';
const id = v => v.repeat(40);
const recorded = [
  { pr: 1, event: 'pull_request', head: id('a'), tested: id('b'), status: 'success' },
  { pr: 2, event: 'pull_request', head: id('c'), tested: id('d'), status: 'success' },
];
const current = new Map([[1, id('a')], [2, id('e')]]);
const usable = row => current.get(row.pr) === row.head && row.status === 'success';
assert.deepEqual(recorded.map(usable), [true, false]);
assert.notEqual(recorded[0].head, recorded[0].tested);
```

実際のマージ可否はこの例の対象外です。ベース変更などで再チェックが必要かはGitHub上の最新チェックとリポジトリのルールで判断します。

[GitHub Docs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)
