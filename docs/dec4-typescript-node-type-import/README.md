# Node の TypeScript 型除去で型専用 import を明示する

`good.ts` は型名を `type` で明示し、実行時の `shade` は値として読み込みます。対照の `bad.ts` では Node が `Shade` を実行時の名前として解決し、失敗します。Node の TypeScript 直接実行は型チェックや tsconfig によるビルドの代替ではありません。比較は既定の型除去が使える対応バージョンで行います。

## ローカルで確認

リポジトリ直下から実行します。依存インストール、公開、外部接続は不要です。

```sh
node --test docs/dec4-typescript-node-type-import/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/typescript.html#importing-types-without-type-keyword)
