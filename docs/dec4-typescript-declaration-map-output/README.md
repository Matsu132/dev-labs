# declarationMap の出力を実行時ソースマップと区別する

宣言に含める参照と、それが示す元ソースをローカルの生成物だけで確認します。実行時スタックのJavaScriptマップではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-declaration-map-output/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#declarationMap)
