# 読めない評価入力を、内容の不合格から分離する

保存結果が利用できることを確認してから、内容の合否を判定します。

- JSONが壊れて読めない: 評価不能。保存記録を整える。
- JSONは読めるが要求したケースIDと違う: 評価対象外。対象記録を探す。
- 対象IDと必要な出力がそろう: 内容の必須条件だけを判断する。

架空例はラベルのページ数を確認し、観測値1は合格、2は不合格です。破損や対象不一致の記録は合格率の分母には混ぜず、別件数として報告します。

[合成フィクスチャ](fixture.json)。実行結果・実アカウントの記録は使用しません。

ローカル検証: `node --test docs/dec4-agent-skill-evaluation-input-invalid/fixture.test.mjs`。一次資料: [公式資料](https://agentskills.io/skill-creation/evaluating-skills#grading-outputs)。
