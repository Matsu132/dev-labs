# 内部宣言を除いた後の公開署名を利用側の型検査で確認する

宣言から内部宣言を省略することと、公開宣言が自己完結していることは別です。合成consumerで生成済み宣言を型チェックして見落としを防ぎます。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-strip-internal-consumer/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/tsconfig/#stripInternal)
