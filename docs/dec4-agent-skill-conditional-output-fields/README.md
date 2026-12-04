# 完了と要確認で必要な内容を切り替える

架空の保存JSON検査では、完了なら観測結果の件数が必須、要確認なら不足理由が必須です。0件は観測された数として有効です。例では異なる状態を暗黙に推定せず、[条件付きスキーマ](schema.json)を提示します。

テストは合成例の必須キーをローカルで模擬判定するものです。汎用JSON Schemaバリデータの適合テストではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-conditional-output-fields/fixture.test.mjs`。

一次資料: [公式資料](https://json-schema.org/understanding-json-schema/reference/conditionals)。
