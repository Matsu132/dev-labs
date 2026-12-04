# 幅が狭いときも結果と操作を同じ順で保つ

幅320 CSS pxを想定する狭い配置では1列、広い配置では2列です。各カードの必須結果の後に操作を置き、固定最小幅を両列に強制する対照例は横にはみ出します。固定幅の計算とサンプルの順序を検査するだけで、ブラウザーの適合試験ではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-narrow-result-card/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)。
