# パッケージ内から公開名で参照し、公開サブパスだけを使う実例

この fixture の `consumer.js` は `synthetic-colors` 内にあります。`exports` が公開したルートと `palette` はパッケージ名で解決できます。一方 `internal.js` は相対参照できても公開サブパスではありません。作業ディレクトリやワークスペースの設定で代用せず、公開した名前を明示します。

## ローカルで確認

リポジトリ直下から実行します。依存インストール、公開、外部接続は不要です。

```sh
node --test docs/dec4-typescript-self-reference/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/packages.html#self-referencing-a-package-using-its-name)
