# 非同期のローカル検証エラーを await assert.rejects で待って判定する

合成レコードの検査関数は Promise を返すため、同期例外のアサーションではなく `await assert.rejects` で待ちます。期待する固定コードと違う場合はテストを成功させません。エラーの文面は判定に使いません。

リポジトリ直下から実行する合成テストです。

```sh
node --test docs/dec4-typescript-awaited-assert-rejects/check.test.mjs
```

[Node.js 公式資料](https://nodejs.org/api/assert.html#assertrejectsasyncfn-error-message)
