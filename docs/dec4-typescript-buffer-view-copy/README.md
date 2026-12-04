# 保存用に取り出した合成バイト列をコピーと共有ビューで区別する

`Buffer.subarray()` は共有ビューです。元の領域が再利用される前に固定したい値は `Buffer.from(view)` でコピーします。レガシー `Buffer.slice()` は `TypedArray.slice()` のようなコピーではありません。実データや I/O は使いません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-buffer-view-copy/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/buffer.html#buffers-and-typedarrays)
