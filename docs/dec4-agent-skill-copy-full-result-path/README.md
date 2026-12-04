# 省略して表示してもコピー用の相対パスは保つ

結果カードでは画面幅に合わせてパスを短く表示しますが、全文欄では元値をそのまま出します。空白と日本語を含む相対パスを使い、操作対象は全文だと伝えます。実クリップボードやシェルは使いません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-copy-full-result-path/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)。
