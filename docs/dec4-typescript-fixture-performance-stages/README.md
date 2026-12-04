# ローカルフィクスチャ処理の区間を固定名で計測する

解析と検査で固定の別名を使い、処理件数と期間を観測します。これは各区間を識別するための例で、テストは速さに上限をもうけません。同時実行する計測に固定名を再利用する設計ではありません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-fixture-performance-stages/check.test.mjs
```

[一次資料](https://nodejs.org/api/perf_hooks.html#performancemeasurename-startmarkoroptions-endmark)
