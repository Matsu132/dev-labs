# 評価にかかった時間と確認済み費用を分離する

同じ単位の所要時間は記録から合計できますが、それだけでは費用を計算できません。明示的にゼロと分かる値と、情報不足で分からない値を区別します。費用は分かる分の小計を出せますが、不明が一件でもあれば総額は不明とします。小計を請求額と呼びません。

例の時間と費用は作り物であり、利用量、追加課金、請求の証拠ではありません。

[合成フィクスチャ](fixture.json)。ローカル検証: `node --test docs/dec4-agent-skill-manual-eval-cost-ledger/fixture.test.mjs`。追加依存、外部通信、実アカウントなし。

一次資料: [公式資料](https://agentskills.io/skill-creation/evaluating-skills)。
