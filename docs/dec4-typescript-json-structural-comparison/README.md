# JSONフィクスチャのキー順だけの差と配列順の差を分ける

保存形式のテストでは、オブジェクトのキーが並び替わっただけか、意味が変わったかを区別します。ここでは配列の順序と必須項目の存在には意味があります。文字列出力そのものの整形保証が必要なら、別のテストで比較します。

リポジトリ直下から実行する合成テストです。

```sh
node --test docs/dec4-typescript-json-structural-comparison/check.test.mjs
```

[Node.js 公式資料](https://nodejs.org/api/assert.html#assertdeepstrictequalactual-expected-message)
