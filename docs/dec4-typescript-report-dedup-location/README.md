# 同じエラーコードの別指摘を重複として捨てない

合成のスコープ、固定コード、位置がすべて一致した場合だけ重複とします。位置が不明な項目は、同じ種類の指摘でも重複とは断言しません。値やパスは報告せず、SARIFの相関仕様を実装する例でもありません。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-report-dedup-location/check.test.mjs
```

[一次資料](https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html)
