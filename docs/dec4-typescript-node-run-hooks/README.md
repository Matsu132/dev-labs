# ローカルの package スクリプトを Node --run で選ぶときに自動フックの有無を区別する

Node --run はこの例の package.json にある対象を実行しますが、npm 互換を目的とせず、preverify と postverify は自動では動きません。前後の手順に依存する実プロジェクトでは、置き換える前に必要な準備を確認してください。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-node-run-hooks/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/cli.html#--run)
