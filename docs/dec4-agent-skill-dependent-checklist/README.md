# 前提があるチェック項目は前提の後で完了にする

合成の印刷プランでは、余白と題名の確認は互いに独立し、確定は両方の後、引き継ぎは確定の後です。独立項目の順序を固定しません。

1. 人が読む作業順と、実際の前提を別に書きます。
2. 各前提が完了していないときは、結果を確定せずに止めます。
3. 完了印は実際の観測を表し、一覧に存在するだけでは完了とみなしません。

[合成フィクスチャ](fixture.json)は実測結果ではありません。

検証: `node --test docs/dec4-agent-skill-dependent-checklist/fixture.test.mjs`。外部接続や追加依存は不要です。

一次資料: [公式ガイド](https://agentskills.io/skill-creation/best-practices#checklists-for-multi-step-workflows)。
