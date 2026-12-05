# 構造化報告の省略、未確認、ゼロを分ける

合成の印刷報告では、`wastedSheets` を依頼していなければキー自体を省略します。依頼されたが数えられない場合だけ `null`、数えて 0 枚だった場合は整数の `0` を記録します。文字列の `'0'` は数えた値としては受け入れません。

出力契約に条件を明記し、各状態ごとの例を載せます。欠落を自動的にゼロで埋めないでください。

[合成フィクスチャ](fixture.json)。ローカル検証: `node --test docs/dec4-agent-skill-structured-optional-fields/fixture.test.mjs`。追加依存、外部通信、実アカウントなし。

一次資料: [公式資料](https://json-schema.org/understanding-json-schema/reference/object)。
