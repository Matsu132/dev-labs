# CLIが失敗結果を書き終えてから正しい終了コードを返す例

合成例では先に結果を標準出力に置き、利用者向け診断は標準エラーに分けます。`process.exitCode` を設定したら自然終了するため、出力キューを打ち切る即時終了を呼びません。エラーを成功に置き換えるのではなく、終了コードと結果の両方で失敗を示します。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-exitcode-output/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/process.html#processexitcode)
