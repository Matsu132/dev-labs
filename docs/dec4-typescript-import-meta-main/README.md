# ESMの直接起動とライブラリとしての import を分離する

Nodeの `import.meta.main` を使うと、直接起動したときだけCLI部分を呼べます。この例は新しい Node が必要です。通常の import で動く初期化処理をすべて止める仕組みではなく、CLIを明示的な条件の内側に移す使い方です。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-import-meta-main/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/esm.html#importmetamain)
