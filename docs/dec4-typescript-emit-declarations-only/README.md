# JavaScriptは別のツールに任せ、型宣言だけを出力する

同じ出力先にJavaScriptを重複生成しないよう、合成モジュールでは型宣言だけを出力します。JavaScript側の生成器、既存成果物や配布設定は変更しません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-emit-declarations-only/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#emitDeclarationOnly)
