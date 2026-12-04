# noImplicitOverride で基底クラスの名前変更による見落としを検知する

上書きの意図を明示し、注釈不足と基底側の改名で一致しなくなった例を別々に検査します。実行時の互換性を判定する例ではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-explicit-method-overrides/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#noImplicitOverride)
