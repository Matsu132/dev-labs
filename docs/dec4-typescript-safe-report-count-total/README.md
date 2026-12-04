# 個々の件数が安全でも合計が範囲を超えたら整数で報告しない

入力の件数を非負の安全な整数に限り、加算前に残りの範囲に収まるかを調べます。欠落、無効な件数、合計の範囲超過、実測0を別に扱います。識別子やBigIntの保持は扱いません。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-safe-report-count-total/check.test.mjs
```

[一次資料](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-number.issafeinteger)
