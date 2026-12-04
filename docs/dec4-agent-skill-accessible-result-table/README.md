# 短い結果表に目的と行列の見出しを付ける

どの値がどの確認項目の結果か、表の見出しから読み取れるようにします。合成例では `caption` が表の目的、`th scope="col"` が列名、`th scope="row"` が項目名です。対照例では項目名を通常データセルに変え、同じ値でも行見出しの情報が失われます。

これは既知の例のマークアップを確認した結果です。アクセシビリティ適合宣言や読み上げ実機の確認を意味しません。

[合成フィクスチャ](fixture.json)。ローカル検証: `node --test docs/dec4-agent-skill-accessible-result-table/fixture.test.mjs`。追加依存、外部通信、実アカウントなし。

一次資料: [公式資料](https://www.w3.org/WAI/tutorials/tables/one-header/)。
