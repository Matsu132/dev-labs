# 同じページ送りを上下に繰り返す場合の名前を揃える

架空の診断一覧の上と下のページ送りは、目的、リンク先、現在地、表示順が同じです。この場合は両方に同じアクセシブル名を付けます。異なる目的のナビゲーションへ同じ名前を付ける話ではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-identical-pagination-labels/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/#navigation)。
