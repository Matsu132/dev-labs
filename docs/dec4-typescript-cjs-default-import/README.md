# CommonJSをESMから使うときに既定の読み込みを確認する

CommonJSの `module.exports` は default import として受け取れます。名前付き import は Node の静的な検出に頼るため、合成例のように実行時に作る名前がすべて見つかるわけではありません。CommonJS のすべての名前付き import が失敗するという意味ではありません。

リポジトリ直下から次の標準テストを実行します。依存・外部接続は不要です。

```sh
node --test docs/dec4-typescript-cjs-default-import/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/esm.html#interoperability-with-commonjs)
