# 行形式レポートの途中までを全件検査済みと区別する

行ごとに JSON として読めることは全件を受け取った証明ではありません。これは合成の出力契約にだけ完了行を加える例で、JSON Lines 自体が完了行を要求するわけではありません。改行の有無はこの例の完了判定に使いません。

リポジトリ直下から、保存した合成例だけをテストします。

```sh
node --test docs/dec4-typescript-jsonl-report-completion/check.test.mjs
```

[関連する一次資料](https://jsonlines.org/)
