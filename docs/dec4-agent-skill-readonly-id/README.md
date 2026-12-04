# 閲覧できる結果IDを操作不可なボタンと分ける

架空の結果IDを読み取り専用欄か通常テキストで表示し、まだ使えない適用操作だけを無効にします。readonly は送信防止ではないため、ここにフォームも送信処理も置きません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-readonly-id/fixture.test.mjs`。

一次資料: [公式資料](https://html.spec.whatwg.org/multipage/input.html#the-readonly-attribute)。
