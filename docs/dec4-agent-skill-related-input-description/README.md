# 入力欄の名前とは別に補助説明を結び付ける

架空の結果JSON欄では、項目名は短く、最大サイズは補足にします。補足のIDをaria-describedbyで関連付け、名前に全説明を詰め込みません。IDが異なる対照例では説明の参照が届きません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-related-input-description/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/#describing-elements)。
