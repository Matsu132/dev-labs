# 同一言語タグか、広い言語版だけに戻る

この合成例では言語と地域だけのタグを扱います。完全一致がなければ地域を外した一般版を探し、一般版もなければ対応なしとします。例えば en-AU を要求して en-GB だけがあっても、兄弟変種へ黙って切り替えません。実翻訳は行いません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-language-lookup/fixture.test.mjs`。

一次資料: [公式資料](https://www.rfc-editor.org/rfc/rfc4647#section-3.4)。
