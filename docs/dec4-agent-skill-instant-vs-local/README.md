# 日時の表示値と比較用の時点を分ける

オフセットを含む保存済み日時だけを比較に使います。同じ瞬間を異なる現地表示で表せますが、同じ時計表示でもオフセットが違えば別の瞬間です。オフセットがない値から利用者のタイムゾーンを推測しません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-instant-vs-local/fixture.test.mjs`。

一次資料: [公式資料](https://www.rfc-editor.org/rfc/rfc3339#section-5.6)。
