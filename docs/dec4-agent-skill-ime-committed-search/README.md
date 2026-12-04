# 日本語変換中の入力を検索の確定値にしない

変換開始後の中間 input は表示欄に残しても、確定検索には使いません。変換終了時の値で検索し、その後で同じ値を通知する通常入力が来た場合は重ねて検索しません。合成イベントは実機IMEのイベント順を保証しません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-ime-committed-search/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/TR/uievents/#events-compositionevents)。
