# 保存済み整形結果のスナップショットを通常テストでは書き換えない

普段の検証では保存内容が違えば失敗させます。期待を変えると決めたときだけ `--test-update-snapshots` を明示し、差分を確認します。この例は一時ディレクトリだけに保存するため、リポジトリの実スナップショットは変更しません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-snapshot-update-boundary/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/test.html#snapshot-testing)
