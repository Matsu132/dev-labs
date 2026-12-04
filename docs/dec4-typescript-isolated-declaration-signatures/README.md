# 公開宣言の生成に必要な注釈を isolatedDeclarations で確かめる

公開関数に戻り値の注釈を付けると、この合成例では宣言を作る要件を満たせます。このオプションはすべての型チェックを不要にするものではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、通信、公開は不要です。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-isolated-declaration-signatures/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#isolatedDeclarations)
