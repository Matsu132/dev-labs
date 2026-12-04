# 空白や # を含む同梱ファイル名を正しいファイルURLに変換する

ローカルパスから URL を組み立てるときは、文字列連結や `new URL(path)` の代わりに `pathToFileURL` を使います。空白と # をファイル名の一部として保持し、`fileURLToPath` で戻せます。合成テキストを一時ディレクトリで読むだけで、外部の URL や任意のパスを受け付けません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-literal-file-url/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/url.html#urlpathtofileurlpath-options)
