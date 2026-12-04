# 合成CLI警告の発生元を --trace-warnings で確認する

警告があることと実行の失敗は別です。合成CLIの終了コードと警告コードは同じままで、詳細フラグを付けた場合だけ最初の呼出元をたどれます。実運用のログを共有する際に発生元の絶対パスを含める手順ではありません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-trace-warning-origin/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/cli.html#--trace-warnings)
