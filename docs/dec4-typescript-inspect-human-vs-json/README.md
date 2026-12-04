# 人向けのオブジェクト表示を安定させ、保存形式には使わない

`util.inspect` のソートは同じ Node での人向け確認を読みやすくします。表示形式は保存データの契約ではないため、機械向けコードは別の JSON にします。表示の全文が Node の版をまたいで固定だとは扱いません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-inspect-human-vs-json/check.test.mjs
```

[一次資料](https://nodejs.org/api/util.html#utilinspectobject-options)
