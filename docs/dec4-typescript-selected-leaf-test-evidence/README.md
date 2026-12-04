# 選択したテストが実際には一件も走らない成功を証跡から除く

名前の絞り込みが何にも一致しない場合でも、テストプロセスは成功で終われます。ここでは固定合成名前の leaf 行を確認して、ファイル単位の集計や終了0だけでは検証済みと見なしません。一般のTAPやネストした全ケースを解析する例ではありません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-selected-leaf-test-evidence/check.test.mjs
```

[一次資料](https://nodejs.org/api/test.html#filtering-tests-by-name)
