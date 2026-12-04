# パンくずで現在の検査ガイドを一つだけ示す

パンくずはブラウザー履歴ではなく、案内の階層です。合成のdev-labsガイドでは、一覧とツール紹介が上位、結果の見方が現在地です。最後の項目にだけ現在位置を明示します。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-breadcrumb-current/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/)。
