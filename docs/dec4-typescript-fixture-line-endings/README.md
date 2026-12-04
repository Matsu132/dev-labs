# 保存済みの行形式をLF・CRLF・最終改行なしで揃えて読む

この合成検査では内部の空行を捨てません。最後のレコードは終端に改行がなくても読み、LF/CRLF だけの差では位置が変わらないことを検査します。レコード内容やJSONLの妥当性は検査しません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-fixture-line-endings/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/readline.html#example-read-file-stream-line-by-line)
