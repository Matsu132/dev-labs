# rootDirとoutDirがつくるCLI公開パスを確認する

同じソースでもコンパイラが保存する相対階層は rootDir によって変わります。期待する公開入口の相対パスが存在するか、一時出力先のJSと宣言を別々に確認します。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-rootdir-emit-entry/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/tsconfig/#rootDir)
