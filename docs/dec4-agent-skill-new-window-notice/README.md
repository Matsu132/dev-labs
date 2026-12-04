# 同じ画面の詳細と別ウィンドウを区別する

同画面で詳細へ移るリンクには不要な警告を付けず、新しいウィンドウを指定する案内では開く場所が変わることを事前に明示します。合成HTMLは外部のURLを使わず、リンクを実際に開くテストも行いません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-new-window-notice/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/WCAG21/Techniques/general/G201)。
