# 期待する型エラーが消えたときにも型テストを失敗させる

合成APIの禁止入力を守るための負の型テストです。禁止が消えてコメントが不要になる場合は型チェックを失敗させます。実コードの診断を隠す用途とは別です。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-required-type-errors/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-9.html#-ts-expect-error-comments)
