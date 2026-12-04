# 非同期の検査が終わったときだけ一度通知する

待機表示は視覚的に続け、中間更新はここでは読み上げの対象にしません。同じrun IDの終了結果は再送でも一度だけ通知します。状態表示のために操作中の焦点を動かしません。合成イベントの検証であり、読み上げ装置の実測ではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-single-terminal-status/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)。
