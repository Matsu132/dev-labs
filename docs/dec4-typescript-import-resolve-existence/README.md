# ESMの解決結果と、ファイルが存在することを区別する

同じローカルモジュールから、存在する合成ファイルと存在しないファイルの相対指定を `import.meta.resolve` に渡します。この例ではどちらも `file:` URL に解決されます。取得できた URL を存在確認済みとは扱いません。ローカルファイルとして存在を調べる処理は分けます。パッケージ名や外部 URL の解決まで同じ結果になるという意味ではありません。

リポジトリ直下から、依存や接続なしで確認できます。

```sh
node --test docs/dec4-typescript-import-resolve-existence/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/esm.html#importmetaresolvespecifier)
