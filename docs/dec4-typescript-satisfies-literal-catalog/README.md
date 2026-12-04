# 型付き設定の許容キーを検証しながらリテラル型を保持する

合成の許容キーと値型を `satisfies` で照合し、`as const` で保持した個別リテラルを利用側の検査に使います。広い型注釈だけの例では個別値のリテラルを保持しないことも確認します。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、通信、公開は不要です。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-satisfies-literal-catalog/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html#the-satisfies-operator)
