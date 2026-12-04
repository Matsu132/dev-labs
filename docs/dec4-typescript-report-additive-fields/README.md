# 報告にフィールドが追加されても既知の小さい契約だけを取り込む

同じ対応版の追加項目だけは許容し、出力は知っている固定項目だけから組み立てます。必須項目の欠落、型不一致、未対応版とは扱いを分けます。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-report-additive-fields/check.test.mjs
```

[一次資料](https://json-schema.org/understanding-json-schema/reference/object#additionalproperties)
