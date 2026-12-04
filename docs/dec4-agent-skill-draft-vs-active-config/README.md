# 保存前の案と適用中の設定値を分けて表示する

変更画面に新しい値が見えても、この時点の検査で使うのは適用中の値です。架空の改行設定で、プレビューには案、条件の確認欄には適用中の値を表示します。差がない場合と差がある場合を分け、何も保存しません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-draft-vs-active-config/fixture.test.mjs`。

一次資料: [公式資料](https://design-system.service.gov.uk/patterns/check-answers/)。
