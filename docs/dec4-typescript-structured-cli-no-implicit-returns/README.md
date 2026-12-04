# 検査CLIの分岐が結果を返さないケースを noImplicitReturns で見つける

どの分岐も機械向けの状態を返す形にし、新しい分岐が暗黙の undefined にならないか型検査します。この例は実CLIの挙動を変更しません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-structured-cli-no-implicit-returns/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/tsconfig/#noImplicitReturns)
