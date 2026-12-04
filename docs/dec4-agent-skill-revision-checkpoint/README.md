# 失敗した確認だけを直して再確認する

確認ループに、小さい修正単位と終了条件を持たせる。

1. 初期成果物を保存し、独立した項目ごとに判定を残す。
2. 失敗項目だけを対象に一回修正し、合格項目が変わっていないことを含めて全体を再確認する。
3. 全項目が通ったら停止する。修正予算を使い切った場合は、証拠と残った失敗を報告する。修正候補がない場合も無制限に繰り返さない。

合成のラベル案は『題名: Demo』『幅: 12 mm』を要求します。幅が 10 の場合だけ幅を直し、正しかった題名を維持します。

[合成ケース](fixture.json)は実運用の評価結果ではありません。Node標準テスト: `node --test docs/dec4-agent-skill-revision-checkpoint/fixture.test.mjs`。外部通信やAIモデルの呼び出しはありません。

[公式ガイド](https://agentskills.io/skill-creation/best-practices#validation-loops)。
