# 分岐の想定外のフォールスルーを型チェックで早く見つける

戻り値をまとめる空の case と、具体的な処理を持つ意図しない分岐の通過を区別します。合成の表示ラベルだけを扱います。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-no-switch-fallthrough/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#noFallthroughCasesInSwitch)
