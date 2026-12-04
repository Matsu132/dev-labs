# ページに表示中の範囲と全件数を明示する

保存診断が13件なら、1ページ目では1–5件、3ページ目では11–13件と表示します。無効なページに空の成功一覧は出しません。最終ページには次を表示せず、元結果は読み替えません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-saved-results-pagination/fixture.test.mjs`。

一次資料: [公式資料](https://design-system.service.gov.uk/components/pagination/)。
