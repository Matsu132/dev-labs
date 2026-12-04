# 無指摘だけでなく未検査の理由をエージェントの結果に残す

無指摘と未検査は別に報告します。適用する必要がなかった場合と、この検査器の対象外で判定できなかった場合も区別します。ここで使う小さな coverage 契約は合成例であり、SARIF の実装ではありません。

リポジトリ直下から、保存した合成例だけをテストします。

```sh
node --test docs/dec4-typescript-checked-skip-report/check.test.mjs
```

[関連する一次資料](https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html)
