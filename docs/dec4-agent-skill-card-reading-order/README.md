# 手順カードの表示順と文書順を揃える

保存JSONの選択、検査、結果確認は依存する順番です。CSSで位置だけを逆転させると、文書を順に読む場合は別の順になります。合成の正例は両方の順が一致し、負例は最初と最後のカードをCSSの順序指定だけで交換します。

このテストは固定HTML例の文書順と記述されたCSS順を読みます。ブラウザーのレイアウトや読み上げ装置の実測結果ではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-card-reading-order/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/WCAG21/Techniques/css/C27)。
