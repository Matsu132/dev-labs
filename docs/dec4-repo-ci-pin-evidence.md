# ActionsのSHA形式と上流コミットの根拠を分ける

上流Actionsの更新では完全なコミットSHAを使い、そのコミットがアクション本体の上流リポジトリにあることを確認します。40桁の16進表記は形式の条件にすぎず、上流の選定版との対応は公式リポジトリの根拠を別に確認します。`uses:` のコメントや同名のタグだけを証拠にしません。

次の合成例を `fixture.mjs` として保存し、`node fixture.mjs` で実行します。アサーションが通れば出力はありません。外部APIは呼び出しません。

```js
import assert from 'node:assert/strict';
const source = 'example.invalid/fixture/action';
const version = 'v2.0.0';
const known = 'a'.repeat(40);
const records = [{ source, version, sha: known }];
function classify(pin) {
  if (!/^[0-9a-f]{40}$/i.test(pin)) return 'invalid-format';
  const matched = records.some(r =>
    r.source === source && r.version === version && r.sha === pin.toLowerCase());
  return matched ? 'documented-match' : 'mapping-unconfirmed';
}
assert.deepEqual([classify('a'.repeat(39)), classify('b'.repeat(40)), classify(known)],
  ['invalid-format', 'mapping-unconfirmed', 'documented-match']);
```

表は動作説明用の架空データです。外部通信やActionsの実行はせず、既存の静的lintとは別に人が根拠を確認するポイントを示します。

[GitHub Docs](https://docs.github.com/en/actions/reference/security/secure-use#using-third-party-actions)
