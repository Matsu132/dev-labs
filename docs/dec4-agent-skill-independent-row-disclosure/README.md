# 同じ一覧の詳細を行ごとに開閉できるようにする

別々の診断の詳細は、それぞれのボタンとパネルを持ちます。二件を同時に開き、片方だけ閉じてももう片方は残ります。状態モデルが各行のaria-expandedに対応することを見ます。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-independent-row-disclosure/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)。
