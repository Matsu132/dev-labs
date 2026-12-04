# 短い表示でも文字のまとまりと元の値を保つ

切り詰めは表示だけに適用します。利用者が一文字とみなすまとまりに沿って、結合文字や複数コードポイントの絵文字を途中で切らずに先頭2まとまりを表示します。元の値はコピー・保存向けに保持します。

Node標準の Intl.Segmenter を使います。これはフォント幅、見た目上の占有幅、折り返し規則の検査ではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-grapheme-shortening/fixture.test.mjs`。

一次資料: [公式資料](https://unicode.org/reports/tr29/)。
