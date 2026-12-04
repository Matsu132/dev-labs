# 多言語診断でIDの方向と周囲の文の方向を分ける

右から左へ読む合成診断に固定のASCII結果IDを添えます。識別子はbdiと明示した方向で独立させ、値の文字順を変更しません。これは固定マークアップ例であり、表示互換や実ブラウザー結果は保証しません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-bidi-diagnostic-identifier/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/International/articles/inline-bidi-markup/)。
