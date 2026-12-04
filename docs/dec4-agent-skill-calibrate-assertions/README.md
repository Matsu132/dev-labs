# 評価条件そのものを既知の合格例・失敗例で試す

評価対象のSkillを直す前に、検査条件が違いを発見できることを確認する。

1. 同じ依頼に対して、条件を一つだけ満たさない対照例を、手元で作る。
2. 両例に弱い条件と改善した条件を当てる。弱い条件が両者を通す場合は、見出しではなく利用者が必要とする事実を確認する。
3. 具体的な値を固定するのはテスト対象の契約に限る。説明の別表現を落とさない。

例の契約は「受付時間 09:00 を表示する」です。見出しだけの案内は両例にありますが、『時間は後日』は代替ではありません。

[合成ケース](fixture.json)は実運用の評価結果ではありません。Node標準テスト: `node --test docs/dec4-agent-skill-calibrate-assertions/fixture.test.mjs`。外部通信やAIモデルの呼び出しはありません。

[公式ガイド](https://agentskills.io/skill-creation/evaluating-skills#writing-assertions)。
