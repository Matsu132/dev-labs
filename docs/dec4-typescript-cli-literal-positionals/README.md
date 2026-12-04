# CLIの -- 以降を位置引数として渡して合成ファイル名とオプションを混同しない

解析器に `--` を渡すと、その後ろの `--label` はオプション名ではなく位置引数になります。この例は文字列の分類だけを行い、ファイルの読み込みや操作は行いません。未知フラグの診断は別の契約です。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-cli-literal-positionals/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/util.html#utilparseargsconfig)
