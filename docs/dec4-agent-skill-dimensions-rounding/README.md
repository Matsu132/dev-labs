# 寸法の換算と表示丸めを分ける

合成の幅上限は12.000 mmです。同じ単位で比較してから小数第1位の表示を作ります。12.004 mmは表示上12.0 mmでも上限超過、1.2 cmは上限に一致します。単位不明は保留です。

合成例では入力を小数3桁以内に制限し、整数マイクロメートル相当に直して比較します。工業測定・許容差や現場判断ではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-dimensions-rounding/fixture.test.mjs`。

一次資料: [公式資料](https://www.bipm.org/en/publications/si-brochure)。
