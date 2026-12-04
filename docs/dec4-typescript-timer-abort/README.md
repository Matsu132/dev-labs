# 取り消せるローカル待機を AbortSignal 付きタイマーで確認する

合成例は待機だけを中止します。中止が発生したら `AbortError` で判別し、普通に完了した場合とは区別します。実行済みの処理を巻き戻すものではありません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-timer-abort/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/timers.html#timers-promises-api)
