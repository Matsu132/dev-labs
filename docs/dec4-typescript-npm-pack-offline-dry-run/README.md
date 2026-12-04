# npm packの一覧確認をローカル合成例で行い、ライフサイクルを起動しない

手順は依存のない合成パッケージのルートで引数なしの pack を実行します。dry-run だけに依存せず、依存取得禁止の `--offline` とライフサイクルを動かさない `--ignore-scripts` を明示します。レジストリ、インストール、公開は使いません。npm が必要です。

リポジトリ直下から実行します。外部通信なし。

```sh
node --test docs/dec4-typescript-npm-pack-offline-dry-run/check.test.mjs
```

[一次資料](https://docs.npmjs.com/cli/commands/npm-pack/)
