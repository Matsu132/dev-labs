# catch の値を unknown から絞り込む

JavaScript は Error 以外も投げられます。合成処理で型ガードを行い、詳細を読めない値には固定文言を返します。実ログを扱う例ではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-unknown-caught-values/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#useUnknownInCatchVariables)
