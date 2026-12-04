# 公開宣言がどの条件から解決されたかを利用側の型チェックで確認する

型チェックを通った場合でも、期待した条件の宣言を参照したかを合成consumerで確認します。ここでは TypeScript 7 の保存テストだけが固定分類し、トレースの生の絶対パスを表示する手順や任意の版の出力を解析するライブラリではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-public-type-resolution-trace/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/tsconfig/#traceResolution)
