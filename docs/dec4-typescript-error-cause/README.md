# CLIの説明を補っても元のエラーを cause に保持する

利用者向けメッセージは「何が失敗したか」に絞り、元の例外は `Error` の `cause` 引数で保持します。説明文字列に元の詳細を連結しません。`cause` 自体は非公開ではなく、利用者向け表示に例外全体を渡さない方針は呼出側の責務です。

リポジトリ直下から次の標準テストを実行します。依存・外部接続は不要です。

```sh
node --test docs/dec4-typescript-error-cause/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/errors.html#errorcause)
