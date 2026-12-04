# 標準 parseArgs で CLI の未知オプションと値指定を扱う

合成ラベルとフラグだけを読むオプション定義を作ります。`strict: true` を明示し、未知のオプションと文字列値の不足を別の Node エラーコードで扱います。この例は CLI 全体や実際の設定値に触れません。

リポジトリ直下から実行する合成テストです。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-parseargs-strict/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/util.html#utilparseargsconfig)
