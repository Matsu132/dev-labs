# シェル展開に依存せず決まった基準から合成ファイルを選ぶ

呼出側の現在地を暗黙に使わず、明示した合成ルートに対して固定パターンを適用します。結果順が必要なら整列します。ここでは通常の一時ディレクトリだけを調べ、ホスト全体の探索、リンクや特殊ファイルの扱いは説明しません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-native-glob-local-cwd/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/fs.html#fsglobsyncpattern-options)
