# 更新できなかったとき旧結果と新しい入力を取り違えない

合成の検査では新しい入力が読めない場合、前回の結果は閲覧できても新入力の結果として表示しません。旧入力名と失敗した新入力を別々に表示します。正常なら新しい結果で置き換えます。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-retain-old-result-provenance/fixture.test.mjs`。

一次資料: [公式資料](https://design-system.service.gov.uk/components/notification-banner/)。
