# 途中修正ではユーザーが指定した差分だけを取り込む

最初に受領した条件と次の依頼を別に保存します。利用者から『幅だけ変更』と言われたら、色や題名を引き続き維持します。

1. 次の指示で明示的に変わった項目を抽出する。
2. 知らない項目や条件を黙って無視したり、新しい既定値に置き換えたりせず確認する。
3. 変更した点と維持した点を区別して報告する。合成例では幅だけを変える場合と、未知の項目を拒む場合を扱います。

[合成フィクスチャ](fixture.json)は実測結果ではありません。

検証: `node --test docs/dec4-agent-skill-multi-turn-invariants/fixture.test.mjs`。外部接続や追加依存は不要です。

一次資料: [公式ガイド](https://developers.openai.com/api/docs/guides/evaluation-best-practices)。
