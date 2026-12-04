# 結果表で現在の並べ替えを伝える

列の並べ替えは、現在の列だけにaria-sortを持たせます。昇順と降順は明示し、別列へ切り替えた後に古い列の状態は残しません。行のIDと件数の関係は維持します。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-sortable-result-table/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)。
