# 同じファイル名でも評価入力の内容が変わったことを見分ける

保存時に評価入力の生バイトと一緒に SHA-256 を記録します。確認時は同名の資料を読み、内容の一致を判断します。記録がない場合は確認不能で、同一とはみなしません。

これは手元の合成データの同一性だけを照合します。出力品質、送信者の身元、署名、信頼性の証明ではありません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-evaluation-input-digest/fixture.test.mjs`。

一次資料: [公式資料](https://csrc.nist.gov/projects/hash-functions)。
