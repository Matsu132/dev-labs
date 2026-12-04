# 総件数が不明な検査に割合を表示しない

3/5件が計測できるときは値付き progress です。総件数が不明なら value 属性を省きます。検査終了時は状態文と結果に切り替えます。架空のHTML断片で属性の違いを確認するだけで、経過時間は推測しません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-indeterminate-progress/fixture.test.mjs`。

一次資料: [公式資料](https://html.spec.whatwg.org/multipage/form-elements.html#the-progress-element)。
