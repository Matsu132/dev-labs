# 生成されたNode CLIを package.json の bin 名と実ファイルで確かめる

固定した合成の bin 名が既知の生成パスと一致し、Node の shebang が付いているか確認します。実行する対象はソース同梱の固定ファイルだけです。npm のグローバル導入や実行権限、OSごとのランチャー動作を検証する例ではありません。

リポジトリ直下から実行します。外部通信なし。

```sh
node --test docs/dec4-typescript-generated-cli-bin-entry/check.test.mjs
```

[一次資料](https://docs.npmjs.com/cli/configuring-npm/package-json#bin)
