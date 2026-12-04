# 入力一覧の一部だけ失敗したとき正常な検査結果まで捨てない

別々の入力の結果を、完了順ではなく入力の順番に対応させます。処理はインメモリの合成Promiseだけで、失敗理由の原文、再実行、あるいは合計が得られたという判断を含めません。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-partial-report-import/check.test.mjs
```

[一次資料](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise.allsettled)
