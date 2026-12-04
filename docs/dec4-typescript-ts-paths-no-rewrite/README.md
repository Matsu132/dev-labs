# paths の型チェック成功と出力 import の書き換えを区別する

TypeScript コンパイラが合成名を解決できても、生成された import は同じ名前のままです。実行側で解決させる仕組みとは別であり、ここでは alias を実行しません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-ts-paths-no-rewrite/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/docs/handbook/modules/reference.html#paths-does-not-affect-emit)
