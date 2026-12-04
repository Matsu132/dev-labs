# 標準テストがファイル間でプロセスを分離する範囲を確認する

合成の2ファイルは同じモジュールを import します。Node のプロセス分離で各ファイルが独立し、一方でのメモリ上の変更がもう一方に渡りません。この実験は同じファイル内のケースやファイルシステムなどの共有状態にまで分離を保証するものではありません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-test-file-process-isolation/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/test.html#test-runner-execution-model)
