# 既存の JavaScript CLI を書き換えず checkJs と JSDoc で段階的に検査する

固定の JavaScript API を変換せずに JSDoc の引数型を検査します。既存のスクリプト実行やJavaScript出力は行いません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-check-js-jsdoc/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/tsconfig/#checkJs)
