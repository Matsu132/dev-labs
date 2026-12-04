# NodeのTypeScript直接実行向け相対拡張子を配布JSの形式へ書き換える

明示の相対 `.ts` 指定を TypeScript が生成JSの相対 `.js` に書き換えることを確認します。aliasや bare specifier の書き換えは対象外です。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-rewrite-ts-import-extensions/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/tsconfig/#rewriteRelativeImportExtensions)
