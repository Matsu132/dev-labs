# レポートの明示された版だけを読み、未対応版を判定前に分ける

保存レポートに書かれた版だけに対応する解釈を適用します。後続欄が似ていても版なしや未対応版は分類しません。合成2版の例で、自動移行や実レポートへの対応は行いません。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-explicit-report-version/check.test.mjs
```

[一次資料](https://json-schema.org/understanding-json-schema/reference/conditionals)
