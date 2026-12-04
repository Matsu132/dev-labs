# 処理結果を変えずにローカル診断イベントを購読する

出力データと診断を別にします。この例は固定の工程名だけを扱い、入力値を通知しません。購読処理が同期で走るため、本番で購読する場合は短く保ち、例外を外へ出さないようにします。ログ収集器や通信は不要です。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-diagnostic-channel/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/diagnostics_channel.html#diagnostics-channel)
