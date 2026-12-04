# 待機なしで期限直前と期限到達をテストする

期限判定を `Date.now()` に基づく小さな関数として切り出し、テストコンテキストで Date のみを固定します。tick は実時間を進めるのではなくモック時計を動かします。テストコンテキストの終了後にはモックが解除されます。実際のタイマー間隔や処理時間は測りません。

```sh
node --test docs/dec4-typescript-mock-clock/check.test.mjs
```

リポジトリ直下から実行できます。依存インストール、外部接続なし。

[Node.js 公式ドキュメント](https://nodejs.org/api/test.html#timersenableenableoptions)
