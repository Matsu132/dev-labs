# ルート設定と拡張子で ESM/CJS を切り替える Node の合成例

同じ式を使い、最も近い `package.json` の `type` が `.js` の形式を決めることを確認します。`.mjs` は CommonJS パッケージ内でも ESM、`.cjs` は ESM パッケージ内でも CommonJS です。`require` の有無をこの ESM/CJS 対照例だけの観測値として使い、任意のソースに対する形式判定には使いません。

## ローカルで確認

リポジトリ直下から実行します。依存インストール、公開、外部接続は不要です。

```sh
node --test docs/dec4-typescript-module-markers/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/packages.html#packagejson-and-file-extensions)
