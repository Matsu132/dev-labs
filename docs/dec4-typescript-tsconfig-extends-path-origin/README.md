# 継承したtsconfigの相対includeの基準を明示する

基底で指定した相対 include は基底ファイルを基準にし、子で上書きした指定は子を基準にします。実際に選ばれた合成ファイル一覧を照合します。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-tsconfig-extends-path-origin/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/tsconfig/#extends)
