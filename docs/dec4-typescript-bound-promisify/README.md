# コールバック式のメソッドを Promise に変えても this を保つ

Node形式の先頭エラー引数を持つ合成メソッドに `util.promisify` を使います。メソッドが `this` に依存する場合は、元のインスタンスに `bind` してから渡します。すでに Promise を返す関数を包む例ではありません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-bound-promisify/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/util.html#utilpromisifyoriginal)
