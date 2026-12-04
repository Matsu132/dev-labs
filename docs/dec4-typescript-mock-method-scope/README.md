# テスト単位のモックを使い、次のテストに置換を持ち越さない

`t.mock.method()` で置き換えた関数の戻り値、回数、引数をテストします。続く通常のテストでは、同じオブジェクトが元のメソッドに戻っていることを確認します。別ファイルのプロセス分離に頼る例ではありません。非同期処理を残したままテストを終了する設計には使いません。

```sh
node --test docs/dec4-typescript-mock-method-scope/check.test.mjs
```

リポジトリ直下から実行できます。依存インストール、外部接続なし。

[Node.js 公式ドキュメント](https://nodejs.org/api/test.html#mocking)
