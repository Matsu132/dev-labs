# 非同期ストリーム処理の完了と失敗を pipeline で扱う

入力・変換・出力を `node:stream/promises` の `pipeline()` に渡し、解決してから完了を報告します。変換が失敗すると Promise が reject します。それまでに書いた内容を自動で巻き戻すものではないので、部分出力を許せない場合は別途設計が必要です。

リポジトリ直下から実行する合成テストです。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-stream-pipeline-errors/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-options)
