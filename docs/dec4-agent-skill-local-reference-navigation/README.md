# 必要になった参照資料だけへ案内する

本文に短い判断分岐を書き、担当外の参照資料を開かなくてよい形にする。

該当する条件と次の一手をSkill本文に置きます。先にすべてを読むよう求めず、ファイル名だけでなく読む理由を添えます。

- 試し刷りの余白を見るときは、[余白](margins.md)を開く。
- 長いラベルの折り返しを見るときは、[折り返し](wrapping.md)を開く。
- 利用者が題名だけを見たいときは参照不要。現在の題名を返す。

参照資料が足りないときの代替手順はこの例の対象外です。

[合成ケース](fixture.json)は実運用の評価結果ではありません。Node標準テスト: `node --test docs/dec4-agent-skill-local-reference-navigation/fixture.test.mjs`。外部通信やAIモデルの呼び出しはありません。

[公式ガイド](https://agentskills.io/skill-creation/best-practices#structure-large-skills-with-progressive-disclosure)。
