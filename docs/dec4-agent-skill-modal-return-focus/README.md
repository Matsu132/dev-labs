# 詳細を閉じたら開いたボタンに戻る

架空の検査一覧の2つの詳細ボタンを区別します。Escapeでも明示した閉じる操作でも、ダイアログを開いた操作位置へ戻します。起点の診断行がすでに無くなった場合だけ、一覧の導入に戻します。合成状態モデルであり、フォーカスの実機試験ではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-modal-return-focus/fixture.test.mjs`。

一次資料: [公式資料](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)。
