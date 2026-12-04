# コード用インライン例の中のバッククォートを残す

内側にバッククォートを含むインラインコードでは、外側に内側の連続個数より長い区切りを使えます。以下は合成値をコピーするための例で、実行する命令ではありません。

- `demo`
- ``label`name``
- ```label``name```

テストはこの3例の区切り長と元値だけを確認します。汎用のCommonMarkパーサーではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-copyable-code-spans/fixture.test.mjs`。

一次資料: [公式資料](https://spec.commonmark.org/0.31.2/#code-spans)。
