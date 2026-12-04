# 検査記録が空か、絞り込みでゼロかを分ける

最初から保存結果がない場合はデータの準備、元記録は存在するが見えない場合は条件を外すことが次の操作です。どちらも検査の合否や実行有無を推測しません。

[合成例](fixture.json)。Node標準検証: `node --test docs/dec4-agent-skill-empty-vs-filtered-none/fixture.test.mjs`。

一次資料: [公式資料](https://www.carbondesignsystem.com/building-blocks/core/patterns/empty-states)。
