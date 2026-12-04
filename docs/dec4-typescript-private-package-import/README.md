# パッケージ内部だけで使う `#` エイリアスを公開名と分ける

`package.json` の `imports` は、そのパッケージ内から使う `#` 名前です。内部の相対パスを隠せますが、利用者向けの `exports` は増やしません。この例は同じ fixture 内の別パッケージからその `#` 名が使えないことも確認します。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-private-package-import/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/packages.html#subpath-imports)
