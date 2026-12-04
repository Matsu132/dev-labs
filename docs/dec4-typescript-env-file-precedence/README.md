# 複数 .env と既存プロセス環境の優先順位を確認する

二つの固定環境ファイルを Node に渡します。まず空の子プロセス環境で後のファイルが勝つことを確認し、次に合成値を一件だけ入れて既存値が優先されることを確認します。親プロセスの環境をコピーしたり実際の .env を読んだりしません。ファイルにしかないキーも保持されることを確認します。

```sh
node --test docs/dec4-typescript-env-file-precedence/check.test.mjs
```

リポジトリ直下から実行できます。依存インストール、外部接続なし。

[Node.js 公式ドキュメント](https://nodejs.org/api/cli.html#--env-filefile)
