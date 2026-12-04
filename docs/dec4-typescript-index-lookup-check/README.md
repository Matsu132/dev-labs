# 索引で取得する値が存在しない場合を型チェックで明示する

既知の `primary` に対して、辞書にあるか不明なキーは不在を確認してから使います。保存合成ケースの欠落を判定する型検査であり、実行時の辞書検証に代わるものではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、通信、公開は不要です。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-index-lookup-check/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess)
