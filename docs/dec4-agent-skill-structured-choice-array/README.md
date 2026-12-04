# 複数の選択値は文字列連結ではなく配列で保持する

結果方式の選択は配列にすると、カンマを含む名前を別選択と誤認しません。ゼロ、1、2件を区別し、1件ならカンマがあっても配列を保ちます。

[合成例](fixture.json)。Node標準検証: `node --test docs/dec4-agent-skill-structured-choice-array/fixture.test.mjs`。

一次資料: [公式資料](https://json-schema.org/understanding-json-schema/reference/array)。
