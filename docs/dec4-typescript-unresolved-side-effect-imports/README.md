# 副作用だけの import で打ち間違えたローカルモジュールを検出する

値を読み込まない import も誤記の対象です。空の既存モジュールと存在しない合成名を型検査するだけで、初期化処理は走りません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-unresolved-side-effect-imports/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#noUncheckedSideEffectImports)
