# 同じdual packageを読むESMとCommonJSの宣言形式を対応づける

ESM入口とCommonJS入口に、それぞれの形式と内容に合う宣言を付けます。一方に誤った宣言を渡した場合は、片側の利用者だけが失敗することを確認します。配布やnpm導入は不要です。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-dual-consumer-declarations/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-7.html#packagejson-exports-imports-and-self-referencing)
