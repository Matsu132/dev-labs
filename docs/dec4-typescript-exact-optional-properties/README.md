# 設定の省略と undefined を型テストで区別する

設定に項目がない場合を既定値として扱う契約では、プロパティが任意であることと `undefined` を明示的に設定できることを分けます。両方を受理する設計なら型に `undefined` を含めます。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、通信、公開は不要です。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-exact-optional-properties/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#exactOptionalPropertyTypes)
