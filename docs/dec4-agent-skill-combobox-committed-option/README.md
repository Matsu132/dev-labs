# 候補を選んだ場合だけ検査対象のIDを確定する

候補リストへの入力と、利用者による候補選択は別です。架空のカタログで選択確定時だけ対象IDを渡し、候補に無い入力やEscで閉じた場合にIDを推定しません。実ホスト操作は行いません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-combobox-committed-option/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)。
