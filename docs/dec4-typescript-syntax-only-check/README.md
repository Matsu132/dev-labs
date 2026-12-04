# CLIを起動せず構文だけを確認する

`node --check` は指定した JavaScript の構文を起動せずに確認します。構文が正しくてもパッケージ解決、型、動作の保証はありません。合成例は通常実行時だけ出力する文字列を置きます。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-syntax-only-check/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/cli.html#-c---check)
