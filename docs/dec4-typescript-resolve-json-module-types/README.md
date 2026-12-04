# 保存済み合成JSONから得られる型を resolveJsonModule で検査する

固定した保存JSONを TypeScript が読むときの型だけを確認します。動的な入力の検証や、Nodeの実行時 import 属性の代替ではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-resolve-json-module-types/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/tsconfig/#resolveJsonModule)
