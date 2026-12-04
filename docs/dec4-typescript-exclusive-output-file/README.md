# ローカルCLIで成果物の既存ファイルを誤って上書きしない

書き込みの前に存在確認をしてから通常書き込みを行うのではなく、作成時に `wx` を指定します。既存の場合は `EEXIST` で止め、以前の結果を保持します。これはローカルな合成例で、ネットワークストレージや部分書き込みの成功までは保証しません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-exclusive-output-file/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/fs.html#file-system-flags)
