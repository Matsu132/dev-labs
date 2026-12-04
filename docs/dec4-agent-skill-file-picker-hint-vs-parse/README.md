# ファイル選択のヒントと中身のローカル検証を分ける

同じ名前の report.json を選択できても、内容がJSONとは限りません。accept は選択のヒント、ローカル解析は内容の判定です。読み取れた内容を外部に送信するものではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-file-picker-hint-vs-parse/fixture.test.mjs`。

一次資料: [公式資料](https://html.spec.whatwg.org/multipage/input.html#attr-input-accept)。
