# NodeNext と bundler で拡張子なしの ESM 相対 import を比較する

この合成 ESM の相対指定は、bundler を想定した型検査と NodeNext の直接実行を想定した検査で扱いが違います。NodeNext では出力先の `.js` を明記する例を検証します。バンドルや配布は行いません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-node-bundler-extension-resolution/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#moduleResolution)
