# 表示中のページと、出力に含める範囲を区別する

架空の12件では、絞り込み後7件、現在ページは3件です。出力前に『現在ページ』『絞り込み後』『全件』を分け、選んだ範囲と件数を同時に表示します。このガイドはプレビューだけで、書き出しを行いません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-select-export-scope/fixture.test.mjs`。

一次資料: [公式資料](https://design-system.service.gov.uk/components/pagination/)。
