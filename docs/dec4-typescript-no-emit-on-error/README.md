# 型エラー時に noEmitOnError が新しい成果物を出さないことを確認する

型エラーのある新しい出力は生成されませんが、設定は過去にできた別の生成物を削除しません。出力先の存在だけでは現在のビルド成功と判断しない例です。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-no-emit-on-error/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#noEmitOnError)
