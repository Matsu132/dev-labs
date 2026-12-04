# 診断の表示件数を絞っても総数を表示件数に置き換えない

表示上限は表示だけの設定です。総数が記録されているときには省略分を区別し、総数が不明なら省略数を推測しません。元の合成レポートの並びや内容を変更しません。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-report-display-counts/check.test.mjs
```

[一次資料](https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html)
