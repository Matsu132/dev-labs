# 不透明な識別番号をJSON文字列として往復させる

識別番号は算術を使う数ではありません。合成15桁と16桁の隣接番号を文字列で往復させ、計測件数は別の数値として記録します。正確に表せない数値では、十六桁の隣接した番号が等しいと判定される対照を確認します。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-large-identifier-json/fixture.test.mjs`。

一次資料: [公式資料](https://www.rfc-editor.org/rfc/rfc8259#section-6)。
